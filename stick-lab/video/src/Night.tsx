// Quality probe for the toon-world channel: a night set built from free Poly Haven (CC0) models and an HDRI sky,
// lit with real lamps, a floodlight and a barrel fire, haze and bloom; two 2D characters stand in it as lit cards.
import React, {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, Noise, DepthOfField} from '@react-three/postprocessing';
import * as THREE from 'three';
import {useModel, useHdr, useTex} from './assets';
import {figureUrl, Expr, OUT} from './chars';
import {continueRender, delayRender} from 'remotion';
const hF = delayRender('font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load().then((x) => { document.fonts.add(x); continueRender(hF); });

type V = [number, number, number];
// copy one named part of a kit and stand it with its bounding box min corner at (x, y) and centred on z
const part = (kit: THREE.Object3D, name: string, at: V, rotY = 0, align: 'min' | 'center' | 'mid' = 'min') => {
  const src = kit.getObjectByName(name); if (!src) { console.warn(`missing part ${name}`); return new THREE.Group(); }
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, rotY, 0); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), g = new THREE.Group(); g.add(o);
  o.position.set(at[0] - (align === 'min' ? b.min.x : (b.min.x + b.max.x) / 2), at[1] - (align === 'mid' ? (b.min.y + b.max.y) / 2 : b.min.y), at[2] - (b.min.z + b.max.z) / 2);
  return g;
};
const Model: React.FC<{id: string; at: V; rotY?: number; scale?: number; name?: string}> = ({id, at, rotY = 0, scale = 1, name}) => {
  const kit = useModel(id);
  const o = useMemo(() => { if (!kit) return null; if (name) return part(kit, name, [0, 0, 0], 0, 'center');
    const w = kit.clone(true), b = new THREE.Box3().setFromObject(w); w.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); const g = new THREE.Group(); g.add(w); return g; }, [kit, name]);
  if (!o) return null;
  return <group position={at} rotation={[0, rotY, 0]} scale={scale}><primitive object={o} /></group>;
};

