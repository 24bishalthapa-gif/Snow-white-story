// The Lantern Box stage: a paper diorama standing on the historian's desk, filmed like a real miniature.
// Camera keys, light presets, the desk, threads for hanging cut-outs, lamp glow, dust in the light, and the lens.
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, DepthOfField, Bloom, Vignette} from '@react-three/postprocessing';
import {Effect, EffectAttribute} from 'postprocessing';
import {surfaceTex} from './paper';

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

// ---- the lens: shallow depth of field (a miniature filmed close up), bloom on the lamps, vignette ----------
// Cloud renders are software GL: the lens is most of the cost. 0.35 keeps the bokeh soft and cuts the time.
const LENS_RES = Number(process.env.REMOTION_LENS_RES ?? 0.35);
// REMOTION_DRAFT=1: no depth of field (about 40% faster in the cloud) for quick timing previews.
const DRAFT = process.env.REMOTION_DRAFT === '1';
// MSAA on the scene buffer: clean paper edges, the biggest single win for crispness. REMOTION_MSAA=0 to skip.
const MSAA = Number(process.env.REMOTION_MSAA ?? 4);
export const Lens: React.FC<{focus: V3; blur: number; range?: number; motion?: {dir: [number, number]; zoom: number}; sharp?: number}> = ({focus, blur, range = 1.4, motion, sharp = 0.22}) => {
  const dof = useRef<any>(null);
  if (dof.current) dof.current.bokehScale = blur;
  const fx = useMemo(() => new MotionFX(), []);
  (fx.uniforms.get('dir')!.value as THREE.Vector2).set(...(motion?.dir ?? [0, 0]));
  fx.uniforms.get('zoom')!.value = motion?.zoom ?? 0;
  fx.uniforms.get('sharp')!.value = sharp;
  return (
    <EffectComposer multisampling={MSAA} frameBufferType={THREE.UnsignedByteType}>
      {DRAFT ? <></> : <DepthOfField ref={dof} target={focus} worldFocusRange={range} bokehScale={3} resolutionScale={LENS_RES} />}
      <Bloom luminanceThreshold={0.82} luminanceSmoothing={0.15} intensity={0.75} mipmapBlur levels={5} resolutionScale={0.5} />
      <Vignette offset={0.28} darkness={0.62} />
      <primitive object={fx} />
    </EffectComposer>
  );
};

// ---- light presets ------------------------------------------------------------------------------------
// "dusk": a low warm window light from the left that throws long shadows across the set, cool fill, lit lamps.
// "lamp": the room is dark; only the desk lamp and the street lamps light the set.
export const LIGHT = {
  dusk: {amb: '#8d86b8', ambI: 0.75, key: '#ffc68a', keyI: 2.3, keyPos: [-9, 4.2, 5] as V3, fog: '#c89a86', fogN: 7, fogF: 26, bg: '#2a2230'},
  lamp: {amb: '#5d5a86', ambI: 0.45, key: '#ffb46a', keyI: 1.7, keyPos: [-6, 5, 7] as V3, fog: '#4a3a46', fogN: 6, fogF: 22, bg: '#16121b'},
  // jungle by day: green-tinted haze, a high warm sun through the canopy
  day: {amb: '#a8c4a0', ambI: 0.85, key: '#fff0c8', keyI: 2.4, keyPos: [-5, 9, 6] as V3, fog: '#9fb79a', fogN: 6, fogF: 24, bg: '#b9cdb0'},
  // jungle by night: cool moonlight, dark green fog (a fire or flash adds warm light)
  night: {amb: '#4a5a7a', ambI: 0.5, key: '#9fb4e0', keyI: 0.9, keyPos: [6, 8, 4] as V3, fog: '#1c2630', fogN: 5, fogF: 18, bg: '#121a22'},
  // a printed map seen flat-on (cards drawn unlit), soft even light for anything lit
  map: {amb: '#fff3dc', ambI: 1.1, key: '#fff0d8', keyI: 1.0, keyPos: [-3, 6, 8] as V3, fog: '#1a1418', fogN: 60, fogF: 90, bg: '#1a1418'},
  // the desk at night under a lamp (documents)
  desk: {amb: '#6a6078', ambI: 0.55, key: '#ffd29a', keyI: 2.1, keyPos: [-3, 6, 4] as V3, fog: '#2a2026', fogN: 8, fogF: 30, bg: '#16121b'},
};
export const Lights: React.FC<{preset: keyof typeof LIGHT}> = ({preset}) => {
  const L = LIGHT[preset];
  const {scene} = useThree();
  scene.fog = useMemo(() => new THREE.Fog(L.fog, L.fogN, L.fogF), [L]);
  scene.background = useMemo(() => new THREE.Color(L.bg), [L]);
  return (
    <>
      <ambientLight color={L.amb} intensity={L.ambI} />
      <hemisphereLight args={['#b9a6d6', '#3a2a22', 0.35]} />
      <directionalLight position={L.keyPos} color={L.key} intensity={L.keyI} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0008} shadow-normalBias={0.02}
        shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={0.5} shadow-camera-far={40} />
    </>
  );
};

