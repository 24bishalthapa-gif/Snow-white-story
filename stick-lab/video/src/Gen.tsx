// "Day 2": the cast in the night yard. Bo carries in a generator and slams it down, Nell pulls the cord twice,
// the work light bursts on, everyone cheers, the engine coughs and dies. Mags: "It's out of fuel." Rook: "Told you."
// Fast cuts: whip pans with motion blur, snap zooms, impact shakes, inserts. Characters are live-drawn rigs.
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Factory, Fence, Ground, Sky, SkyDome, Model, Fire} from './Night';
import {Shot, shotAt, camAt, motionAt, Cam, Lens, V3, CamState} from './cine';
import {CAST, drawActor, Pose, P2, Rim, INK, shoulderPos} from './cast/draw';
import {track, walk, blinkAt, breathe, mouthLevel, merge, ease, EASE, clamp01, PK} from './cast/motion';
import MOUTH from './mouth_gen.json';

const PX = Number(process.env.REMOTION_PX ?? 4);
export const GEN_FRAMES = 432;
type L = {p: V3; color: string; k: number};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(...a);
const nrm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const yawTo = (cam: CamState, at: V3) => Math.atan2(cam.p[0] - at[0], cam.p[2] - at[2]);
const rightOf = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)];
// a world point seen through the camera, landed on a character's card: card coordinates in cm (x right, y up)
const onCard = (cam: CamState, at: V3, w: V3): P2 => {
  const yaw = yawTo(cam, at), n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], dir = nrm(sub(w, cam.p));
  const t = dot(sub(at, cam.p), n) / dot(dir, n), hit: V3 = [cam.p[0] + dir[0] * t, cam.p[1] + dir[1] * t, cam.p[2] + dir[2] * t], r = sub(hit, at);
  return [dot(r, rightOf(yaw)) * 100, r[1] * 100];
};
const cardToWorld = (cam: CamState, at: V3, q: P2, toward = 0.06): V3 => {
  const yaw = yawTo(cam, at), r = rightOf(yaw), n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  return [at[0] + (r[0] * q[0]) / 100 + n[0] * toward, at[1] + q[1] / 100, at[2] + (r[2] * q[0]) / 100 + n[2] * toward];
};
const handTo = (who: string, pose: Pose, side: -1 | 1, target: P2): P2 => { const s = shoulderPos(who, pose, side); return [target[0] - s[0], target[1] - s[1]]; };

// ---------------------------------------------------------------- a live-drawn character standing in the set
const Actor: React.FC<{who: string; at: V3; pose: Pose; cam: CamState; lights: L[]; flip?: boolean}> = ({who, at, pose, cam, lights, flip}) => {
  const d = CAST[who];
  const {cv, tex, depth, dist} = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = Math.round(d.cw * PX); cv.height = Math.round(d.ch * PX);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5});
    const dist = new THREE.MeshDistanceMaterial({map: tex, alphaTest: 0.5});
    return {cv, tex, depth, dist};
  }, [d]);
  const yaw = yawTo(cam, at), right = rightOf(yaw);
  let rim: Rim | undefined, best = 0;
  for (const l of lights) {
    const rel = sub(l.p, [at[0], at[1] + d.h / 160, at[2]]), k = l.k * Math.min(1, 2.4 / (len(rel) + 0.4));
    if (k > best) { best = k; rim = {dx: dot(rel, right), dy: rel[1], color: l.color, k: Math.min(0.95, k)}; }
  }
  drawActor(cv, who, pose, PX, rim, flip); tex.needsUpdate = true;
  const w = d.cw / 100, h = d.ch / 100;
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh position={[0, h / 2 - 0.04, 0]} scale={[w, h, 1]} castShadow customDepthMaterial={depth} customDistanceMaterial={dist}>
        <planeGeometry /><meshLambertMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the generator (built from primitives)
