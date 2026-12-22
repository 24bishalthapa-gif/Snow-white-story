// Shared stage pieces for cast scenes: a live-drawn character card at any scale (full size or 2 mm tall),
// aiming hands at things in the world, a function-driven camera with motion blur and scale-aware clipping,
// dust and smoke puffs.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {CAST, drawActor, Pose, P2, Rim, shoulderPos} from './cast/draw';

export type V3 = [number, number, number];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(...a);
export const nrm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------------------------------------------------------------- camera
export type CamS = {p: V3; l: V3; fov: number; focus: V3; blur: number; range: number; roll?: number};
export type FShot = {a: number; b: number; cam: (f: number) => CamS};
export const fshotAt = (shots: FShot[], f: number) => shots.find((s) => f >= s.a && f < s.b) ?? shots[shots.length - 1];
// clipping planes follow the scale of the shot, so a camera 2 mm from a 2 mm character still works
const place = (cam: THREE.PerspectiveCamera, c: CamS, aspect: number) => {
  cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.l); if (c.roll) cam.rotateZ(c.roll);
  const d = Math.min(len(sub(c.l, c.p)), Math.max(c.p[1], 0.0005));
  cam.near = Math.min(0.05, Math.max(0.00006, d * 0.06)); cam.far = cam.near * 60000;
  cam.fov = c.fov; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
};
export const FCam: React.FC<{c: CamS}> = ({c}) => { const {camera, size} = useThree(); place(camera as THREE.PerspectiveCamera, c, size.width / size.height); return null; };
// how the picture moves during this frame (a 180-degree shutter), for the motion blur pass
const k0 = new THREE.PerspectiveCamera(), k1 = new THREE.PerspectiveCamera();
export const fmotion = (s: FShot, f: number, aspect: number) => {
  const fa = Math.max(s.a, f - 0.25), fb = Math.min(s.b - 0.001, f + 0.25), cur = s.cam(f), A = s.cam(fa), B = s.cam(fb);
  place(k0, A, aspect); place(k1, B, aspect);
  const P = new THREE.Vector3(...cur.l), right = new THREE.Vector3().setFromMatrixColumn(k0.matrixWorld, 0).multiplyScalar(len(sub(cur.l, cur.p)) * 0.2);
  const a0 = P.clone().project(k0), a1 = P.clone().project(k1), b0 = P.clone().add(right).project(k0), b1 = P.clone().add(right).project(k1);
  const s0 = Math.hypot(b0.x - a0.x, b0.y - a0.y), s1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  let dx = (a1.x - a0.x) / 2, dy = (a1.y - a0.y) / 2; const l = Math.hypot(dx, dy), cap = 0.12; if (l > cap) { dx *= cap / l; dy *= cap / l; }
  return {dir: [dx, dy] as [number, number], zoom: Math.max(-0.3, Math.min(0.3, s0 > 1e-6 ? s1 / s0 - 1 : 0))};
};
// a dive (or a rocket) between two framings: the distance to the subject changes exponentially, so going from
// 2 m away to 5 mm away feels like a steady plunge instead of a crawl then a jump
export const dive = (A: CamS, B: CamS, t: number): CamS => {
  const oA = sub(A.p, A.l), oB = sub(B.p, B.l), dA = len(oA), dB = len(oB);
  const l = mix3(A.l, B.l, t), dir = nrm(mix3(nrm(oA), nrm(oB), t)), d = Math.exp(Math.log(dA) + (Math.log(dB) - Math.log(dA)) * t);
  const g = (x: number, y: number) => Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * t);
  return {p: add(l, mul(dir, d)), l, fov: A.fov + (B.fov - A.fov) * t, focus: add(l, mul(sub(mix3(A.focus, B.focus, t), l), 1)), blur: A.blur + (B.blur - A.blur) * t, range: g(A.range, B.range)};
};
export const wob = (t: number, seed: number) => Math.sin(t * 1.31 + seed) * 0.5 + Math.sin(t * 2.17 + seed * 2.3) * 0.3 + Math.sin(t * 4.73 + seed * 4.1) * 0.2;
export const shake = (c: CamS, f: number, amp: number): CamS => amp <= 0 ? c : ({...c, p: [c.p[0] + wob(f * 0.9, 1) * amp, c.p[1] + wob(f * 1.1, 2) * amp, c.p[2] + wob(f, 3) * amp * 0.5], l: [c.l[0] + wob(f * 1.2, 4) * amp * 0.6, c.l[1] + wob(f, 5) * amp * 0.6, c.l[2]]});

