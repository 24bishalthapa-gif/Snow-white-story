// "Paper diorama" in 3D: the channel's paper-and-ink look, built as a little stage set in three.js.
// Use it for scenes the flat 2D engine can't carry: a lake or harbour seen in depth, a landscape the camera
// flies over, ice, a battlefield across fields, a boat crossing. Everything is a function of the frame (no clocks).
//   - cut-out cards: flat shapes extruded a few units thick, toon-shaded, with a black "inverted hull" ink outline
//   - hills: a noise-displaced plane, toon-shaded in three flat bands
//   - water: a shader plane (painted colour bands, ink ripple lines, glints) over a mirrored copy of the scenery
//   - paper grain, vignette and a warm grade on top, so it cuts in with the 2D scenes
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';

const PAL = {ink: '#1E1712', grass: '#7d8f6a', grassD: '#5a6e4c', stone: '#BFB096', roof: '#A3302A', pine: '#3F5A3E', wood: '#6E5233',
  skyTop: '#9fb3bd', skyLow: '#e9dcc0', water: '#6f8f99', waterD: '#344f59', nightTop: '#141b2e', nightLow: '#3a4664'};

// three flat light bands for toon shading
const toonRamp = (() => { const d = new Uint8Array([70, 160, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

// deterministic value noise for terrain
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

// a card cut-out with an ink outline
const Card: React.FC<{shape: THREE.Shape; color: string; depth?: number; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number}> = ({shape, color, depth = 3, position, rotation, scale = 1}) => {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false}), [shape, depth]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo}><meshToonMaterial color={color} gradientMap={toonRamp} /></mesh>
      <mesh geometry={geo} scale={[1.03, 1.03, 1.2]} position={[0, 0, -depth * 0.1]}><meshBasicMaterial color={PAL.ink} side={THREE.BackSide} /></mesh>
    </group>
  );
};
const shp = (pts: [number, number][]) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => s.lineTo(p[0], p[1])); s.closePath(); return s; };
const PINE = shp([[0, 60], [18, 14], [6, 14], [6, 0], [-6, 0], [-6, 14], [-18, 14]]);
const KEEP = shp([[-22, 0], [22, 0], [22, 46], [26, 46], [26, 54], [-26, 54], [-26, 46], [-22, 46]]);
const TOWER = shp([[-9, 0], [9, 0], [9, 70], [0, 86], [-9, 70]]);
const BOAT = shp([[-16, 0], [16, 0], [22, 6], [-22, 6]]);

// the shore scenery (drawn twice: once upright, once mirrored under the water)
const Scenery: React.FC = () => (
  <group>
    <Hills />
    <Card shape={KEEP} color={PAL.stone} position={[30, 0, -120]} />
    <Card shape={TOWER} color={PAL.stone} position={[52, 0, -118]} />
    <Card shape={shp([[-11, 70], [11, 70], [0, 92]])} color={PAL.roof} position={[52, 0, -117]} />
    {[[-80, -100, 1.1], [-62, -130, 0.9], [-100, -140, 1.3], [-120, -95, 0.8], [110, -110, 1.0], [128, -140, 1.2]].map(([x, z, s], i) => (
      <Card key={i} shape={PINE} color={PAL.pine} position={[x, 0, z]} scale={s} />
    ))}
  </group>
);
const Hills: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 260, 120, 50); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const back = THREE.MathUtils.clamp((-z - 20) / 120, 0, 1); // flat near the water, rising behind
      p.setY(i, (vnoise(x / 70, z / 70) * 70 + vnoise(x / 25, z / 25) * 12) * back - 1);
    }
    g.computeVertexNormals(); return g;
  }, []);
  return <mesh geometry={geo} position={[0, 0, -170]}><meshToonMaterial color={PAL.grass} gradientMap={toonRamp} /></mesh>;
};