const GEN_W = 0.62;
const Generator: React.FC<{at: V3; run: number; f: number; squash: number; handle: V3 | null}> = ({at, run, f, squash, handle}) => {
  const vx = run * 0.004 * Math.sin(f * 2.9), vy = run * 0.003 * Math.abs(Math.sin(f * 3.7)), vz = run * 0.012 * Math.sin(f * 2.3);
  const Y = '#e8b52a', tube = (p: V3, l: number, axis: 'x' | 'y' | 'z', i: number) => (
    <mesh key={i} position={p} rotation={axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]} castShadow><cylinderGeometry args={[0.017, 0.017, l, 10]} /><meshStandardMaterial color={Y} roughness={0.45} metalness={0.35} /></mesh>);
  const hx = 0.31, hz = 0.21, H = 0.5;
  const frame = [
    ...[[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].map(([x, z], i) => tube([x, H / 2, z], H, 'y', i)),
    ...[0.02, H].flatMap((y, j) => [tube([0, y, -hz], hx * 2, 'x', 10 + j * 4), tube([0, y, hz], hx * 2, 'x', 11 + j * 4), tube([-hx, y, 0], hz * 2, 'z', 12 + j * 4), tube([hx, y, 0], hz * 2, 'z', 13 + j * 4)]),
  ];
  const starter: V3 = [hx + 0.02, 0.27, 0.06];
  const hd = handle ?? [at[0] + starter[0] + 0.03, at[1] + starter[1], at[2] + starter[2]];
  const local: V3 = [hd[0] - at[0] - vx, hd[1] - at[1] - vy, hd[2] - at[2]];
  const cord = sub(local, starter), cl = len(cord);
  return (
    <group position={[at[0] + vx, at[1] + vy, at[2]]} rotation={[0, 0, vz * 0.3]}>
      <group scale={[1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)]}>
        {frame}
        <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.36, 0.26, 0.3]} /><meshStandardMaterial color="#2a2c31" roughness={0.6} metalness={0.4} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <mesh key={'fin' + i} position={[-0.06 + i * 0.03, 0.36, 0]}><boxGeometry args={[0.012, 0.06, 0.22]} /><meshStandardMaterial color="#3a3d44" roughness={0.5} metalness={0.5} /></mesh>)}
        <mesh position={[0, 0.44, 0]} castShadow><boxGeometry args={[0.5, 0.11, 0.3]} /><meshStandardMaterial color="#2f6b4f" roughness={0.35} metalness={0.2} /></mesh>
        <mesh position={[0.12, 0.51, 0]}><cylinderGeometry args={[0.035, 0.035, 0.03, 16]} /><meshStandardMaterial color="#1a1a1a" roughness={0.4} /></mesh>
        <mesh position={[hx - 0.07, 0.27, 0.06]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.085, 0.085, 0.05, 24]} /><meshStandardMaterial color="#161618" roughness={0.5} metalness={0.3} /></mesh>
        <mesh position={[-hx + 0.05, 0.3, -0.05]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.06, 0.06, 0.16, 16]} /><meshStandardMaterial color="#9ea3ab" roughness={0.3} metalness={0.8} /></mesh>
        <mesh position={[0, 0.2, hz - 0.03]}><boxGeometry args={[0.22, 0.12, 0.02]} /><meshStandardMaterial color="#1d1f24" roughness={0.6} /></mesh>
        <mesh position={[-0.05, 0.19, hz - 0.012]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.026, 0.026, 0.012, 14]} /><meshStandardMaterial color="#e07a1f" roughness={0.5} /></mesh>
        <mesh position={[0.04, 0.2, hz - 0.012]}><boxGeometry args={[0.05, 0.035, 0.01]} /><meshStandardMaterial color="#c8ccd2" roughness={0.3} metalness={0.4} /></mesh>
        <mesh position={[0.085, 0.17, hz - 0.012]}><sphereGeometry args={[0.009, 8, 6]} /><meshBasicMaterial color={run > 0.5 ? '#5dff7a' : '#2a3a2e'} toneMapped={false} /></mesh>
      </group>
      {cl > 0.03 ? <mesh position={[starter[0] + cord[0] / 2, starter[1] + cord[1] / 2, starter[2] + cord[2] / 2]} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...cord).normalize())}><cylinderGeometry args={[0.005, 0.005, cl, 6]} /><meshStandardMaterial color="#d8d2c0" roughness={0.8} /></mesh> : null}
      <mesh position={local} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.014, 0.07, 4, 8]} /><meshStandardMaterial color="#111" roughness={0.5} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- dust and smoke puffs
const puffTex = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(c); return t; }; })();
type Emit = {f0: number; p: V3; n: number; color: string; life: number; speed: number; rise: number; size: number; alpha?: number; ring?: boolean};
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const Puffs: React.FC<{f: number; list: Emit[]}> = ({f, list}) => {
  const tex = puffTex();
  return <>{list.flatMap((e, j) => { const t0 = (f - e.f0) / e.life; if (t0 < 0 || t0 >= 1) return [];
    return [...Array(e.n)].map((_, i) => { const r = rnd(j * 31 + i), a = e.ring ? (i / e.n) * Math.PI * 2 + r * 0.4 : r * Math.PI * 2, sp = e.speed * (0.6 + rnd(i * 7 + j) * 0.6), t = t0, o = 1 - Math.pow(1 - t, 3);
      const p: V3 = [e.p[0] + Math.cos(a) * sp * o, e.p[1] + e.rise * t * (0.7 + r * 0.6) + (e.ring ? 0.05 : 0), e.p[2] + Math.sin(a) * sp * o * (e.ring ? 1 : 0.6)];
      const s = e.size * (0.45 + t * 1.1) * (0.7 + r * 0.6);
      return <sprite key={j + '-' + i} position={p} scale={[s, s, 1]}><spriteMaterial map={tex} color={e.color} transparent opacity={(e.alpha ?? 0.7) * Math.pow(1 - t, 1.6)} depthWrite={false} /></sprite>; }); })}</>;
};

