// The cast, drawn live on a canvas every frame (vector paths, no images): rubber-hose limbs that bend, squash and
// stretch, expressive faces, and a rim of scene light on the lit side. Units are centimetres; (0, 0) is the ground
// under the character, x to the right, y UP in poses (the drawing flips it for the canvas).
export const INK = '#1c1826';
export type Expr = 'neutral' | 'happy' | 'worried' | 'angry' | 'shock' | 'smug' | 'sad' | 'determined';
export type P2 = [number, number];
export type Pose = {
  x?: number; y?: number; sq?: number; lean?: number; drop?: number; // root shift, squash (1 = rest, <1 squash, >1 stretch), torso lean (deg), crouch (cm)
  hands?: [P2, P2]; feet?: [P2, P2]; // hands: offset from each shoulder (y up); feet: position from the root (y up). [screen-left, screen-right]
  tilt?: number; turn?: number; // head tilt (deg) and turn (-1 left .. 1 right: the face slides that way)
  expr?: Expr; look?: P2; blink?: number; mouth?: number; // mouth 0 closed .. 3 wide, 4 = "oo"
  sway?: number; // secondary motion for hems and hair (-1..1)
};
export type Rim = {dx: number; dy: number; color: string; k: number}; // light direction on screen (x right, y up), strength 0..1
type C = CanvasRenderingContext2D;
type Def = {
  name: string; role: string; h: number; cw: number; ch: number; // height, canvas size (cm)
  hip: number; sh: number; shW: number; hipW: number; armL: number; armW: number; legW: number; leg: number;
  neck: number; skin: string;
  body: (c: C, d: Def, p: Required<Pose>) => void; // torso (in the torso frame: hip centre at 0, y down)
  arm: (c: C, d: Def, a: P2, b: P2, side: -1 | 1, p: Required<Pose>) => void;
  legs: (c: C, d: Def, hips: [P2, P2], feet: [P2, P2], p: Required<Pose>) => void;
  over?: (c: C, d: Def, p: Required<Pose>) => void; // drawn after the arms (cane, belts over hands...)
  head: (c: C, d: Def, p: Required<Pose>) => void; // in the head frame: neck base at 0, y down
};
const EX: Record<Expr, {bA: number; bY: number; lid: number; smile: number; pup: number}> = {
  neutral: {bA: 0, bY: 0, lid: 0.12, smile: 0.15, pup: 1}, happy: {bA: -4, bY: -3, lid: 0.2, smile: 1, pup: 1},
  worried: {bA: 16, bY: -2, lid: 0, smile: -0.55, pup: 0.85}, angry: {bA: -20, bY: 3, lid: 0.32, smile: -0.5, pup: 0.9},
  shock: {bA: 6, bY: -7, lid: -0.15, smile: 0, pup: 0.6}, smug: {bA: -8, bY: 0, lid: 0.45, smile: 0.5, pup: 1},
  sad: {bA: 18, bY: 0, lid: 0.35, smile: -0.7, pup: 1}, determined: {bA: -12, bY: 1, lid: 0.25, smile: 0.25, pup: 1},
};
// ---------------------------------------------------------------- drawing helpers
const fill = (c: C, col: string, w = 1.25, stroke = true) => { c.fillStyle = col; c.fill(); if (stroke) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } };
const ell = (c: C, x: number, y: number, rx: number, ry: number, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, Math.PI * 2); };
const rrect = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
// the bend point of a rubber-hose limb from a to b with rest length len: the elbow or knee bows out to `side`
const ctrl = (a: P2, b: P2, len: number, side: number, down = false, k = 0.95): P2 => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-3;
  let nx = -dy / d, ny = dx / d;
  if (down) { if (ny < 0) { nx = -nx; ny = -ny; } } else if (nx * side < 0 || (Math.abs(nx) < 0.25 && ny < 0)) { nx = -nx; ny = -ny; }
  const h = d < len ? Math.sqrt(len * len - d * d) * k : 0;
  const m = mid(a, b); return [m[0] + nx * h, m[1] + ny * h];
};
const qpt = (a: P2, q: P2, b: P2, t: number): P2 => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * q[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * q[1] + t * t * b[1]];
// stroke a hose limb with an ink outline; `parts` colours spans along it ([t0, t1, colour])
const hose = (c: C, a: P2, q: P2, b: P2, w: number, parts: [number, number, string][]) => {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...q, ...b); c.lineWidth = w + 2.6; c.strokeStyle = INK; c.stroke();
  for (const [t0, t1, col] of parts) {
    c.beginPath(); const N = 14; for (let i = 0; i <= N; i++) { const p = qpt(a, q, b, t0 + ((t1 - t0) * i) / N); if (i) c.lineTo(...p); else c.moveTo(...p); }
    c.lineWidth = w; c.strokeStyle = col; c.lineCap = t1 >= 1 || t0 <= 0 ? 'round' : 'butt'; c.stroke();
  }
  for (const [, t1] of parts.slice(0, -1)) { // seam lines (cuffs)
    const p = qpt(a, q, b, t1), p2 = qpt(a, q, b, Math.min(1, t1 + 0.02)), dx = p2[0] - p[0], dy = p2[1] - p[1], l = Math.hypot(dx, dy) || 1;
    c.beginPath(); c.moveTo(p[0] - (dy / l) * w * 0.55, p[1] + (dx / l) * w * 0.55); c.lineTo(p[0] + (dy / l) * w * 0.55, p[1] - (dx / l) * w * 0.55); c.lineWidth = 1.1; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
  }
};
const mitt = (c: C, p: P2, r: number, col: string, ang = 0) => { ell(c, p[0], p[1], r, r * 0.92, ang); fill(c, col); ell(c, p[0] + r * 0.55, p[1] - r * 0.35, r * 0.38, r * 0.3, ang - 0.6); fill(c, col); };
const shoe = (c: C, p: P2, l: number, hgt: number, col: string, dir: number) => { c.beginPath(); c.moveTo(p[0] - l * 0.45 * dir, p[1]); c.quadraticCurveTo(p[0] - l * 0.5 * dir, p[1] - hgt, p[0], p[1] - hgt); c.quadraticCurveTo(p[0] + l * 0.6 * dir, p[1] - hgt * 0.9, p[0] + l * 0.62 * dir, p[1] - hgt * 0.2); c.quadraticCurveTo(p[0] + l * 0.62 * dir, p[1], p[0] + l * 0.4 * dir, p[1]); c.closePath(); fill(c, col); };
// eyes, brows, mouth -------------------------------------------------------------------------------------------
type EyeStyle = {rx: number; ry: number; iris: string; pupil?: number; beady?: boolean; lidCol: string; lash?: boolean};
const eye = (c: C, x: number, y: number, s: EyeStyle, p: Required<Pose>, side: number, lidX = 0) => {
  const e = EX[p.expr], lid = Math.min(1, Math.max(e.lid + lidX, p.blink));
  if (s.beady) { // a solid dot eye with a shine; the blink squashes it to a line
    if (lid > 0.85) { c.beginPath(); c.moveTo(x - s.rx, y); c.lineTo(x + s.rx, y); c.lineWidth = 1.4; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); return; }
    ell(c, x + p.look[0] * s.rx * 0.3, y - p.look[1] * s.ry * 0.3, s.rx, s.ry * (1 - lid * 0.6)); fill(c, INK, 1, false);
    ell(c, x + p.look[0] * s.rx * 0.3 + s.rx * 0.35, y - s.ry * 0.35, s.rx * 0.32, s.rx * 0.32); fill(c, '#fff', 1, false); return;
  }
  const ry = s.ry * (e.pup < 0.7 ? 1.12 : 1);
  c.save(); ell(c, x, y, s.rx, ry); c.fillStyle = '#fff'; c.fill(); c.clip();
  const px = x + p.look[0] * s.rx * 0.42, py = y - p.look[1] * ry * 0.38, pr = s.rx * 0.58 * e.pup * (s.pupil ?? 1);
  ell(c, px, py, pr, pr * 1.08); c.fillStyle = s.iris; c.fill();
  ell(c, px, py, pr * 0.55, pr * 0.6); c.fillStyle = INK; c.fill();
  ell(c, px + pr * 0.42, py - pr * 0.45, pr * 0.3, pr * 0.3); c.fillStyle = '#fff'; c.fill();
  if (lid > 0) { // the upper lid comes down (skin), with a firm line
    const ly = y - ry + lid * ry * 2.05; c.beginPath(); c.rect(x - s.rx - 2, y - ry - 2, s.rx * 2 + 4, ly - (y - ry) + 2); c.fillStyle = s.lidCol; c.fill();
    c.restore(); c.save(); ell(c, x, y, s.rx, ry); c.clip(); c.beginPath(); c.moveTo(x - s.rx - 1, ly + side * 0); c.lineTo(x + s.rx + 1, ly); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
  }
  c.restore(); ell(c, x, y, s.rx, ry); c.lineWidth = 1.15; c.strokeStyle = INK; c.stroke();
  if (lid > 0.92) { c.beginPath(); c.moveTo(x - s.rx, y + ry * 0.1); c.quadraticCurveTo(x, y + ry * 0.55, x + s.rx, y + ry * 0.1); c.lineWidth = 1.5; c.stroke(); }
  if (s.lash) { c.beginPath(); c.moveTo(x + side * s.rx * 0.85, y - ry * 0.55); c.lineTo(x + side * (s.rx + 2.4), y - ry * 0.95); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke(); }
};
const brow = (c: C, x: number, y: number, w: number, th: number, side: number, p: Required<Pose>, col = INK, extra = 0) => {
  const e = EX[p.expr]; let a = e.bA, dy = e.bY; if (p.expr === 'smug' && side > 0) { a = -4; dy = -4.5; }
  a += extra; const r = (a * Math.PI) / 180 * side;
  c.save(); c.translate(x, y + dy); c.rotate(r); rrect(c, -w / 2, -th / 2, w, th, th / 2); c.fillStyle = col; c.fill(); c.restore();
};
const mouth = (c: C, x: number, y: number, w: number, p: Required<Pose>, lip = '#7b2a33') => {
  const e = EX[p.expr], m = p.mouth;
  if (m <= 0.05) { // closed: a curve with the expression's smile
    const s = e.smile; c.beginPath(); c.moveTo(x - w / 2, y - s * 2.2); c.quadraticCurveTo(x, y + s * 4.5, x + w / 2, y - s * 2.2 + (p.expr === 'smug' ? -1.8 : 0));
    c.lineWidth = 1.5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
    if (s > 0.7) { c.lineTo(x - w / 2, y - s * 2.2); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
    return;
  }
  const oo = m >= 3.5, open = oo ? 1 : Math.min(1, m / 3), mw = oo ? w * 0.4 : w * (0.55 + open * 0.45), mh = oo ? w * 0.36 : 1.5 + open * w * 0.45;
  const smile = e.smile * 2;
  c.beginPath(); c.moveTo(x - mw / 2, y - smile * 0.6); c.quadraticCurveTo(x, y - mh * 0.35 + smile * 0.4, x + mw / 2, y - smile * 0.6); c.quadraticCurveTo(x, y + mh + smile, x - mw / 2, y - smile * 0.6); c.closePath();
  c.fillStyle = lip; c.fill(); c.save(); c.clip();
  if (open > 0.5 && !oo) { rrect(c, x - mw / 2, y - mh * 0.3 + smile * 0.2, mw, mh * 0.22, 1); c.fillStyle = '#fff'; c.fill(); }
  ell(c, x, y + mh * 0.85 + smile, mw * 0.32, mh * 0.35); c.fillStyle = '#e46b77'; c.fill(); c.restore();
  c.lineWidth = 1.3; c.strokeStyle = INK; c.stroke();
};
const cheeks = (c: C, x: number, y: number, r: number, col = 'rgba(240,110,110,0.35)') => { for (const s of [-1, 1]) { ell(c, x + s * r * 2.6, y, r, r * 0.6); c.fillStyle = col; c.fill(); } };
// ---------------------------------------------------------------- the cast
export const CAST: Record<string, Def> = {
  // BO: a very big, very quiet man. Tiny head, giant beard, hi-vis vest. Carries everything.
  bo: {name: 'BO', role: 'the muscle', h: 200, cw: 230, ch: 250, hip: 80, sh: 160, shW: 50, hipW: 34, armL: 92, armW: 19, legW: 22, leg: 74, neck: 4, skin: '#b97b52',
    legs: (c, d, hips, feet, p) => { for (const i of [0, 1]) { const s = i ? 1 : -1, q = ctrl(hips[i], feet[i], d.leg, s, false, 0.5); hose(c, hips[i], q, [feet[i][0], feet[i][1] - 6], d.legW, [[0, 1, '#2b3654']]); shoe(c, feet[i], 30, 15, '#4a3020', s); } },
    body: (c, d, p) => {
      const t = d.sh - d.hip, sw = p.sway * 3;
      c.beginPath(); c.moveTo(-d.hipW - 2, 4); c.bezierCurveTo(-d.hipW - 8, -t * 0.4, -d.shW - 8, -t * 0.75, -d.shW + 2, -t - 4); c.quadraticCurveTo(0, -t - 16, d.shW - 2, -t - 4); c.bezierCurveTo(d.shW + 8, -t * 0.75, d.hipW + 8, -t * 0.4, d.hipW + 2 + sw, 4); c.closePath(); fill(c, '#34406b', 1.4);
      for (const s of [-1, 1]) { // the vest panels with silver bands
        c.save(); c.beginPath(); c.moveTo(-d.hipW - 2, 4); c.bezierCurveTo(-d.hipW - 8, -t * 0.4, -d.shW - 8, -t * 0.75, -d.shW + 2, -t - 4); c.quadraticCurveTo(0, -t - 16, d.shW - 2, -t - 4); c.bezierCurveTo(d.shW + 8, -t * 0.75, d.hipW + 8, -t * 0.4, d.hipW + 2, 4); c.closePath(); c.clip();
        c.beginPath(); c.moveTo(s * 9, 6); c.lineTo(s * 13, -t + 8); c.lineTo(s * 24, -t - 8); c.lineTo(s * 70, -t - 8); c.lineTo(s * 70, 6); c.closePath(); fill(c, '#ff7a1a', 1.3);
        for (const yy of [-t * 0.3, -t * 0.55]) { c.beginPath(); c.rect(s > 0 ? 12 : -70, yy, 58, 5); fill(c, '#d9dde6', 0.9); }
        c.restore();
      }
      c.beginPath(); c.moveTo(-d.hipW - 2, 4); c.lineTo(d.hipW + 2, 4); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke();
    },
    arm: (c, d, a, b, s) => { const q = ctrl(a, b, d.armL, s); hose(c, a, q, b, d.armW, [[0, 0.82, '#34406b'], [0.82, 1, '#c9a24a']]); mitt(c, b, 10, '#c9a24a', s * 0.4); },
    head: (c, d, p) => {
      const hw = 18, hh = 20, cy = -hh - 2, tx = p.turn * 4;
      ell(c, 0, cy, hw, hh); fill(c, d.skin, 1.4);
      ell(c, -hw * 0.25 + tx * 0.5, cy - hh * 0.55, 5, 2.2, -0.3); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill(); // shine on the bald head
      for (const s of [-1, 1]) { ell(c, s * hw * 0.98, cy + 1, 3.5, 5.5); fill(c, d.skin, 1.1); }
      // the beard: from ear to ear, well past the chin, onto the chest
      c.beginPath(); c.moveTo(-hw * 0.98, cy + 1); c.quadraticCurveTo(-hw * 0.9, cy + hh * 0.5, -hw * 0.8 + tx, cy + hh * 0.2 + 4);
      c.bezierCurveTo(-hw * 1.2, cy + hh * 1.6, -hw * 0.6, cy + hh * 2.1 + p.sway * 2, 0 + tx, cy + hh * 2.2); c.bezierCurveTo(hw * 0.6, cy + hh * 2.1 + p.sway * 2, hw * 1.2, cy + hh * 1.6, hw * 0.8 + tx, cy + hh * 0.2 + 4);
      c.quadraticCurveTo(hw * 0.9, cy + hh * 0.5, hw * 0.98, cy + 1); c.quadraticCurveTo(0, cy + hh * 0.55, -hw * 0.98, cy + 1); fill(c, '#3b2a20', 1.4);
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(tx + s * 2, cy + hh * 1.2); c.quadraticCurveTo(tx + s * 6, cy + hh * 1.6, tx + s * 4, cy + hh * 1.9); c.lineWidth = 0.9; c.strokeStyle = '#5c4434'; c.stroke(); }
      mouth(c, tx, cy + hh * 0.78, 10, p, '#5a1f24');
      c.beginPath(); c.moveTo(tx - 9, cy + hh * 0.62); c.quadraticCurveTo(tx - 4, cy + hh * 0.38, tx, cy + hh * 0.52); c.quadraticCurveTo(tx + 4, cy + hh * 0.38, tx + 9, cy + hh * 0.62); c.quadraticCurveTo(tx, cy + hh * 0.7, tx - 9, cy + hh * 0.62); fill(c, '#3b2a20', 1.1); // moustache
      ell(c, tx, cy + hh * 0.22, 4.2, 3.6); fill(c, '#a86a44', 1.1); // nose
      for (const s of [-1, 1]) { eye(c, tx + s * 7, cy - 1, {rx: 2.1, ry: 2.4, iris: INK, beady: true, lidCol: d.skin}, p, s); brow(c, tx + s * 7.5, cy - 7, 9, 3.6, s, p, '#3b2a20'); }
    },
  },
  // NELL: the fixer. Red work suit with rolled sleeves, a big round afro under a yellow band, gold hoops, a tool belt.
  nell: {name: 'NELL', role: 'the fixer', h: 170, cw: 190, ch: 215, hip: 82, sh: 133, shW: 25, hipW: 17, armL: 64, armW: 11, legW: 13, leg: 76, neck: 6, skin: '#7a4a32',
    legs: (c, d, hips, feet, p) => { for (const i of [0, 1]) { const s = i ? 1 : -1, q = ctrl(hips[i], feet[i], d.leg, s, false, 0.5); hose(c, hips[i], q, [feet[i][0], feet[i][1] - 5], d.legW, [[0, 1, '#c8333a']]); shoe(c, feet[i], 21, 11, '#2a2228', s); } },
    body: (c, d, p) => {
      const t = d.sh - d.hip;
      c.beginPath(); c.moveTo(-d.hipW - 3, 6); c.bezierCurveTo(-d.hipW - 5, -t * 0.4, -d.shW - 2, -t * 0.7, -d.shW + 3, -t - 2); c.quadraticCurveTo(0, -t - 9, d.shW - 3, -t - 2); c.bezierCurveTo(d.shW + 2, -t * 0.7, d.hipW + 5, -t * 0.4, d.hipW + 3, 6); c.closePath(); fill(c, '#d43d3d', 1.3);
      c.beginPath(); c.moveTo(0, -t - 6); c.lineTo(0, 2); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke(); // zip
      c.beginPath(); c.moveTo(-9, -t - 7); c.lineTo(0, -t + 6); c.lineTo(9, -t - 7); fill(c, '#e85a5a', 1.1); // collar
      for (const s of [-1, 1]) { rrect(c, s > 0 ? 4 : -15, -t + 12, 11, 9, 1.5); fill(c, '#b82e34', 1); }
      rrect(c, -d.hipW - 3, -6, d.hipW * 2 + 6, 7, 1.5); fill(c, '#5a3a24', 1.1); rrect(c, -3, -6.5, 6, 8, 1); fill(c, '#e0b440', 1);
      c.save(); c.translate(d.hipW + 1, -1); c.rotate(0.25 + p.sway * 0.15); rrect(c, -1.6, 0, 3.2, 22, 1.4); fill(c, '#9aa3b0', 1); ell(c, 0, 24, 3.6, 3.2); fill(c, '#9aa3b0', 1); c.restore(); // a wrench on the belt
    },
    arm: (c, d, a, b, s) => { const q = ctrl(a, b, d.armL, s); hose(c, a, q, b, d.armW, [[0, 0.48, '#d43d3d'], [0.48, 1, d.skin]]); mitt(c, b, 6, d.skin, s * 0.4); },
    head: (c, d, p) => {
      const hw = 20, hh = 22, cy = -hh - 1, tx = p.turn * 5, sw = p.sway * 2;
      for (const [x, y, r] of [[-20, -36, 14], [-6, -46, 16], [12, -44, 15], [24, -32, 13], [-26, -20, 11], [27, -16, 11], [0, -50, 12]] as [number, number, number][]) { ell(c, x + sw * 0.5, y + 2, r, r); fill(c, '#2a1c18', 1.3); }
      ell(c, 0, cy, hw, hh); fill(c, d.skin, 1.3);
      for (const s of [-1, 1]) { ell(c, s * hw * 0.97, cy + 3, 3.2, 5); fill(c, d.skin, 1); c.beginPath(); c.arc(s * hw * 0.98, cy + 11, 3.4, 0, Math.PI * 2); c.lineWidth = 1.2; c.strokeStyle = '#e8b83a'; c.stroke(); }
      c.save(); ell(c, 0, cy, hw, hh); c.clip();
      for (const [x, y, r] of [[-12, -46, 12], [0, -48, 13], [12, -46, 12], [-19, -38, 8], [19, -38, 8]] as [number, number, number][]) { ell(c, x, y + 2, r, r); c.fillStyle = '#2a1c18'; c.fill(); }
      c.restore();
      c.beginPath(); c.moveTo(-hw - 1, cy - hh * 0.5); c.quadraticCurveTo(0, cy - hh * 0.82, hw + 1, cy - hh * 0.5); c.lineTo(hw + 2, cy - hh * 0.26); c.quadraticCurveTo(0, cy - hh * 0.58, -hw - 2, cy - hh * 0.26); c.closePath(); fill(c, '#f2c230', 1.2); // the band
      c.save(); ell(c, 0, cy, hw, hh); c.clip();
      for (const s of [-1, 1]) { eye(c, tx + s * 7.2, cy + 1, {rx: 4.6, ry: 4, iris: '#6b3e1e', lidCol: d.skin, lash: true}, p, s); brow(c, tx + s * 7.6, cy - 6, 9, 2.4, s, p); }
      c.beginPath(); c.moveTo(tx - 1.5, cy + 6); c.quadraticCurveTo(tx + 2.5, cy + 9.5, tx + 0.5, cy + 10.5); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
      mouth(c, tx, cy + 15, 10, p, '#5a1f24'); c.restore();
    },
  },
  // PIM: a small kid with a very big egg-shaped head inside a pointed yellow rain hood. Red boots. Asks everything.
  pim: {name: 'PIM', role: 'the kid', h: 108, cw: 150, ch: 160, hip: 40, sh: 70, shW: 15, hipW: 11, armL: 34, armW: 8.5, legW: 9, leg: 35, neck: 1, skin: '#f6cfb0',
    legs: (c, d, hips, feet, p) => { for (const i of [0, 1]) { const s = i ? 1 : -1, q = ctrl(hips[i], feet[i], d.leg, s, false, 0.5); hose(c, hips[i], q, [feet[i][0], feet[i][1] - 4], d.legW, [[0, 0.45, '#3a3f66'], [0.45, 1, '#e0413a']]); shoe(c, feet[i], 14, 8, '#e0413a', s); } },
    body: (c, d, p) => {
      const t = d.sh - d.hip, sw = p.sway * 3;
      c.beginPath(); c.moveTo(-d.shW + 2, -t - 2); c.quadraticCurveTo(0, -t - 6, d.shW - 2, -t - 2); c.lineTo(d.hipW + 12 + sw, 12); c.quadraticCurveTo(0, 15, -d.hipW - 12 + sw, 12); c.closePath(); fill(c, '#ffd23a', 1.3); // A-line rain coat
      c.beginPath(); c.moveTo(0, -t); c.lineTo(sw * 0.5, 13); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
      for (const y of [-t + 7, -t + 16, -t + 25]) { rrect(c, -4, y, 8, 2.6, 1.3); fill(c, '#8a5a2a', 0.8); }
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 7, -4); c.lineTo(s * 15, -4); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); }
    },
    arm: (c, d, a, b, s) => { const q = ctrl(a, b, d.armL, s); hose(c, a, q, b, d.armW, [[0, 0.86, '#ffd23a'], [0.86, 1, '#ffd23a']]); mitt(c, b, 4.6, d.skin, s * 0.4); },
    head: (c, d, p) => {
      const hw = 21, hh = 25, cy = -hh + 2, tx = p.turn * 4, sw = p.sway * 3;
      // the hood: a teardrop with a tip that flops
      c.beginPath(); c.moveTo(-hw - 6, cy + hh * 0.7); c.bezierCurveTo(-hw - 12, cy - hh * 0.6, -hw * 0.6, cy - hh * 1.45, 6 + sw, cy - hh * 1.75); c.bezierCurveTo(hw * 0.7 + sw * 0.5, cy - hh * 1.3, hw + 12, cy - hh * 0.6, hw + 6, cy + hh * 0.7); c.quadraticCurveTo(0, cy + hh * 1.12, -hw - 6, cy + hh * 0.7); fill(c, '#ffd23a', 1.4);
      ell(c, 0, cy + 2, hw, hh * 0.92); fill(c, d.skin, 1.3);
      c.save(); ell(c, 0, cy + 2, hw, hh * 0.92); c.clip();
      c.beginPath(); c.moveTo(-hw, cy - hh * 0.35); c.quadraticCurveTo(-4, cy - hh * 0.55, 2, cy - hh * 0.2); c.quadraticCurveTo(6, cy - hh * 0.6, hw, cy - hh * 0.3); c.lineTo(hw, cy - hh); c.lineTo(-hw, cy - hh); fill(c, '#a5552a', 1.1); // fringe
      cheeks(c, tx, cy + 8, 3); for (const [x, y] of [[-8, 5], [-6, 7.5], [-10, 7.5], [8, 5], [6, 7.5], [10, 7.5]]) { ell(c, tx + x, cy + y, 0.6, 0.6); c.fillStyle = '#c07a50'; c.fill(); }
      for (const s of [-1, 1]) { eye(c, tx + s * 7.4, cy - 1, {rx: 5.6, ry: 6.4, iris: '#3a8a6a', pupil: 1.1, lidCol: d.skin}, p, s); brow(c, tx + s * 7.8, cy - 10, 6, 1.9, s, p, '#7a3e1e'); }
      ell(c, tx, cy + 6, 1.4, 1); c.fillStyle = '#d08a70'; c.fill();
      mouth(c, tx, cy + 11.5, 8, p); c.restore();
      c.beginPath(); ell(c, 0, cy + 2, hw + 2, hh * 0.92 + 2); c.lineWidth = 4; c.strokeStyle = '#ffe27a'; c.stroke(); ell(c, 0, cy + 2, hw + 4, hh * 0.92 + 4); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke(); // hood rim
    },
  },
  // MAGS: older, sharp, unimpressed. Pear shape in a purple cardigan, a tall white bun, a long nose, tiny gold glasses, a cane.
  mags: {name: 'MAGS', role: 'seen it all', h: 152, cw: 180, ch: 195, hip: 70, sh: 112, shW: 17, hipW: 22, armL: 52, armW: 9, legW: 9, leg: 64, neck: 3, skin: '#f0c4a6',
    legs: (c, d, hips, feet, p) => { for (const i of [0, 1]) { const s = i ? 1 : -1, q = ctrl(hips[i], feet[i], d.leg, s, false, 0.5); hose(c, hips[i], q, [feet[i][0], feet[i][1] - 4], d.legW, [[0, 1, '#b8a4a0']]); shoe(c, feet[i], 16, 8, '#3a2630', s); } },
    body: (c, d, p) => {
      const t = d.sh - d.hip, sw = p.sway * 4;
      c.beginPath(); c.moveTo(-d.hipW - 4, -2); c.quadraticCurveTo(-d.hipW - 14 + sw, 30, -d.hipW - 10 + sw, d.hip - 14); c.quadraticCurveTo(sw, d.hip - 10, d.hipW + 10 + sw, d.hip - 14); c.quadraticCurveTo(d.hipW + 14 + sw, 30, d.hipW + 4, -2); c.closePath(); fill(c, '#4a2e5c', 1.3); // long skirt
      c.beginPath(); c.moveTo(-d.shW + 2, -t - 2); c.quadraticCurveTo(0, -t - 6, d.shW - 2, -t - 2); c.bezierCurveTo(d.shW + 6, -t * 0.5, d.hipW + 10, -t * 0.1, d.hipW + 8, 10); c.quadraticCurveTo(0, 14, -d.hipW - 8, 10); c.bezierCurveTo(-d.hipW - 10, -t * 0.1, -d.shW - 6, -t * 0.5, -d.shW + 2, -t - 2); fill(c, '#7a4ea0', 1.3); // pear cardigan
      c.beginPath(); c.moveTo(-6, -t - 3); c.lineTo(0, 11); c.lineTo(6, -t - 3); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
      for (const y of [-t + 10, -t + 20, -t + 30]) { ell(c, -2.5, y, 1.7, 1.7); fill(c, '#e8d06a', 0.8); }
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-d.hipW - 6 + i * 8, 8); c.lineTo(-d.hipW - 6 + i * 8, 12); c.lineWidth = 0.8; c.strokeStyle = 'rgba(28,24,38,0.6)'; c.stroke(); } // knit rib
    },
    arm: (c, d, a, b, s) => { const q = ctrl(a, b, d.armL, s); hose(c, a, q, b, d.armW, [[0, 0.85, '#7a4ea0'], [0.85, 1, d.skin]]); mitt(c, b, 4.6, d.skin, s * 0.4); },
    over: (c, d, p) => { // the cane in the screen-right hand
      const h = p.hands[1], sx = d.shW + h[0], sy = -(d.sh - p.drop) - h[1];
      c.beginPath(); c.moveTo(sx, sy - 2); c.lineTo(sx + 3, 0); c.lineWidth = 4; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#6b4226'; c.stroke();
      c.beginPath(); c.arc(sx - 4, sy - 2, 4, Math.PI * 0, Math.PI * 1.1, true); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#6b4226'; c.stroke();
      mitt(c, [sx, sy], 4.6, d.skin, 0.4);
    },
    head: (c, d, p) => {
      const hw = 17, hh = 20, cy = -hh, tx = p.turn * 4, sw = p.sway * 1.5;
      ell(c, sw, cy - hh - 5, 10, 9); fill(c, '#ebe6ee', 1.3); rrect(c, -7 + sw * 0.7, cy - hh + 1.5, 14, 3, 1.5); fill(c, '#9b6cc0', 1); // the bun and its band
      ell(c, 0, cy, hw, hh); fill(c, d.skin, 1.3);
      c.save(); ell(c, 0, cy, hw, hh); c.clip(); c.beginPath(); c.moveTo(-hw, cy + 2); c.quadraticCurveTo(-hw, cy - hh * 0.6, -2, cy - hh * 0.62); c.quadraticCurveTo(hw * 0.2, cy - hh * 0.4, hw, cy - 2); c.lineTo(hw, cy - hh); c.lineTo(-hw, cy - hh); fill(c, '#ebe6ee', 1.1); c.restore();
      for (const s of [-1, 1]) { ell(c, s * hw * 0.97, cy + 2, 2.8, 4.4); fill(c, d.skin, 1); }
      cheeks(c, tx, cy + 6, 2.6, 'rgba(220,90,110,0.35)');
      for (const s of [-1, 1]) { eye(c, tx + s * 6.2, cy + 1, {rx: 3.2, ry: 3.2, iris: '#5a6a8a', lidCol: d.skin}, p, s, 0.15); brow(c, tx + s * 6.4, cy - 5.5, 6, 1.4, s, p, '#cfc7d6'); }
      for (const s of [-1, 1]) { ell(c, tx + s * 6.2, cy + 1, 4.6, 4.4); c.lineWidth = 0.9; c.strokeStyle = '#c99a2e'; c.stroke(); } c.beginPath(); c.moveTo(tx - 1.6, cy + 0.5); c.lineTo(tx + 1.6, cy + 0.5); c.stroke();
      // the long nose points where she looks
      const nd = p.turn >= 0 ? 1 : -1; c.beginPath(); c.moveTo(tx - nd * 0.5, cy + 2.5); c.quadraticCurveTo(tx + nd * 3, cy + 5, tx + nd * 7 + p.turn * 1.5, cy + 8.5); c.quadraticCurveTo(tx + nd * 2.5, cy + 10, tx - nd * 1.5, cy + 9.2); fill(c, '#e8ae8e', 1.1);
      mouth(c, tx, cy + 14.2, 7, p, '#6a2a3a');
      c.beginPath(); c.moveTo(tx - 4, cy + 17.5); c.quadraticCurveTo(tx, cy + 18.5, tx + 4, cy + 17.5); c.lineWidth = 0.6; c.strokeStyle = 'rgba(28,24,38,0.45)'; c.stroke();
    },
  },
  // ROOK: tall, thin, always sure he's right. A long face, a sharp black quiff, a teal trench coat with the collar up.
  rook: {name: 'ROOK', role: 'the skeptic', h: 192, cw: 200, ch: 240, hip: 98, sh: 152, shW: 22, hipW: 13, armL: 74, armW: 9.5, legW: 9.5, leg: 92, neck: 9, skin: '#d9a77c',
    legs: (c, d, hips, feet, p) => { for (const i of [0, 1]) { const s = i ? 1 : -1, q = ctrl(hips[i], feet[i], d.leg, s, false, 0.5); hose(c, hips[i], q, [feet[i][0], feet[i][1] - 4], d.legW, [[0, 1, '#22222e']]); shoe(c, feet[i], 24, 8, '#15151c', s); } },
    body: (c, d, p) => {
      const t = d.sh - d.hip, sw = p.sway * 6;
      c.beginPath(); c.moveTo(-d.shW + 1, -t - 1); c.quadraticCurveTo(0, -t - 5, d.shW - 1, -t - 1); c.bezierCurveTo(d.shW + 3, -t * 0.5, d.hipW + 4, -4, d.hipW + 11 + sw, 44); c.lineTo(3 + sw * 0.6, 46); c.lineTo(-2 + sw * 0.6, 40); c.lineTo(-d.hipW - 9 + sw, 44); c.bezierCurveTo(-d.hipW - 4, -4, -d.shW - 3, -t * 0.5, -d.shW + 1, -t - 1); fill(c, '#2e7f86', 1.3); // trench coat
      c.beginPath(); c.moveTo(-5, -t - 2); c.lineTo(-1, -t * 0.25); c.lineTo(2 + sw * 0.4, 44); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 4, -t - 3); c.lineTo(s * 15, -t + 18); c.lineTo(s * 3, -t + 10); c.closePath(); fill(c, '#256a70', 1); } // lapels
      rrect(c, -d.hipW - 4, -10, d.hipW * 2 + 8, 5, 1.5); fill(c, '#256a70', 1); rrect(c, -3, -10.5, 6, 6, 1); fill(c, '#c9b27a', 0.9);
      c.beginPath(); c.moveTo(-d.shW + 3, -t + 1); c.lineTo(-11, -t - 18); c.lineTo(-3, -t - 6); c.moveTo(d.shW - 3, -t + 1); c.lineTo(11, -t - 18); c.lineTo(3, -t - 6); fill(c, '#2e7f86', 1.2); // the collar, up
      for (const y of [-t + 22, -t + 34]) { ell(c, 8, y, 1.6, 1.6); fill(c, '#c9b27a', 0.8); }
    },
    arm: (c, d, a, b, s) => { const q = ctrl(a, b, d.armL, s); hose(c, a, q, b, d.armW + 1, [[0, 0.88, '#2e7f86'], [0.88, 1, d.skin]]); mitt(c, b, 5, d.skin, s * 0.4); },
    head: (c, d, p) => {
      const hw = 14, hh = 24, cy = -hh - 2, tx = p.turn * 3.5, sw = p.sway * 2;
      c.beginPath(); c.moveTo(-hw, cy - 4); c.quadraticCurveTo(-hw, cy - hh, 0, cy - hh); c.quadraticCurveTo(hw, cy - hh, hw, cy - 4); c.quadraticCurveTo(hw, cy + hh * 0.75, 2, cy + hh); c.quadraticCurveTo(-hw * 0.8, cy + hh * 0.85, -hw, cy - 4); fill(c, d.skin, 1.3); // long face, pointed chin
      for (const s of [-1, 1]) { ell(c, s * hw * 0.98, cy, 2.6, 4.6); fill(c, d.skin, 1); }
      // the quiff: a sharp black wave up and forward
      c.beginPath(); c.moveTo(-hw - 1, cy + 2); c.quadraticCurveTo(-hw - 3, cy - hh * 1.05, -2, cy - hh * 1.2); c.bezierCurveTo(10 + sw, cy - hh * 1.75, 26 + sw, cy - hh * 1.5, 22 + sw, cy - hh * 1.05); c.quadraticCurveTo(14, cy - hh * 1.15, hw + 1, cy - hh * 0.6); c.lineTo(hw + 1, cy + 2); c.lineTo(hw - 2, cy - hh * 0.45); c.quadraticCurveTo(0, cy - hh * 0.75, -hw + 3, cy - hh * 0.35); c.lineTo(-hw + 2, cy + 3); c.closePath(); fill(c, '#15151f', 1.3);
      c.beginPath(); c.moveTo(-4, cy - hh * 1.12); c.quadraticCurveTo(10 + sw, cy - hh * 1.45, 18 + sw, cy - hh * 1.2); c.lineWidth = 1; c.strokeStyle = '#4a4a66'; c.stroke();
      for (const s of [-1, 1]) { eye(c, tx + s * 5.6, cy - 2, {rx: 3.8, ry: 3.2, iris: '#3a2a1a', lidCol: d.skin}, p, s, 0.16); brow(c, tx + s * 6, cy - 8, 8, 2.2, s, p, '#15151f'); }
      c.beginPath(); c.moveTo(tx + 0.5, cy - 1); c.lineTo(tx + 3, cy + 8); c.lineTo(tx - 0.5, cy + 8.5); c.lineWidth = 1.1; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
      mouth(c, tx + 0.5, cy + 14, 8, p, '#5a1f24');
    },
  },
};
export const ORDER = ['bo', 'nell', 'pim', 'mags', 'rook'];
// ---------------------------------------------------------------- rest pose, motion helpers
export const rest = (who: string): Required<Pose> => {
  const d = CAST[who];
  return {x: 0, y: 0, sq: 1, lean: 0, drop: 0, hands: [[-5, -d.armL * 0.94], [5, -d.armL * 0.94]], feet: [[-d.hipW * 0.75, 0], [d.hipW * 0.75, 0]], tilt: 0, turn: 0, expr: 'neutral', look: [0, 0], blink: 0, mouth: 0, sway: 0};
};
export const withPose = (who: string, p: Pose): Required<Pose> => ({...rest(who), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined))} as Required<Pose>);
// ---------------------------------------------------------------- draw one character into a canvas
const rot = (x: number, y: number, a: number, ox: number, oy: number): P2 => { const c = Math.cos(a), s = Math.sin(a); return [ox + x * c - y * s, oy + x * s + y * c]; };
export const drawActor = (cv: HTMLCanvasElement, who: string, pose: Pose, px: number, rim?: Rim, flip = false) => {
  const d = CAST[who], p = withPose(who, pose), W = Math.round(d.cw * px), H = Math.round(d.ch * px);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  c.translate(W / 2, H - 4 * px); c.scale(px * (flip ? -1 : 1), px);
  // squash and stretch about the feet (volume kept)
  const sy = p.sq, sx = 1 / Math.sqrt(sy); c.translate(p.x, -p.y); c.scale(sx, sy);
  const hipY = -(d.hip - p.drop), lean = (p.lean * Math.PI) / 180;
  const hips: [P2, P2] = [rot(-d.hipW * 0.6, 0, lean * 0.3, 0, hipY), rot(d.hipW * 0.6, 0, lean * 0.3, 0, hipY)];
  const feet: [P2, P2] = [[p.feet[0][0] - p.drop * 0.55, -p.feet[0][1]], [p.feet[1][0] + p.drop * 0.55, -p.feet[1][1]]];
  d.legs(c, d, hips, feet, p);
  // torso frame
  const t = d.sh - d.hip;
  c.save(); c.translate(0, hipY); c.rotate(lean); d.body(c, d, p); c.restore();
  // head frame on the neck
  const nb = rot(0, -t - d.neck, lean, 0, hipY);
  c.save(); c.translate(...nb); c.rotate(lean + (p.tilt * Math.PI) / 180); d.head(c, d, p); c.restore();
  // arms from the shoulders (in the world frame) to the hands (offsets from the shoulders)
  for (const i of [0, 1] as const) {
    const s = i ? 1 : -1, sh = rot(s * (d.shW - 2), -t + 4, lean, 0, hipY);
    let [hx, hy] = p.hands[i]; const L = Math.hypot(hx, hy), M = d.armL * 1.08; if (L > M) { hx *= M / L; hy *= M / L; }
    d.arm(c, d, sh, [sh[0] + hx, sh[1] - hy], s as -1 | 1, p);
  }
  if (d.over) d.over(c, d, p);
  if (rim && rim.k > 0.01) applyRim(cv, rim, px, flip);
};
// a rim of light on the lit edge and a soft shade on the far side, from the scene's key light
let tmp: HTMLCanvasElement | null = null;
const applyRim = (cv: HTMLCanvasElement, r: Rim, px: number, flip: boolean) => {
  const W = cv.width, H = cv.height; if (!tmp) tmp = document.createElement('canvas'); if (tmp.width !== W || tmp.height !== H) { tmp.width = W; tmp.height = H; }
  const t = tmp.getContext('2d')!, c = cv.getContext('2d')!; const L = Math.hypot(r.dx, r.dy) || 1, lx = (r.dx / L) * (flip ? -1 : 1), ly = -r.dy / L, off = 2.2 * px;
  t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.filter = 'none'; t.clearRect(0, 0, W, H); t.drawImage(cv, 0, 0);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = r.color; t.fillRect(0, 0, W, H);
  t.globalCompositeOperation = 'destination-out'; t.drawImage(cv, -lx * off, -ly * off);
  c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.globalCompositeOperation = 'source-atop';
  // far-side shade
  const g = c.createLinearGradient(W / 2 + lx * W * 0.3, H / 2 + ly * H * 0.1, W / 2 - lx * W * 0.3, H / 2 - ly * H * 0.1); g.addColorStop(0, 'rgba(20,24,60,0)'); g.addColorStop(1, `rgba(20,24,60,${0.28 * r.k})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = Math.min(1, r.k); c.filter = `blur(${px * 0.6}px)`; c.globalCompositeOperation = 'source-atop'; c.drawImage(tmp, 0, 0); c.restore();
};

// where a shoulder is (cm, y up, from the ground under the character), to aim hands at things in the world
export const shoulderPos = (who: string, pose: Pose, side: -1 | 1): P2 => {
  const d = CAST[who], p = withPose(who, pose), lean = (p.lean * Math.PI) / 180, hipY = -(d.hip - p.drop), sy = p.sq, sx = 1 / Math.sqrt(sy);
  const [x, y] = rot(side * (d.shW - 2), -(d.sh - d.hip) + 4, lean, 0, hipY);
  return [p.x + x * sx, p.y - y * sy];
};
