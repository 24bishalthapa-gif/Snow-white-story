// "What if you were as small as an ant?" (intro, ~16 s). One world at true scale: a sunny lawn with an apple, a
// dandelion and a rubber duck. Pim shrinks to 2.3 mm and the camera dives after him into a forest of grass blades,
// meets a dew drop that grabs his arm, and an ant four times his size. Then the camera rockets back up.
import React, {useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {useModel, useHdr, useTex} from './assets';
import {part, Model} from './Night';
import {Lens} from './cine';
import {INK, Pose, P2} from './cast/draw';
import {track, walk, blinkAt, breathe, mouthLevel, merge, ease, EASE, clamp01} from './cast/motion';
import {V3, CamS, FShot, fshotAt, FCam, fmotion, dive, shake, Actor, Light, onCard, handTo, Puffs, Emit, rnd, sub, add, mul, nrm, len, mix3, dot} from './stage';
import MOUTH from './mouth_ant.json';

export const TINY_FRAMES = 495;
const PX = Number(process.env.REMOTION_PX ?? 7);
const S = 0.0023; // Pim's scale once small: 108 cm becomes 2.5 mm
const SUN = nrm([-0.55, 0.62, -0.6]);
const T = {n1: 6, n2: 34, shrink: 90, pop: 100, macro: 124, n3: 130, tilt: 156, drop: 210, n4: 222, at1: 238, poke: 246, pull: 260, snap: 276, land: 289, rumble: 300, n5: 306, antIn: 312, zoom: 352, n6: 356, stop: 382, two: 392, tap: 396, hi: 406, out: 436, title: 452};
// places (metres): Pim lands at the origin
const P0: V3 = [0, 0, 0], P1: V3 = [0.0037, 0, -0.0026], P2: V3 = [0.0011, 0, -0.0010];
const DROP: V3 = [0.0066, 0, -0.0031], DR = 0.0021;
const A0: V3 = [-0.011, 0, -0.026], A1: V3 = [-0.0012, 0, -0.0078];
const say = (id: keyof typeof MOUTH, at: number, f: number) => { const m = MOUTH[id] as number[], i = f - at; return i >= 0 && i < m.length ? m[i] : 0; };

// ---------------------------------------------------------------- Pim
const pimScale = (f: number) => (f < T.shrink + 2 ? 1 : Math.exp(Math.log(S) * EASE.smooth(clamp01((f - T.shrink - 2) / 8))));
const pimAt = (f: number): V3 => {
  if (f < T.drop) return P0;
  if (f < T.at1) return mix3(P0, P1, EASE.smooth(clamp01((f - T.drop) / (T.at1 - T.drop))));
  if (f < T.snap) return P1;
  const t = clamp01((f - T.snap) / (T.land - T.snap)), p = mix3(P1, P2, EASE.out(t));
  return [p[0], Math.sin(Math.PI * t) * 0.0016, p[2]];
};
const pimPose = (f: number, cam: CamS, at: V3, sc: number, drop: {c: V3; sx: number}): Pose => {
  const base = track('pim', f, [
    [0, {expr: 'happy', hands: [[8, -26], [-8, -26]], look: [0, 0]}],
    [T.n1, {hands: [[8, -26], [10, 32]], tilt: 4}, 'back'],
    [T.n1 + 6, {hands: [[8, -26], [16, 30]]}, 'smooth'],
    [T.n1 + 12, {hands: [[8, -26], [6, 32]]}, 'smooth'],
    [T.n1 + 18, {hands: [[8, -26], [16, 30]]}, 'smooth'],
    [T.n2 - 2, {hands: [[8, -26], [-8, -26]], tilt: 0, expr: 'neutral'}, 'back'],
    [T.n2 + 30, {expr: 'shock', look: [0, -0.8], tilt: -6, hands: [[-6, -12], [6, -12]]}, 'back'],
    [T.shrink, {sq: 1, expr: 'shock'}],
    [T.shrink + 3, {sq: 0.82, drop: 6}, 'snap'],
    [T.pop, {sq: 1.12, drop: 0, look: [0, 0.2]}, 'snap'],
    [T.pop + 8, {sq: 1, expr: 'shock'}, 'back'],
    [T.macro + 6, {turn: -0.5, look: [-0.8, 0.1], expr: 'worried'}],
    [T.macro + 18, {turn: 0.5, look: [0.8, 0.1]}],
    [T.tilt - 4, {turn: 0, look: [0, 0.2]}],
    [T.tilt + 8, {look: [0, 1], tilt: 6, expr: 'shock', mouth: 4, hands: [[-10, 14], [10, 14]]}, 'back'],
    [T.drop - 4, {look: [0.8, 0], tilt: 0, expr: 'happy', mouth: 0, hands: [[8, -26], [-8, -26]], turn: 0.6}],
    [T.at1, {expr: 'happy', look: [0.9, -0.1]}],
    [T.poke - 4, {lean: 4}],
    [T.poke + 4, {expr: 'shock'}, 'snap'],
    [T.pull, {lean: -6, expr: 'worried'}],
    [T.snap - 2, {lean: -16, drop: 10, sq: 0.94, expr: 'angry'}, 'in'],
    [T.snap + 2, {lean: -30, drop: 0, sq: 1.1, expr: 'shock', hands: [[-14, 22], [10, 28]], turn: 0.3}, 'snap'],
    [T.land, {lean: -4, drop: 26, sq: 0.82, feet: [[-14, 10], [14, 10]], hands: [[-22, -12], [22, -12]]}, 'in'],
    [T.land + 8, {sq: 1, drop: 22, expr: 'worried'}, 'back'],
    [T.rumble + 4, {drop: 22, look: [-0.7, 0.2], turn: -0.4}],
    [T.antIn - 2, {drop: 0, feet: [[-8, 0], [8, 0]], hands: [[8, -26], [-8, -26]], lean: 0, expr: 'worried'}, 'back'],
    [T.antIn + 20, {look: [-0.9, 0.3], turn: -0.6, expr: 'shock'}],
    [T.zoom, {look: [-0.9, 0.5], hands: [[12, -16], [-12, -16]]}],
    [T.two, {expr: 'shock', look: [-1, 0.6], turn: -0.6}],
    [T.tap, {sq: 0.9, drop: 6}, 'snap'],
    [T.tap + 4, {sq: 1, drop: 0}, 'back'],
    [T.hi - 2, {expr: 'worried', hands: [[-14, 30], [-8, -26]], tilt: 5}, 'back'],
    [T.hi + 8, {hands: [[-22, 26], [-8, -26]]}, 'smooth'],
    [T.hi + 14, {hands: [[-12, 30], [-8, -26]]}, 'smooth'],
    [T.hi + 22, {hands: [[-20, 26], [-8, -26]]}, 'smooth'],
  ]);
  const walking = f >= T.drop && f < T.at1;
  let hands = base.hands;
  // the right hand goes into the drop and stays stuck while he pulls
  if (f >= T.poke - 4 && f < T.snap + 1) {
    const inside: V3 = [drop.c[0] - DR * drop.sx * 0.72, DR * 0.55, drop.c[2] + 0.0002];
    const tgt = onCard(cam, at, inside, sc), h = handTo('pim', base, 1, tgt), k = ease('back', f, T.poke - 4, T.poke + 2);
    hands = [base.hands![0], [base.hands![1][0] + (h[0] - base.hands![1][0]) * k, base.hands![1][1] + (h[1] - base.hands![1][1]) * k]];
  }
  const m = say('pim2', T.hi, f);
  return merge(base, walking ? walk('pim', (f - T.drop) * 0.55, 9, 6) : {}, {hands, mouth: m > 0 ? mouthLevel(m) : base.mouth, blink: blinkAt(f, 3, 71), sq: (base.sq ?? 1) * breathe(f, 3),
    sway: f > T.snap && f < T.land ? -0.8 : walking ? Math.sin((f - T.drop) * 0.55) * 0.4 : 0});
};

// ---------------------------------------------------------------- the ant (built in millimetres)
const antAt = (f: number) => {
  const t = clamp01((f - T.antIn) / (T.stop - T.antIn)), e = 1 - Math.pow(1 - t, 1.6);
  const pos = mix3(A0, A1, e), walking = f > T.antIn && f < T.stop, distMM = len(sub(pos, A0)) * 1000;
  const toPim = sub(P2, A1), yaw = f < T.stop ? Math.atan2(A1[0] - A0[0], A1[2] - A0[2]) : Math.atan2(A1[0] - A0[0], A1[2] - A0[2]) + (Math.atan2(toPim[0], toPim[2]) - Math.atan2(A1[0] - A0[0], A1[2] - A0[2])) * EASE.smooth(clamp01((f - T.stop) / 10));
  const lift = ease('back', f, T.stop, T.stop + 10) * 0.42 - ease('smooth', f, T.two, T.tap) * 0.22;
  return {pos, walking, distMM, yaw, lift};
};
const rotX = (p: V3, pv: V3, a: number): V3 => { const y = p[1] - pv[1], z = p[2] - pv[2], c = Math.cos(a), s = Math.sin(a); return [p[0], pv[1] + y * c - z * s, pv[2] + y * s + z * c]; };
const Seg: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material}> = ({a, b, r, mat}) => {
  const d = sub(b, a), l = len(d); if (l < 1e-6) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  return <group position={mix3(a, b, 0.5)} quaternion={q}><mesh material={mat} castShadow><cylinderGeometry args={[r * 0.8, r, l, 10]} /></mesh><mesh material={mat} position={[0, l / 2, 0]}><sphereGeometry args={[r * 0.85, 10, 8]} /></mesh></group>;
};
const ik = (h: V3, ft: V3, L1: number, L2: number): V3 => {
  const d = sub(ft, h), dl = Math.min(len(d), L1 + L2 - 1e-3), u = nrm(d), a = (L1 * L1 - L2 * L2 + dl * dl) / (2 * dl), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const up: V3 = [0, 1, 0], perp = nrm(sub(up, mul(u, dot(up, u)))), out = nrm([u[0], 0, u[2]]);
  const bend = nrm(add(mul(perp, 0.85), mul(out, 0.5)));
  return add(add(h, mul(u, a)), mul(bend, hh));
};
const Ant: React.FC<{f: number}> = ({f}) => {
  const st = antAt(f);
  if (f < T.rumble) return null;
  const mats = useMemo(() => ({
    body: new THREE.MeshPhysicalMaterial({color: '#1c0d09', roughness: 0.34, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#7a3a20')}),
    leg: new THREE.MeshPhysicalMaterial({color: '#3a1a10', roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2}),
    eye: new THREE.MeshPhysicalMaterial({color: '#050505', roughness: 0.08, clearcoat: 1}),
  }), []);
  const pv: V3 = [0, 1.3, -0.7], a = -st.lift; // the front half rears up about the waist
  const R = (p: V3) => rotX(p, pv, a);
  const S_ = 2.6, gaitPh = st.distMM / (2 * S_) + (st.walking ? 0 : 0);
  const hips: V3[] = [], feet: V3[] = [];
  const HZ = [0.75, 0.05, -0.62], FX = [3.0, 3.6, 3.3], FZ = [2.9, 0.3, -2.7];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), grp = (row + (side > 0 ? 1 : 0)) % 2;
    const u = (((gaitPh + grp * 0.5) % 1) + 1) % 1;
    let dz = 0, lift = 0;
    if (st.walking || f < T.stop + 2) { if (u < 0.5) dz = S_ / 2 - S_ * (u / 0.5); else { const w = (u - 0.5) / 0.5; dz = -S_ / 2 + S_ * w; lift = Math.sin(Math.PI * w) * 0.9; } }
    const front = row === 0 && st.lift > 0.05 ? st.lift * 2.2 : 0; // front legs lift and reach while rearing
    hips.push(R([side * 0.5, 1.35, HZ[row]]));
    feet.push([side * FX[row], lift + front, FZ[row] + dz + front * 0.6]);
  }
  const head = R([0, 2.25, 2.05]);
  const tapK = f >= T.tap && f < T.tap + 14 ? Math.sin(((f - T.tap) / 14) * Math.PI * 2) : 0;
  const ants = [-1, 1].map((s) => {
    const base = add(head, [s * 0.38, 0.55, 0.75]);
    const wave = Math.sin(f * 0.35 + s * 1.3) * 0.35 + (st.walking ? Math.sin(f * 0.9 + s) * 0.2 : 0);
    const elbow = add(base, [s * 0.9, 1.75 - st.lift * 0.6, 0.6 + st.lift * 0.8]);
    const tip = add(elbow, [s * (0.5 + wave * 0.3), -0.9 + wave * 0.5 - tapK * 1.1 - st.lift * 0.4, 2.3 + tapK * 0.6]);
    return {base, elbow, tip};
  });
  const bob = st.walking ? Math.abs(Math.sin(gaitPh * Math.PI * 2)) * 0.06 : 0;
  return (
    <group position={st.pos} rotation={[0, st.yaw, 0]} scale={0.0013}>
      <group position={[0, bob, 0]}>
        <mesh material={mats.body} position={[0, 1.65, -3.3]} rotation={[0.25, 0, 0]} scale={[1.45, 1.25, 2.0]} castShadow><sphereGeometry args={[1, 32, 24]} /></mesh>
        <mesh material={mats.body} position={[0, 1.45, -1.25]} scale={[0.38, 0.5, 0.36]} castShadow><sphereGeometry args={[1, 16, 12]} /></mesh>
        <group position={pv} rotation={[a, 0, 0]}>
          <group position={[-pv[0], -pv[1], -pv[2]]}>
            <mesh material={mats.body} position={[0, 1.75, 0.15]} rotation={[-0.22, 0, 0]} scale={[0.62, 0.62, 1.45]} castShadow><sphereGeometry args={[1, 24, 18]} /></mesh>
            <mesh material={mats.body} position={[0, 1.55, 1.25]} scale={[0.3, 0.3, 0.3]}><sphereGeometry args={[1, 12, 10]} /></mesh>
            <mesh material={mats.body} position={[0, 2.25, 2.05]} rotation={[-0.35, 0, 0]} scale={[1.25, 0.95, 1.1]} castShadow><sphereGeometry args={[1, 28, 22]} /></mesh>
            {[-1, 1].map((s) => <mesh key={'c' + s} material={mats.body} position={[s * 0.55, 2.7, 1.75]} scale={[0.62, 0.55, 0.7]}><sphereGeometry args={[1, 16, 12]} /></mesh>)}
            {[-1, 1].map((s) => <mesh key={'e' + s} material={mats.eye} position={[s * 0.88, 2.42, 2.25]} scale={[0.22, 0.3, 0.3]}><sphereGeometry args={[1, 14, 10]} /></mesh>)}
            {[-1, 1].map((s) => <mesh key={'m' + s} material={mats.leg} position={[s * 0.42, 1.75, 3.05]} rotation={[0.25, -s * (0.55 + (f >= T.two ? Math.sin(f * 0.6) * 0.18 : 0)), 0]} scale={[0.24, 0.16, 0.85]}><coneGeometry args={[1, 1.6, 10]} /></mesh>)}
          </group>
        </group>
        {hips.map((h, i) => { const k = ik(h, feet[i], 2.4, 3.0), tar = mix3(k, feet[i], 0.72); return <group key={'l' + i}><Seg a={h} b={k} r={0.24} mat={mats.leg} /><Seg a={k} b={tar} r={0.15} mat={mats.leg} /><Seg a={tar} b={feet[i]} r={0.08} mat={mats.leg} /></group>; })}
        {ants.map((x, i) => <group key={'a' + i}><Seg a={x.base} b={x.elbow} r={0.09} mat={mats.leg} /><Seg a={x.elbow} b={x.tip} r={0.08} mat={mats.leg} /></group>)}
      </group>
    </group>
  );
};
const antHead = (f: number): V3 => { const s = antAt(f), y = s.yaw, hz = 2.05 + s.lift * 1.4, hy = 2.25 + s.lift * 1.6; return [s.pos[0] + Math.sin(y) * hz * 0.0013, hy * 0.0013, s.pos[2] + Math.cos(y) * hz * 0.0013]; };