// ---------------------------------------------------------------- places and the timeline
const FIRE: V3 = [-1.6, 0, -1.45], MAGS: V3 = [-2.3, 0, -1.0], ROOK: V3 = [-0.95, 0, -2.25], NELL: V3 = [0.72, 0, -1.3], PIM: V3 = [1.6, 0, -0.85];
const GEN: V3 = [0.1, 0, -1.12], BO_END: V3 = [0.1, 0, -1.68], LIGHT: V3 = [2.25, 0, -2.45];
const LIGHT_HEAD: V3 = [2.25, 1.8, -2.45];
const T = {walkEnd: 52, lift: 60, slam: 64, whip1: 78, crouch: 90, nell: 92, yank1: 124, pimZoom: 150, pim: 154, wind2: 182, yank2: 192, catch: 196, lamp: 207, wide: 216, cough: 282, dies: 304, mags: 324, whip2: 360, rook: 366, end: 396};
const boX = (f: number) => 3.2 - 3.1 * (1 - Math.pow(1 - clamp01(f / T.walkEnd), 1.7));
const boPhase = (f: number) => ((3.2 - boX(f)) / 0.48) * Math.PI;
export const BO_STEPS = (() => { const out: number[] = []; let prev = boPhase(0); for (let f = 1; f <= T.walkEnd; f++) { const ph = boPhase(f), k0 = Math.floor((prev - Math.PI / 2) / Math.PI), k1 = Math.floor((ph - Math.PI / 2) / Math.PI); if (k1 > k0) out.push(f); prev = ph; } return out; })();
const say = (id: keyof typeof MOUTH, at: number, f: number) => { const m = MOUTH[id] as number[], i = f - at; return i >= 0 && i < m.length ? m[i] : 0; };
const genY = (f: number) => {
  if (f < T.walkEnd) return 0.5 + Math.abs(Math.sin(boPhase(f))) * 0.03;
  if (f < T.lift) return 0.5 + 0.14 * EASE.back(clamp01((f - T.walkEnd) / (T.lift - T.walkEnd)));
  if (f < T.slam) return 0.64 * (1 - EASE.in(clamp01((f - T.lift) / (T.slam - T.lift))));
  const d = f - T.slam; return Math.abs(Math.sin(d * 0.55)) * 0.035 * Math.exp(-d / 4);
};
const run = (f: number) => (f < T.catch ? 0 : f < T.cough ? 1 : f < T.dies ? ([286, 294, 300].some((c) => f >= c && f < c + 4) ? 0.2 : 0.75) : 0);
const lightOn = (f: number) => (f < T.lamp ? 0 : f < T.lamp + 2 ? 1.6 : f < T.cough ? 1 : f < T.dies ? ([286, 294, 300].some((c) => f >= c && f < c + 4) ? 0.15 : 0.8 + Math.sin(f * 1.7) * 0.15) : 0);

