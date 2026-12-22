// Quality probe for the toon-world channel: a night set built from free Poly Haven (CC0) models and an HDRI sky,
// lit with real lamps, a floodlight and a barrel fire, haze and bloom; two 2D characters stand in it as lit cards.
import React, {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, Noise, DepthOfField} from '@react-three/postprocessing';
import * as THREE from 'three';
import {useModel, useHdr, useTex} from './assets';
import {partUrl, Expr, OUT, PIVOT, Part} from './chars';
import MOUTH from './mouth.json';
import {Audio} from 'remotion';
import {continueRender, delayRender} from 'remotion';
const hF = delayRender('font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load().then((x) => { document.fonts.add(x); continueRender(hF); });

type V = [number, number, number];
// copy one named part of a kit and stand it with its bounding box min corner at (x, y) and centred on z
export const part = (kit: THREE.Object3D, name: string, at: V, rotY = 0, align: 'min' | 'center' | 'mid' = 'min') => {
  const src = kit.getObjectByName(name); if (!src) { console.warn(`missing part ${name}`); return new THREE.Group(); }
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, rotY, 0); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), g = new THREE.Group(); g.add(o);
  o.position.set(at[0] - (align === 'min' ? b.min.x : (b.min.x + b.max.x) / 2), at[1] - (align === 'mid' ? (b.min.y + b.max.y) / 2 : b.min.y), at[2] - (b.min.z + b.max.z) / 2);
  return g;
};
export const Model: React.FC<{id: string; at: V; rotY?: number; scale?: number; name?: string}> = ({id, at, rotY = 0, scale = 1, name}) => {
  const kit = useModel(id);
  const o = useMemo(() => { if (!kit) return null; if (name) return part(kit, name, [0, 0, 0], 0, 'center');
    const w = kit.clone(true), b = new THREE.Box3().setFromObject(w); w.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); const g = new THREE.Group(); g.add(w); return g; }, [kit, name]);
  if (!o) return null;
  return <group position={at} rotation={[0, rotY, 0]} scale={scale}><primitive object={o} /></group>;
};