// ---------------------------------------------------------------- the dew drop
const dropState = (f: number) => {
  let sx = 1, sy = 0.8, shift = 0;
  if (f >= T.poke && f < T.pull) { const k = Math.sin((f - T.poke) * 0.9) * Math.exp(-(f - T.poke) / 6); sx += k * 0.06; sy -= k * 0.05; }
  if (f >= T.pull && f < T.snap) { const t = EASE.in(clamp01((f - T.pull) / (T.snap - T.pull))); sx += t * 0.55; sy -= t * 0.2; shift = -t * DR * 0.5; }
  if (f >= T.snap) { const d = f - T.snap, k = Math.cos(d * 0.75) * Math.exp(-d / 7); sx += k * 0.4; sy -= k * 0.18; shift = -k * DR * 0.3; }
  return {c: [DROP[0] + shift, DR * sy, DROP[2]] as V3, sx, sy};
};
const Drop: React.FC<{f: number}> = ({f}) => {
  const d = dropState(f);
  return (
    <mesh position={d.c} scale={[DR * d.sx, DR * d.sy, DR * (1 / Math.sqrt(d.sx))]}>
      <sphereGeometry args={[1, 64, 48]} />
      <meshPhysicalMaterial color="#ffffff" transmission={1} thickness={DR * 1.6} ior={1.33} roughness={0.02} attenuationColor="#d4efff" attenuationDistance={0.02} specularIntensity={1} envMapIntensity={1.4} clearcoat={1} clearcoatRoughness={0.02} />
    </mesh>
  );
};

