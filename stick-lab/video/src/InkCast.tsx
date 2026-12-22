// The "Ink & Glow" cast: pure black silhouettes, glowing eyes, one bright accent colour each.
// Each character must read from its outline alone, so every one has a different shape language.
// Units: 1 = 1 cm on a 110 cm kid; origin at the feet, y up is negative (canvas).
// Frames: 0 = the cast in the tiny grass world, 1 = cast sheet with names, 2 = Wisp's expressions and mouth shapes.
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Lens} from './cine';
import {V3, CamS, FCam, yawTo} from './stage';
import {Blades, Grains, Clumps, Lawn, Sun} from './Tiny';

export type IExpr = 'neutral' | 'happy' | 'angry' | 'shock' | 'sad' | 'sleepy' | 'sly';
type C = CanvasRenderingContext2D;
type Mode = 'full' | 'glow'; // glow: only what emits light (eyes, mouth, glowing bits); the rest is black
const B = '#08080d';
const ell = (c: C, x: number, y: number, rx: number, ry: number, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
const fill = (c: C, col = B) => { c.fillStyle = col; c.fill(); };
const line = (c: C, pts: number[][], w: number, col = B) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; p.length === 4 ? c.quadraticCurveTo(p[0], p[1], p[2], p[3]) : c.lineTo(p[0], p[1]); } c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
const shape = (c: C, pts: number[][], col = B) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; p.length === 4 ? c.quadraticCurveTo(p[0], p[1], p[2], p[3]) : c.lineTo(p[0], p[1]); } c.closePath(); fill(c, col); };