// the factory front: 9 columns of 3 m, a garage in the middle, two floors of windows, some lit
export const OUT0 = 300; // the power fails from this frame, window by window
export const Factory: React.FC<{f: number; off?: boolean}> = ({f, off}) => {
  const kit = useModel('modular_factory_facade');
  const built = useMemo(() => {
    if (!kit) return null;
    const litMeshes: THREE.Mesh[] = [];
    const root = new THREE.Group(); const X0 = -19.5, Z = -11;
    const ground = ['wall_standard_standard_01', 'wall_door_recessed_small_01', 'wall_standard_standard_01', 'wall_standard_standard_01', 'wall_door_recessed_large_01', 'wall_standard_standard_01', 'GAR', null, null, 'wall_door_centered_large_01', 'wall_standard_standard_01', 'wall_door_recessed_small_01', 'wall_standard_standard_01'];
    const warm = new THREE.MeshStandardMaterial({color: '#ffcf8a', emissive: '#ffb45a', emissiveIntensity: 2.4, roughness: 0.4});
    const lit = [1, 4, 7, 10, 11, 15, 18, 20, 21, 24];
    const dark = new THREE.MeshStandardMaterial({color: '#1a2134', roughness: 0.15, metalness: 0.6});
    for (let c = 0; c < 13; c++) {
      const x = X0 + c * 3;
      root.add(part(kit, 'base_standard_standard_01', [x, 0, Z]));
      root.add(part(kit, 'dado_standard_standard_01', [x, 0.75, Z]));
      const gname = ground[c];
      if (gname === 'GAR') { root.add(part(kit, 'wall_door_garage_double_01', [x, 1.3, Z])); root.add(part(kit, 'door_garage_double_01', [x + 0.84, 1.3, Z])); }
      else if (gname) { root.add(part(kit, gname, [x, 1.3, Z])); if (gname.includes('door_')) { const d = gname.replace('wall_', ''); root.add(part(kit, d, [x + (gname.includes('small') ? 0.84 : 0.34), 1.3, Z])); } }
      for (let r = 0; r < 2; r++) {
        const n = 1;
        root.add(part(kit, `wall_window_tall_large_0${n}`, [x, 4.3 + r * 3, Z]));
        const w = part(kit, `window_tall_large_0${n}`, [x + 1.5, 5.8 + r * 3, Z], 0, 'mid');
        w.traverse((m) => { const me = m as THREE.Mesh; if (me.isMesh && (me.material as THREE.Material).name?.includes('glass')) if (lit.includes(c * 2 + r)) { me.material = warm; litMeshes.push(me); } else me.material = dark; });
        root.add(w);
      }
      root.add(part(kit, 'crown_standard_standard_01', [x, 10.3, Z]));
    }
    return {root, litMeshes, warm, dark};
  }, [kit]);
  if (!built) return null;
  const order = [5, 2, 8, 0, 6, 9, 3, 7, 1, 4];
  built.litMeshes.forEach((m, i) => { const k = order[Math.floor(i / Math.max(1, built.litMeshes.length / 10)) % 10] ?? 0; m.material = off || f >= OUT0 + k * 4 ? built.dark : built.warm; });
  return <primitive object={built.root} />;
};
// the chain-link fence across the yard with a gate gap in the middle
export const Fence: React.FC = () => {
  const kit = useModel('modular_chainlink_fence');
  const g = useMemo(() => {
    if (!kit) return null;
    const root = new THREE.Group(), Z = -5.2;
    for (let i = -6; i < 6; i++) { if (i === -1 || i === 0) continue; root.add(part(kit, 'modular_chainlink_fence_double', [i * 1.95, 0, Z])); root.add(part(kit, 'modular_chainlink_fence_post', [i * 1.95 - 0.07, 0, Z])); }
    root.add(part(kit, 'modular_chainlink_fence_door_frame', [-1.95, 0, Z])); root.add(part(kit, 'modular_chainlink_fence_door_frame', [0, 0, Z]));
    return root;
  }, [kit]);
  return g ? <primitive object={g} /> : null;
};
export const Ground: React.FC = () => {
  const d = useTex(staticFile('ph/asphalt_02/Diffuse.jpg'), 14), n = useTex(staticFile('ph/asphalt_02/nor_gl.jpg'), 14, false), r = useTex(staticFile('ph/asphalt_02/Rough.jpg'), 14, false);
  if (!d || !n || !r) return null;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial map={d} normalMap={n} roughnessMap={r} color="#9aa0b0" /></mesh>;
};
export const Sky: React.FC = () => {
  const t = useHdr('rogland_clear_night'); const {scene} = useThree();
  if (t) { scene.environment = t; scene.environmentIntensity = 0.35; }
  return null;
};
// a 2D character as a cut-out rig of lit cards (legs, body, arms, head) that turns to face the camera
type Pose = {armF: number; armB: number; legL: number; legR: number; bob: number; tilt: number};
const PartCard: React.FC<{url: string; part: Part; h: number; rot: number; z: number}> = ({url, part, h, rot, z}) => {
  const tex = useTex(url); if (!tex) return null;
  const u = h / 1000, [px, py] = PIVOT[part];
  return (
    <group position={[px * u, -py * u, z]} rotation={[0, 0, (rot * Math.PI) / 180]}>
      <mesh position={[-px * u, h / 2 + py * u, 0]} scale={[600 * u, h, 1]} castShadow>
        <planeGeometry /><meshLambertMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
};
const Rig: React.FC<{who: string; at: V; h: number; cam: V; pose: Pose; e: Expr; mouth: number; look: number}> = ({who, at, h, cam, pose, e, mouth, look}) => {
  const yaw = Math.atan2(cam[0] - at[0], cam[2] - at[2]);
  return (
    <group position={[at[0], at[1] + pose.bob, at[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[0, 0, (pose.tilt * Math.PI) / 180]}>
        <PartCard url={partUrl(who, 'legL')} part="legL" h={h} rot={pose.legL} z={-0.012} />
        <PartCard url={partUrl(who, 'legR')} part="legR" h={h} rot={pose.legR} z={-0.012} />
        <PartCard url={partUrl(who, 'armB')} part="armB" h={h} rot={pose.armB} z={-0.006} />
        <PartCard url={partUrl(who, 'body')} part="body" h={h} rot={0} z={0} />
        <PartCard url={partUrl(who, 'armF')} part="armF" h={h} rot={pose.armF} z={0.006} />
        <PartCard url={partUrl(who, 'head', e, mouth, look)} part="head" h={h} rot={-pose.tilt * 0.5} z={0.012} />
      </group>
    </group>
  );
};
// camera keys [frame, position, look, fov]
type K = [number, V, V, number];
type Shot = {a: number; keys: K[]; focus: V; blur: number};
const SHOTS: Shot[] = [
  {a: 0, focus: [0, 1.2, -3], blur: 0, keys: [[0, [5.5, 6.5, 13], [0, 3.5, -8], 42], [100, [1.6, 1.9, 4.6], [-0.4, 1.3, -2.6], 38], [118, [1.4, 1.8, 4.2], [-0.4, 1.3, -2.4], 38]]},
  {a: 118, focus: [-0.3, 1.3, -1.8], blur: 3, keys: [[118, [0.25, 1.45, 2.9], [-0.3, 1.2, -1.8], 34], [236, [0.12, 1.42, 2.4], [-0.3, 1.2, -1.8], 33]]},
  {a: 236, focus: [0.35, 1.35, -1.9], blur: 5, keys: [[236, [2.3, 1.5, 0.6], [0.75, 1.3, -1.9], 28], [294, [2.2, 1.48, 0.4], [0.75, 1.3, -1.9], 27]]},
  {a: 294, focus: [-0.3, 1.0, -1.8], blur: 2.5, keys: [[294, [-0.1, 0.75, 2.4], [-0.1, 2.6, -10], 50], [390, [-0.1, 0.7, 1.9], [-0.1, 2.9, -10], 52]]},
];
const shotAt = (f: number) => SHOTS.reduce((s0, s1) => (f >= s1.a ? s1 : s0), SHOTS[0]);
const KEYS = (f: number) => shotAt(f).keys;
const ease = (t: number) => t * t * (3 - 2 * t);
const camAt = (f: number) => {
  const ks = KEYS(f); let i = 0; while (i < ks.length - 2 && f >= ks[i + 1][0]) i++;
  const [f0, p0, l0, v0] = ks[i], [f1, p1, l1, v1] = ks[i + 1], t = ease(Math.min(1, Math.max(0, (f - f0) / (f1 - f0))));
  const m = (a: V, b: V): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return {p: m(p0, p1), l: m(l0, l1), fov: v0 + (v1 - v0) * t};
};
const Cam: React.FC<{f: number}> = ({f}) => {
  const {camera} = useThree(), c = camAt(f), cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.p); cam.fov = c.fov; cam.lookAt(...c.l); cam.near = 0.05; cam.far = 200; cam.updateProjectionMatrix();
  return null;
};
export const Fire: React.FC<{f: number; at: V; cam: V; k?: number}> = ({f, at, cam, k = 1}) => {
  const fl = 1 + Math.sin(f * 0.9) * 0.12 + Math.sin(f * 2.3) * 0.08;
  return (
    <group position={at}>
      <pointLight position={[0, 1.25, 0]} color="#ff8a3a" intensity={4.5 * fl * k} distance={6} decay={1.8} castShadow />
      {[0, 1, 2].map((i) => <Flame key={i} f={f} i={i} cam={cam} />)}
      {[...Array(10)].map((_, i) => { const t = ((f + i * 17) % 60) / 60; return <mesh key={'s' + i} position={[Math.sin(i * 3 + t * 6) * 0.25, 1.1 + t * 2.2, Math.cos(i * 2) * 0.2]} scale={0.02 * (1 - t)}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>; })}
    </group>
  );
};
export const Sign: React.FC = () => {
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 140; const x = c.getContext('2d')!;
    x.fillStyle = '#1b1416'; x.fillRect(0, 0, 1024, 140); x.font = 'bold 104px Anton, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ff4a3a'; x.fillText('SECTOR 9', 512, 74);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  return <mesh position={[0, 9.4, -10.72]}><planeGeometry args={[7, 0.96]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
};
export const SkyDome: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 v; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = clamp(v.y, 0.0, 1.0); vec3 c = mix(vec3(0.16,0.19,0.36), vec3(0.03,0.04,0.11), pow(y, 0.55));
        vec3 q = floor(v * 420.0); float s = step(0.9975, h(q)) * smoothstep(0.05, 0.3, y); c += vec3(s) * 0.9;
        gl_FragColor = vec4(c, 1.0); }`}), []);
  return <mesh material={mat} scale={150}><sphereGeometry args={[1, 48, 24]} /></mesh>;
};
const FLAME = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="-100 -300 200 300"><defs><radialGradient id="g" cx="50%" cy="80%" r="70%"><stop offset="0" stop-color="#fff6c2"/><stop offset="0.35" stop-color="#ffc142"/><stop offset="0.8" stop-color="#ff5a1a"/><stop offset="1" stop-color="#d1300f"/></radialGradient></defs><path d="M0 -290 C30 -220 90 -170 80 -90 C74 -30 40 0 0 0 C-40 0 -76 -30 -80 -90 C-86 -150 -40 -170 -30 -230 C-10 -190 10 -200 0 -290 Z" fill="url(#g)"/></svg>');
export const Flame: React.FC<{f: number; i: number; cam: V}> = ({f, i, cam}) => {
  const tex = useTex(FLAME); if (!tex) return null;
  const s = 0.34 + Math.sin(f * 0.8 + i * 2) * 0.05 + Math.sin(f * 1.9 + i) * 0.03, x = [-0.1, 0.1, 0][i];
  return <mesh position={[x, 0.88 + s * 0.5, [0.03, -0.03, 0.06][i]]} rotation={[0, Math.atan2(cam[0], cam[2]), Math.sin(f * 0.5 + i) * 0.12]} scale={[s * 0.6 * (i === 2 ? 1.2 : 0.9), s * (i === 2 ? 1.3 : 1), 1]}><planeGeometry /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>;
};
export const NIGHT_FRAMES = 390;
// dialogue: line id, who, first frame
const SAY: [keyof typeof MOUTH, 'juno' | 'teo', number][] = [['juno1', 'juno', 126], ['teo1', 'teo', 244]];
const mouthOf = (who: string, f: number) => { for (const [id, w, at] of SAY) { if (w !== who) continue; const m = MOUTH[id] as number[], i = f - at; if (i >= 0 && i < m.length) return m[i] > 0.55 ? 2 : m[i] > 0.15 ? 1 : 0; } return 0; };
const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
export const Night: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig(), c = camAt(f);
  const juno: V = [-0.9, 0, -1.7];
  // Teo walks in through the gate and stops by the fire
  const wt = smooth((f - 24) / 86), walking = f > 24 && f < 110;
  const teo: V = [0.0 + 0.35 * wt, 0, -5.6 + 3.7 * wt];
  const ph = f * 0.38, sw = walking ? Math.sin(ph) : 0;
  const rub = f > 120 && f < 236 ? Math.sin(f * 0.5) * 6 : 0;
  const teoPose: Pose = {legL: sw * 22, legR: -sw * 22, armF: walking ? -sw * 16 : f > 120 ? -42 + rub : 0, armB: walking ? sw * 16 : f > 120 ? -12 - rub * 0.5 : 0, bob: walking ? Math.abs(Math.cos(ph)) * 0.03 : Math.sin(f * 0.12) * 0.004, tilt: walking ? sw * 1.5 : f > 244 && f < 290 ? 3 : 0};
  const talkJ = f >= 126 && f < 126 + 89;
  const junoPose: Pose = {legL: 0, legR: 0, armF: talkJ ? -22 + Math.sin(f * 0.25) * 10 : -4, armB: f > 300 ? 8 : 34 + Math.sin(f * 0.4) * 4, bob: Math.sin(f * 0.12 + 1) * 0.004, tilt: talkJ ? Math.sin(f * 0.15) * 2 : 0};
  const day = f < 20 ? 0 : spring({frame: f - 20, fps: 30, config: {damping: 12, stiffness: 160}}) * (1 - smooth((f - 104) / 8));
  const end = f < 336 ? 0 : spring({frame: f - 336, fps: 30, config: {damping: 12, stiffness: 160}});
  const blinkJ = f % 97 > 92, blinkT = (f + 40) % 103 > 98;
  const eJ: Expr = blinkJ ? 'blink' : f > 236 ? 'worried' : 'calm';
  const eT: Expr = blinkT ? 'blink' : f > 300 ? 'worried' : 'grin';
  const lookJ = f > 236 && f < 300 ? 1 : 0, lookT = f > 126 && f < 236 ? -1 : 0;
  const power = f < OUT0 + 36 ? 1 : 0, lamp = f < 340 ? 1 : f < 352 ? ((f * 7) % 3 > 1 ? 1 : 0.1) : 0;
  const sh = shotAt(f);
  return (
    <AbsoluteFill style={{background: '#0b0d18'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15}}>
        <Cam f={f} /><Sky /><SkyDome />
        <fogExp2 attach="fog" args={['#1c2440', 0.045]} />
        <ambientLight color="#4a5a90" intensity={0.35} />
        <directionalLight position={[-8, 12, 6]} color="#8fa6ff" intensity={0.35} />
        <Ground /><Factory f={f} /><Fence />
        {/* sign over the garage */}
        <Sign />
        {[-5, 5].map((x) => <group key={x}><mesh position={[x, 4.6, -10.75]}><boxGeometry args={[0.5, 0.18, 0.2]} /><meshBasicMaterial color={power ? '#fff0d0' : '#222'} toneMapped={false} /></mesh><spotLight position={[x, 4.5, -10.4]} target-position={[x, 0, -9]} color="#ffd9a0" intensity={30 * power} angle={0.7} penumbra={0.6} distance={9} decay={1.5} /></group>)}
        {/* street lamp with its pool of light */}
        <Model id="street_lamp_01" at={[2.4, 0, -2.6]} />
        <pointLight position={[2.4, 3.6, -2.6]} color="#ffc27a" intensity={14 * lamp} distance={9} decay={1.7} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <mesh position={[2.4, 3.55, -2.6]}><sphereGeometry args={[0.13, 12, 10]} /><meshBasicMaterial color={lamp > 0.5 ? '#ffe2b0' : '#3a3530'} toneMapped={false} /></mesh>
        {/* a floodlight on a stand washing the factory wall */}
        <Model id="flood_lights" name="flood_lights_standing_single_stand" at={[-4.5, 0, -7]} />
        <spotLight position={[-4.5, 1.8, -7.2]} target-position={[-3, 5, -11]} color="#cfe4ff" intensity={60 * power} angle={0.6} penumbra={0.5} distance={14} decay={1.4} />
        <mesh position={[-4.5, 1.75, -7.25]}><boxGeometry args={[0.28, 0.2, 0.05]} /><meshBasicMaterial color={power ? '#e8f4ff' : '#2a2e35'} toneMapped={false} /></mesh>
        <Model id="barrel_stove" at={[-0.25, 0, -1.2]} />
        <Fire f={f} at={[-0.25, 0, -1.2]} cam={[c.p[0] + 0.25, c.p[1], c.p[2] + 1.2]} />
        <Model id="utility_box_01" at={[5.2, 0, -4.6]} rotY={-0.3} />
        <Model id="concrete_road_barrier" at={[-4.2, 0, -3.4]} rotY={0.4} />
        <Model id="concrete_road_barrier" at={[6.5, 0, -1.8]} rotY={-0.7} />
        <Model id="old_military_crate" at={[-1.6, 0, -0.6]} rotY={0.5} />
        <Model id="security_camera_01" at={[3.5, 5.2, -10.6]} rotY={0.6} />
        <Rig who="juno" at={juno} h={1.55} cam={c.p} pose={junoPose} e={eJ} mouth={mouthOf('juno', f)} look={lookJ} />
        <Rig who="teo" at={teo} h={1.62} cam={c.p} pose={teoPose} e={eT} mouth={mouthOf('teo', f)} look={lookT} />
        <EffectComposer multisampling={Number(process.env.REMOTION_MSAA ?? 4)} frameBufferType={THREE.HalfFloatType}>
          <DepthOfField target={sh.focus} worldFocusRange={2.4} bokehScale={sh.blur} resolutionScale={0.5} />
          <Bloom luminanceThreshold={0.92} luminanceSmoothing={0.15} intensity={1.0} mipmapBlur levels={6} />
          <Noise opacity={0.04} />
          <Vignette offset={0.3} darkness={0.7} />
        </EffectComposer>
      </ThreeCanvas>
      <div style={{position: 'absolute', top: 60, width, textAlign: 'center', fontFamily: 'Anton', fontSize: 190 * day, color: '#fff', WebkitTextStroke: `16px ${OUT}`, paintOrder: 'stroke fill', letterSpacing: 4}}>DAY 1</div>
      {end > 0.01 ? <div style={{position: 'absolute', top: 70, width, textAlign: 'center', fontFamily: 'Anton', fontSize: 150 * end, color: '#ff4a3a', WebkitTextStroke: `14px ${OUT}`, paintOrder: 'stroke fill'}}>IT WASN'T.</div> : null}
      <Audio src={staticFile('night_mix.wav')} />
    </AbsoluteFill>
  );
};
