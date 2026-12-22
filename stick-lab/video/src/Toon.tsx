// Style sample: a cel-shaded 3D world (toon light, ink outlines, depth haze) with flat 2D characters drawn on top.
// The characters are SVG, placed by projecting their 3D foot point through the same camera, so they stay crisp
// while the world moves; a soft blob shadow in 3D grounds them.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, continueRender, delayRender, staticFile, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

const h = delayRender('font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load().then((f) => { document.fonts.add(f); continueRender(h); });
const W = 1080, H = 1920, INK = '#1d1a24';
const ramp = (() => { const d = new Uint8Array([110, 190, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
type V = [number, number, number];
const Inked: React.FC<{geo: THREE.BufferGeometry; c: string; p?: V; r?: V; s?: V; line?: number}> = ({geo, c, p, r, s = [1, 1, 1], line = 0.05}) => (
  <group position={p} rotation={r} scale={s}>
    <mesh geometry={geo} castShadow receiveShadow><meshToonMaterial color={c} gradientMap={ramp} {...({flatShading: true} as object)} /></mesh>
    <mesh geometry={geo} scale={[1 + line / s[0], 1 + line / s[1], 1 + line / s[2]]}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
  </group>
);
const G = {cone: new THREE.ConeGeometry(1, 2.2, 7), trunk: new THREE.CylinderGeometry(0.16, 0.22, 1, 7), rock: new THREE.IcosahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1), hill: new THREE.SphereGeometry(1, 24, 12), roof: new THREE.ConeGeometry(1, 1, 4)};

// camera: keys of [frame, position, look, fov]
type K = [number, V, V, number];
const KEYS: K[] = [[0, [-0.6, 1.9, 10], [0, 1.5, 0], 46], [56, [0.3, 1.5, 6.4], [0.3, 1.4, 0], 42], [66, [-0.5, 1.15, 4.7], [-0.6, 1.0, 1.2], 40], [84, [-0.45, 1.1, 4.4], [-0.6, 1.0, 1.2], 40], [92, [1.0, 1.35, 4.9], [0.95, 1.3, 0.9], 40], [112, [1.0, 1.3, 4.6], [0.95, 1.3, 0.9], 40], [150, [0.3, 0.55, 6.6], [0.3, 1.7, -1], 48]];
const ease = (t: number) => t * t * (3 - 2 * t);
const camAt = (f: number) => {
  let i = 0; while (i < KEYS.length - 2 && f >= KEYS[i + 1][0]) i++;
  const [f0, p0, l0, v0] = KEYS[i], [f1, p1, l1, v1] = KEYS[i + 1], t = ease(Math.min(1, Math.max(0, (f - f0) / (f1 - f0))));
  const m = (a: V, b: V): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return {p: m(p0, p1), l: m(l0, l1), fov: v0 + (v1 - v0) * t};
};
const Cam: React.FC<{f: number}> = ({f}) => {
  const {camera} = useThree(); const c = camAt(f), cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.p); cam.fov = c.fov; cam.lookAt(...c.l); cam.updateProjectionMatrix();
  return null;
};
// where a 3D point lands on screen, and how big one world unit is there
const project = (f: number, at: V) => {
  const c = camAt(f), cam = new THREE.PerspectiveCamera(c.fov, W / H, 0.1, 200);
  cam.position.set(...c.p); cam.lookAt(...c.l); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const v = new THREE.Vector3(...at).project(cam), d = cam.position.distanceTo(new THREE.Vector3(...at));
  return {x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, unit: H / (2 * Math.tan((c.fov * Math.PI) / 360) * d)};
};

const World: React.FC<{f: number}> = ({f}) => (
  <>
    <color attach="background" args={['#a9dcff']} /><fog attach="fog" args={['#cdeaff', 18, 60]} />
    <hemisphereLight args={['#fff6e0', '#6aa05a', 1.1]} />
    <directionalLight position={[8, 14, 6]} intensity={2.2} color="#fff1d6" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><meshToonMaterial color="#86c75e" gradientMap={ramp} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0.25]} position={[-1, 0.01, -6]} receiveShadow><planeGeometry args={[2.6, 60]} /><meshToonMaterial color="#dcb682" gradientMap={ramp} /></mesh>
    {[[-30, -40, 14, '#6fae55'], [10, -45, 18, '#5f9e4c'], [40, -38, 12, '#78b85c']].map(([x, z, r, c], i) => <Inked key={i} geo={G.hill} c={c as string} p={[x as number, -2, z as number]} s={[r as number, (r as number) * 0.5, r as number]} line={0.3} />)}
    {[...Array(16)].map((_, i) => { const x = (hash(i) - 0.5) * 36, z = -4 - hash(i + 9) * 22; if (Math.abs(x + 1 + z * 0.25) < 2.5) return null; const s = 0.8 + hash(i + 3) * 0.7;
      return <group key={i} position={[x, 0, z]} rotation={[0, Math.sin(f * 0.05 + i) * 0.02, Math.sin(f * 0.06 + i) * 0.02]}><Inked geo={G.trunk} c="#8a5a36" p={[0, 0.5 * s, 0]} s={[s, s, s]} /><Inked geo={G.cone} c={i % 3 ? '#3f8f4e' : '#4fa35a'} p={[0, 2 * s, 0]} s={[s, s, s]} /></group>; })}
    {[[2.6, -1.5, 0.5], [-2.8, 0.5, 0.35], [3.8, -6, 0.8], [-4.5, -3, 0.45]].map(([x, z, s], i) => <Inked key={i} geo={G.rock} c="#a9a6b3" p={[x, s * 0.6, z]} s={[s * 1.2, s, s]} r={[0.3, i, 0.2]} />)}
    {[...Array(60)].map((_, i) => { const x = (hash(i * 1.7) - 0.5) * 16, z = 3 - hash(i * 2.3) * 14; return <mesh key={'g' + i} position={[x, 0.12, z]} rotation={[0, i, (hash(i) - 0.5) * 0.4]}><coneGeometry args={[0.07, 0.26, 4]} /><meshToonMaterial color={i % 2 ? '#5aa548' : '#6fbb52'} gradientMap={ramp} /></mesh>; })}
    {[...Array(26)].map((_, i) => { const x = (hash(i * 3.3) - 0.5) * 14, z = 2.5 - hash(i * 4.1) * 12; return <mesh key={'fl' + i} position={[x, 0.08, z]}><sphereGeometry args={[0.07, 8, 6]} /><meshToonMaterial color={['#ffffff', '#ffd84a', '#ff7aa8'][i % 3]} gradientMap={ramp} /></mesh>; })}
    {[[-14, 16, -40, 3], [6, 19, -48, 4], [22, 15, -42, 3]].map(([x, y, z, r], i) => <group key={'cl' + i} position={[x + Math.sin(f * 0.01 + i) * 0.5, y, z]}>{[[-1.2, 0, 0.8], [0, 0.5, 1.1], [1.3, 0, 0.9]].map(([dx, dy, rr], j) => <mesh key={j} position={[dx * r, dy * r, 0]}><sphereGeometry args={[rr * r, 20, 14]} /><meshToonMaterial color="#ffffff" gradientMap={ramp} emissive="#cfe8ff" emissiveIntensity={0.35} /></mesh>)}</group>)}
    {/* the big boulder on the path */}
    <Inked geo={G.rock} c="#9c98a8" p={[0.3, 1.1, -1.6]} s={[1.6, 1.35, 1.3]} r={[0.2, 0.7, 0.1]} line={0.06} />
    {/* a hut down the path */}
    <group position={[-6, 0, -4]} rotation={[0, 0.6, 0]}>
      <Inked geo={G.box} c="#e9d3a6" p={[0, 1, 0]} s={[2.6, 2, 2.2]} />
      <Inked geo={G.roof} c="#c4563f" p={[0, 2.55, 0]} s={[2.4, 1.2, 2.2]} r={[0, Math.PI / 4, 0]} />
      <Inked geo={G.box} c="#6b4126" p={[0, 0.65, 1.11]} s={[0.6, 1.3, 0.05]} />
      <Inked geo={G.box} c="#8fd0ff" p={[0.85, 1.2, 1.11]} s={[0.5, 0.5, 0.05]} />
    </group>
    {/* blob shadows under the 2D characters */}
    {CH.map((c) => { const at = c.at(f); if (c.id === 'moss' && f < 88) return null; return <mesh key={c.id} rotation={[-Math.PI / 2, 0, 0]} position={[at[0], 0.02, at[2]]}><circleGeometry args={[0.42, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} /></mesh>; })}
  </>
);

// 2D characters, our own designs: Pip (round orange bean, curious) and Moss (tall teal bean, goggles, knows things)
type Face = 'smile' | 'wow' | 'think';
const Bean: React.FC<{c: string; w: number; hgt: number; face: Face; walk: number; wave?: number; goggles?: boolean; flip?: boolean}> = ({c, w, hgt, face, walk, wave = 0, goggles, flip}) => {
  const sw = Math.sin(walk) * 16, ey = -hgt * 0.68;
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined} strokeLinecap="round" strokeLinejoin="round">
      <line x1={-w * 0.18} y1={-60} x2={-w * 0.18 - sw} y2={0} stroke={INK} strokeWidth={14} />
      <line x1={w * 0.18} y1={-60} x2={w * 0.18 + sw} y2={0} stroke={INK} strokeWidth={14} />
      <ellipse cx={-w * 0.18 - sw + 6} cy={0} rx={22} ry={11} fill={INK} /><ellipse cx={w * 0.18 + sw + 6} cy={0} rx={22} ry={11} fill={INK} />
      <line x1={-w * 0.46} y1={-hgt * 0.42} x2={-w * 0.62} y2={-hgt * 0.42 + 70 - sw} stroke={INK} strokeWidth={13} />
      <line x1={w * 0.46} y1={-hgt * 0.42} x2={w * 0.46 + 60} y2={-hgt * 0.42 + (wave ? -90 + Math.sin(wave) * 20 : 66 + sw)} stroke={INK} strokeWidth={13} />
      <rect x={-w / 2} y={-hgt - 50} width={w} height={hgt} rx={w / 2} fill={c} stroke={INK} strokeWidth={12} />
      <path d={`M${-w * 0.36} ${-hgt * 0.42} Q0 ${-hgt * 0.3} ${w * 0.36} ${-hgt * 0.42}`} stroke={INK} strokeWidth={6} fill="none" opacity={0.35} />
      {[-1, 1].map((s) => <g key={s}><ellipse cx={s * w * 0.17 + 10} cy={ey} rx={face === 'wow' ? 30 : 24} ry={face === 'wow' ? 36 : 28} fill="#fff" stroke={INK} strokeWidth={6} /><circle cx={s * w * 0.17 + 18} cy={ey + 4} r={face === 'wow' ? 9 : 11} fill={INK} /></g>)}
      {goggles ? <><circle cx={-w * 0.17 + 10} cy={ey} r={40} fill="none" stroke="#3a3346" strokeWidth={9} /><circle cx={w * 0.17 + 10} cy={ey} r={40} fill="none" stroke="#3a3346" strokeWidth={9} /><line x1={-w * 0.5} y1={ey} x2={-w * 0.17 - 30} y2={ey} stroke="#3a3346" strokeWidth={9} /></> : null}
      <path d={face === 'think' ? `M${-12} ${ey - 52} L${40} ${ey - 64} M${-w * 0.3} ${ey - 50} L${-20} ${ey - 46}` : `M${-w * 0.3} ${ey - 50} Q${-w * 0.17} ${ey - 64} ${-6} ${ey - 52} M${26} ${ey - 52} Q${w * 0.17 + 14} ${ey - 64} ${w * 0.34} ${ey - 50}`} stroke={INK} strokeWidth={8} fill="none" />
      {face === 'wow' ? <ellipse cx={14} cy={ey + 72} rx={22} ry={28} fill="#7a2531" stroke={INK} strokeWidth={6} /> : face === 'think' ? <path d={`M-10 ${ey + 74} L36 ${ey + 68}`} stroke={INK} strokeWidth={8} /> : <path d={`M-22 ${ey + 60} Q14 ${ey + 96} 48 ${ey + 60}`} stroke={INK} strokeWidth={8} fill="none" />}
    </g>
  );
};
const CH = [
  {id: 'pip', at: (f: number): V => [Math.min(-0.55, -3.8 + f * 0.065), 0, 1.2]},
  {id: 'moss', at: (f: number): V => [0.95, 0, 0.9]},
];
const Bubble: React.FC<{x: number; y: number; s: number; t: string}> = ({x, y, s, t}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-150 -90 Q-150 -160 -80 -160 L80 -160 Q150 -160 150 -90 L150 -20 Q150 50 80 50 L-10 50 L-60 110 L-50 50 L-80 50 Q-150 50 -150 -20 Z" fill="#fff" stroke={INK} strokeWidth={10} />
    <text x={0} y={-30} textAnchor="middle" fontFamily="Anton" fontSize={110} fill={INK}>{t}</text>
  </g>
);

