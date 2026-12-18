import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { FRAG, PHASE_COLORS, VERT, diffDays, hexToRgb01, type Prediction } from '@selene/core';

/**
 * The same orb as the web app, running through expo-gl.
 *
 * The GLSL is imported from `@selene/core` rather than copied, so the phone
 * and the browser render the identical surface. Only the plumbing differs:
 * `endFrameEXP` instead of an implicit swap, and no DOM to size against.
 */
export function Orb({
  prediction,
  pulseToken,
  still = false,
}: {
  prediction: Prediction;
  pulseToken: number;
  /** Reduce-motion: freeze the surface and only redraw while easing to a new state. */
  still?: boolean;
}) {
  const stillRef = useRef(still);
  stillRef.current = still;
  // Frames left to draw in still mode; topped up whenever the target changes.
  const settleFrames = useRef(90);
  const target = useRef({
    colorA: [0.7, 0.55, 1] as number[],
    colorB: [0.2, 0.15, 0.5] as number[],
    colorAccent: [0.8, 0.7, 1] as number[],
    turbulence: 0.3,
    energy: 0.5,
    glow: 0.6,
    progress: 0,
  });
  const pulse = useRef(0);
  const frameHandle = useRef<number | null>(null);

  const phase = prediction.phase;

  useEffect(() => {
    const colors = PHASE_COLORS[phase];
    const nextPhase =
      phase === 'menstrual'
        ? 'follicular'
        : phase === 'follicular'
          ? 'fertile'
          : phase === 'fertile'
            ? 'ovulation'
            : phase === 'ovulation'
              ? 'luteal'
              : 'menstrual';

    const daysToPeriod = diffDays(prediction.today, prediction.nextPeriod.date);
    const closing = Math.max(0, 1 - Math.max(daysToPeriod, 0) / 9);
    const uncertainty = 1 - prediction.nextPeriod.confidence;

    target.current = {
      colorA: hexToRgb01(colors.bright),
      colorB: hexToRgb01(colors.deep),
      colorAccent: hexToRgb01(PHASE_COLORS[nextPhase].bright),
      turbulence: Math.min(1, 0.12 + closing * 0.55 + uncertainty * 0.3),
      energy: prediction.hormones.estrogen,
      glow: prediction.nextPeriod.confidence,
      progress: prediction.phaseProgress,
    };
    settleFrames.current = 90;
  }, [prediction, phase, still]);

  useEffect(() => {
    if (pulseToken > 0) {
      pulse.current = 1;
      settleFrames.current = 90;
    }
  }, [pulseToken]);

  useEffect(
    () => () => {
      if (frameHandle.current !== null) cancelAnimationFrame(frameHandle.current);
    },
    [],
  );

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('[orb] shader compile failed:', gl.getShaderInfoLog(sh));
      }
      return sh;
    };

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const loc = {
      res: u('uRes'),
      time: u('uTime'),
      pointer: u('uPointer'),
      colorA: u('uColorA'),
      colorB: u('uColorB'),
      accent: u('uColorAccent'),
      turbulence: u('uTurbulence'),
      energy: u('uEnergy'),
      glow: u('uGlow'),
      pulse: u('uPulse'),
      progress: u('uProgress'),
      quality: u('uQuality'),
    };


    const shown = { ...target.current };
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const start = Date.now();
    let last = start;
    // Phones render this at native resolution; step budget is trimmed
    // accordingly so mid-range hardware still holds 60fps.
    let quality = 0.45;
    let acc = 0;
    let frames = 0;

    const render = () => {
      frameHandle.current = requestAnimationFrame(render);
      // In still mode, park once the surface has settled: no point burning
      // battery redrawing an identical frame.
      if (stillRef.current) {
        if (settleFrames.current <= 0) {
          last = Date.now();
          return;
        }
        settleFrames.current--;
      }
      // Read the size every frame: rotating an iPad or entering Split View
      // resizes the drawing buffer under us.
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      gl.viewport(0, 0, w, h);
      const now = Date.now();
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      acc += dt;
      frames++;
      if (acc > 1) {
        const fps = frames / acc;
        if (fps < 45) quality = Math.max(0, quality - 0.2);
        else if (fps > 57) quality = Math.min(1, quality + 0.08);
        acc = 0;
        frames = 0;
      }

      const k = 1 - Math.pow(0.001, dt);
      for (let i = 0; i < 3; i++) {
        shown.colorA[i] = lerp(shown.colorA[i], target.current.colorA[i], k);
        shown.colorB[i] = lerp(shown.colorB[i], target.current.colorB[i], k);
        shown.colorAccent[i] = lerp(shown.colorAccent[i], target.current.colorAccent[i], k);
      }
      shown.turbulence = lerp(shown.turbulence, target.current.turbulence, k);
      shown.energy = lerp(shown.energy, target.current.energy, k);
      shown.glow = lerp(shown.glow, target.current.glow, k);
      shown.progress = lerp(shown.progress, target.current.progress, k);
      pulse.current = Math.max(0, pulse.current - dt * 1.6);

      gl.uniform2f(loc.res, w, h);
      gl.uniform1f(loc.time, stillRef.current ? 12 : (now - start) / 1000);
      gl.uniform2f(loc.pointer, 0, 0);
      gl.uniform3fv(loc.colorA, shown.colorA);
      gl.uniform3fv(loc.colorB, shown.colorB);
      gl.uniform3fv(loc.accent, shown.colorAccent);
      gl.uniform1f(loc.turbulence, shown.turbulence);
      gl.uniform1f(loc.energy, shown.energy);
      gl.uniform1f(loc.glow, shown.glow);
      gl.uniform1f(loc.pulse, pulse.current * pulse.current);
      gl.uniform1f(loc.progress, shown.progress);
      gl.uniform1f(loc.quality, quality);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.endFrameEXP();
    };

    render();
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
    </View>
  );
}