// the lake: posterised colour bands, ink ripple contours and glints, see-through enough to show the mirrored scenery
const waterVert = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const waterFrag = `
uniform float uT; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uSky; uniform vec3 uInk; uniform vec3 uCam; varying vec3 vW;
float h(vec2 p){ return sin(p.x*0.09+uT*0.7)*0.5 + sin(p.y*0.21-uT*1.1+p.x*0.03)*0.35 + sin((p.x+p.y)*0.37+uT*1.7)*0.15; }
void main(){
  vec3 v = normalize(uCam - vW);
  float fres = pow(1.0 - max(v.y, 0.0), 3.0);
  float k = clamp(0.15 + fres*0.55 + h(vW.xz)*0.08, 0.0, 1.0);
  k = floor(k*4.0)/4.0;                                   // painted bands, not a smooth gradient
  vec3 col = mix(uDeep, mix(uMid, uSky, k), 0.35 + k*0.65);
  float c = abs(fract(h(vW.xz*vec2(1.0,2.6))*3.0) - 0.5);  // ripple contours as thin ink lines
  float dist = length(uCam - vW);
  float line = smoothstep(0.035, 0.0, c) * smoothstep(420.0, 120.0, dist) * 0.55;
  col = mix(col, uInk, line);
  float g = step(0.996, fract(sin(dot(floor(vW.xz*0.5 + vec2(uT*0.6,0.0)), vec2(12.9,78.2)))*43758.5));
  col = mix(col, vec3(0.96,0.92,0.84), g*0.7);
  gl_FragColor = vec4(col, 0.72);
}`;
const Water: React.FC<{t: number; night?: boolean}> = ({t, night}) => {
  const {camera} = useThree();
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: waterVert, fragmentShader: waterFrag, transparent: true,
    uniforms: {uT: {value: 0}, uDeep: {value: new THREE.Color(PAL.waterD)}, uMid: {value: new THREE.Color(PAL.water)}, uSky: {value: new THREE.Color(PAL.skyLow)}, uInk: {value: new THREE.Color(PAL.ink)}, uCam: {value: new THREE.Vector3()}}}), []);
  mat.uniforms.uT.value = t;
  mat.uniforms.uCam.value.copy(camera.position);
  (mat.uniforms.uSky.value as THREE.Color).set(night ? PAL.nightLow : PAL.skyLow);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} material={mat}><planeGeometry args={[900, 400]} /></mesh>;
};
const Sky: React.FC<{night?: boolean}> = ({night}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false,
    uniforms: {top: {value: new THREE.Color()}, low: {value: new THREE.Color()}},
    vertexShader: `varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 top; uniform vec3 low; varying float y; void main(){ gl_FragColor = vec4(mix(low, top, clamp(y*2.2,0.0,1.0)),1.0);} `}), []);
  mat.uniforms.top.value.set(night ? PAL.nightTop : PAL.skyTop); mat.uniforms.low.value.set(night ? PAL.nightLow : PAL.skyLow);
  return <mesh material={mat}><sphereGeometry args={[900, 32, 16]} /></mesh>;
};
// camera keyed to frames, like camAt in the 2D engine
const Cam: React.FC<{f: number; vertical: boolean}> = ({f, vertical}) => {
  const {camera} = useThree();
  const p = interpolate(f, [0, 179], [0, 1], {easing: Easing.inOut(Easing.cubic), extrapolateRight: 'clamp'});
  camera.position.set(-60 + p * 90, 34 - p * 10, 150 - p * 40);
  camera.lookAt(10, 22, -110);
  (camera as THREE.PerspectiveCamera).fov = vertical ? 62 : 38; camera.far = 3000; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  return null;
};

export const Diorama: React.FC<{night?: boolean}> = ({night}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const t = Math.floor(f / 2) * 2 / 30; // on twos
  const V = height > width;
  return (
    <AbsoluteFill style={{background: PAL.skyLow}}>
      <ThreeCanvas width={width} height={height} linear flat>
        <Cam f={f} vertical={V} />
        <ambientLight intensity={night ? 0.5 : 1.3} />
        <directionalLight position={[-120, 160, 80]} intensity={night ? 0.8 : 2.2} color={night ? '#9fb0d8' : '#fff1d6'} />
        <Sky night={night} />
        <Scenery />
        <group scale={[1, -1, 1]}><Scenery /></group>
        <Water t={t} night={night} />
        <group position={[-20 + t * 3, 1, -10]} rotation={[0, 0, Math.sin(t * 1.3) * 0.03]}><Card shape={BOAT} color={PAL.wood} /></group>
      </ThreeCanvas>
      <Img src={staticFile(V ? 'vellum_v.jpg' : 'vellum.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.35}} />
      <Img src={staticFile(V ? 'grain_v.jpg' : 'grain.jpg')} style={{position: 'absolute', inset: 0, width, height, mixBlendMode: 'multiply', opacity: 0.6}} />
      <AbsoluteFill style={{background: '#f0d6a8', mixBlendMode: 'multiply', opacity: 0.12}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(30,23,18,0) 55%, rgba(30,23,18,0.5) 100%)'}} />
    </AbsoluteFill>
  );
};
