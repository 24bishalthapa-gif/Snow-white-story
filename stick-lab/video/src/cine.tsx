// Camera shots, cuts and motion blur (from onoda-1974/video/src/stage/world.tsx), with a night lens.
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, DepthOfField, Bloom, Vignette, Noise} from '@react-three/postprocessing';
import {Effect, EffectAttribute} from 'postprocessing';
export type V3 = [number, number, number];
export const smoother = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---- camera ------------------------------------------------------------------------------------------
// Keys inside one shot glide; a new shot is a hard cut. `ease` on a key says how the camera ARRIVES there:
//   smooth (default, smootherstep), out (fast start, soft landing: a snap or punch-in), in (speeds up: the exit of
//   a whip), whip (very fast in the middle: a whip pan), linear. `roll` tilts the frame (radians, Dutch angle).
// A shot can add `hand` (handheld drift, world units, about 0.01) and `hits` (shake that decays: a stamp, a slam).
export type Ease = 'smooth' | 'out' | 'in' | 'whip' | 'linear';
export type Key = {f: number; p: V3; l: V3; fov?: number; focus?: V3; blur?: number; roll?: number; ease?: Ease};
export type Shot = {a: number; b: number; keys: Key[]; hand?: number; hits?: {f: number; a: number}[]};
const EASE: Record<Ease, (t: number) => number> = {
  smooth: smoother,
  out: (t) => 1 - Math.pow(1 - t, 4),
  in: (t) => t * t * t,
  whip: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
  linear: (t) => t,
};
// smooth deterministic noise (sum of incommensurate sines), about -1..1
const wob = (t: number, seed: number) => Math.sin(t * 1.31 + seed) * 0.5 + Math.sin(t * 2.17 + seed * 2.3) * 0.3 + Math.sin(t * 4.73 + seed * 4.1) * 0.2;
export const shotAt = (shots: Shot[], f: number) => shots.find((s) => f >= s.a && f < s.b) ?? shots[shots.length - 1];
export const camAt = (s: Shot, f: number) => {
  const k = s.keys;
  let i = 0; while (i < k.length - 1 && f >= k[i + 1].f) i++;
  const A = k[i], B = k[Math.min(i + 1, k.length - 1)];
  const t = B === A ? 0 : EASE[B.ease ?? 'smooth'](Math.max(0, Math.min(1, (f - A.f) / (B.f - A.f))));
  let p = mix(A.p, B.p, t), l = mix(A.l, B.l, t);
  let amp = s.hand ?? 0, hit = 0;
  for (const h of s.hits ?? []) { const d = f - h.f; if (d >= 0 && d < 30) hit += h.a * Math.exp(-d / 5); }
  if (amp + hit > 0) {
    const tt = f / 30;
    p = [p[0] + wob(tt, 1) * amp + wob(tt * 11, 7) * hit, p[1] + wob(tt, 2) * amp * 0.8 + wob(tt * 13, 8) * hit, p[2] + wob(tt, 3) * amp * 0.5];
    l = [l[0] + wob(tt, 4) * amp * 0.6 + wob(tt * 12, 9) * hit * 0.5, l[1] + wob(tt, 5) * amp * 0.6 + wob(tt * 10, 10) * hit * 0.5, l[2]];
  }
  return {p, l, fov: (A.fov ?? 40) + ((B.fov ?? A.fov ?? 40) - (A.fov ?? 40)) * t,
    focus: mix(A.focus ?? A.l, B.focus ?? B.l, t), blur: (A.blur ?? 3) + ((B.blur ?? A.blur ?? 3) - (A.blur ?? 3)) * t,
    roll: (A.roll ?? 0) + ((B.roll ?? A.roll ?? 0) - (A.roll ?? 0)) * t};
};
export type CamState = ReturnType<typeof camAt>;
const pose = (cam: THREE.PerspectiveCamera, c: CamState, aspect: number) => {
  cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.l); if (c.roll) cam.rotateZ(c.roll);
  cam.fov = c.fov; cam.aspect = aspect; cam.near = 0.05; cam.far = 200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
};
export const Cam: React.FC<{c: CamState}> = ({c}) => {
  const {camera, size} = useThree();
  pose(camera as THREE.PerspectiveCamera, c, size.width / size.height);
  return null;
};
// How the picture moves during this frame (a 180-degree shutter): the screen shift of the look point and the zoom.
const c0 = new THREE.PerspectiveCamera(), c1 = new THREE.PerspectiveCamera();
export const motionAt = (s: Shot, f: number, aspect = 9 / 16) => {
  const fa = Math.max(s.a, f - 0.25), fb = Math.min(s.b - 0.001, f + 0.25);
  const cur = camAt(s, f), A = camAt(s, fa), B = camAt(s, fb);
  pose(c0, A, aspect); pose(c1, B, aspect);
  const P = new THREE.Vector3(...cur.l);
  const right = new THREE.Vector3().setFromMatrixColumn(c0.matrixWorld, 0).multiplyScalar(0.3);
  const a0 = P.clone().project(c0), a1 = P.clone().project(c1);
  const b0 = P.clone().add(right).project(c0), b1 = P.clone().add(right).project(c1);
  const s0 = Math.hypot(b0.x - a0.x, b0.y - a0.y), s1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  let dx = (a1.x - a0.x) / 2, dy = (a1.y - a0.y) / 2;
  const len = Math.hypot(dx, dy), cap = 0.12; if (len > cap) { dx *= cap / len; dy *= cap / len; }
  const zoom = Math.max(-0.25, Math.min(0.25, s0 > 1e-6 ? s1 / s0 - 1 : 0));
  return {dir: [dx, dy] as [number, number], zoom};
};