// the factory front: 9 columns of 3 m, a garage in the middle, two floors of windows, some lit
const Factory: React.FC = () => {
  const kit = useModel('modular_factory_facade');
  const g = useMemo(() => {
    if (!kit) return null;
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
        w.traverse((m) => { const me = m as THREE.Mesh; if (me.isMesh && (me.material as THREE.Material).name?.includes('glass')) me.material = lit.includes(c * 2 + r) ? warm : dark; });
        root.add(w);
      }
      root.add(part(kit, 'crown_standard_standard_01', [x, 10.3, Z]));
    }
    return root;
  }, [kit]);
  return g ? <primitive object={g} /> : null;
};
// the chain-link fence across the yard with a gate gap in the middle
const Fence: React.FC = () => {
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
const Ground: React.FC = () => {
  const d = useTex(staticFile('ph/asphalt_02/Diffuse.jpg'), 14), n = useTex(staticFile('ph/asphalt_02/nor_gl.jpg'), 14, false), r = useTex(staticFile('ph/asphalt_02/Rough.jpg'), 14, false);
  if (!d || !n || !r) return null;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial map={d} normalMap={n} roughnessMap={r} color="#9aa0b0" /></mesh>;
};
const Sky: React.FC = () => {
  const t = useHdr('rogland_clear_night'); const {scene} = useThree();
  if (t) { scene.environment = t; scene.environmentIntensity = 0.35; }
  return null;
};
// a 2D character standing in the set as a lit card that turns to face the camera
const Card: React.FC<{who: string; e: Expr; at: V; h: number; cam: V; breathe: number}> = ({who, e, at, h, cam, breathe}) => {
  const tex = useTex(figureUrl(who, e));
  if (!tex) return null;
  const yaw = Math.atan2(cam[0] - at[0], cam[2] - at[2]);
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh position={[0, (h / 2) * (1 + breathe), 0]} scale={[h * 0.6, h * (1 + breathe), 1]} castShadow>
        <planeGeometry /><meshLambertMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
};
// camera keys [frame, position, look, fov]
type K = [number, V, V, number];
const KEYS: K[] = [[0, [5.5, 6.5, 13], [0, 3.5, -8], 42], [90, [1.6, 1.9, 4.6], [-0.6, 1.4, -2.6], 38], [118, [0.9, 1.6, 2.2], [-0.4, 1.55, -1.6], 30], [180, [0.75, 1.55, 1.7], [-0.4, 1.55, -1.6], 28]];
const ease = (t: number) => t * t * (3 - 2 * t);
const camAt = (f: number) => {
  let i = 0; while (i < KEYS.length - 2 && f >= KEYS[i + 1][0]) i++;
  const [f0, p0, l0, v0] = KEYS[i], [f1, p1, l1, v1] = KEYS[i + 1], t = ease(Math.min(1, Math.max(0, (f - f0) / (f1 - f0))));
  const m = (a: V, b: V): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return {p: m(p0, p1), l: m(l0, l1), fov: v0 + (v1 - v0) * t};
};
const Cam: React.FC<{f: number}> = ({f}) => {
  const {camera} = useThree(), c = camAt(f), cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.p); cam.fov = c.fov; cam.lookAt(...c.l); cam.near = 0.05; cam.far = 200; cam.updateProjectionMatrix();
  return null;
};
const Fire: React.FC<{f: number; at: V; cam: V}> = ({f, at, cam}) => {
  const fl = 1 + Math.sin(f * 0.9) * 0.12 + Math.sin(f * 2.3) * 0.08;
  return (
    <group position={at}>
      <pointLight position={[0, 1.25, 0]} color="#ff8a3a" intensity={4.5 * fl} distance={6} decay={1.8} castShadow />
      {[0, 1, 2].map((i) => <Flame key={i} f={f} i={i} cam={cam} />)}
      {[...Array(10)].map((_, i) => { const t = ((f + i * 17) % 60) / 60; return <mesh key={'s' + i} position={[Math.sin(i * 3 + t * 6) * 0.25, 1.1 + t * 2.2, Math.cos(i * 2) * 0.2]} scale={0.02 * (1 - t)}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>; })}
    </group>
  );
};
const Sign: React.FC = () => {
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 140; const x = c.getContext('2d')!;
    x.fillStyle = '#1b1416'; x.fillRect(0, 0, 1024, 140); x.font = 'bold 104px Anton, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ff4a3a'; x.fillText('SECTOR 9', 512, 74);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  return <mesh position={[0, 9.4, -10.72]}><planeGeometry args={[7, 0.96]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
};
const SkyDome: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 v; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = clamp(v.y, 0.0, 1.0); vec3 c = mix(vec3(0.16,0.19,0.36), vec3(0.03,0.04,0.11), pow(y, 0.55));
        vec3 q = floor(v * 420.0); float s = step(0.9975, h(q)) * smoothstep(0.05, 0.3, y); c += vec3(s) * 0.9;
        gl_FragColor = vec4(c, 1.0); }`}), []);
  return <mesh material={mat} scale={150}><sphereGeometry args={[1, 48, 24]} /></mesh>;
};
const FLAME = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="-100 -300 200 300"><defs><radialGradient id="g" cx="50%" cy="80%" r="70%"><stop offset="0" stop-color="#fff6c2"/><stop offset="0.35" stop-color="#ffc142"/><stop offset="0.8" stop-color="#ff5a1a"/><stop offset="1" stop-color="#d1300f"/></radialGradient></defs><path d="M0 -290 C30 -220 90 -170 80 -90 C74 -30 40 0 0 0 C-40 0 -76 -30 -80 -90 C-86 -150 -40 -170 -30 -230 C-10 -190 10 -200 0 -290 Z" fill="url(#g)"/></svg>');
const Flame: React.FC<{f: number; i: number; cam: V}> = ({f, i, cam}) => {
  const tex = useTex(FLAME); if (!tex) return null;
  const s = 0.34 + Math.sin(f * 0.8 + i * 2) * 0.05 + Math.sin(f * 1.9 + i) * 0.03, x = [-0.1, 0.1, 0][i];
  return <mesh position={[x, 0.88 + s * 0.5, [0.03, -0.03, 0.06][i]]} rotation={[0, Math.atan2(cam[0], cam[2]), Math.sin(f * 0.5 + i) * 0.12]} scale={[s * 0.6 * (i === 2 ? 1.2 : 0.9), s * (i === 2 ? 1.3 : 1), 1]}><planeGeometry /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>;
};
export const NIGHT_FRAMES = 180;
export const Night: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig(), c = camAt(f);
  const juno: V = [-0.9, 0, -1.7], teo: V = [0.35, 0, -1.9];
  const day = f < 20 ? 0 : spring({frame: f - 20, fps: 30, config: {damping: 12, stiffness: 160}});
  const eJ: Expr = f % 90 > 84 ? 'blink' : f > 120 ? 'worried' : 'calm';
  const eT: Expr = (f + 40) % 100 > 94 ? 'blink' : f > 140 ? 'worried' : 'grin';
  return (
    <AbsoluteFill style={{background: '#0b0d18'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15}}>
        <Cam f={f} /><Sky /><SkyDome />
        <fogExp2 attach="fog" args={['#1c2440', 0.045]} />
        <ambientLight color="#4a5a90" intensity={0.35} />
        <directionalLight position={[-8, 12, 6]} color="#8fa6ff" intensity={0.35} />
        <Ground /><Factory /><Fence />
        {/* sign over the garage */}
        <Sign />
        {[-5, 5].map((x) => <group key={x}><mesh position={[x, 4.6, -10.75]}><boxGeometry args={[0.5, 0.18, 0.2]} /><meshBasicMaterial color="#fff0d0" toneMapped={false} /></mesh><spotLight position={[x, 4.5, -10.4]} target-position={[x, 0, -9]} color="#ffd9a0" intensity={30} angle={0.7} penumbra={0.6} distance={9} decay={1.5} /></group>)}
        {/* street lamp with its pool of light */}
        <Model id="street_lamp_01" at={[2.4, 0, -2.6]} />
        <pointLight position={[2.4, 3.6, -2.6]} color="#ffc27a" intensity={14} distance={9} decay={1.7} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <mesh position={[2.4, 3.55, -2.6]}><sphereGeometry args={[0.13, 12, 10]} /><meshBasicMaterial color="#ffe2b0" toneMapped={false} /></mesh>
        {/* a floodlight on a stand washing the factory wall */}
        <Model id="flood_lights" name="flood_lights_standing_single_stand" at={[-4.5, 0, -7]} />
        <spotLight position={[-4.5, 1.8, -7.2]} target-position={[-3, 5, -11]} color="#cfe4ff" intensity={60} angle={0.6} penumbra={0.5} distance={14} decay={1.4} />
        <mesh position={[-4.5, 1.75, -7.25]}><boxGeometry args={[0.28, 0.2, 0.05]} /><meshBasicMaterial color="#e8f4ff" toneMapped={false} /></mesh>
        <Model id="barrel_stove" at={[-0.25, 0, -1.2]} />
        <Fire f={f} at={[-0.25, 0, -1.2]} cam={[c.p[0] + 0.25, c.p[1], c.p[2] + 1.2]} />
        <Model id="utility_box_01" at={[5.2, 0, -4.6]} rotY={-0.3} />
        <Model id="concrete_road_barrier" at={[-4.2, 0, -3.4]} rotY={0.4} />
        <Model id="concrete_road_barrier" at={[6.5, 0, -1.8]} rotY={-0.7} />
        <Model id="old_military_crate" at={[-1.6, 0, -0.6]} rotY={0.5} />
        <Model id="security_camera_01" at={[3.5, 5.2, -10.6]} rotY={0.6} />
        <Card who="juno" e={eJ} at={juno} h={1.55} cam={c.p} breathe={Math.sin(f * 0.12) * 0.008} />
        <Card who="teo" e={eT} at={teo} h={1.62} cam={c.p} breathe={Math.sin(f * 0.12 + 1) * 0.008} />
        <EffectComposer multisampling={Number(process.env.REMOTION_MSAA ?? 4)} frameBufferType={THREE.HalfFloatType}>
          <DepthOfField target={[-0.3, 1.4, -1.8]} worldFocusRange={2.2} bokehScale={Math.max(0, (f - 80) / 40) > 1 ? 4 : Math.max(0, (f - 80) / 40) * 4} resolutionScale={0.5} />
          <Bloom luminanceThreshold={0.92} luminanceSmoothing={0.15} intensity={1.0} mipmapBlur levels={6} />
          <Noise opacity={0.04} />
          <Vignette offset={0.3} darkness={0.7} />
        </EffectComposer>
      </ThreeCanvas>
      <div style={{position: 'absolute', top: 60, width, textAlign: 'center', fontFamily: 'Anton', fontSize: 190 * day, color: '#fff', WebkitTextStroke: `16px ${OUT}`, paintOrder: 'stroke fill', letterSpacing: 4}}>DAY 1</div>
    </AbsoluteFill>
  );
};
