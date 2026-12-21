// Style probe: toon-shaded 3D street at dusk, capsule characters with flat faces, ink outlines, haze, long shadows.
// Everything is a function of the frame number.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

const INK = '#1b1820';
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

const Toon: React.FC<{color: string}> = ({color}) => <meshToonMaterial color={color} gradientMap={ramp} />;
const Hull: React.FC<{s?: number}> = () => <meshBasicMaterial color={INK} side={THREE.BackSide} />;

// a shape with an inverted-hull ink outline
const Inked: React.FC<{geo: THREE.BufferGeometry; color: string; pos?: [number, number, number]; rot?: [number, number, number]; scl?: [number, number, number]; line?: number; flat?: boolean; recv?: boolean}> = ({geo, color, pos, rot, scl = [1, 1, 1], line = 0.06, flat, recv = true}) => (
  <group position={pos} rotation={rot} scale={scl}>
    <mesh geometry={geo} castShadow={!flat} receiveShadow={recv && !flat}>{flat ? <meshBasicMaterial color={color} /> : <Toon color={color} />}</mesh>
    <mesh geometry={geo} scale={[1 + line / scl[0], 1 + line / scl[1], 1 + line / scl[2]]}><Hull /></mesh>
  </group>
);

const G = {
  sphere: new THREE.SphereGeometry(1, 40, 24),
  capsule: new THREE.CapsuleGeometry(0.55, 0.8, 8, 24),
  stick: new THREE.CylinderGeometry(0.06, 0.06, 1, 10),
  cap: new THREE.SphereGeometry(1.05, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.3),
  brim: new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24),
  topHat: new THREE.CylinderGeometry(0.62, 0.62, 1.1, 24),
  hatBrim: new THREE.CylinderGeometry(1.05, 1.05, 0.08, 32),
  box: new THREE.BoxGeometry(1, 1, 1),
};

type CharProps = {pos: [number, number, number]; rotY?: number; body: string; skin?: string; hat?: 'cap' | 'top'; hatColor?: string; f: number; walk?: boolean; blinkAt?: number; look?: number; scale?: number};
const Character: React.FC<CharProps> = ({pos, rotY = 0, body, skin = '#f3ece2', hat, hatColor = '#3d4f7a', f, walk, blinkAt = 0, look = 0, scale = 1}) => {
  const swing = walk ? Math.sin(f * 0.32) * 0.55 : 0;
  const bob = walk ? Math.abs(Math.sin(f * 0.32)) * 0.06 : Math.sin(f * 0.08) * 0.015;
  const blink = (f + blinkAt) % 96 < 4 ? 0.12 : 1;
  const leg = (x: number, a: number) => (
    <group position={[x, 1.25, 0]} rotation={[a, 0, 0]}>
      <mesh geometry={G.stick} position={[0, -0.55, 0]} scale={[1, 1.1, 1]} castShadow><meshBasicMaterial color={INK} /></mesh>
      <mesh geometry={G.sphere} position={[0, -1.1, 0.06]} scale={[0.11, 0.07, 0.16]}><meshBasicMaterial color={INK} /></mesh>
    </group>
  );
  const arm = (x: number, a: number) => (
    <group position={[x, 2.15, 0]} rotation={[a, 0, x > 0 ? 0.25 : -0.25]}>
      <mesh geometry={G.stick} position={[0, -0.5, 0]} castShadow><meshBasicMaterial color={INK} /></mesh>
    </group>
  );
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {leg(-0.22, swing)}{leg(0.22, -swing)}
      {arm(-0.58, -swing * 0.7)}{arm(0.58, swing * 0.7)}
      <Inked geo={G.capsule} color={body} pos={[0, 1.85, 0]} />
      <group position={[0, 3.25, 0]} rotation={[0, look, 0]}>
        <Inked geo={G.sphere} color={skin} recv={false} />
        {[-0.32, 0.32].map((x) => (
          <group key={x} position={[x, 0.08, 0.9]} scale={[1, blink, 1]}>
            <Inked geo={G.sphere} color="#ffffff" scl={[0.22, 0.27, 0.12]} line={0.04} flat />
            <mesh geometry={G.sphere} position={[0, -0.02, 0.12]} scale={[0.065, 0.075, 0.03]}><meshBasicMaterial color={INK} /></mesh>
          </group>
        ))}
        <mesh geometry={G.box} position={[0, -0.38, 0.93]} scale={[0.24, 0.035, 0.03]}><meshBasicMaterial color={INK} /></mesh>
        {hat === 'cap' && (<>
          <Inked geo={G.cap} color={hatColor} line={0.05} />
          <Inked geo={G.brim} color={hatColor} pos={[0, 0.62, 0.72]} rot={[0.55, 0, 0]} scl={[1, 1, 1.1]} line={0.05} />
        </>)}
        {hat === 'top' && (<>
          <Inked geo={G.hatBrim} color={hatColor} pos={[0, 0.82, 0]} rot={[-0.08, 0, 0]} />
          <Inked geo={G.topHat} color={hatColor} pos={[0, 1.38, 0]} rot={[-0.08, 0, 0]} />
        </>)}
      </group>
    </group>
  );
};