// The eyes are the whole performance. Lids are cut with the body colour, so they work on any head.
type EyeOpt = {rx: number; ry: number; col: string; pupil?: number; look?: [number, number]; lash?: boolean};
const eye = (c: C, x: number, y: number, side: number, e: IExpr, o: EyeOpt) => {
  const {rx, ry, col} = o, glowCol = col;
  c.save(); c.shadowColor = glowCol; c.shadowBlur = rx * 2.2;
  if (e === 'happy') { c.beginPath(); c.ellipse(x, y + ry * 0.3, rx, ry * 0.8, 0, Math.PI * 1.08, Math.PI * 1.92); c.lineWidth = rx * 0.55; c.strokeStyle = glowCol; c.lineCap = 'round'; c.stroke(); c.restore(); return; }
  const k = e === 'shock' ? 1.25 : 1;
  ell(c, x, y, rx * k, ry * k); fill(c, glowCol); c.restore();
  // pupil
  const pr = (o.pupil ?? 0.42) * rx * (e === 'shock' ? 0.55 : 1), [lx, ly] = o.look ?? [0.15 * side * -1, 0.1];
  if (o.pupil !== 0) { ell(c, x + lx * rx * 0.6, y + ly * ry * 0.5, pr, pr * (ry / rx) * 1.05); fill(c); }
  // lids
  const top = y - ry * k * 1.1, R = rx * 1.4;
  const inner = x - side * R, outer = x + side * R;
  if (e === 'angry') shape(c, [[inner, top - 2], [outer, top - 2], [outer, top + ry * 0.1], [inner, y + ry * 0.05]]);
  if (e === 'sad') shape(c, [[inner, top - 2], [outer, top - 2], [outer, y - ry * 0.05], [inner, top + ry * 0.25]]);
  if (e === 'sleepy') shape(c, [[x - R, top - 2], [x + R, top - 2], [x + R, y - ry * 0.05], [x - R, y - ry * 0.05]]);
  if (e === 'sly') { shape(c, [[x - R, top - 2], [x + R, top - 2], [x + R, y - ry * 0.25], [x - R, y - ry * 0.15]]); shape(c, [[x - R, y + ry * 1.3], [x + R, y + ry * 1.3], [x + R, y + ry * 0.55], [x - R, y + ry * 0.65]]); }
  if (o.lash) line(c, [[x + side * rx * 0.7, y - ry * 0.75], [x + side * rx * 1.5, y - ry * 1.3]], 1.4);
};
// mouth: hidden when quiet (it's a silhouette), a glowing cut when talking or emoting. m 0 closed .. 3 wide, 4 = 'oo'
const mouth = (c: C, x: number, y: number, w: number, e: IExpr, m: number, col: string) => {
  if (m <= 0 && e !== 'happy' && e !== 'shock') return;
  c.save(); c.shadowColor = col; c.shadowBlur = w;
  if (m === 4 || (m <= 0 && e === 'shock')) { ell(c, x, y, w * 0.28, w * 0.36); fill(c, col); c.restore(); return; }
  if (m <= 0 && e === 'happy') { c.beginPath(); c.ellipse(x, y - w * 0.15, w * 0.45, w * 0.3, 0, Math.PI * 0.12, Math.PI * 0.88); c.lineWidth = w * 0.16; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); c.restore(); return; }
  const h = [0, 0.18, 0.34, 0.5][m] * w;
  c.beginPath(); c.moveTo(x - w * 0.45, y - h * 0.2); c.quadraticCurveTo(x, y + (e === 'sad' || e === 'angry' ? -h * 0.4 : h * 0.3), x + w * 0.45, y - h * 0.2); c.quadraticCurveTo(x, y + h * 1.4, x - w * 0.45, y - h * 0.2); fill(c, col); c.restore();
};
export type Look = {e: IExpr; m: number};
type Def = {name: string; role: string; h: number; w: number; accent: string; draw: (c: C, a: (col: string) => string, L: Look) => void};
const EYE = '#f4fbff';
export const INK_CAST: Record<string, Def> = {
  wisp: {name: 'WISP', role: 'the hero', h: 124, w: 80, accent: '#29f0c8', draw: (c, a, L) => {
    shape(c, [[-14, -44], [-40, -50, -60, -40], [-46, -36, -42, -30], [-30, -38, -14, -36]], a('#29f0c8'));
    for (const s of [-1, 1]) { line(c, [[s * 7, -34], [s * 9, -3]], 7); ell(c, s * 11, -1.5, 7, 3); fill(c); }
    shape(c, [[-16, -60], [-20, -30, -14, -30], [14, -30], [20, -30, 16, -60]]);
    for (const s of [-1, 1]) line(c, [[s * 14, -56], [s * 24, -46, s * 22, -32]], 6);
    ell(c, 0, -80, 24, 23); fill(c);
    shape(c, [[-10, -100], [-4, -124, 8, -118], [0, -112, 4, -102]]); shape(c, [[4, -101], [18, -118, 24, -108], [16, -106, 14, -98]]);
    c.beginPath(); c.roundRect(-19, -60, 38, 9, 4); fill(c, a('#29f0c8'));
    for (const s of [-1, 1]) eye(c, s * 9, -82, s, L.e, {rx: 5.5, ry: 7.5, col: EYE});
    mouth(c, 0, -68, 10, L.e, L.m, EYE);
  }},
  pip: {name: 'PIP', role: 'his little sister', h: 100, w: 70, accent: '#ff5fae', draw: (c, a, L) => {
    for (const s of [-1, 1]) { line(c, [[s * 6, -26], [s * 7, -3]], 5.5); ell(c, s * 9, -1.5, 6, 2.6); fill(c); }
    shape(c, [[-10, -50], [-24, -24], [24, -24], [10, -50]]); // a-line dress
    for (const s of [-1, 1]) line(c, [[s * 9, -46], [s * 18, -40, s * 20, -30]], 5);
    ell(c, 0, -66, 19, 18); fill(c);
    for (const s of [-1, 1]) { ell(c, s * 21, -78, 9, 9); fill(c); ell(c, s * 27, -84, 6, 6); fill(c); } // puff pigtails
    for (const s of [-1, 1]) shape(c, [[0, -84], [s * 12, -92], [s * 12, -78]], a('#ff5fae')); ell(c, 0, -84, 3.5, 3.5); fill(c, a('#ff5fae')); // the bow
    for (const s of [-1, 1]) eye(c, s * 7.5, -66, s, L.e, {rx: 5.5, ry: 6.5, col: EYE, lash: true});
    mouth(c, 0, -55, 8, L.e, L.m, EYE);
  }},
  ember: {name: 'NAN EMBER', role: 'the wise one', h: 140, w: 96, accent: '#ffae2e', draw: (c, a, L) => {
    line(c, [[30, -70], [34, -2]], 3.5); ell(c, 30, -72, 5, 3.5); fill(c); // cane
    for (const s of [-1, 1]) { line(c, [[s * 8 - 4, -30], [s * 9 - 4, -3]], 6); ell(c, s * 10 - 2, -1.5, 8, 3); fill(c); }
    shape(c, [[-8, -100], [-36, -90, -30, -28], [22, -28], [26, -60, 16, -100]]); // hunched body, long skirt
    shape(c, [[-30, -96], [-44, -70, -26, -54], [0, -64], [24, -56], [30, -78, 18, -98]], a('#ffae2e')); // the shawl
    line(c, [[18, -78], [28, -72, 30, -70]], 6);
    ell(c, 10, -112, 17, 16); fill(c); // head pushed forward
    ell(c, -2, -128, 10, 9); fill(c); line(c, [[-12, -134], [6, -122]], 1.8, a('#ffae2e')); // bun and its pin
    shape(c, [[22, -110], [34, -104], [24, -100]]); // long nose
    for (const s of [-1, 1]) { eye(c, 12 + s * 7, -112, s, L.e === 'neutral' ? 'sleepy' : L.e, {rx: 4, ry: 4.6, col: '#ffd58a', pupil: 0.3}); c.beginPath(); c.arc(12 + s * 7, -112, 6, 0, Math.PI * 2); c.lineWidth = 1.4; c.strokeStyle = a('#ffae2e'); c.stroke(); }
    mouth(c, 16, -100, 8, L.e, L.m, '#ffd58a');
  }},
  bruno: {name: 'BRUNO', role: 'the gentle giant', h: 215, w: 140, accent: '#ff3b4e', draw: (c, a, L) => {
    for (const s of [-1, 1]) { shape(c, [[s * 10, -70], [s * 34, -70], [s * 32, -4], [s * 14, -4]]); ell(c, s * 25, -3, 16, 5); fill(c); }
    shape(c, [[-40, -178], [0, -184, 40, -178], [68, -172, 64, -140], [60, -100, 46, -76], [-46, -76], [-60, -100, -64, -140], [-68, -172, -40, -178]]); // the wedge torso
    for (const s of [-1, 1]) { line(c, [[s * 58, -160], [s * 74, -120, s * 66, -76]], 22); ell(c, s * 66, -70, 13, 14); fill(c); }
    ell(c, 0, -184, 15, 16); fill(c); // a tiny head
    c.beginPath(); c.roundRect(-30, -172, 60, 9, 4); fill(c, a('#ff3b4e')); shape(c, [[24, -170], [40, -160], [30, -152]], a('#ff3b4e')); // neckerchief
    for (const s of [-1, 1]) eye(c, s * 6, -186, s, L.e, {rx: 3.2, ry: 3.8, col: EYE, pupil: 0});
    mouth(c, 0, -177, 7, L.e, L.m, EYE);
  }},
  stilt: {name: 'PROF. STILT', role: 'the know-it-all', h: 225, w: 90, accent: '#b45cff', draw: (c, a, L) => {
    for (const s of [-1, 1]) { line(c, [[s * 5, -100], [s * 7, -3]], 4.5); shape(c, [[s * 4, -4], [s * 20, -2], [s * 4, 0]]); }
    shape(c, [[-12, -160], [12, -160], [18, -110], [26, -60], [8, -96], [0, -90], [-8, -96], [-26, -60], [-18, -110]]); // tailcoat
    for (const s of [-1, 1]) line(c, [[s * 11, -154], [s * 24, -130, s * 20, -100]], 4.5);
    shape(c, [[-4, -162], [4, -162], [4, -170], [-4, -170]]);
    ell(c, 0, -182, 12, 16); fill(c); // long head
    c.beginPath(); c.roundRect(-17, -198, 34, 3.5, 1.5); fill(c); c.beginPath(); c.roundRect(-11, -230, 22, 34, 2); fill(c); // top hat
    for (const s of [-1, 1]) shape(c, [[0, -162], [s * 9, -167], [s * 9, -157]], a('#b45cff'));
    eye(c, -5, -184, -1, L.e, {rx: 3, ry: 3.6, col: EYE});
    eye(c, 6, -184, 1, L.e, {rx: 3.8, ry: 4.4, col: '#e2c4ff'}); c.beginPath(); c.arc(6, -184, 6, 0, Math.PI * 2); c.lineWidth = 1.6; c.strokeStyle = a('#b45cff'); c.stroke(); line(c, [[11, -180], [14, -150]], 0.9, a('#b45cff')); // monocle
    mouth(c, 0, -171, 7, L.e, L.m, EYE);
  }},
  dot: {name: 'DOT', role: 'the dog', h: 55, w: 80, accent: '#ffe14a', draw: (c, a, L) => {
    for (const x of [-22, -12, 14, 24]) { line(c, [[x, -24], [x, -3]], 5.5); ell(c, x + 2, -1.5, 4.5, 2.2); fill(c); }
    ell(c, 0, -28, 30, 14); fill(c); line(c, [[-28, -30], [-42, -44, -38, -50]], 5); // body and tail
    ell(c, 30, -46, 15, 13); fill(c); ell(c, 44, -40, 9, 7); fill(c); // head, snout
    shape(c, [[20, -54], [12, -40, 18, -30], [24, -44]]); // floppy ear
    c.beginPath(); c.roundRect(18, -38, 16, 5, 2); fill(c, a('#ffe14a')); ell(c, 26, -31, 2.5, 2.5); fill(c, a('#ffe14a'));
    eye(c, 34, -50, 1, L.e, {rx: 3.2, ry: 3.6, col: EYE, look: [0.4, 0]});
    mouth(c, 46, -35, 6, L.e, L.m, EYE);
  }},
  hush: {name: 'THE HUSH', role: 'the villain', h: 190, w: 110, accent: '#ff2a3a', draw: (c, a, L) => {
    shape(c, [[0, -170], [-26, -150], [-40, -80], [-52, -4], [-30, -16], [-20, -2], [-6, -14], [6, -2], [18, -14], [32, -2], [42, -12], [54, -2], [40, -80], [26, -150]]); // ragged cloak
    shape(c, [[10, -214], [-6, -200, -22, -176], [-28, -160, -22, -146], [22, -146], [28, -164, 20, -182], [14, -196, 10, -214]]); // drooping pointed hood
    for (const s of [-1, 1]) shape(c, [[s * 38, -120], [s * 62, -96], [s * 70, -92], [s * 58, -86], [s * 66, -78], [s * 52, -82], [s * 36, -96]]); // claw hands
    for (const s of [-1, 1]) eye(c, s * 8, -164, s, L.e === 'neutral' ? 'angry' : L.e, {rx: 4.2, ry: 3, col: '#ff2a3a', pupil: 0});
    mouth(c, 0, -152, 9, L.e, L.m, '#ff2a3a');
  }},
};
export const INK_ORDER = ['bruno', 'stilt', 'ember', 'wisp', 'pip', 'dot', 'hush'];