export const TOON_FRAMES = 150;
export const Toon: React.FC = () => {
  const f = useCurrentFrame();
  const pip = CH[0].at(f), moss = CH[1].at(f), walking = f < 52;
  const P = project(f, pip), M = project(f, moss), k = 1 / 520;
  const pop = (a: number) => (f < a ? 0 : spring({frame: f - a, fps: 30, config: {damping: 10, stiffness: 180}}));
  const mPop = pop(86), q = pop(60), bang = pop(112);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={W} height={H} shadows><Cam f={f} /><World f={f} /></ThreeCanvas>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {mPop > 0.01 ? <g transform={`translate(${M.x} ${M.y}) scale(${M.unit * k * 2.1 * mPop})`}><Bean c="#39b8a8" w={230} hgt={430} face={f > 112 ? 'smile' : 'think'} walk={0} goggles flip wave={f > 112 ? f * 0.6 : 0} /></g> : null}
        <g transform={`translate(${P.x} ${P.y}) scale(${P.unit * k * 2})`}><Bean c="#ff9a3c" w={250} hgt={330} face={f > 58 ? 'wow' : 'smile'} walk={walking ? f * 0.45 : 0} /></g>
        {q > 0.01 && f < 88 ? <Bubble x={P.x + 60} y={P.y - P.unit * 1.75} s={q * 0.8} t="?!" /> : null}
      </svg>
      {bang > 0.01 ? <div style={{position: 'absolute', top: 300, width: W, textAlign: 'center', fontFamily: 'Anton', fontSize: 170 * bang, color: '#ffd23f', WebkitTextStroke: `14px ${INK}`, paintOrder: 'stroke fill'}}>WHY IS IT HERE?</div> : null}
    </AbsoluteFill>
  );
};