// a simple town house: plaster box, ink edges, cornice, lit and dark windows facing the street
const House: React.FC<{x: number; z: number; side: 1 | -1; i: number}> = ({x, z, side, i}) => {
  const h = 7 + Math.floor(hash(i * 3.1) * 3) * 2.2, w = 5.6, d = 6;
  const cols = ['#9c5b48', '#b98d6a', '#7a6a5e', '#a7745a', '#6f7b78'];
  const col = cols[Math.floor(hash(i * 7.7) * cols.length)];
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(d, h, w)), [h]);
  const face = x + side * (d / 2 + 0.03);
  const wins: React.ReactNode[] = [];
  for (let r = 0; r < Math.floor((h - 1.5) / 2.2); r++) for (let c = 0; c < 2; c++) {
    const lit = hash(i * 13 + r * 5 + c) > 0.45;
    wins.push(
      <group key={`${r}-${c}`} position={[face, 1.9 + r * 2.2, z + (c - 0.5) * 2.4]} rotation={[0, side * Math.PI / 2, 0]}>
        <mesh position={[0, 0, -0.01]}><planeGeometry args={[1.25, 1.55]} /><meshBasicMaterial color={INK} /></mesh>
        <mesh><planeGeometry args={[1.05, 1.35]} /><meshBasicMaterial color={lit ? '#ffc56e' : '#3a3746'} /></mesh>
        <mesh position={[0, 0, 0.01]}><planeGeometry args={[0.07, 1.35]} /><meshBasicMaterial color={INK} /></mesh>
      </group>,
    );
  }
  return (
    <group>
      <mesh position={[x, h / 2, z]} scale={[d, h, w]} geometry={G.box} castShadow receiveShadow><Toon color={col} /></mesh>
      <lineSegments geometry={edges} position={[x, h / 2, z]}><lineBasicMaterial color={INK} /></lineSegments>
      <Inked geo={G.box} color="#d8c7ae" pos={[x + side * 0.25, h + 0.15, z]} scl={[d + 0.5, 0.35, w + 0.1]} line={0.08} />
      <Inked geo={G.box} color="#4f3b33" pos={[face, 1.1, z - 1.9 * side]} rot={[0, side * Math.PI / 2, 0]} scl={[1.2, 2.2, 0.08]} line={0.08} />
      {wins}
    </group>
  );
};

// lamp post with a fake glow (the single bright accent)
const glowTex = (() => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,200,110,1)'); r.addColorStop(0.3, 'rgba(255,170,80,0.45)'); r.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const Lamp: React.FC<{x: number; z: number}> = ({x, z}) => (
  <group position={[x, 0, z]}>
    <mesh geometry={G.stick} position={[0, 2.6, 0]} scale={[1.3, 5.2, 1.3]} castShadow><meshBasicMaterial color={INK} /></mesh>
    <mesh geometry={G.sphere} position={[0, 5.3, 0]} scale={0.28}><meshBasicMaterial color="#ffd27a" /></mesh>
    <sprite position={[0, 5.3, 0]} scale={4.5}><spriteMaterial map={glowTex} blending={THREE.AdditiveBlending} depthWrite={false} transparent fog={false} /></sprite>
  </group>
);

