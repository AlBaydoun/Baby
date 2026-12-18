import { FRAG, VERT } from '@selene/core';

export interface OrbState {
  colorA: [number, number, number];
  colorB: [number, number, number];
  colorAccent: [number, number, number];
  turbulence: number;
  energy: number;
  glow: number;
  progress: number;
}

export interface OrbHandle {
  update(state: Partial<OrbState>): void;
  pulse(): void;
  destroy(): void;
  /** True when WebGL was available and the renderer is running. */
  readonly ok: boolean;
}

const DEFAULT: OrbState = {
  colorA: [0.7, 0.55, 1],
  colorB: [0.2, 0.15, 0.5],
  colorAccent: [0.8, 0.7, 1],
  turbulence: 0.3,
  energy: 0.5,
  glow: 0.6,
  progress: 0,
};

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    // Surfacing this beats a silently black canvas during development.
    console.warn('[orb] shader compile failed:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/**
 * Mount the orb onto a canvas.
 *
 * Deliberately framework-free so the same file drives the React web app and
 * the Expo `GLView` on device. Everything eased here rather than in React:
 * state changes arrive as targets and the render loop chases them, which is
 * what keeps a phase change reading as a slow bloom instead of a hard cut.
 */
export function createOrb(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion?: boolean; maxDpr?: number } = {},
): OrbHandle {
  const gl = (canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  }) ?? canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;

  if (!gl) return { update() {}, pulse() {}, destroy() {}, ok: false };

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return { update() {}, pulse() {}, destroy() {}, ok: false };

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[orb] link failed:', gl.getProgramInfoLog(prog));
    return { update() {}, pulse() {}, destroy() {}, ok: false };
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  // One oversized triangle covers the viewport with no wasted diagonal.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uRes = u('uRes');
  const uTime = u('uTime');
  const uPointer = u('uPointer');
  const uColorA = u('uColorA');
  const uColorB = u('uColorB');
  const uColorAccent = u('uColorAccent');
  const uTurbulence = u('uTurbulence');
  const uEnergy = u('uEnergy');
  const uGlow = u('uGlow');
  const uPulse = u('uPulse');
  const uProgress = u('uProgress');
  const uQuality = u('uQuality');

  const target: OrbState = { ...DEFAULT };
  const shown: OrbState = { ...DEFAULT };
  let pulse = 0;
  let pointer: [number, number] = [0, 0];
  let pointerTarget: [number, number] = [0, 0];
  let raf = 0;
  let running = true;
  let start = performance.now();
  let quality = 1;
  let frameAcc = 0;
  let frameCount = 0;
  const reduced = !!opts.reducedMotion;
  const maxDpr = opts.maxDpr ?? 1.75;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl!.viewport(0, 0, w, h);
    }
  }

  const onPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointerTarget = [
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -(((e.clientY - r.top) / r.height) * 2 - 1),
    ];
  };
  const onLeave = () => {
    pointerTarget = [0, 0];
  };
  if (!reduced) {
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
  }

  const onVisibility = () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      start = performance.now() - lastT * 1000;
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  let lastT = 0;
  let lastFrame = performance.now();

  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const lerp3 = (a: [number, number, number], b: [number, number, number], k: number) =>
    [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)] as [number, number, number];

  function frame(now: number) {
    if (!running || !gl) return;
    resize();

    const dt = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    lastT = (now - start) / 1000;

    // Adaptive quality: if we're consistently missing frame budget, spend
    // fewer march steps rather than dropping the whole effect.
    frameAcc += dt;
    frameCount++;
    if (frameAcc > 1) {
      const fps = frameCount / frameAcc;
      if (fps < 40) quality = Math.max(0, quality - 0.25);
      else if (fps > 55) quality = Math.min(1, quality + 0.1);
      frameAcc = 0;
      frameCount = 0;
    }

    const k = 1 - Math.pow(0.001, dt); // frame-rate independent easing
    shown.colorA = lerp3(shown.colorA, target.colorA, k);
    shown.colorB = lerp3(shown.colorB, target.colorB, k);
    shown.colorAccent = lerp3(shown.colorAccent, target.colorAccent, k);
    shown.turbulence = lerp(shown.turbulence, target.turbulence, k);
    shown.energy = lerp(shown.energy, target.energy, k);
    shown.glow = lerp(shown.glow, target.glow, k);
    shown.progress = lerp(shown.progress, target.progress, k);
    pointer = [lerp(pointer[0], pointerTarget[0], k * 0.6), lerp(pointer[1], pointerTarget[1], k * 0.6)];
    pulse = Math.max(0, pulse - dt * 1.6);

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduced ? 12.0 : lastT);
    gl.uniform2f(uPointer, pointer[0], pointer[1]);
    gl.uniform3fv(uColorA, shown.colorA);
    gl.uniform3fv(uColorB, shown.colorB);
    gl.uniform3fv(uColorAccent, shown.colorAccent);
    gl.uniform1f(uTurbulence, shown.turbulence);
    gl.uniform1f(uEnergy, shown.energy);
    gl.uniform1f(uGlow, shown.glow);
    gl.uniform1f(uPulse, pulse * pulse);
    gl.uniform1f(uProgress, shown.progress);
    gl.uniform1f(uQuality, quality);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // With motion reduced we still want the orb rendered — just not animated.
    // One frame per state change is enough, so stop the loop after settling.
    if (reduced && converged()) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function converged() {
    return (
      Math.abs(shown.turbulence - target.turbulence) < 0.002 &&
      Math.abs(shown.energy - target.energy) < 0.002 &&
      Math.abs(shown.progress - target.progress) < 0.002 &&
      Math.abs(shown.colorA[0] - target.colorA[0]) < 0.004
    );
  }

  raf = requestAnimationFrame(frame);

  return {
    ok: true,
    update(next) {
      Object.assign(target, next);
      if (!running && !document.hidden) {
        running = true;
        lastFrame = performance.now();
        start = performance.now() - lastT * 1000;
        raf = requestAnimationFrame(frame);
      }
    },
    pulse() {
      pulse = 1;
      if (!running && !document.hidden) {
        running = true;
        lastFrame = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteProgram(prog);
      gl.deleteShader(vs!);
      gl.deleteShader(fs!);
      gl.deleteBuffer(buf);
    },
  };
}