// ---------------------------------------------------------------- grass: a forest of blades around the landing spot
export const keepClear = (x: number, z: number) => {
  if (Math.hypot(x, z) < 0.011) return false;
  if (Math.hypot(x - DROP[0], z - DROP[2]) < 0.006) return false;
  const ax = A1[0] - A0[0], az = A1[2] - A0[2], t = Math.max(0, Math.min(1, ((x - A0[0]) * ax + (z - A0[2]) * az) / (ax * ax + az * az)));
  if (Math.hypot(x - (A0[0] + ax * t), z - (A0[2] + az * t)) < 0.0075) return false;
  if (z > 0.004 && Math.abs(x) < 0.02 && z < 0.06) return false; // the camera's side
  return true;
};
export const Blades: React.FC<{f: number; amp: number}> = ({f, amp}) => {
  const {geo, mat} = useMemo(() => {
    const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
    const cA = new THREE.Color('#1f4716'), cB = new THREE.Color('#9cc742'), cD = new THREE.Color('#c9b45a'), tmp = new THREE.Color();
    let n = 0, tries = 0;
    while (n < 620 && tries < 20000) {
      tries++;
      const r = 0.011 + Math.pow(rnd(tries * 3), 0.7) * 0.13, a = rnd(tries * 5) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!keepClear(x, z)) continue;
      const h = 0.035 + rnd(tries * 7) * 0.08 * (r > 0.03 ? 1 : 0.7), w = 0.002 + rnd(tries * 11) * 0.0022, yaw = rnd(tries * 13) * Math.PI * 2, bend = (rnd(tries * 17) - 0.2) * 0.9, dry = rnd(tries * 29) < 0.12;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), hue = (rnd(tries * 19) - 0.5) * 0.05, light = 0.85 + rnd(tries * 23) * 0.3, N = 12, base = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const t = i / N, y = h * t, off = bend * h * t * t, ww = w * Math.pow(1 - t, 0.8) * (t < 0.04 ? 0.8 : 1);
        for (const [k, s] of [[0, -1], [1, 0], [2, 1]] as const) {
          const lx = s * ww / 2, lz = off + (k === 1 ? -w * 0.12 : 0); // a V crease down the middle
          pos.push(x + lx * cy + lz * sy, y, z - lx * sy + lz * cy);
          tmp.copy(cA).lerp(dry ? cD : cB, Math.pow(t, 0.8)).offsetHSL(hue, dry ? -0.05 : 0, k === 1 ? 0.05 : (k === 0 ? -0.03 : 0)).multiplyScalar(light); col.push(tmp.r, tmp.g, tmp.b); uv.push(k / 2, t);
        }
        if (i < N) { const b = base + i * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); }
      }
      n++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, emissive: new THREE.Color('#355c12'), emissiveIntensity: 0.45});
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = {value: 0}; sh.uniforms.uA = {value: 0}; (m as any).userData.sh = sh;
      sh.vertexShader = 'uniform float uT; uniform float uA;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float hh = pow(uv.y, 1.6) * position.y; float ph = position.x * 60.0 + position.z * 45.0;
        transformed.x += sin(uT * 1.1 + ph) * uA * hh; transformed.z += cos(uT * 0.9 + ph * 1.3) * uA * hh * 0.6;`); };
    return {geo: g, mat: m};
  }, []);
  const sh = (mat as any).userData.sh; if (sh) { sh.uniforms.uT.value = f / 30; sh.uniforms.uA.value = amp; }
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};
// sand grains and pebbles (one mossy rock model, many sizes)
export const Grains: React.FC = () => {
  const kit = useModel('rock_moss_set_01');
  const inst = useMemo(() => {
    if (!kit) return null;
    let src: THREE.Mesh | null = null; kit.traverse((o) => { if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh; });
    if (!src) return null;
    const s = src as THREE.Mesh, g = s.geometry.clone(); g.computeBoundingBox(); const bb = g.boundingBox!; g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y - 0.25, -(bb.min.z + bb.max.z) / 2);
    const mat = (s.material as THREE.MeshStandardMaterial).clone(); mat.color = new THREE.Color('#a89580');
    const N = 520, m = new THREE.InstancedMesh(g, mat, N), o = new THREE.Object3D(); let n = 0, i = 0;
    while (n < N && i < 5000) { i++; const r = 0.004 + rnd(i * 2 + 900) * 0.05, a = rnd(i * 3 + 900) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if ((z > -0.001 && x > -0.004 && x < 0.012) || Math.hypot(x - DROP[0], z - DROP[2]) < 0.003 || Math.hypot(x - P1[0], z - P1[2]) < 0.0025 || Math.hypot(x, z) < 0.0025 || Math.hypot(x - P2[0], z - P2[2]) < 0.002) continue;
      const sc = 0.0001 + Math.pow(rnd(i * 5 + 900), 3) * 0.0007; o.position.set(x, 0, z); o.rotation.set(rnd(i) * 0.4, rnd(i * 7) * 6.3, rnd(i * 9) * 0.4); o.scale.setScalar(sc); o.updateMatrix(); m.setMatrixAt(n++, o.matrix); }
    m.count = n; m.castShadow = true; m.receiveShadow = true; return m;
  }, [kit]);
  return inst ? <primitive object={inst} /> : null;
};
// grass clumps across the lawn (real-size Poly Haven grass)
export const Clumps: React.FC = () => {
  const kit = useModel('grass_medium_01');
  const g = useMemo(() => {
    if (!kit) return null;
    const names: string[] = []; kit.children.forEach((c) => names.push(c.name));
    const root = new THREE.Group(); let n = 0, i = 0;
    while (n < 110 && i < 3000) { i++;
      const r = 0.15 + Math.pow(rnd(i * 3 + 77), 1.3) * 2.6, a = rnd(i * 5 + 77) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 0.1 && Math.abs(x) < 0.5 && z < 2.6) continue; // keep the opening shot's view clear
      const o = part(kit, names[Math.floor(rnd(i * 7 + 77) * names.length)], [x, 0, z], rnd(i * 11 + 77) * 6.3, 'center'); const sc = 0.7 + rnd(i * 13) * 0.6; o.scale.setScalar(sc); o.position.multiplyScalar(1); root.add(o); n++; }
    return root;
  }, [kit]);
  return g ? <primitive object={g} /> : null;
};
export const Lawn: React.FC = () => {
  const d = useTex(staticFile('ph/grass_path_2/Diffuse.jpg'), 6), n = useTex(staticFile('ph/grass_path_2/nor_gl.jpg'), 6, false);
  const sd = useTex(staticFile('ph/forest_ground_04/Diffuse.jpg'), 7), sn = useTex(staticFile('ph/forest_ground_04/nor_gl.jpg'), 7, false), sr = useTex(staticFile('ph/forest_ground_04/Rough.jpg'), 7, false);
  const alpha = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; const g = x.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); }, []);
  if (!d || !n || !sd || !sn || !sr) return null;
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[8, 8]} /><meshStandardMaterial map={d} normalMap={n} roughness={0.95} color="#b5c79a" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.00004, 0]} receiveShadow><circleGeometry args={[0.16, 64]} /><meshStandardMaterial map={sd} normalMap={sn} roughnessMap={sr} alphaMap={alpha} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} /></mesh>
  </>);
};
// the sun: its shadow box follows the scale of the shot
export const Sun: React.FC<{c: CamS}> = ({c}) => {
  const ref = useRef<THREE.DirectionalLight>(null), {scene} = useThree();
  const hdr = useHdr('meadow_2');
  if (hdr) { scene.background = hdr; scene.environment = hdr; scene.backgroundIntensity = 0.9; scene.environmentIntensity = 0.55; scene.backgroundBlurriness = 0.08; }
  const L = ref.current, size = Math.max(0.012, Math.min(3, len(sub(c.l, c.p)) * 1.6));
  if (L) {
    L.position.set(...add(c.l, mul(SUN, size * 3))); L.target.position.set(...c.l); L.target.updateMatrixWorld();
    const sc = L.shadow.camera as THREE.OrthographicCamera; sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = size * 0.05; sc.far = size * 8; sc.updateProjectionMatrix();
    L.shadow.bias = -0.0004; L.shadow.normalBias = size * 0.004;
  }
  return <directionalLight ref={ref} color="#fff1d8" intensity={2.6} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />;
};

// ---------------------------------------------------------------- the shots
const cs = (p: V3, l: V3, fov: number, range: number, blur = 2, focus?: V3): CamS => ({p, l, fov, focus: focus ?? l, blur, range});
const MAC = cs([0.0036, 0.0015, 0.0088], [0, 0.0013, 0], 38, 0.008, 1.3);
const OPEN_A = cs([0.42, 0.85, 2.9], [0, 0.55, 0], 32, 1.6, 0.5), OPEN_B = cs([0.3, 0.75, 2.2], [0, 0.55, 0], 32, 1.6, 0.5);
const DROP_CAM = cs([0.0063, 0.0021, 0.0068], [0.0048, 0.0014, -0.0024], 38, 0.009, 1.3);
const BEHIND = cs([0.0046, 0.0013, 0.0042], [-0.0035, 0.0018, -0.013], 42, 0.014, 1.1, [-0.002, 0.0016, -0.01]);
const TWO = cs([-0.0078, 0.0022, 0.0018], [0.0, 0.0019, -0.0036], 36, 0.012, 1.1, [0.0002, 0.0016, -0.003]);
const WIDE_END = cs([0.42, 1.25, 1.95], [0, 0.08, 0], 40, 2, 0.6);
const SHOTS: FShot[] = [
  {a: 0, b: T.shrink + 2, cam: (f) => shake(dive(OPEN_A, OPEN_B, EASE.smooth(f / (T.shrink + 2))), f, 0.002)},
  {a: T.shrink + 2, b: T.macro, cam: (f) => dive(OPEN_B, MAC, EASE.smooth(clamp01((f - T.shrink - 4) / (T.macro - T.shrink - 6))))},
  {a: T.macro, b: T.drop, cam: (f) => {
    const t = EASE.smooth(clamp01((f - T.tilt) / 40));
    return shake(cs(mix3(MAC.p, [0.0031, 0.0008, 0.0084], t), mix3(MAC.l, [-0.003, 0.05, -0.03], t), 38 + t * 14, 0.008 + t * 0.2, 1.3 - t * 0.8, mix3(MAC.l, [0, 0.03, -0.02], t)), f, 0.00003);
  }},
  {a: T.drop, b: T.rumble, cam: (f) => {
    const w = EASE.out(clamp01((f - T.drop) / 6)), from: V3 = [-0.012, 0.006, 0.001], follow = EASE.smooth(clamp01((f - T.snap) / 14));
    const l = mix3(mix3(from, DROP_CAM.l, w), [0.0026, 0.0016, -0.0016], follow);
    return shake({...DROP_CAM, p: mix3(DROP_CAM.p, [0.0058, 0.0019, 0.0062], follow), l, focus: mix3(DROP_CAM.l, P2, follow)}, f, f > T.snap && f < T.snap + 12 ? 0.00006 : 0.00002);
  }},
  {a: T.rumble, b: T.zoom, cam: (f) => shake(BEHIND, f, 0.00005 + 0.00004 * Math.sin(f * 0.5))},
  {a: T.zoom, b: T.two, cam: (f) => { const h = antHead(f), z = EASE.out(clamp01((f - T.zoom) / 5)); return shake(cs(BEHIND.p, mix3(BEHIND.l, h, z), 42 - z * 20, 0.006, 1.4, h), f, 0.00004); }},
  {a: T.two, b: T.out, cam: (f) => shake({...TWO, p: mix3(TWO.p, [-0.0071, 0.0021, 0.0012], clamp01((f - T.two) / 44))}, f, 0.00001)},
  {a: T.out, b: TINY_FRAMES, cam: (f) => { const t = EASE.in(clamp01((f - T.out) / 14)) * 0.6 + EASE.out(clamp01((f - T.out - 8) / 14)) * 0.4; return dive(TWO, WIDE_END, clamp01(t)); }},
];

// ---------------------------------------------------------------- the scene
export const Tiny: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  const sh = fshotAt(SHOTS, f), cam = sh.cam(f), mo = fmotion(sh, f, width / height);
  const sc = pimScale(f), at = pimAt(f), dr = dropState(f), pose = pimPose(f, cam, at, sc, dr);
  const lights: Light[] = [{p: SUN, color: '#fff2cf', k: 0.85, far: true}];
  const rumble = f >= T.rumble && f < T.out ? 0.6 + 0.4 * Math.sin(f * 0.8) : 0;
  const em: Emit[] = [
    {f0: T.shrink + 2, p: [0, 0.5, 0], n: 18, color: '#fff2b0', life: 16, speed: 0.55, rise: 0.1, size: 0.12, alpha: 0.9, ring: true, add: true},
    {f0: T.pop, p: [0, 0.0004, 0], n: 8, color: '#9a8a74', life: 20, speed: 0.0022, rise: 0.0008, size: 0.0011, ring: true},
    {f0: T.land, p: [P2[0], 0.0002, P2[2]], n: 9, color: '#9a8a74', life: 22, speed: 0.0026, rise: 0.0009, size: 0.0012, ring: true},
    ...[0, 1, 2, 3, 4, 5].map((i) => ({f0: T.antIn + 6 + i * 11, p: add(antAt(T.antIn + 6 + i * 11).pos, [0, 0.0002, 0]) as V3, n: 3, color: '#9a8a74', life: 16, speed: 0.0018, rise: 0.0005, size: 0.0009})),
  ];
  const title = f < T.title ? 0 : spring({frame: f - T.title, fps: 30, config: {damping: 10, stiffness: 190}});
  const title2 = f < T.title + 7 ? 0 : spring({frame: f - T.title - 7, fps: 30, config: {damping: 9, stiffness: 200}});
  const flash = f >= T.shrink + 2 && f < T.shrink + 6 ? 1 - (f - T.shrink - 2) / 4 : 0;
  return (
    <AbsoluteFill style={{background: '#9cc0e8'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0}}>
        <FCam c={cam} /><Sun c={cam} />
        <hemisphereLight args={['#cfe3ff', '#4b5a2a', 0.55]} />
        <Lawn /><Clumps /><Grains /><Blades f={f} amp={0.1 + rumble * 0.35} />
        <Model id="food_apple_01" at={[-0.2, 0, -0.14]} rotY={0.6} />
        <Model id="dandelion_01" name="dandelion_01_a_LOD0" at={[0.16, 0, -0.26]} />
        <Model id="dandelion_01" name="dandelion_01_b_LOD0" at={[-0.42, 0, -0.5]} rotY={1.2} />
        <Model id="rubber_duck_toy" at={[0.62, 0, -0.75]} rotY={-0.5} />
        <Model id="flower_gazania" name="flower_gazania_b_LOD0" at={[-0.55, 0, 0.1]} scale={1} />
        {f >= T.macro && f < T.out + 4 ? <Drop f={f} /> : null}
        <Ant f={f} />
        <Puffs f={f} list={em} />
        <Actor who="pim" at={at} pose={pose} cam={cam} lights={lights} scale={sc} px={PX} emissive={0.12} />
        <Lens focus={cam.focus} blur={cam.blur} range={cam.range} motion={mo} bloom={0.6} />
      </ThreeCanvas>
      {flash > 0 ? <AbsoluteFill style={{background: '#fff8dc', opacity: flash * 0.8}} /> : null}
      {title > 0.01 ? (
        <div style={{position: 'absolute', top: 300, width, textAlign: 'center', fontFamily: 'Anton', lineHeight: 1.05, WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill'}}>
          <div style={{fontSize: 150, color: '#fff', transform: `scale(${title}) rotate(${(1 - title) * -6}deg)`}}>WHAT IF YOU WERE</div>
          <div style={{fontSize: 170, color: '#ffd23a', transform: `scale(${title2}) rotate(${(1 - title2) * 5}deg)`}}>AS SMALL AS AN ANT?</div>
        </div>
      ) : null}
      <Audio src={staticFile('tiny_mix.wav')} />
    </AbsoluteFill>
  );
};