// ---------------------------------------------------------------- characters in the world
export type Light = {p: V3; color: string; k: number; far?: boolean};
export const yawTo = (cam: CamS, at: V3) => Math.atan2(cam.p[0] - at[0], cam.p[2] - at[2]);
export const rightOf = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)];
// a world point seen through the camera, landed on a character's card: card units (cm at scale 1), x right, y up
export const onCard = (cam: CamS, at: V3, w: V3, scale = 1): P2 => {
  const yaw = yawTo(cam, at), n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], dir = nrm(sub(w, cam.p));
  const t = dot(sub(at, cam.p), n) / dot(dir, n), hit = add(cam.p, mul(dir, t)), r = sub(hit, at);
  return [(dot(r, rightOf(yaw)) * 100) / scale, (r[1] * 100) / scale];
};
export const handTo = (who: string, pose: Pose, side: -1 | 1, target: P2): P2 => { const s = shoulderPos(who, pose, side); return [target[0] - s[0], target[1] - s[1]]; };
export const Actor: React.FC<{who: string; at: V3; pose: Pose; cam: CamS; lights: Light[]; scale?: number; px?: number; flip?: boolean; emissive?: number}> = ({who, at, pose, cam, lights, scale = 1, px = 5, flip, emissive = 0.2}) => {
  const d = CAST[who];
  const {cv, tex, depth, dist} = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = Math.round(d.cw * px); cv.height = Math.round(d.ch * px);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5});
    const dist = new THREE.MeshDistanceMaterial({map: tex, alphaTest: 0.5});
    return {cv, tex, depth, dist};
  }, [d, px]);
  const yaw = yawTo(cam, at), right = rightOf(yaw);
  let rim: Rim | undefined, best = 0;
  for (const l of lights) {
    const rel = l.far ? l.p : sub(l.p, [at[0], at[1] + (d.h / 160) * scale, at[2]]), k = l.far ? l.k : l.k * Math.min(1, (2.4 * scale) / (len(rel) + 0.4 * scale));
    if (k > best) { best = k; rim = {dx: dot(rel, right), dy: rel[1], color: l.color, k: Math.min(0.95, k)}; }
  }
  drawActor(cv, who, pose, px, rim, flip); tex.needsUpdate = true;
  const w = (d.cw / 100) * scale, h = (d.ch / 100) * scale;
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh position={[0, h / 2 - 0.04 * scale, 0]} scale={[w, h, 1]} castShadow customDepthMaterial={depth} customDistanceMaterial={dist}>
        <planeGeometry /><meshLambertMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={emissive} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- puffs (dust, smoke, sparkles)
let _puff: THREE.CanvasTexture | null = null;
export const puffTex = () => { if (_puff) return _puff; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); _puff = new THREE.CanvasTexture(c); return _puff; };
export type Emit = {f0: number; p: V3; n: number; color: string; life: number; speed: number; rise: number; size: number; alpha?: number; ring?: boolean; add?: boolean};
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const Puffs: React.FC<{f: number; list: Emit[]}> = ({f, list}) => {
  const tex = puffTex();
  return <>{list.flatMap((e, j) => { const t0 = (f - e.f0) / e.life; if (t0 < 0 || t0 >= 1) return [];
    return [...Array(e.n)].map((_, i) => { const r = rnd(j * 31 + i), a = e.ring ? (i / e.n) * Math.PI * 2 + r * 0.4 : r * Math.PI * 2, sp = e.speed * (0.6 + rnd(i * 7 + j) * 0.6), t = t0, o = 1 - Math.pow(1 - t, 3);
      const p: V3 = [e.p[0] + Math.cos(a) * sp * o, e.p[1] + e.rise * t * (0.7 + r * 0.6), e.p[2] + Math.sin(a) * sp * o * (e.ring ? 1 : 0.6)];
      const s = e.size * (0.45 + t * 1.1) * (0.7 + r * 0.6);
      return <sprite key={j + '-' + i} position={p} scale={[s, s, 1]}><spriteMaterial map={tex} color={e.color} transparent opacity={(e.alpha ?? 0.7) * Math.pow(1 - t, 1.6)} depthWrite={false} blending={e.add ? THREE.AdditiveBlending : THREE.NormalBlending} toneMapped={!e.add} /></sprite>; }); })}</>;
};