const SHOTS: Shot[] = [
  {a: 0, b: T.walkEnd, hits: BO_STEPS.map((s) => ({f: s, a: 0.006})), keys: [{f: 0, p: [3.6, 0.9, 3.6], l: [3.1, 0.95, -1.6], fov: 40, focus: [3.6, 1, -1.6], blur: 1.5}, {f: T.walkEnd, p: [2.0, 0.95, 3.4], l: [0.4, 0.95, -1.5], fov: 40, focus: [0.4, 1, -1.6], blur: 1.5, ease: 'smooth'}]},
  {a: T.walkEnd, b: T.whip1, hits: [{f: T.slam, a: 0.05}], keys: [{f: T.walkEnd, p: [-0.75, 0.4, 1.3], l: [0.15, 0.8, -1.4], fov: 44, focus: [0.1, 0.5, -1.2], blur: 2.5}, {f: T.whip1, p: [-0.65, 0.4, 1.05], l: [0.15, 0.78, -1.4], fov: 44, focus: [0.1, 0.5, -1.2], blur: 2.5}]},
  {a: T.whip1, b: 118, hand: 0.006, keys: [{f: T.whip1, p: [0.8, 0.95, 1.7], l: [-1.9, 1.0, -1.3], fov: 34, focus: [0.7, 0.8, -1.25], blur: 3}, {f: T.whip1 + 6, p: [1.05, 0.95, 1.6], l: [0.55, 0.72, -1.2], fov: 34, focus: [0.7, 0.8, -1.25], blur: 3, ease: 'out'}, {f: 118, p: [1.0, 0.92, 1.4], l: [0.55, 0.72, -1.2], fov: 33, focus: [0.7, 0.8, -1.25], blur: 3}]},
  {a: 118, b: T.pimZoom, hits: [{f: T.yank1 + 2, a: 0.012}, {f: 130, a: 0.006}, {f: 137, a: 0.006}, {f: 144, a: 0.005}], keys: [{f: 118, p: [-1.1, 0.55, 1.4], l: [0.4, 0.34, -1.1], fov: 19, focus: [0.42, 0.3, -1.05], blur: 4}, {f: T.pimZoom, p: [-1.1, 0.55, 1.25], l: [0.4, 0.34, -1.1], fov: 18, focus: [0.42, 0.3, -1.05], blur: 4}]},
  {a: T.pimZoom, b: T.wind2, keys: [{f: T.pimZoom, p: [1.75, 0.82, 1.1], l: [1.6, 0.78, -0.85], fov: 52, focus: [1.6, 0.8, -0.85], blur: 3}, {f: T.pimZoom + 5, p: [1.72, 0.8, 1.0], l: [1.6, 0.8, -0.85], fov: 22, focus: [1.6, 0.8, -0.85], blur: 3, ease: 'out'}, {f: T.wind2, p: [1.7, 0.8, 0.95], l: [1.6, 0.8, -0.85], fov: 21, focus: [1.6, 0.8, -0.85], blur: 3}]},
  {a: T.wind2, b: 202, hits: [{f: T.yank2 + 1, a: 0.03}, {f: T.catch, a: 0.02}], hand: 0.008, keys: [{f: T.wind2, p: [-1.0, 0.32, 1.3], l: [0.5, 0.72, -1.2], fov: 36, focus: [0.6, 0.6, -1.2], blur: 2.5}, {f: T.yank2, p: [-0.85, 0.32, 1.1], l: [0.5, 0.72, -1.2], fov: 30, focus: [0.6, 0.6, -1.2], blur: 2.5, ease: 'in'}, {f: 202, p: [-0.82, 0.33, 1.05], l: [0.5, 0.74, -1.2], fov: 29, focus: [0.6, 0.6, -1.2], blur: 2.5}]},
  {a: 202, b: T.wide, hits: [{f: T.lamp, a: 0.012}], keys: [{f: 202, p: [1.35, 1.25, -1.0], l: [2.15, 1.72, -2.35], fov: 40, focus: LIGHT_HEAD, blur: 3}, {f: T.wide, p: [1.4, 1.22, -0.95], l: [2.15, 1.72, -2.35], fov: 38, focus: LIGHT_HEAD, blur: 3}]},
  {a: T.wide, b: T.cough, keys: [{f: T.wide, p: [0.4, 1.45, 4.0], l: [-0.25, 0.85, -1.4], fov: 40, focus: [0, 0.9, -1.3], blur: 1.2}, {f: T.cough, p: [0.25, 1.4, 3.55], l: [-0.25, 0.85, -1.4], fov: 40, focus: [0, 0.9, -1.3], blur: 1.2}]},
  {a: T.cough, b: T.dies + 2, hits: [{f: 286, a: 0.008}, {f: 294, a: 0.008}, {f: 300, a: 0.01}], keys: [{f: T.cough, p: [0.35, 0.36, 0.1], l: [0.08, 0.3, -1.12], fov: 40, focus: [0.1, 0.3, -1.1], blur: 3}, {f: T.dies + 2, p: [0.3, 0.36, -0.05], l: [0.08, 0.3, -1.12], fov: 38, focus: [0.1, 0.3, -1.1], blur: 3}]},
  {a: T.dies + 2, b: 320, keys: [{f: T.dies + 2, p: [0.6, 1.3, 3.0], l: [-0.4, 0.9, -1.4], fov: 46, focus: [0, 0.9, -1.3], blur: 1.2}, {f: 320, p: [0.55, 1.28, 2.85], l: [-0.4, 0.9, -1.4], fov: 46, focus: [0, 0.9, -1.3], blur: 1.2}]},
  {a: 320, b: T.whip2, keys: [{f: 320, p: [-1.55, 0.85, 0.75], l: [-2.3, 1.05, -1.0], fov: 34, focus: [-2.3, 1.1, -1.0], blur: 3.5}, {f: T.whip2, p: [-1.6, 0.86, 0.55], l: [-2.3, 1.05, -1.0], fov: 32, focus: [-2.3, 1.1, -1.0], blur: 3.5}]},
  {a: T.whip2, b: T.end, keys: [{f: T.whip2, p: [-1.4, 1.5, 0.45], l: [-3.9, 1.3, -1.0], fov: 32, focus: [-0.95, 1.55, -2.25], blur: 3.5}, {f: T.whip2 + 6, p: [-1.3, 1.52, 0.35], l: [-0.95, 1.55, -2.25], fov: 32, focus: [-0.95, 1.55, -2.25], blur: 3.5, ease: 'out'}, {f: T.end, p: [-1.32, 1.52, 0.15], l: [-0.95, 1.55, -2.25], fov: 30, focus: [-0.95, 1.55, -2.25], blur: 3.5}]},
  {a: T.end, b: GEN_FRAMES, keys: [{f: T.end, p: [0.8, 2.0, 4.2], l: [-0.5, 0.8, -1.4], fov: 40, focus: [0, 0.9, -1.3], blur: 1}, {f: GEN_FRAMES, p: [1.2, 2.6, 5.6], l: [-0.5, 0.8, -1.4], fov: 40, focus: [0, 0.9, -1.3], blur: 1}]},
];