// ---- the desk and the diorama base ---------------------------------------------------------------------
export const Desk: React.FC = () => {
  const wood = useMemo(() => surfaceTex('#5b3a26', 3, (g, r) => {
    for (let i = 0; i < 70; i++) { const y = r() * 512; g.strokeStyle = `rgba(${r() < 0.5 ? '30,16,8' : '140,96,60'},${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 4 * r()); g.stroke(); }
  }), []);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshLambertMaterial map={wood} /></mesh>;
};
// the base board of the diorama: a thick card slab covered in printed cobbles
export const Base: React.FC<{w?: number; d?: number; z?: number}> = ({w = 10, d = 11, z = -4}) => {
  const top = useMemo(() => surfaceTex('#a99a84', 4, (g, r) => {
    g.strokeStyle = 'rgba(40,30,24,0.45)'; g.lineWidth = 2;
    for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < 512; x += 32) { g.beginPath(); g.ellipse(x + 16 + (r() - 0.5) * 3, y + 16, 13 + r() * 2, 12, 0, 0, Math.PI * 2); g.stroke(); }
  }), []);
  const side = useMemo(() => surfaceTex('#d9ccb2', 1), []);
  return (
    <mesh position={[0, -0.16, z]} receiveShadow castShadow>
      <boxGeometry args={[w, 0.32, d]} />
      {[side, side, top, side, side, side].map((m, i) => <meshLambertMaterial key={i} attach={`material-${i}`} map={m} />)}
    </mesh>
  );
};
// the painted sky: a curved card behind the set
export const SkyCard: React.FC<{top: string; mid: string; low: string; z?: number; w?: number; h?: number}> = ({top, mid, low, z = -9.5, w = 16, h = 9}) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 512;
    const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, low);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [top, mid, low]);
  const paper = useMemo(() => surfaceTex('#ffffff', 2), []);
  return (
    <mesh position={[0, h / 2 - 0.3, z + w]} receiveShadow>
      <cylinderGeometry args={[w, w, h, 48, 1, true, Math.PI - 0.55, 1.1]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} />
      <mesh><cylinderGeometry args={[w - 0.01, w - 0.01, h, 48, 1, true, Math.PI - 0.55, 1.1]} /><meshBasicMaterial map={paper} side={THREE.BackSide} transparent opacity={0.18} blending={THREE.MultiplyBlending} fog={false} /></mesh>
    </mesh>
  );
};
// a thread from the rig above, for cut-outs that hang (moon, clouds, birds)
export const Thread: React.FC<{from: V3; len: number}> = ({from, len}) => (
  <mesh position={[from[0], from[1] + len / 2, from[2]]}><cylinderGeometry args={[0.006, 0.006, len, 4]} /><meshBasicMaterial color="#d8d0c0" /></mesh>
);

// ---- a lamp's glow: a real point light plus a bright core for the bloom ----------------------------------
let glowTex: THREE.Texture | null = null;
const glow = () => {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(0.25, 'rgba(255,176,90,0.5)'); r.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); return glowTex;
};
export const LampGlow: React.FC<{at: V3; power?: number; flicker?: number; reach?: number}> = ({at, power = 1, flicker = 0, reach = 4.5}) => {
  const p = power * (1 + flicker);
  return (
    <group position={at}>
      <pointLight color="#ffb35c" intensity={3.2 * p} distance={reach} decay={1.6} />
      <mesh><sphereGeometry args={[0.07, 16, 12]} /><meshBasicMaterial color={new THREE.Color(2.2 * p, 1.6 * p, 0.8 * p)} toneMapped={false} /></mesh>
      <sprite scale={1.1 * p}><spriteMaterial map={glow()} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.55} fog={false} /></sprite>
    </group>
  );
};

// ---- dust drifting through the light (deterministic from the frame) --------------------------------------
export const Dust: React.FC<{f: number; center: V3; size?: V3; n?: number}> = ({f, center, size = [3, 2, 2], n = 140}) => {
  const base = useMemo(() => { const a: number[] = []; let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) a.push(r(), r(), r(), r()); return a; }, [n]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = base.slice(i * 4, i * 4 + 4);
    const t = f / 30;
    pos[i * 3] = center[0] + (((a + t * 0.012 * (0.5 + d)) % 1) - 0.5) * size[0] + Math.sin(t * 0.7 + d * 9) * 0.05;
    pos[i * 3 + 1] = center[1] + (((b + t * 0.008 * (0.3 + c)) % 1) - 0.5) * size[1];
    pos[i * 3 + 2] = center[2] + (c - 0.5) * size[2];
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return <points geometry={geo}><pointsMaterial size={0.018} color="#ffe2b0" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation fog={false} /></points>;
};
