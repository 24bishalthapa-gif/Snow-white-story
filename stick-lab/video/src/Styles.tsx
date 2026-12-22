// Character style options for the tiny-world series: six different looks, each with its own hero, all standing
// on the same 2 mm patch of soil in the grass forest so they can be compared fairly. Frame i shows style i.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, staticFile} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Lens} from './cine';
import {V3, CamS, FCam, yawTo, rnd} from './stage';
import {Blades, Grains, Clumps, Lawn, Sun} from './Tiny';
import {Model} from './Night';
import {INK} from './cast/draw';

const H = 0.0026; // hero height in metres (about an ant's length)
// ---------------------------------------------------------------- 2D heroes, drawn on a canvas (units: 1 = 1/100 of the hero's height)
type Draw = (c: CanvasRenderingContext2D) => void;
const ell = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
const ink = (c: CanvasRenderingContext2D, col: string, w = 1.6) => { c.fillStyle = col; c.fill(); c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); };
// A. STICKER POP: Moko, a chubby explorer with a miner's lamp and a huge backpack; die-cut white edge, gloss, shadow
const moko: Draw = (c) => {
  ell(c, 22, -52, 26, 30); ink(c, '#ff8a2a'); c.beginPath(); c.roundRect(4, -92, 36, 12, 6); ink(c, '#4aa3ff'); // backpack + rolled mat
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 11 - 7, -22, 14, 22, 5); ink(c, '#2b2f4a'); ell(c, s * 12, -2, 11, 6); ink(c, '#5a3a2a'); }
  c.beginPath(); c.roundRect(-24, -60, 48, 42, 18); ink(c, '#2ec4b6'); c.beginPath(); c.roundRect(-24, -34, 48, 6, 2); ink(c, '#1f8f86', 1.2);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 20, -54); c.quadraticCurveTo(s * 34, -44, s * 30, -30); c.lineWidth = 11; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 8; c.strokeStyle = '#2ec4b6'; c.stroke(); ell(c, s * 30, -29, 5.5, 5.5); ink(c, '#ffd9b8', 1.4); }
  ell(c, 0, -82, 30, 27); ink(c, '#ffd9b8', 1.8);
  c.beginPath(); c.moveTo(-31, -86); c.quadraticCurveTo(-30, -116, 0, -117); c.quadraticCurveTo(30, -116, 31, -86); c.closePath(); ink(c, '#ffd23a', 1.8); c.beginPath(); c.roundRect(-33, -89, 66, 7, 3); ink(c, '#e0b020', 1.4);
  ell(c, 0, -104, 8, 7); ink(c, '#fff6c8', 1.4); c.save(); c.shadowColor = '#fff2a0'; c.shadowBlur = 14; ell(c, 0, -104, 5, 4.5); c.fillStyle = '#ffffff'; c.fill(); c.restore();
  for (const s of [-1, 1]) { ell(c, s * 11, -76, 7.5, 9.5); c.fillStyle = INK; c.fill(); ell(c, s * 11 + 2.5, -80, 2.8, 3.2); c.fillStyle = '#fff'; c.fill(); ell(c, s * 11 - 2.5, -72, 1.3, 1.3); c.fill(); ell(c, s * 21, -66, 5, 3); c.fillStyle = 'rgba(255,110,110,0.5)'; c.fill(); }
  c.beginPath(); c.moveTo(-6, -64); c.quadraticCurveTo(0, -58, 6, -64); c.lineWidth = 1.8; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
};
// B. FELT: Nib, a stitched felt kid in a knitted ear-flap hat with button eyes
const nib: Draw = (c) => {
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 10 - 6, -26, 12, 26, 5); ink(c, '#6b4f8a', 1.4); ell(c, s * 11, -2, 9, 5); ink(c, '#3a2a3a', 1.2); }
  c.beginPath(); c.moveTo(-22, -62); c.quadraticCurveTo(-28, -20, -20, -22); c.lineTo(20, -22); c.quadraticCurveTo(28, -20, 22, -62); c.quadraticCurveTo(0, -70, -22, -62); ink(c, '#58a06a', 1.6);
  for (let i = -16; i <= 16; i += 4) { c.beginPath(); c.moveTo(i, -24); c.lineTo(i, -30); c.lineWidth = 1; c.strokeStyle = 'rgba(20,40,20,0.5)'; c.stroke(); }
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 20, -58); c.quadraticCurveTo(s * 32, -46, s * 28, -32); c.lineWidth = 10; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#58a06a'; c.stroke(); ell(c, s * 28, -30, 6, 6); ink(c, '#e65a5a', 1.3); }
  c.beginPath(); c.roundRect(-27, -106, 54, 46, 20); ink(c, '#f3c8a8', 1.8);
  // the knitted hat with ear flaps and a pompom
  c.beginPath(); c.moveTo(-30, -84); c.quadraticCurveTo(-30, -122, 0, -122); c.quadraticCurveTo(30, -122, 30, -84); c.lineTo(28, -66); c.lineTo(20, -70); c.lineTo(20, -86); c.lineTo(-20, -86); c.lineTo(-20, -70); c.lineTo(-28, -66); c.closePath(); ink(c, '#d9483b', 1.8);
  for (let x = -26; x <= 26; x += 6) for (let y = -118; y <= -90; y += 6) { c.beginPath(); c.moveTo(x - 2, y - 2); c.lineTo(x, y + 1); c.lineTo(x + 2, y - 2); c.lineWidth = 0.9; c.strokeStyle = 'rgba(120,20,20,0.6)'; c.stroke(); }
  c.beginPath(); c.roundRect(-30, -92, 60, 7, 3); ink(c, '#f2e6d0', 1.2); ell(c, 0, -126, 8, 8); ink(c, '#f2e6d0', 1.4);
  for (const s of [-1, 1]) { ell(c, s * 11, -76, 7, 7); ink(c, '#2b2b33', 1.2); for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { ell(c, s * 11 + dx, -76 + dy, 1, 1); c.fillStyle = '#6a6a78'; c.fill(); } ell(c, s * 20, -66, 5, 3.5); c.fillStyle = '#f08a9a'; c.fill(); }
  c.beginPath(); c.moveTo(-8, -64); c.lineTo(8, -64); c.lineWidth = 1.3; c.strokeStyle = INK; c.stroke(); for (let x = -6; x <= 6; x += 4) { c.beginPath(); c.moveTo(x, -66.5); c.lineTo(x, -61.5); c.stroke(); }
};
// F. INK & GLOW: Wisp, a pure ink silhouette with glowing eyes and one bright scarf
const wisp: Draw = (c) => {
  const B = '#0b0b12';
  c.beginPath(); c.moveTo(-14, -44); c.quadraticCurveTo(-40, -50, -58, -40); c.quadraticCurveTo(-44, -36, -40, -30); c.quadraticCurveTo(-30, -38, -14, -36); c.closePath(); c.fillStyle = '#29f0c8'; c.fill(); // scarf tail flying
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 7, -34); c.lineTo(s * 9, -2); c.lineWidth = 7; c.strokeStyle = B; c.lineCap = 'round'; c.stroke(); ell(c, s * 11, -1.5, 7, 3); c.fillStyle = B; c.fill(); }
  c.beginPath(); c.moveTo(-16, -60); c.quadraticCurveTo(-20, -30, -14, -30); c.lineTo(14, -30); c.quadraticCurveTo(20, -30, 16, -60); c.closePath(); c.fillStyle = B; c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 14, -56); c.quadraticCurveTo(s * 24, -46, s * 22, -32); c.lineWidth = 6; c.strokeStyle = B; c.stroke(); }
  ell(c, 0, -80, 24, 23); c.fillStyle = B; c.fill();
  c.beginPath(); c.moveTo(-10, -100); c.quadraticCurveTo(-4, -124, 8, -118); c.quadraticCurveTo(0, -112, 4, -102); c.closePath(); c.fill(); c.beginPath(); c.moveTo(4, -101); c.quadraticCurveTo(18, -118, 24, -108); c.quadraticCurveTo(16, -106, 14, -98); c.fill(); // hair tufts
  c.beginPath(); c.roundRect(-19, -60, 38, 9, 4); c.fillStyle = '#29f0c8'; c.fill();
  c.save(); c.shadowColor = '#bffcff'; c.shadowBlur = 18; for (const s of [-1, 1]) { ell(c, s * 9, -80, 5.5, 7.5); c.fillStyle = '#ffffff'; c.fill(); } c.restore();
  for (const s of [-1, 1]) { ell(c, s * 9 + 1.5, -79, 2.4, 3.2); c.fillStyle = B; c.fill(); }
};
const DRAW2D: Record<string, {draw: Draw; sticker?: boolean; felt?: boolean; glow?: boolean}> = {moko: {draw: moko, sticker: true}, nib: {draw: nib, felt: true}, wisp: {draw: wisp, glow: true}};
const Card2D: React.FC<{who: string; cam: CamS; at: V3}> = ({who, cam, at}) => {
  const tex = useMemo(() => {
    const def = DRAW2D[who], W = 1000, Hc = 1200, K = 7, cv = document.createElement('canvas'); cv.width = W; cv.height = Hc;
    const art = document.createElement('canvas'); art.width = W; art.height = Hc; const a = art.getContext('2d')!;
    a.translate(W / 2, Hc - 40); a.scale(K, K); def.draw(a);
    const c = cv.getContext('2d')!;
    if (def.felt) { // fuzz: fine fibres over the felt, kept inside the shape
      const fz = document.createElement('canvas'); fz.width = W; fz.height = Hc; const z = fz.getContext('2d')!; z.drawImage(art, 0, 0); z.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 26000; i++) { const x = rnd(i) * W, y = rnd(i + 7e4) * Hc, l = 3 + rnd(i + 3e4) * 6, an = rnd(i + 5e4) * 6.3; z.beginPath(); z.moveTo(x, y); z.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); z.lineWidth = 1; z.strokeStyle = rnd(i + 9e4) > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; z.stroke(); }
      a.clearRect(-W, -Hc, W * 3, Hc * 3); a.setTransform(1, 0, 0, 1, 0, 0); a.drawImage(fz, 0, 0);
      // stitches just inside the outline
      const st = document.createElement('canvas'); st.width = W; st.height = Hc; const sz = st.getContext('2d')!; sz.drawImage(art, 0, 0); sz.globalCompositeOperation = 'source-in'; sz.fillStyle = '#fff'; sz.fillRect(0, 0, W, Hc);
    }
    if (def.sticker) { // die-cut white border + soft shadow
      for (let i = 0; i < 24; i++) { const an = (i / 24) * Math.PI * 2; c.drawImage(art, Math.cos(an) * 22, Math.sin(an) * 22); }
      c.globalCompositeOperation = 'source-in'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, Hc); c.globalCompositeOperation = 'destination-over';
      c.filter = 'blur(10px)'; c.globalAlpha = 0.35; c.drawImage(cv, 12, 16); c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    c.drawImage(art, 0, 0);
    if (def.sticker) { c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, W, Hc); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0.22)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, Hc); c.globalCompositeOperation = 'source-over'; }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, [who]);
  const w = H * (1000 / 7 / 100) * 0.83, h = H * (1200 / 7 / 100) * 0.83;
  return (
    <group position={at} rotation={[0, yawTo(cam, at), 0]}>
      <mesh position={[0, h / 2 - H * 0.047, 0]} scale={[w, h, 1]} castShadow customDepthMaterial={new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5})}>
        <planeGeometry /><meshLambertMaterial map={tex} alphaTest={0.4} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={who === 'wisp' ? 0.05 : 0.22} />
      </mesh>
    </group>
  );
};
// ---------------------------------------------------------------- 3D heroes (modelled in units of 1/100 of the hero's height)
const fingerprint = () => { // a bump map of fingerprint whorls for clay
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 9; k++) { const cx = rnd(k) * 512, cy = rnd(k + 9) * 512; for (let r = 4; r < 120; r += 5) { x.beginPath(); x.ellipse(cx, cy, r, r * 0.7, rnd(k + 3) * 3, 0, Math.PI * 2); x.lineWidth = 1.6; x.strokeStyle = r % 10 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)'; x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
const lumpy = (g: THREE.BufferGeometry, k: number, seed: number) => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + k * (Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 2) * Math.sin(z * 3.3 + seed * 3)); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; };
// C. CLAY: Gus, a plasticine mechanic with a big nose, a bead-eyed squint, a wrench
const Gus: React.FC = () => {
  const m = useMemo(() => { const b = fingerprint(); const mk = (c: string) => new THREE.MeshStandardMaterial({color: c, roughness: 0.82, bumpMap: b, bumpScale: 0.6});
    return {skin: mk('#f0a878'), suit: mk('#3d7be0'), red: mk('#e2463a'), dark: mk('#2a2430'), white: new THREE.MeshStandardMaterial({color: '#fbfbf4', roughness: 0.25}), metal: new THREE.MeshStandardMaterial({color: '#b8bcc4', roughness: 0.3, metalness: 0.7, bumpMap: b, bumpScale: 0.2})}; }, []);
  const g = useMemo(() => ({sph: lumpy(new THREE.SphereGeometry(1, 40, 30), 0.035, 1), sph2: lumpy(new THREE.SphereGeometry(1, 40, 30), 0.03, 4), cap: new THREE.CapsuleGeometry(1, 2, 8, 16)}), []);
  return (
    <group>
      {[-1, 1].map((s) => <group key={s}><mesh geometry={g.cap} material={m.suit} position={[s * 10, 14, 0]} scale={[6, 5, 6]} castShadow /><mesh geometry={g.sph} material={m.dark} position={[s * 11, 3.5, 3]} scale={[8, 4.5, 11]} castShadow /></group>)}
      <mesh geometry={g.sph} material={m.suit} position={[0, 38, 0]} scale={[22, 21, 18]} castShadow />
      <mesh geometry={g.sph2} material={m.red} position={[0, 30, 0]} scale={[23.5, 5, 19]} />
      {[-1, 1].map((s) => <group key={'a' + s}><mesh geometry={g.cap} material={m.suit} position={[s * 24, 40, 2]} rotation={[0, 0, s * 0.9]} scale={[5, 5, 5]} castShadow /><mesh geometry={g.sph} material={m.skin} position={[s * 31, 30, 4]} scale={6} castShadow /></group>)}
      <group position={[33, 30, 6]} rotation={[0.2, 0, -0.5]}><mesh material={m.metal} position={[0, 12, 0]} scale={[2.2, 14, 1.6]} castShadow><boxGeometry /></mesh><mesh geometry={g.sph} material={m.metal} position={[0, 20, 0]} scale={[4.5, 4.5, 2]} /></group>
      <mesh geometry={g.sph2} material={m.skin} position={[0, 72, 0]} scale={[21, 20, 19]} castShadow />
      <mesh geometry={g.sph} material={m.skin} position={[0, 68, 18]} scale={[7.5, 6.5, 7]} castShadow />
      {[-1, 1].map((s) => <group key={'e' + s}><mesh material={m.white} position={[s * 8, 78, 15]} scale={[5, 5.6, 3]}><sphereGeometry args={[1, 24, 18]} /></mesh><mesh material={m.dark} position={[s * 8 + 0.8, 77.5, 17.6]} scale={2.2}><sphereGeometry args={[1, 16, 12]} /></mesh></group>)}
      <mesh geometry={g.cap} material={m.dark} position={[0, 85, 14]} rotation={[0, 0, Math.PI / 2]} scale={[2.2, 5.5, 2.2]} castShadow />
      <mesh geometry={g.sph2} material={m.dark} position={[0, 61, 15]} scale={[10, 3.2, 4]} castShadow />
      <mesh geometry={g.sph2} material={m.red} position={[0, 86, -2]} scale={[21.5, 9, 20]} castShadow /><mesh geometry={g.sph} material={m.red} position={[0, 82, 16]} scale={[14, 2.2, 9]} castShadow />
    </group>
  );
};
// D. ORIGAMI: Fold, a folded-paper wanderer: faceted head, a paper-boat hat, a triangle cloak
const Fold: React.FC = () => {
  const paper = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(120,100,80,${rnd(i) * 0.06})`; x.fillRect(rnd(i + 1) * 256, rnd(i + 2) * 256, 2, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, []);
  const mk = (c: string) => new THREE.MeshStandardMaterial({color: c, map: paper, roughness: 0.95, flatShading: true, side: THREE.DoubleSide});
  const m = useMemo(() => ({cream: mk('#f4ead6'), blue: mk('#3f6fd8'), red: mk('#e8503f'), yellow: mk('#f3c23b'), ink: new THREE.MeshBasicMaterial({color: '#1c1826'})}), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      {[-1, 1].map((s) => <mesh key={s} material={m.cream} position={[s * 6, 10, 0]} scale={[3, 10, 3]} castShadow><coneGeometry args={[1, 2, 4]} /></mesh>)}
      <mesh material={m.blue} position={[0, 34, 0]} rotation={[0, Math.PI / 4, 0]} scale={[24, 30, 24]} castShadow><coneGeometry args={[1, 1, 4]} /></mesh>
      <mesh material={m.red} position={[0, 48, 0]} rotation={[0, Math.PI / 4, 0]} scale={[12, 4, 12]} castShadow><cylinderGeometry args={[1, 1.2, 1, 4]} /></mesh>
      {[-1, 1].map((s) => <mesh key={'a' + s} material={m.blue} position={[s * 15, 38, 2]} rotation={[0, 0, s * 0.5]} scale={[3, 14, 3]} castShadow><coneGeometry args={[1, 2, 3]} /></mesh>)}
      <mesh material={m.cream} position={[0, 68, 0]} scale={[17, 18, 16]} castShadow><icosahedronGeometry args={[1, 0]} /></mesh>
      {[-1, 1].map((s) => <mesh key={'e' + s} material={m.ink} position={[s * 6, 70, 14.8]} scale={[2.6, 3.4, 1]}><circleGeometry args={[1, 6]} /></mesh>)}
      <mesh material={m.ink} position={[0, 62, 15.4]} scale={[3, 1.2, 1]}><circleGeometry args={[1, 3]} /></mesh>
      <group position={[0, 84, 0]}>
        <mesh material={m.yellow} rotation={[0, 0, 0]} scale={[26, 9, 1]} castShadow><cylinderGeometry args={[0.5, 1, 1, 4, 1, true]} /></mesh>
        <mesh material={m.yellow} position={[0, 9, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 0.1, 12]} castShadow><coneGeometry args={[1, 1, 3]} /></mesh>
      </group>
    </group>
  );
};
// E. POCKET CREW: Button, a sewing button with googly eyes, thread limbs and a needle for a staff
const ButtonKid: React.FC = () => {
  const m = useMemo(() => ({plastic: new THREE.MeshPhysicalMaterial({color: '#e8463c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1}), thread: new THREE.MeshStandardMaterial({color: '#f6efe0', roughness: 0.9}),
    white: new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.1, clearcoat: 1, transmission: 0, }), black: new THREE.MeshStandardMaterial({color: '#111', roughness: 0.3}), steel: new THREE.MeshStandardMaterial({color: '#d8dde4', roughness: 0.15, metalness: 1})}), []);
  const tube = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 8, false);
  const g = useMemo(() => ({legL: tube([[-6, 34, 0], [-9, 18, 2], [-8, 4, 0]], 1.4), legR: tube([[6, 34, 0], [10, 18, 1], [9, 4, 0]], 1.4), armL: tube([[-26, 58, 0], [-34, 48, 3], [-32, 36, 5]], 1.3), armR: tube([[26, 58, 0], [34, 66, 3], [36, 74, 5]], 1.3)}), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <mesh geometry={g.legL} material={m.thread} castShadow /><mesh geometry={g.legR} material={m.thread} castShadow />
      {[-8, 9].map((x) => <mesh key={x} material={m.thread} position={[x, 3, 1]} scale={[4.5, 3, 5]} castShadow><sphereGeometry args={[1, 16, 12]} /></mesh>)}
      <group position={[0, 58, 0]}>
        <mesh material={m.plastic} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[27, 27, 7, 48]} /></mesh>
        <mesh material={m.plastic} position={[0, 0, 3.4]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[22, 3, 12, 48]} /></mesh>
        {[[-6, -6], [6, -6], [-6, -16], [6, -16]].map(([x, y], i) => <mesh key={i} material={m.black} position={[x, y + 6, 3.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[2.6, 2.6, 0.5, 16]} /></mesh>)}
        {[-1, 1].map((s) => <group key={s} position={[s * 10, 10, 4.5]}><mesh material={m.white} scale={[8, 8, 3]}><sphereGeometry args={[1, 24, 16]} /></mesh><mesh material={m.black} position={[s * 1.5 + 1, -2, 2.6]} scale={[3.6, 3.6, 1]}><sphereGeometry args={[1, 16, 12]} /></mesh></group>)}
      </group>
      <mesh geometry={g.armL} material={m.thread} castShadow /><mesh geometry={g.armR} material={m.thread} castShadow />
      <group position={[37, 40, 6]} rotation={[0, 0, -0.08]}><mesh material={m.steel} position={[0, 30, 0]} castShadow><cylinderGeometry args={[0.9, 1.3, 70, 12]} /></mesh><mesh material={m.steel} position={[0, 66, 0]}><torusGeometry args={[2, 0.6, 8, 16]} /></mesh></group>
    </group>
  );
};
const Hero3D: React.FC<{who: string; cam: CamS; at: V3}> = ({who, cam, at}) => (
  <group position={at} rotation={[0, yawTo(cam, at) * 0.55, 0]} scale={H / 100}>
    {who === 'gus' ? <Gus /> : who === 'fold' ? <Fold /> : <ButtonKid />}
  </group>
);
// ---------------------------------------------------------------- the board
const STYLES = [
  {key: 'moko', name: 'A · STICKER POP', who: 'Moko, the explorer', note: 'bold flat colours, a die-cut white edge, glossy'},
  {key: 'nib', name: 'B · FELT PUPPET', who: 'Nib, the knitter', note: 'fuzzy felt, button eyes, stitches'},
  {key: 'gus', name: 'C · CLAY', who: 'Gus, the mechanic', note: 'plasticine with fingerprints, stop-motion feel'},
  {key: 'fold', name: 'D · ORIGAMI', who: 'Fold, the wanderer', note: 'folded paper, sharp facets'},
  {key: 'button', name: 'E · POCKET CREW', who: 'Button, the tiny knight', note: 'everyday objects come alive: googly eyes, thread limbs'},
  {key: 'wisp', name: 'F · INK & GLOW', who: 'Wisp, the shadow', note: 'a pure silhouette with glowing eyes and one bright colour'},
];
export const STYLE_COUNT = STYLES.length;
export const Styles: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig(), s = STYLES[f % STYLES.length];
  const cam: CamS = {p: [0.0034, 0.0016, 0.0074], l: [0, 0.0014, 0], fov: 36, focus: [0, 0.0013, 0], blur: 1.0, range: 0.012};
  const at: V3 = [0, 0, 0];
  return (
    <AbsoluteFill style={{background: '#9cc0e8'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: s.key === 'wisp' ? 0.75 : 1.0}}>
        <FCam c={cam} /><Sun c={cam} />
        <hemisphereLight args={['#cfe3ff', '#4b5a2a', 0.55]} />
        <Lawn /><Clumps /><Grains /><Blades f={40} amp={0.1} />
        <Model id="dandelion_01" name="dandelion_01_a_LOD0" at={[0.16, 0, -0.26]} />
        {s.key === 'moko' || s.key === 'nib' || s.key === 'wisp' ? <Card2D who={s.key} cam={cam} at={at} /> : <Hero3D who={s.key} cam={cam} at={at} />}
        <Lens focus={cam.focus} blur={cam.blur} range={cam.range} bloom={s.key === 'wisp' ? 1.2 : 0.6} />
      </ThreeCanvas>
      <div style={{position: 'absolute', left: 60, bottom: 50, padding: '18px 28px', borderRadius: 18, background: 'rgba(15,14,24,0.72)', color: '#fff'}}>
        <div style={{fontFamily: 'Anton', fontSize: 64, letterSpacing: 2}}>{s.name}</div>
        <div style={{fontFamily: 'sans-serif', fontSize: 30, fontWeight: 700, color: '#ffd23a'}}>{s.who}</div>
        <div style={{fontFamily: 'sans-serif', fontSize: 26, color: '#ddd'}}>{s.note}</div>
      </div>
    </AbsoluteFill>
  );
};