// ---------------------------------------------------------------- performances
const boPose = (f: number, cam: CamState, boAt: V3, gy: number): Pose => {
  const walking = f < T.walkEnd, ph = boPhase(f);
  const base = track('bo', f, [
    [0, {expr: 'determined', turn: -0.5, lean: -3, look: [-0.6, 0]}],
    [T.walkEnd, {turn: -0.2, lean: -2}],
    [T.lift, {sq: 1.05, lean: -6, expr: 'determined', look: [0, 0.3]}, 'back'],
    [T.slam, {sq: 0.9, drop: 14, lean: 4, expr: 'angry'}, 'in'],
    [T.slam + 10, {sq: 1, drop: 0, lean: 0, expr: 'happy', turn: 0, look: [0.4, -0.2]}, 'back'],
    [T.wide - 1, {expr: 'neutral', look: [0.6, 0.1]}],
    [T.wide + 4, {expr: 'happy', look: [0.5, 0.3]}, 'back'],
    [T.dies, {expr: 'shock', look: [0, 0]}, 'snap'],
    [T.dies + 14, {expr: 'worried', look: [-0.3, -0.4], tilt: -4}],
  ]);
  const st = walking ? walk('bo', ph, 14, 8) : {};
  // hands: on the generator's sides while carrying, then down at the sides
  let hands: [P2, P2] | undefined;
  if (f < T.slam + 3) {
    const L: V3 = [boAt[0] - GEN_W / 2 - 0.02, gy + 0.32, boAt[2] + 0.42], R: V3 = [boAt[0] + GEN_W / 2 + 0.02, gy + 0.32, boAt[2] + 0.42];
    const p0 = merge(base, st);
    hands = [handTo('bo', p0, -1, onCard(cam, boAt, L)), handTo('bo', p0, 1, onCard(cam, boAt, R))];
  }
  return merge(base, st, hands ? {hands} : {}, {blink: blinkAt(f, 1, 83), sq: ((st as Pose).sq ?? base.sq ?? 1) * breathe(f, 1), sway: walking ? -Math.sin(ph) * 0.6 : 0});
};
const nellPose = (f: number, cam: CamState, handleW: V3): {pose: Pose; holding: boolean} => {
  const m = say('nell1', T.nell, f);
  const base = track('nell', f, [
    [0, {expr: 'neutral', hands: [[4, -44], [-4, -44]], look: [0.6, 0]}],
    [T.slam, {expr: 'neutral'}],
    [T.slam + 2, {expr: 'shock', y: 6, sq: 1.06}, 'snap'],
    [T.slam + 10, {expr: 'neutral', y: 0, sq: 1, look: [-0.6, -0.4]}, 'back'],
    [T.crouch - 8, {expr: 'determined'}],
    [T.crouch, {drop: 32, lean: -10, turn: -0.35, look: [-0.5, -0.5]}, 'back'],
    [T.nell, {turn: 0.15, look: [0.3, 0.1]}],
    [T.nell + 26, {turn: -0.3, look: [-0.5, -0.6], lean: -12, drop: 34}],
    [T.yank1 - 2, {lean: -15, drop: 37, sq: 0.96}, 'in'],
    [T.yank1 + 3, {lean: 10, drop: 24, sq: 1.06, expr: 'angry'}, 'snap'],
    [T.yank1 + 14, {lean: -6, drop: 32, sq: 1, expr: 'angry'}, 'back'],
    [T.wind2, {lean: -10, drop: 34}],
    [T.yank2 - 1, {lean: -18, drop: 40, sq: 0.92, expr: 'angry'}, 'in'],
    [T.yank2 + 3, {lean: 15, drop: 18, sq: 1.12, expr: 'determined'}, 'snap'],
    [T.yank2 + 12, {lean: 6, drop: 22, sq: 1, expr: 'shock'}, 'back'],
    [T.wide, {expr: 'happy', lean: 0, drop: 0, turn: 0, look: [0.4, 0.2], hands: [[4, -44], [-4, -44]]}, 'back'],
    [T.wide + 14, {hands: [[18, -30], [-18, -30]]}, 'back'],
    [T.wide + 18, {hands: [[14, -34], [-14, -34]]}, 'snap'],
    [T.wide + 22, {hands: [[18, -30], [-18, -30]]}, 'snap'],
    [T.wide + 30, {hands: [[4, -44], [-4, -44]]}, 'back'],
    [T.dies, {expr: 'shock', look: [-0.6, -0.5]}, 'snap'],
    [T.dies + 16, {expr: 'sad', look: [-0.5, -0.5]}],
  ]);
  // the left hand: on the starter handle while crouched, flung out on each yank
  const holding = f >= T.crouch - 4 && f < T.wide;
  let hands = base.hands as [P2, P2];
  if (holding) {
    const tgt = onCard(cam, NELL, handleW), sL = handTo('nell', base, -1, tgt);
    const y1 = f >= T.yank1 && f < T.yank1 + 16 ? ease('snap', f, T.yank1, T.yank1 + 3) * (1 - ease('smooth', f, T.yank1 + 6, T.yank1 + 16)) : 0;
    const y2 = f >= T.yank2 ? ease('snap', f, T.yank2, T.yank2 + 3) * (1 - ease('smooth', f, T.yank2 + 14, T.wide - 2)) : 0;
    const out: P2 = [sL[0] + y1 * 40 + y2 * 52, sL[1] + y1 * 34 + y2 * 58];
    const reach = ease('back', f, T.crouch - 4, T.crouch);
    hands = [[base.hands![0][0] + (out[0] - base.hands![0][0]) * reach, base.hands![0][1] + (out[1] - base.hands![0][1]) * reach], [16, -40]];
  }
  return {pose: merge(base, {hands, mouth: mouthLevel(m), tilt: (base.tilt ?? 0) + m * 3, blink: blinkAt(f, 2, 91), sq: (base.sq ?? 1) * breathe(f, 2)}), holding};
};
const pimPose = (f: number): Pose => {
  const m = say('pim1', T.pim, f);
  const base = track('pim', f, [
    [0, {expr: 'neutral', hands: [[8, -26], [-8, -26]], look: [0.5, 0]}],
    [T.walkEnd - 20, {look: [1, 0.1], turn: 0.4, expr: 'shock'}],
    [T.slam - 1, {y: 0, sq: 1}],
    [T.slam + 4, {y: 18, sq: 1.15, expr: 'shock', hands: [[-12, 16], [12, 16]]}, 'snap'],
    [T.slam + 10, {y: 0, sq: 0.86}, 'in'],
    [T.slam + 18, {sq: 1, expr: 'worried', hands: [[10, -18], [-10, -18]], turn: -0.3, look: [-0.6, -0.2]}, 'back'],
    [T.pim - 4, {expr: 'worried', hands: [[14, -10], [-14, -10]], look: [-0.7, -0.4]}],
    [T.pim + 10, {look: [0.2, 0.1], turn: 0}],
    [T.wind2, {expr: 'worried', look: [-0.7, -0.4], turn: -0.3}],
    [T.catch + 2, {expr: 'shock'}, 'snap'],
    [T.wide + 2, {expr: 'happy', drop: 0, sq: 1}],
    [T.wide + 6, {drop: 6, sq: 0.86, hands: [[-6, -10], [6, -10]]}, 'out'],
    [T.wide + 16, {drop: 0, y: 30, sq: 1.14, hands: [[-14, 30], [14, 30]], turn: 0}, 'snap'],
    [T.wide + 24, {y: 0, sq: 1.08}, 'in'],
    [T.wide + 28, {sq: 0.84, drop: 4}, 'snap'],
    [T.wide + 34, {y: 16, sq: 1.08, drop: 0}, 'out'],
    [T.wide + 40, {y: 0, sq: 0.9}, 'in'],
    [T.wide + 48, {sq: 1, hands: [[-10, 20], [10, 20]]}, 'back'],
    [T.dies, {expr: 'shock', hands: [[-14, 12], [14, 12]]}, 'snap'],
    [T.dies + 16, {expr: 'sad', hands: [[8, -26], [-8, -26]], look: [-0.4, -0.5]}],
  ]);
  const cheer = f > T.wide + 2 && f < T.dies ? 3 * clamp01(Math.sin((f - T.wide) * 0.35) + 0.5) : 0;
  return merge(base, {mouth: m > 0 ? mouthLevel(m) : f > T.wide + 8 && f < T.wide + 46 ? Math.min(3, cheer) : 0, blink: blinkAt(f, 3, 77), sway: (base.y ?? 0) > 2 ? -0.6 : 0.3 * Math.sin(f * 0.2), sq: (base.sq ?? 1) * breathe(f, 3)});
};
const magsPose = (f: number): Pose => {
  const m = say('mags1', T.mags, f);
  const base = track('mags', f, [
    [0, {expr: 'neutral', turn: 0.3, look: [0.6, -0.1], hands: [[16, -30], [4, -48]]}],
    [T.slam + 2, {expr: 'neutral', look: [0.7, -0.3]}],
    [T.wide + 6, {expr: 'neutral', look: [0.9, 0.3], turn: 0.5}],
    [T.dies + 2, {expr: 'smug', look: [0.8, -0.2]}],
    [T.mags - 6, {turn: 0.1, look: [0.3, 0], tilt: 3}],
    [T.mags + 40, {look: [0.9, -0.3], turn: 0.5, tilt: 0}],
  ]);
  return merge(base, {mouth: mouthLevel(m), tilt: (base.tilt ?? 0) + m * 2, blink: f > T.slam && f < T.slam + 3 ? 1 : blinkAt(f, 4, 101), sq: (base.sq ?? 1) * breathe(f, 4)});
};
const rookPose = (f: number): Pose => {
  const m = say('rook1', T.rook, f);
  const base = track('rook', f, [
    [0, {expr: 'neutral', hands: [[30, -42], [-16, 8]], turn: 0.2, look: [0.5, -0.2], lean: -2}],
    [T.wide + 10, {expr: 'smug', look: [0.8, 0]}],
    [T.dies + 4, {expr: 'smug', look: [0.6, -0.2]}],
    [T.rook - 6, {turn: 0, look: [0.1, 0], tilt: -4, lean: -4}],
    [T.rook + 30, {tilt: -2, look: [0.6, -0.2], turn: 0.3}],
  ]);
  return merge(base, {mouth: mouthLevel(m), tilt: (base.tilt ?? 0) + m * 2, blink: f > T.slam && f < T.slam + 3 ? 1 : blinkAt(f, 5, 89), sq: (base.sq ?? 1) * breathe(f, 5)});
};

