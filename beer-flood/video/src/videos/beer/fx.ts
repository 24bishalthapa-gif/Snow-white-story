// Beer-flood effect cards and painted signs, drawn with the toolkit's Pen (plum ink, flat colours).
import { Pen, INK } from "./toon";
type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
export const PORTER = "#3b2213";
export const PORTER_LIT = "#6b3d1e";
export const FOAM = "#f2e2bf";
export const FOAM_SH = "#d9bf8f";

/** foam cluster on a 400 x 300 canvas, k = seed */
export const fxFoam = (p: Pen, k: number) => {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI + k * 0.7, x = 200 + 130 * Math.cos(a) * (0.6 + 0.4 * Math.sin(k + i)), y = 200 - 70 * Math.sin(a) * (0.7 + 0.3 * Math.cos(k * 2 + i));
    const r = 48 + 20 * Math.sin(i * 2.3 + k);
    p.ell(x, y, r, r * 0.85, FOAM, 7);
  }
  p.ell(200, 215, 150, 60, FOAM, 7);
  p.ell(170, 190, 40, 18, "#fff7e4", 0);
};

/** beer splash crown on an 800 x 800 canvas, t in 0..1 (base on the bottom edge) */
export const fxBeerSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 300 : 150) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 110 - h]);
    }
    p.poly([...pts, [c + 330, size - 80], [c - 330, size - 80]], PORTER_LIT, 10);
    // foam lips on the crown tips
    for (let i = 1; i < 19; i += 2) p.ell(pts[i][0], pts[i][1] + 10, 26 * rise + 6, 18 * rise + 5, FOAM, 6);
    p.ell(c, size - 92, 360, 46, FOAM, 9);
  }
  for (let i = 0; i < 5; i++) {
    const a = rad(200 + i * 35), d = 120 + 420 * t, y = size - 170 + d * Math.sin(a) + 560 * t * t, r = 30 * (1 - t) + 8;
    if (t > 0.06 && t < 0.75 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, i % 3 ? PORTER_LIT : FOAM, 7);
  }
};

/** falling stream of porter on a 200 x 800 canvas (top = source) */
export const fxStream = (p: Pen, k: number) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 16; i++) { const y = i * 50, w = 34 + 14 * Math.sin(i * 1.1 + k * 3) + i * 2.2; pts.push([100 - w, y]); }
  for (let i = 16; i >= 0; i--) { const y = i * 50, w = 34 + 14 * Math.cos(i * 1.3 + k * 3) + i * 2.2; pts.push([100 + w, y]); }
  p.poly(pts, PORTER_LIT, 7);
  for (let i = 0; i < 4; i++) p.ell(100 + 20 * Math.sin(i * 2 + k * 4), 120 + i * 180 + 30 * Math.sin(k * 5 + i), 10, 26, "#a0643a", 0);
  p.ell(100, 770, 95, 28, FOAM, 6);
};

/** money bag with a pound sign on a 300 x 340 canvas */
export const fxBag = (p: Pen) => {
  p.poly([[150, 80], [220, 120], [262, 230], [240, 315], [60, 315], [38, 230], [80, 120]], "#c9a66b", 9);
  p.poly([[110, 85], [190, 85], [175, 40], [125, 40]], "#c9a66b", 8);
  p.stroke([[100, 92], [200, 92]], 14, "#7a4f33");
  p.g.save(); p.g.font = "bold 140px Georgia, serif"; p.g.textAlign = "center"; p.g.fillStyle = INK; p.g.fillText("£", 150, 285); p.g.restore();
  p.ell(95, 190, 22, 40, "#e3c792", 0);
};
/** gold coin on a 120 x 120 canvas */
export const fxCoin = (p: Pen) => { p.ell(60, 60, 48, 48, "#f0c548", 7); p.ell(60, 60, 30, 30, null, 5); };

/** an empty purse turned out, with a moth (nothing inside) on a 400 x 400 canvas; t flaps the moth */
export const fxPurse = (p: Pen, t: number) => {
  p.poly([[110, 330], [290, 330], [270, 200], [130, 200]], "#7a4f6a", 8);
  p.ell(200, 200, 72, 18, "#5a3550", 7);
  const mx = 200 + 40 * Math.sin(t * 6.28), my = 120 - 60 * t, w = 30 + 16 * Math.sin(t * 40);
  p.ell(mx - w * 0.6, my, w, 20, "#d8d0c0", 5); p.ell(mx + w * 0.6, my, w, 20, "#d8d0c0", 5);
  p.ell(mx, my, 8, 18, "#8a7e6e", 4);
};

/** belt across a belly on a 600 x 160 canvas; snap 0 = closed .. 1 = the two ends fly apart */
export const fxBelt = (p: Pen, snap: number) => {
  const gap = 200 * snap, lift = 60 * snap;
  p.poly([[40, 60], [300 - gap * 0.5, 60 - lift * 0.3], [300 - gap * 0.5, 110 - lift * 0.3], [40, 110]], "#5a3420", 7);
  p.poly([[300 + gap * 0.5, 60 - lift], [560, 60], [560, 110], [300 + gap * 0.5, 110 - lift]], "#5a3420", 7);
  if (snap < 0.05) { p.poly([[262, 48], [338, 48], [338, 122], [262, 122]], "#e8c45a", 7); p.poly([[280, 66], [320, 66], [320, 104], [280, 104]], "#5a3420", 0); }
  for (const x of [120, 160, 200]) p.ell(x, 85, 7, 7, INK, 0);
};
/** the belly that comes out at once, on a 500 x 400 canvas, k 0..1 */
export const fxBelly = (p: Pen, k: number, col: string) => {
  const r = 110 + 60 * k;
  p.ell(250, 200, r, r * 0.8, col, 8);
  p.ell(250 - r * 0.35, 200 - r * 0.3, r * 0.3, r * 0.18, "rgba(255,255,255,0.18)", 0);
  p.ell(250, 210, 8, 10, INK, 0); // button
};