// Camera motion blur + a light sharpen (one pass). The blur follows the camera: whips and snap zooms smear,
// held shots stay crisp and get a small unsharp mask. Cheap: 16 taps of one texture, no extra renders.
const MOTION_FRAG = `
uniform vec2 dir; uniform float zoom; uniform float sharp;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 n = texture2D(inputBuffer, uv + vec2(texelSize.x, 0.)).rgb + texture2D(inputBuffer, uv - vec2(texelSize.x, 0.)).rgb
         + texture2D(inputBuffer, uv + vec2(0., texelSize.y)).rgb + texture2D(inputBuffer, uv - vec2(0., texelSize.y)).rgb;
  vec3 crisp = clamp(inputColor.rgb * (1. + 4. * sharp) - n * sharp, 0., 1.);
  float m = length(dir) + abs(zoom);
  if (m < 0.0006) { outputColor = vec4(crisp, inputColor.a); return; }
  vec3 acc = vec3(0.);
  for (int i = 0; i < 16; i++) { float t = float(i) / 15. - 0.5; vec2 o = dir * t + (uv - 0.5) * zoom * t; acc += texture2D(inputBuffer, uv - o).rgb; }
  outputColor = vec4(mix(crisp, acc / 16., smoothstep(0.0006, 0.004, m)), inputColor.a);
}`;
class MotionFX extends Effect {
  constructor() {
    super('MotionFX', MOTION_FRAG, {attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([['dir', new THREE.Uniform(new THREE.Vector2())], ['zoom', new THREE.Uniform(0)], ['sharp', new THREE.Uniform(0.22)]])});
  }
}
const MSAA = Number(process.env.REMOTION_MSAA ?? 4);
export const Lens: React.FC<{focus: V3; blur: number; range?: number; motion?: {dir: [number, number]; zoom: number}; bloom?: number}> = ({focus, blur, range = 2.2, motion, bloom = 1}) => {
  const dof = useRef<any>(null);
  if (dof.current) dof.current.bokehScale = blur;
  const fx = useMemo(() => new MotionFX(), []);
  (fx.uniforms.get('dir')!.value as THREE.Vector2).set(...(motion?.dir ?? [0, 0]));
  fx.uniforms.get('zoom')!.value = motion?.zoom ?? 0;
  fx.uniforms.get('sharp')!.value = 0.18;
  return (
    <EffectComposer multisampling={MSAA} frameBufferType={THREE.HalfFloatType}>
      <DepthOfField ref={dof} target={focus} worldFocusRange={range} bokehScale={blur} resolutionScale={0.5} />
      <Bloom luminanceThreshold={0.9} luminanceSmoothing={0.15} intensity={bloom} mipmapBlur levels={6} />
      <primitive object={fx} />
      <Noise opacity={0.035} />
      <Vignette offset={0.3} darkness={0.7} />
    </EffectComposer>
  );
};