// ---------------------------------------------------------------- the scene
// a work light on a tripod: legs, a pole, a yellow housing with a glass face aimed at the group
const WorkLight: React.FC<{on: number}> = ({on}) => {
  const yaw = Math.atan2(0.2 - LIGHT[0], -1.0 - LIGHT[2]), Y = '#e8b52a';
  const leg = (a: number, i: number) => { const r = 0.42, top: V3 = [0, 1.0, 0], foot: V3 = [Math.cos(a) * r, 0, Math.sin(a) * r], m: V3 = [(top[0] + foot[0]) / 2, 0.5, (top[2] + foot[2]) / 2], dir = new THREE.Vector3(top[0] - foot[0], 1.0, top[2] - foot[2]);
    return <mesh key={i} position={m} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())} castShadow><cylinderGeometry args={[0.014, 0.014, dir.length(), 8]} /><meshStandardMaterial color="#2a2c30" metalness={0.6} roughness={0.4} /></mesh>; };
  return (
    <group position={LIGHT}>
      {[0.3, 2.4, 4.5].map(leg)}
      <mesh position={[0, 1.35, 0]} castShadow><cylinderGeometry args={[0.018, 0.018, 0.75, 8]} /><meshStandardMaterial color="#2a2c30" metalness={0.6} roughness={0.4} /></mesh>
      <group position={[0, LIGHT_HEAD[1] - LIGHT[1], 0]} rotation={[0, yaw, 0]}>
        <group rotation={[-0.28, 0, 0]}>
          <mesh castShadow><boxGeometry args={[0.36, 0.27, 0.12]} /><meshStandardMaterial color={Y} roughness={0.45} metalness={0.3} /></mesh>
          <mesh position={[0, 0, 0.062]}><planeGeometry args={[0.3, 0.21]} /><meshBasicMaterial color={on > 0.05 ? new THREE.Color('#fff4dc').multiplyScalar(1 + on * 2) : '#2a2d33'} toneMapped={on < 0.05} /></mesh>
          {[-0.06, 0, 0.06].map((x) => <mesh key={x} position={[x, 0, -0.07]}><boxGeometry args={[0.012, 0.22, 0.03]} /><meshStandardMaterial color="#1d1f24" /></mesh>)}
          <mesh position={[0, -0.16, 0]}><boxGeometry args={[0.04, 0.06, 0.04]} /><meshStandardMaterial color="#2a2c30" /></mesh>
        </group>
      </group>
    </group>
  );
};
export const Gen: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  const sh = shotAt(SHOTS, f), cam = camAt(sh, f), mo = motionAt(sh, f, width / height);
  const on = lightOn(f), rn = run(f), gy = genY(f);
  const boAt: V3 = f < T.walkEnd ? [boX(f), 0, BO_END[2]] : BO_END;
  const genAt: V3 = f < T.slam ? [boAt[0], gy, boAt[2] + 0.44] : [GEN[0], gy, GEN[2]];
  const squash = f < T.slam ? 1 : 1 - 0.14 * Math.exp(-(f - T.slam) / 3) * Math.cos((f - T.slam) * 0.9);
  const handleRest: V3 = [genAt[0] + 0.36, genAt[1] + 0.27, genAt[2] + 0.06];
  const nell = nellPose(f, cam, handleRest);
  const nellHand = nell.holding ? cardToWorld(cam, NELL, (() => { const s = shoulderPos('nell', nell.pose, -1), h = (nell.pose.hands as [P2, P2])[0]; return [s[0] + h[0], s[1] + h[1]] as P2; })(), 0.08) : null;
  const lights: L[] = [{p: [FIRE[0], 1.2, FIRE[2]], color: '#ffae6a', k: 0.8}, ...(on > 0.05 ? [{p: LIGHT_HEAD, color: '#fff1d6', k: 1.1 * on}] : [])];
  // puffs
  const em: Emit[] = [
    ...BO_STEPS.map((s, i) => ({f0: s, p: [boX(s) + (i % 2 ? 0.12 : -0.12), 0.03, BO_END[2] + 0.05] as V3, n: 4, color: '#8d8679', life: 20, speed: 0.25, rise: 0.12, size: 0.16})),
    {f0: T.slam, p: [GEN[0], 0.04, GEN[2]], n: 16, color: '#9a9284', life: 30, speed: 0.95, rise: 0.15, size: 0.32, ring: true},
    {f0: T.slam, p: [GEN[0], 0.1, GEN[2]], n: 6, color: '#a49c8e', life: 26, speed: 0.3, rise: 0.5, size: 0.3},
    ...[T.yank1 + 4, 130, 137, 144].map((s, i) => ({f0: s, p: [GEN[0] - 0.4, 0.32, GEN[2] - 0.05] as V3, n: 3, color: '#4a4a50', life: 28, speed: 0.12, rise: 0.55, size: 0.16 - i * 0.02, alpha: 0.8})),
    {f0: T.catch, p: [GEN[0] - 0.42, 0.32, GEN[2] - 0.05], n: 9, color: '#3c3c42', life: 36, speed: 0.35, rise: 0.9, size: 0.3, alpha: 0.85},
    ...[...Array(17)].map((_, i) => ({f0: T.catch + 6 + i * 5, p: [GEN[0] - 0.42, 0.32, GEN[2] - 0.05] as V3, n: 2, color: '#55555c', life: 30, speed: 0.08, rise: 0.6, size: 0.12, alpha: 0.5})),
    ...[286, 294, 300].map((s) => ({f0: s, p: [GEN[0] - 0.42, 0.32, GEN[2] - 0.05] as V3, n: 5, color: '#2a2a2e', life: 32, speed: 0.2, rise: 0.7, size: 0.22, alpha: 0.9})),
    {f0: T.wide + 24, p: [PIM[0], 0.03, PIM[2]], n: 5, color: '#8d8679', life: 18, speed: 0.22, rise: 0.08, size: 0.12},
  ];
  const day = f < 8 ? 0 : spring({frame: f - 8, fps: 30, config: {damping: 11, stiffness: 170}}) * (1 - clamp01((f - 44) / 6));
  const fade = 1 - clamp01((f - (GEN_FRAMES - 14)) / 14);
  return (
    <AbsoluteFill style={{background: '#06070d'}}>
      <AbsoluteFill style={{opacity: fade}}>
        <ThreeCanvas width={width} height={height} shadows gl={{toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.25}}>
          <Cam c={cam} /><Sky /><SkyDome />
          <fogExp2 attach="fog" args={['#161c34', 0.05]} />
          <ambientLight color="#3d4a7a" intensity={0.32} />
          <directionalLight position={[-6, 10, 5]} color="#8a9de0" intensity={0.42} />
          <Ground /><Factory f={0} off /><Fence />
          <Model id="street_lamp_01" at={[3.2, 0, -3.0]} />
          <Model id="barrel_stove" at={FIRE} />
          <Fire f={f} at={FIRE} cam={[cam.p[0] - FIRE[0], cam.p[1], cam.p[2] - FIRE[2]]} k={0.9} />
          <Model id="concrete_road_barrier" at={[-3.8, 0, -3.0]} rotY={0.4} />
          <Model id="old_military_crate" at={[-2.9, 0, -0.3]} rotY={0.5} />
          <Model id="utility_box_01" at={[4.4, 0, -4.3]} rotY={-0.3} />
          <Model id="metal_trash_can" at={[2.9, 0, -1.2]} />
          {/* the work light on its stand, and the cable to the generator */}
          <WorkLight on={on} />
          <spotLight position={LIGHT_HEAD} target-position={[0.2, 0.6, -1.0]} color="#ffe6c4" intensity={150 * on} angle={0.8} penumbra={0.55} distance={10} decay={1.5} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0005} />
          <pointLight position={[LIGHT_HEAD[0] - 0.3, LIGHT_HEAD[1], LIGHT_HEAD[2] + 0.4]} color="#ffe6c4" intensity={2.5 * on} distance={5} />
          {f >= T.slam ? <mesh position={[(GEN[0] + LIGHT[0]) / 2 + 0.1, 0.012, (GEN[2] + LIGHT[2]) / 2 + 0.25]} rotation={[0, Math.atan2(LIGHT[0] - GEN[0], LIGHT[2] - GEN[2]), Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, 2.6, 6]} /><meshStandardMaterial color="#111" roughness={0.6} /></mesh> : null}
          <Generator at={genAt} run={rn} f={f} squash={squash} handle={nellHand} />
          <Puffs f={f} list={em} />
          <Actor who="mags" at={MAGS} pose={magsPose(f)} cam={cam} lights={lights} />
          <Actor who="rook" at={ROOK} pose={rookPose(f)} cam={cam} lights={lights} />
          <Actor who="bo" at={boAt} pose={boPose(f, cam, boAt, gy)} cam={cam} lights={lights} />
          <Actor who="nell" at={NELL} pose={nell.pose} cam={cam} lights={lights} />
          <Actor who="pim" at={PIM} pose={pimPose(f)} cam={cam} lights={lights} />
          <Lens focus={cam.focus} blur={cam.blur} motion={mo} bloom={0.9 + on * 0.4} />
        </ThreeCanvas>
      </AbsoluteFill>
      {day > 0.01 ? <div style={{position: 'absolute', top: 56, width, textAlign: 'center', fontFamily: 'Anton', fontSize: 170 * day, color: '#fff', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill', letterSpacing: 4}}>DAY 2</div> : null}
      <Audio src={staticFile('gen_mix.wav')} />
    </AbsoluteFill>
  );
};
