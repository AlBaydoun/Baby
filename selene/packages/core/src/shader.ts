/**
 * The orb.
 *
 * A raymarched implicit sphere whose surface is displaced by domain-warped
 * value noise, lit with a rim/fresnel pass and a cheap subsurface term. Every
 * visual parameter is driven from the prediction model rather than being
 * decorative:
 *
 *   uTurbulence  — hormonal volatility. Rises through the late luteal phase,
 *                  so the surface literally gets choppier before a period.
 *   uEnergy      — modelled estrogen. Drives displacement speed and the
 *                  brightness of the inner core.
 *   uGlow        — how confident the prediction is. A well-understood cycle
 *                  reads as a clean, coherent light; an uncertain one diffuses.
 *   uPulse       — a transient kick, fired when the user logs something.
 *
 * Written against WebGL1 / GLSL ES 1.00 so it runs unchanged inside Expo's
 * expo-gl on iOS and Android.
 */

export const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const FRAG = `
precision highp float;

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uPointer;     // -1..1, parallax
uniform vec3  uColorA;      // phase colour, bright
uniform vec3  uColorB;      // phase colour, deep
uniform vec3  uColorAccent; // the phase we are heading toward
uniform float uTurbulence;  // 0..1
uniform float uEnergy;      // 0..1
uniform float uGlow;        // 0..1
uniform float uPulse;       // 0..1, transient
uniform float uProgress;    // 0..1 through the cycle
uniform float uQuality;     // 0..1, march budget

// ---------------------------------------------------------------- noise ----
float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

// --------------------------------------------------------------- surface ---
// Sphere of radius 1 displaced by warped fbm. The warp is what stops it
// reading as "noisy ball" and makes it read as something fluid and alive.
float displacement(vec3 p) {
  float t = uTime * (0.06 + 0.10 * uEnergy);
  // Low frequency, high amplitude: the surface should read as something fluid
  // and slow, not as rock. High-frequency noise here is what makes procedural
  // spheres look like asteroids.
  vec3 q = p * 1.15 + vec3(0.0, t, 0.0);
  vec3 warp = vec3(fbm(q + 1.3), fbm(q + 4.7), fbm(q + 8.1)) - 0.5;
  float n = fbm(p * 1.45 + warp * (1.0 + 1.5 * uTurbulence) + vec3(t * 0.6));
  return (n - 0.5) * (0.13 + 0.26 * uTurbulence + 0.10 * uPulse);
}

float map(vec3 p) {
  return length(p) - (1.0 + 0.09 * uPulse) + displacement(p);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0025, 0.0);
  return normalize(vec3(
    map(p + e.xyy) - map(p - e.xyy),
    map(p + e.yxy) - map(p - e.yxy),
    map(p + e.yyx) - map(p - e.yyx)));
}

// ------------------------------------------------------------ background ---
float stars(vec2 uv) {
  vec2 g = floor(uv * 240.0);
  float h = hash(vec3(g, 3.7));
  float m = step(0.9965, h);
  float tw = 0.55 + 0.45 * sin(uTime * 1.4 + h * 60.0);
  return m * tw;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = (frag - 0.5 * uRes) / min(uRes.x, uRes.y);

  // Lift the body above the centre of the viewport so it sits behind the
  // cycle ring rather than behind the headline and the cards below it. The
  // aspect term keeps it at the same fraction of height on any shape of
  // screen.
  float lift = 0.10 * (uRes.y / min(uRes.x, uRes.y));
  vec2 sp = uv - vec2(0.0, lift);
  float radial = length(sp);

  // ---- deep field: a cool nebula wash plus a sparse star layer
  vec3 deep = mix(vec3(0.026, 0.028, 0.055), vec3(0.006, 0.007, 0.017), smoothstep(0.0, 1.2, radial));
  float cloud = fbm(vec3(sp * 1.5, uTime * 0.012));
  deep += uColorB * cloud * 0.09 * (1.0 - smoothstep(0.15, 1.1, radial));
  deep += vec3(stars(uv + vec2(0.0, uTime * 0.002))) * 0.55;

  // ---- camera. Pulled well back so the orb reads as a body in the sky
  // rather than a wall behind the interface.
  vec3 ro = vec3(uPointer.x * 0.30, uPointer.y * 0.22, 5.75);
  vec3 ta = vec3(0.0, 0.0, 0.0);
  vec3 fwd = normalize(ta - ro);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
  vec3 up = cross(fwd, right);
  vec3 rd = normalize(sp.x * right + sp.y * up + 1.55 * fwd);

  vec3 col = deep;

  // ---- raymarch
  float t = 0.0;
  float hit = 0.0;
  int steps = int(mix(38.0, 66.0, uQuality));
  for (int i = 0; i < 72; i++) {
    if (i >= steps) break;
    vec3 p = ro + rd * t;
    float d = map(p);
    if (d < 0.0018) { hit = 1.0; break; }
    if (t > 9.5) break;
    t += d * 0.85;
  }

  if (hit > 0.5) {
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);

    vec3 lightDir = normalize(vec3(-0.55, 0.75, 0.5));
    // Wrapped diffuse: a hard terminator makes it look solid and matte, and
    // this body should look like it is lit from within as much as from
    // outside.
    float diff = clamp(dot(n, lightDir) * 0.62 + 0.38, 0.0, 1.0);
    float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 4.5);

    // Depth of the noise field at the surface, used to marble the two phase
    // colours together rather than flat-shading one of them.
    float marble = clamp(fbm(p * 2.4 + vec3(uTime * 0.05)) * 1.7 - 0.15, 0.0, 1.0);
    vec3 base = mix(uColorB, uColorA, smoothstep(0.22, 0.82, marble));

    // Cheap subsurface: how much material sits between here and the light.
    float thick = clamp(map(p + lightDir * 0.30) * 3.6 + 0.5, 0.0, 1.0);
    vec3 sss = uColorA * pow(thick, 2.2);

    // Kept deliberately dark overall: the interface sits on top of this, and a
    // bright surface would swallow the type. Luminance comes from the rim and
    // the halo instead.
    vec3 surf = base * (0.07 + 0.60 * pow(diff, 1.25));
    surf += sss * 0.28;
    surf += uColorAccent * fres * (0.26 + 0.38 * uGlow);
    surf += uColorA * pow(marble, 4.0) * 0.16;
    surf += vec3(1.0) * pow(clamp(dot(n, lightDir), 0.0, 1.0), 40.0) * 0.09;

    // A meridian that sweeps once per cycle — a quiet clock on the surface.
    float ang = atan(p.z, p.x) / 6.2831853 + 0.5;
    float band = smoothstep(0.010, 0.0, abs(fract(ang - uProgress + 0.5) - 0.5));
    surf += uColorAccent * band * 0.35 * uGlow;

    col = surf;
  }

  // ---- halo: silhouette bloom, wider and softer when confidence is low
  float halo = exp(-max(radial - 0.27, 0.0) * mix(11.0, 6.0, 1.0 - uGlow));
  col += mix(uColorB, uColorA, 0.45) * halo * (0.16 + 0.26 * uGlow + 0.30 * uPulse);

  // ---- grade: slight lift, filmic-ish curve, subtle vignette
  col = col / (col + vec3(0.85));
  col = pow(col, vec3(0.86));
  // Pull a little saturation back after tone mapping — the phase colour is
  // load-bearing here, and Reinhard washes it toward grey.
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lum), col, 1.28);
  col *= 1.0 - 0.34 * smoothstep(0.42, 1.30, length(uv));

  // Ordered dither: kills banding in the large dark gradients without a
  // texture fetch.
  float dither = (hash(vec3(frag, 1.0)) - 0.5) / 255.0;
  gl_FragColor = vec4(col + dither, 1.0);
}
`;