// One character to a canvas pair: the picture, and what glows. K pixels per unit.
export const inkCanvas = (who: string, L: Look, K = 6, mode: Mode = 'full') => {
  const d = INK_CAST[who], W = Math.ceil(d.w * 1.6 * K), H = Math.ceil((d.h + 20) * K), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!; c.translate(W / 2, H - 6 * K); c.scale(K, K);
  d.draw(c, mode === 'full' ? (x) => x : (x) => x + '50', L); // glow: accents shine softly, eyes fully
  return cv;
};
const glowOnly = (who: string, L: Look, K: number) => inkCanvas(who, L, K, 'glow');
const SCALE = 0.0026 / 124; // metres per unit: Wisp is an ant's length tall
const InkActor: React.FC<{who: string; at: V3; cam: CamS; look: Look; flip?: boolean}> = ({who, at, cam, look, flip}) => {
  const {tex, glow, w, h} = useMemo(() => {
    const K = 7, cv = inkCanvas(who, look, K), t = new THREE.CanvasTexture(cv), g = new THREE.CanvasTexture(glowOnly(who, look, K));
    for (const x of [t, g]) { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; }
    return {tex: t, glow: g, w: (cv.width / K) * SCALE, h: (cv.height / K) * SCALE};
  }, [who, look]);
  return (
    <group position={at} rotation={[0, yawTo(cam, at), 0]}>
      <mesh position={[0, h / 2 - 6 * SCALE, 0]} scale={[flip ? -w : w, h, 1]} castShadow customDepthMaterial={new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5})}>
        <planeGeometry /><meshLambertMaterial map={tex} alphaTest={0.4} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={glow} emissiveIntensity={2.4} />
      </mesh>
    </group>
  );
};
// ---------------------------------------------------------------- the 2D sheets
const Sheet: React.FC<{draw: (c: C, W: number, H: number) => void}> = ({draw}) => {
  const ref = useRef<HTMLCanvasElement>(null), {width, height} = useVideoConfig();
  useLayoutEffect(() => { const h = delayRender('font'); document.fonts.load('46px Anton').then(() => { draw(ref.current!.getContext('2d')!, width, height); continueRender(h); }); }, [draw, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0}} />;
};
const dusk = (c: C, W: number, H: number) => {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d3b5c'); g.addColorStop(0.55, '#e9875a'); g.addColorStop(0.8, '#f6c27a'); g.addColorStop(1, '#f6c27a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#0d0d14'; c.fillRect(0, H * 0.83, W, H * 0.17); // ground
  for (let i = 0; i < 160; i++) { const x = (i / 160) * W + Math.sin(i * 7.3) * 9, h = 30 + Math.abs(Math.sin(i * 3.1)) * 60; line(c, [[x, H * 0.84], [x + Math.sin(i) * 12, H * 0.84 - h * 0.6, x + Math.sin(i * 2) * 22, H * 0.84 - h]], 5, '#0d0d14'); }
};
const label = (c: C, x: number, y: number, name: string, role: string, col: string) => {
  c.textAlign = 'center'; c.font = '40px Anton, sans-serif'; c.fillStyle = col; c.fillText(name, x, y); c.font = 'bold 22px sans-serif'; c.fillStyle = '#e8e8ee'; c.fillText(role, x, y + 34);
};
const castSheet = (c: C, W: number, H: number) => {
  dusk(c, W, H);
  const K = 2.4, gaps = INK_ORDER.map((w) => Math.max(INK_CAST[w].w * K * 1.12, 200)), total = gaps.reduce((s, v) => s + v, 0); let x = (W - total) / 2;
  const looks: Record<string, Look> = {bruno: {e: 'happy', m: 0}, stilt: {e: 'sly', m: 0}, ember: {e: 'neutral', m: 0}, wisp: {e: 'neutral', m: 0}, pip: {e: 'happy', m: 0}, dot: {e: 'neutral', m: 0}, hush: {e: 'neutral', m: 0}};
  INK_ORDER.forEach((who, i) => {
    const d = INK_CAST[who], cx = x + gaps[i] / 2, cv = inkCanvas(who, looks[who], K * 2); x += gaps[i];
    c.drawImage(cv, cx - cv.width / 4, H * 0.84 - cv.height / 2 + 6 * K, cv.width / 2, cv.height / 2);
    label(c, cx, H * 0.84 + 56, d.name, d.role, d.accent);
  });
  c.textAlign = 'left'; c.font = '64px Anton, sans-serif'; c.fillStyle = '#fff'; c.fillText('INK & GLOW · THE CAST', 60, 90);
};
const EXPRS: IExpr[] = ['neutral', 'happy', 'angry', 'shock', 'sad', 'sleepy', 'sly'];
const exprSheet = (c: C, W: number, H: number) => {
  dusk(c, W, H);
  c.textAlign = 'left'; c.font = '64px Anton, sans-serif'; c.fillStyle = '#fff'; c.fillText('WISP · EYES DO THE ACTING', 60, 90);
  EXPRS.forEach((e, i) => { const cv = inkCanvas('wisp', {e, m: 0}, 7), x = 90 + i * 255; c.drawImage(cv, x + 20, 140, cv.width / 2.6, cv.height / 2.6); c.textAlign = 'center'; c.font = '34px Anton, sans-serif'; c.fillStyle = '#fff'; c.fillText(e.toUpperCase(), x + 20 + cv.width / 5.2, 140 + cv.height / 2.6 + 34); });
  c.textAlign = 'left'; c.font = '40px Anton, sans-serif'; c.fillStyle = '#fff'; c.fillText('TALKING: A GLOWING MOUTH APPEARS ONLY WHEN THEY SPEAK', 60, 640);
  ['closed', 'a', 'ah', 'AH', 'oo'].forEach((n, i) => { const cv = inkCanvas('wisp', {e: 'neutral', m: i}, 7), x = 120 + i * 250; const sc = 1 / 2.2, fx = cv.width / 2 * sc, fy = (cv.height - 6 * 7 - 76 * 7) * sc; c.save(); c.beginPath(); c.roundRect(x, 670, 230, 200, 24); c.clip(); c.drawImage(cv, x + 115 - fx, 770 - fy, cv.width * sc, cv.height * sc); c.restore(); c.textAlign = 'center'; c.font = '30px Anton, sans-serif'; c.fillStyle = '#fff'; c.fillText(n.toUpperCase(), x + 115, 900); });
  const cv = inkCanvas('hush', {e: 'angry', m: 2}, 5); c.drawImage(cv, 1430, 560, cv.width / 1.3, cv.height / 1.3); c.textAlign = 'center'; c.font = '30px Anton, sans-serif'; c.fillStyle = '#ff2a3a'; c.fillText('THE HUSH, SPEAKING', 1560, 1050);
};
export const InkCast: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  if (f === 1) return <AbsoluteFill><Sheet draw={castSheet} /></AbsoluteFill>;
  if (f === 2) return <AbsoluteFill><Sheet draw={exprSheet} /></AbsoluteFill>;
  const cam: CamS = {p: [0.0005, 0.0032, 0.0175], l: [0.0005, 0.0026, 0], fov: 40, focus: [0, 0.002, 0], blur: 0.6, range: 0.02};
  const xs = [-0.0082, -0.0052, -0.0024, 0.0002, 0.0024, 0.0044, 0.0082], zs = [-0.0012, -0.0006, 0.0004, 0.0012, 0.0014, 0.0016, -0.0016];
  const looks: Look[] = [{e: 'happy', m: 0}, {e: 'sly', m: 0}, {e: 'neutral', m: 0}, {e: 'neutral', m: 0}, {e: 'happy', m: 0}, {e: 'neutral', m: 0}, {e: 'neutral', m: 0}];
  return (
    <AbsoluteFill style={{background: '#9cc0e8'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9}}>
        <FCam c={cam} /><Sun c={{...cam, p: [0.004, 0.004, 0.02]}} />
        <hemisphereLight args={['#cfe3ff', '#4b5a2a', 0.5]} />
        <Lawn /><Clumps /><Grains /><Blades f={40} amp={0.1} />
        {INK_ORDER.map((who, i) => <InkActor key={who} who={who} at={[xs[i], 0, zs[i]]} cam={cam} look={looks[i]} flip={who === 'dot'} />)}
        <Lens focus={cam.focus} blur={cam.blur} range={cam.range} bloom={1.4} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