/** candle (wax + flame) on a 120 x 360 canvas, k flickers */
export const fxCandle = (p: Pen, k: number) => {
  p.poly([[40, 340], [80, 340], [80, 150], [40, 150]], "#f4ead2", 6);
  const fl = 1 + 0.12 * Math.sin(k * 23);
  p.ell(60, 105, 22 * fl, 44 * fl, "#ffd166", 5);
  p.ell(60, 118, 10, 22, "#fff4cf", 0);
};

/** "?" bubble on a 300 x 300 canvas */
export const fxQuestion = (p: Pen) => {
  p.ell(150, 140, 120, 110, "#ffffff", 8);
  p.poly([[110, 230], [80, 290], [150, 245]], "#ffffff", 8);
  p.g.save(); p.g.font = "bold 170px Georgia, serif"; p.g.textAlign = "center"; p.g.fillStyle = INK; p.g.fillText("?", 150, 200); p.g.restore();
};

/** soft beam of light from a high window, on a 400 x 800 canvas */
export const fxBeam = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, "rgba(255,236,180,0.75)"); gr.addColorStop(1, "rgba(255,236,180,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(150, 0); g.lineTo(250, 0); g.lineTo(400, 800); g.lineTo(0, 800); g.closePath(); g.fill();
};

/** floating bonnet seen from the side, on a 300 x 200 canvas */
export const fxBonnet = (p: Pen) => {
  p.poly([[40, 150], [80, 60], [170, 40], [250, 90], [260, 150]], "#c25a7a", 8);
  p.stroke([[60, 140], [255, 140]], 14, "#f2d0a0");
};

/** plank / stave fragment on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => { p.poly([[10, 30], [300, 18], [310, 82], [14, 92]], "#a8724a", 7); p.stroke([[40, 55], [270, 48]], 4, "#7a4f33"); };

// ---------------- painted boards (ctex draws) ----------------
/** the brewery sign: horseshoe emblem + lettering, on a 1600 x 360 canvas */
export const signBoard = (g: CanvasRenderingContext2D) => {
  const p = new Pen(g);
  p.poly([[20, 20], [1580, 20], [1580, 340], [20, 340]], "#1f3b2c", 14);
  p.poly([[48, 48], [1552, 48], [1552, 312], [48, 312]], null, 6);
  // horseshoe
  g.save(); g.strokeStyle = "#d8b25a"; g.lineWidth = 46; g.lineCap = "round";
  g.beginPath(); g.arc(200, 170, 82, rad(140), rad(40), false); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(200, 170, 106, rad(140), rad(40)); g.stroke(); g.beginPath(); g.arc(200, 170, 58, rad(140), rad(40)); g.stroke();
  g.fillStyle = "#1f3b2c"; for (let i = 0; i < 7; i++) { const a = rad(150 + i * 40); g.beginPath(); g.arc(200 + 82 * Math.cos(a), 170 + 82 * Math.sin(a), 7, 0, 7); g.fill(); }
  g.font = "bold 128px Georgia, serif"; g.fillStyle = "#f1dfa8"; g.textBaseline = "middle";
  g.fillText("HORSE SHOE BREWERY", 330, 182);
  g.restore();
};
/** brewery clock face at half past four, 512 x 512 */
export const clockFace = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#f7f1e1"; g.strokeStyle = "#221f2e"; g.lineWidth = 22;
  g.beginPath(); g.arc(256, 256, 230, 0, 7); g.fill(); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 10 : 18; g.beginPath(); g.moveTo(256 + 170 * Math.cos(a), 256 + 170 * Math.sin(a)); g.lineTo(256 + 205 * Math.cos(a), 256 + 205 * Math.sin(a)); g.stroke(); }
  const hand = (deg: number, len: number, w: number) => { const a = rad(deg - 90); g.lineWidth = w; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + len * Math.cos(a), 256 + len * Math.sin(a)); g.stroke(); };
  hand(135, 110, 24); // hour hand halfway between 4 and 5
  hand(180, 165, 16); // minute hand on the 6
  g.fillStyle = "#221f2e"; g.beginPath(); g.arc(256, 256, 20, 0, 7); g.fill();
};
/** top of the porter in the open vat: dark beer with a foam ring and islands, 1024 x 1024 */
export const porterTop = (g: CanvasRenderingContext2D) => {
  g.fillStyle = PORTER; g.fillRect(0, 0, 1024, 1024);
  const p = new Pen(g);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = 470; p.ell(512 + r * Math.cos(a), 512 + r * Math.sin(a), 70, 54, FOAM, 0); }
  for (const [x, y, r] of [[420, 470, 60], [600, 560, 46], [520, 380, 34], [360, 620, 40], [660, 400, 30]]) p.ell(x, y, r, r * 0.8, FOAM_SH, 0);
  p.ell(470, 430, 180, 60, "rgba(255,220,160,0.10)", 0);
};
/** wet beer surface tile for the flood (dark porter with tan streaks), 512 x 512 */
export const beerTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(40,20,10,0.35)"; g.lineWidth = 10; g.lineCap = "round";
  for (let i = 0; i < 14; i++) { const x = (i * 151) % 512, y = (i * 83) % 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60, y + 16, x + 130, y - 6); g.stroke(); }
  g.strokeStyle = "rgba(255,240,210,0.55)"; g.lineWidth = 6; g.lineCap = "round";
  for (let i = 0; i < 18; i++) { const x = (i * 97) % 512, y = (i * 211) % 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + 10, x + 90, y - 4); g.stroke(); }
};