const Sky: React.FC = () => {
  const mat = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `varying float y; void main(){ vec3 low = vec3(0.95,0.74,0.53); vec3 mid = vec3(0.78,0.62,0.62); vec3 top = vec3(0.36,0.45,0.62);
      float t = clamp(y*2.5,0.0,1.0); gl_FragColor = vec4(t<0.4? mix(low,mid,t/0.4) : mix(mid,top,(t-0.4)/0.6),1.0);} `}), []);
  return <mesh material={mat}><sphereGeometry args={[400, 32, 16]} /></mesh>;
};

const Cam: React.FC<{f: number}> = ({f}) => {
  const {camera} = useThree();
  const p = interpolate(f, [0, 89], [0, 1], {easing: Easing.inOut(Easing.cubic), extrapolateRight: 'clamp'});
  camera.position.set(1.6 - p * 0.6, 3.6 - p * 0.3, 15 - p * 3);
  camera.lookAt(-0.4, 3.0, -4);
  const c = camera as THREE.PerspectiveCamera; c.fov = 58; c.far = 1000; c.updateProjectionMatrix();
  return null;
};

export const ToonTest: React.FC = () => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const walkZ = interpolate(f, [0, 89], [-9, -4.5]);
  return (
    <AbsoluteFill style={{background: '#f2bd86'}}>
      <ThreeCanvas width={width} height={height} linear flat shadows>
        <Cam f={f} />
        <fog attach="fog" args={['#d9a98a', 14, 75]} />
        <ambientLight intensity={1.5} color="#d6c6dc" />
        <directionalLight position={[-28, 11, 26]} intensity={2.1} color="#ffd8a8" castShadow
          shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={120} shadow-bias={-0.0015} />
        <Sky />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow><planeGeometry args={[60, 120]} /><Toon color="#8d8790" /></mesh>
        {[-1, 1].map((s) => <Inked key={s} geo={G.box} color="#a79a8c" pos={[s * 4.9, 0.12, -30]} scl={[2.2, 0.24, 120]} line={0.02} />)}
        {Array.from({length: 9}).map((_, i) => <House key={`l${i}`} x={-9} z={6 - i * 6} side={1} i={i} />)}
        {Array.from({length: 9}).map((_, i) => <House key={`r${i}`} x={9} z={6 - i * 6} side={-1} i={i + 20} />)}
        {[4, -10, -24, -38].map((z, i) => <Lamp key={z} x={i % 2 ? 4.6 : -4.6} z={z} />)}
        <Character pos={[-1.2, 0, 4]} rotY={0.25} body="#2f6f6a" hat="cap" hatColor="#c9772f" f={f} look={interpolate(f, [30, 45], [0.4, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
        <Character pos={[1.2, 0, walkZ]} rotY={-0.15} body="#53485f" hat="top" hatColor="#262230" skin="#ead7c3" f={f} walk blinkAt={40} />
        <Character pos={[-4.6, 0.24, -16]} rotY={0.6} body="#8a4b3c" f={f} blinkAt={20} scale={0.9} />
        <Character pos={[4.9, 0.24, -22]} rotY={-0.8} body="#4f6a86" hat="cap" hatColor="#55606e" f={f} blinkAt={70} scale={0.9} />
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(20,15,25,0) 55%, rgba(20,15,25,0.45) 100%)'}} />
      <div style={{position: 'absolute', top: height * 0.07, left: 0, right: 0, textAlign: 'center', fontFamily: 'DejaVu Sans, sans-serif', fontWeight: 800, fontSize: width * 0.045, color: '#fff', letterSpacing: 2, opacity: 0.9}}>DAY 1</div>
      <div style={{position: 'absolute', top: height * 0.62, left: 0, right: 0, textAlign: 'center', fontFamily: 'DejaVu Sans, sans-serif', fontWeight: 900, fontSize: width * 0.085, color: '#fff', WebkitTextStroke: `${width * 0.012}px #111`, paintOrder: 'stroke fill'}}>street.</div>
    </AbsoluteFill>
  );
};
