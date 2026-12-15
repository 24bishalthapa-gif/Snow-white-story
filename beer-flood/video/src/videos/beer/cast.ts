// Who is on screen in each shot of the beer-flood short, plus the 2D effect cards (foam, splashes, bags, belt...).
// Characters are the toolkit's lit flat cards (castcore.ts); reactions land 0-3 frames before their word.
import { Outfit, Expr, FrontOpts, SKINS, INK, fxBurst, fxCreak } from "./toon";
import { CamInfo, Stage, Who, person, blob, lidAt, viewOf, findSun, SUN, setLight, q, hh, LEAD, FxPlace } from "./castcore";
import {
  FPS, SHOTS, V3, TB, TB2, TW, TS, VAT, VAT_R, VAT2, VAT2_R, BREACH, WALL_Z, HOUSE_Z, waveFront, waveCrest, smooth, clamp01,
  CRICK_AT, YOUNG_AT, DINER_AT, CELLAR, INQ,
} from "./story";
import { fxFoam, fxBeerSplash, fxStream, fxBag, fxCoin, fxPurse, fxBelt, fxBelly, fxCandle, fxQuestion, fxBeam, fxBonnet, fxPlank } from "./fx";

const F = (f: number) => f / FPS;
// ---------------- the cast ----------------
const CRICK: Outfit = { jacket: "#34507a", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#6b4424", buttons: "#d9dde0", skin: SKINS[0] };
const YOUNG: Outfit = { jacket: "#6a3b2a", pants: "#3a3a44", boots: INK, hat: "tophat", moustache: "#3a2a1e", build: "stout", buttons: "#e8c45a", skin: "#f5c9a0" };
const WORKER = [0, 1, 2].map((v): Outfit => ({ jacket: ["#8a6a4a", "#5d6a3a", "#7a4f33"][v], pants: "#4a4038", boots: "#3a2a20", hat: "cap", cap: ["#4a4a5a", "#6a3b2a", "#3a4a5a"][v], skin: SKINS[(v + 1) % 4] }));
const RESIDENT = [0, 1, 2, 3, 4, 5].map((v): Outfit => {
  const o: Outfit = { jacket: ["#5a6a7a", "#7a4a3a", "#5a6a4a", "#8a6a4a", "#4a5a6a", "#6a5a7a"][v], pants: "#3b3a40", boots: "#3a2a20", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#8a7a5a", "#7a5a6a", "#5a6a7a"][v % 3] } : { ...o, hat: "cap", cap: ["#4a4038", "#3a4a5a", "#5a3b2a"][v % 3] };
});
const URCHIN = [0, 1].map((v): Outfit => ({ jacket: ["#8a5a3a", "#5a6a7a"][v], pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: ["#6a3b2a", "#3a3a44"][v], build: "kid", skin: SKINS[(v + 2) % 4] }));
const MOURNER = [0, 1, 2, 3, 4].map((v): Outfit => ({ jacket: "#34343e", pants: "#2a2a32", boots: "#22222a", hat: "bonnet", dress: ["#3e3a48", "#45404a", "#3a3a44"][v % 3], skin: SKINS[v % 4] }));
const CORONER: Outfit = { jacket: "#26262e", pants: "#26262e", boots: INK, hat: "tophat", moustache: "#d8d4cc", build: "stout", buttons: "#c9ccd2", skin: "#f5c9a0" };
const JUROR = [0, 1, 2, 3, 4].map((v): Outfit => ({ jacket: ["#4a4a5a", "#5a4a3a", "#3a4a4a", "#5a5a4a", "#4a3a4a"][v], pants: "#33333b", boots: "#2a2a30", hat: v % 2 ? "tophat" : "hair", hair: "#4a3426", moustache: v === 2 ? "#4a3426" : undefined, skin: SKINS[v % 4] }));
const DINER: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a", build: "stout", buttons: "#e8c45a", skin: SKINS[1] };
const MOTHER: Outfit = { jacket: "#5a4a5a", pants: "#3b3a40", boots: "#3a2a20", hat: "bonnet", dress: "#7a5a6a", skin: SKINS[2] };
const CHILD: Outfit = { ...URCHIN[1] };

const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
/** a standing / walking person facing the lens (front view) or walking (side view picked from the walk direction) */
const put = (out: Stage, cam: CamInfo, who: Who, at: V3, fo: FrontOpts, opts: { dir?: [number, number]; scale?: number; shadow?: boolean } = {}) => {
  const [x, y, z] = at, sc = opts.scale ?? 1;
  const view = opts.dir ? viewOf(cam, x, z, opts.dir[0], opts.dir[1]) : FRONT;
  const so = { phase: fo.phase ?? 0, expr: fo.expr, mode: (fo.mode === "stroll" ? "march" : "stand") as "march" | "stand", blink: fo.blink, stomp: 0.5, stride: 0.875 * (view as { fs?: number }).fs! || 0.8 };
  out.places.push(person(cam, who, x, y, z, view, fo, so, sc));
  if (opts.shadow !== false) blob(out, x, y, z, sc);
};
const fx = (out: Stage, p: FxPlace) => out.fx.push(p);
/** expression timeline: [[frame, expr], ...] (switch LEAD early) */
const exprAt = (t: number, tl: [number, Expr][]): Expr => { let e = tl[0][1]; for (const [f, x] of tl) if (t >= F(f) - LEAD) e = x; return e; };

// ---------------- effects in the world ----------------
/** foam riding the wave crest + spray at the breach */
const waveFx = (tau: number, out: Stage, sparse = 1) => {
  const de = tau - TW;
  if (de <= 0) return;
  const zf = Math.min(waveFront(tau), HOUSE_Z + 0.2), Hc = waveCrest(tau), w = BREACH + 3.5 * de;
  if (Hc > 0.4) for (let i = 0; i * 1.1 * sparse < 2 * w; i++) {
    const x = -w + (i + 0.5) * 1.1 * sparse + (hh(i, 3) - 0.5) * 0.6, lat = Math.exp(-((Math.max(0, Math.abs(x) - w + 2)) ** 2) / 6);
    const k = (i + Math.floor(tau * 5 + hh(i) * 4)) % 4, hgt = 0.32 + 1.5 * Math.exp(-de / 5) + Hc * lat, sz = 0.55 + 0.45 * hh(i, 4);
    if (hgt < 0.5) continue;
    fx(out, { key: `foam${k}`, cw: 400, ch: 300, draw: (p) => fxFoam(p, k), x, y: hgt * (0.86 + 0.1 * hh(i, 5)), z: zf + 0.3 + 0.5 * hh(i, 6), w: 1.3 * sz * (0.6 + 0.4 * lat), h: 0.95 * sz * (0.6 + 0.4 * lat), rot: (hh(i, 7) - 0.5) * 0.5 });
  }
  // the wall breaking: a splash crown through the gap
  const u = (tau - TW) / 1.2;
  if (u >= 0 && u < 1) for (const x of [-3.5, 0, 3.5]) fx(out, { key: `bsplash${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxBeerSplash(p, q(u, 30)), x, y: 3.2, z: WALL_Z + 1.0, w: 7.5, h: 7.5 });
};
/** the vat bursting: splash crowns all round it */
const burstFx = (tau: number, out: Stage, at: V3, r: number, t0: number) => {
  const u = (tau - t0) / 1.1;
  if (u < 0 || u >= 1) return;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.4, d = r + 1.5 * u;
    fx(out, { key: `bsplash${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxBeerSplash(p, q(u, 30)), x: at[0] + d * Math.cos(a), y: 3.6, z: at[2] + d * Math.sin(a), w: 9, h: 9 });
  }
  if (u < 0.35) { const v = u / 0.35; fx(out, { key: `burst${q(v, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(v, 30), "#fff3b0", 12), x: at[0], y: 2.2, z: at[2] + r + 0.3, w: 6, h: 6 }); }
};
const creaks = (t: number, pts: V3[], out: Stage, size = 0.8) =>
  pts.forEach(([x, y, z], i) => { const u = q((t * 1.3 + i * 0.37) % 1, 30); fx(out, { key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x, y, z, w: size, h: size, rot: i * 0.6 - 0.6 }); });

// residents of St Giles: spots in the street in front of the houses
const STREET: [number, number][] = [[-1.2, 12.4], [0.3, 13.1], [1.3, 12.0], [-0.5, 11.2], [-3.4, 12.6], [3.2, 11.7], [-6.2, 12.2], [6.0, 12.6]];

// ---------------- per shot ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t);
  setLight(s.light);
  findSun(cam, SUN);
  const lid = (i: number) => lidAt(t, i);
  switch (id) {
    case 2: case 15: case 16: { // residents in the street as the wave comes
      const n = id === 16 ? 8 : id === 2 ? 6 : 5;
      for (let i = 0; i < n; i++) {
        const [x0, z0] = STREET[i], kid = i === 2 || i === 5, o = kid ? URCHIN[i % 2] : RESIDENT[i % 6];
        const run = id === 15 ? smooth((t - F(1282)) / 0.6) : 1, dir = x0 < 0.3 ? -1 : 1;
        const sp = 2.6 * run, x = x0 + dir * sp * Math.max(0, t - (id === 15 ? F(1282) : s.a / FPS - 0.5)), z = z0;
        const expr: Expr = id === 15 && t < F(1209) - LEAD ? "nervous" : "shock";
        const phase = q(((t * 2.2) + hh(i)) % 1, 60);
        put(out, cam, W(300 + i, o, kid ? `u${i % 2}` : `r${i % 6}`), [x, 0, z], { mode: run > 0.2 ? "stroll" : "stand", phase, expr, blink: lid(300 + i), look: dir as -1 | 1 },
          { dir: run > 0.2 ? [dir, 0] : undefined, scale: kid ? 0.72 : 1, shadow: tau < TW + 2 });
      }
      waveFx(tau, out, id === 16 ? 1.5 : 1);
      break;
    }
    case 3: {
      for (let i = 0; i < 6; i++) put(out, cam, W(300 + i, RESIDENT[i], `r${i}`), [STREET[i][0] * 2.2, 0, STREET[i][1] - 1], { mode: "stand", expr: "smile", blink: lid(i) });
      put(out, cam, W(50, WORKER[0], "w0"), [-3, 0, -2.5], { mode: "stand", expr: "neutral", blink: lid(50) });
      put(out, cam, W(51, WORKER[1], "w1"), [5.5, 0, -1.2], { mode: "stand", expr: "neutral", blink: lid(51) });
      break;
    }
    case 4: case 27: case 28: {
      put(out, cam, W(50, WORKER[0], "w0"), [-2.4, 0, -3.5], { mode: "stand", expr: id === 4 ? "smile_closed" : "neutral", blink: lid(50), facing: 1 } as FrontOpts);
      put(out, cam, W(51, WORKER[1], "w1"), [2.9, 0, -3.9], { mode: "stand", expr: "neutral", blink: lid(51), look: -1 });
      break;
    }
    case 7: {
      const expr = exprAt(t, [[557, "neutral"], [609, "shock"], [628, "nervous"]]);
      put(out, cam, W(1, CRICK, "crick"), CRICK_AT, { mode: "stand", expr, blink: lid(1), look: t > F(609) - LEAD ? 1 : 0 });
      break;
    }
    case 9: {
      put(out, cam, W(1, CRICK, "crick"), [-1.15, 0, -4.15], { mode: "stand", expr: exprAt(t, [[704, "pained"], [764, "shock"]]), blink: lid(1), tilt: 6 * Math.sin(t * 9) });
      creaks(t, [[-0.5, 0.9, -4.5], [0.6, 0.85, -4.6]], out, 0.45);
      break;
    }
    case 10: {
      const u = clamp01((t - F(790)) / 1.4), x = -4.9 - 2.0 * u, z = -13.8 - 6.2 * u;
      put(out, cam, W(1, CRICK, "crick"), [x, 0, z], { mode: u < 1 ? "stroll" : "stand", phase: q((t * 1.8) % 1, 60), expr: "nervous", blink: lid(1) }, { dir: u < 1 ? [-0.3, -0.95] : undefined });
      put(out, cam, W(2, YOUNG, "young"), YOUNG_AT, { mode: "stand", expr: "neutral", blink: lid(2) });
      break;
    }
    case 11: case 30: {
      const tl: [number, Expr][] = id === 11 ? [[832, "neutral"], [864, "smile_closed"], [900, "grin"], [916, "laugh"]] : [[2756, "smile_closed"], [2774, "smile"], [2783, "smile_closed"]];
      const wv = (id === 11 ? t > F(864) - LEAD && t < F(898) : t > F(2770)) ? q(Math.sin(t * 8), 20) : undefined;
      put(out, cam, W(2, YOUNG, "young"), YOUNG_AT, { mode: "stand", expr: exprAt(t, tl), blink: lid(2), wave: wv, facing: id === 11 && t > F(898) ? 1 : 0 } as FrontOpts);
      if (id === 11 && t > F(898)) put(out, cam, W(1, CRICK, "crick"), [-6.6, 0, -20.0], { mode: "stand", expr: "nervous", blink: lid(1), facing: -1 } as FrontOpts);
      break;
    }
    case 12: {
      const burst = tau >= TB;
      put(out, cam, W(50, WORKER[2], "w2"), [-2.6, 0, -2.2], { mode: "stand", expr: exprAt(t, [[953, "neutral"], [1000, "nervous"], [1033, "shock"]]), blink: lid(50), look: 1 });
      put(out, cam, W(1, CRICK, "crick"), [-3.6, 0, 1.2], { mode: "stand", expr: burst ? "shock" : t > F(1006) ? "nervous" : "neutral", blink: lid(1), look: 1 });
      if (tau > TB - 1.1 && tau < TB) creaks(t, [[-2.2, 1.2, -4.8], [2.1, 1.0, -4.9], [0, 2.4, -4.6]], out, 0.9);
      burstFx(tau, out, VAT, VAT_R, TB);
      break;
    }
    case 13: burstFx(tau, out, VAT2, VAT2_R, TB2); burstFx(tau, out, VAT, VAT_R, TB); break;
    case 14: {
      for (let i = 0; i < 3; i++) put(out, cam, W(300 + i, RESIDENT[i * 2 + 1], `r${i * 2 + 1}`), [-1.0 + i * 1.0, 0, 10.6 + (i % 2) * 1.1],
        { mode: "stand", expr: tau < TW - 0.9 ? "neutral" : "shock", blink: lid(300 + i), look: 0 });
      if (tau > TW - 1.3 && tau < TW) creaks(t, [[-2.5, 2.6, 6.8], [1.6, 3.4, 6.8], [3.8, 1.5, 6.8]], out, 0.9);
      waveFx(tau, out);
      break;
    }
    case 17: {
      put(out, cam, W(1, CRICK, "crick"), [-2.0, 0, -3.5], { mode: "stand", expr: "nervous", blink: lid(1), look: 1 });
      if (t < F(1437)) { const pop = smooth((t - F(1389)) / 0.2); fx(out, { key: "question", cw: 300, ch: 300, draw: fxQuestion, x: -1.6, y: 2.55, z: -3.4, w: 0.7 * pop, h: 0.7 * pop }); }
      else creaks(t, [[-0.4, 1.45, -4.55], [0.5, 1.4, -4.6]], out, 0.35);
      break;
    }
    case 19: {
      const pop = clamp01((t - F(1819)) / 0.18), belly = smooth((t - F(1850)) / 0.5);
      const expr = exprAt(t, [[1745, "grin"], [1785, "smile_closed"], [1819, "shock"], [1856, "relief_open"]]);
      put(out, cam, W(5, DINER, "diner"), DINER_AT, { mode: "stand", expr, blink: lid(5) });
      // belt + belly cards sit 6 cm in front of the card, at the waist (design y ~ 690 of 975 -> 0.62 m)
      const nx = cam.pos.x - DINER_AT[0], nz = cam.pos.z - DINER_AT[2], nl = Math.hypot(nx, nz), ox = (nx / nl) * 0.06, oz = (nz / nl) * 0.06;
      if (belly > 0.01) fx(out, { key: `belly${q(belly, 20)}`, cw: 500, ch: 400, draw: (p) => fxBelly(p, q(belly, 20), DINER.jacket), x: DINER_AT[0] + ox * 0.5, y: 0.8, z: DINER_AT[2] + oz * 0.5, w: 0.56, h: 0.45 });
      fx(out, { key: `belt${q(pop, 10)}`, cw: 600, ch: 160, draw: (p) => fxBelt(p, q(pop, 10)), x: DINER_AT[0] + ox, y: 0.66 - 0.1 * pop, z: DINER_AT[2] + oz, w: 0.56 * (1 + 0.4 * belly), h: 0.15 });
      if (pop > 0 && pop < 1) fx(out, { key: `burst${q(pop, 10)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(pop, 10)), x: DINER_AT[0] + ox * 1.2, y: 0.7, z: DINER_AT[2] + oz * 1.2, w: 0.7, h: 0.7 });
      break;
    }
    case 21: {
      const expr = exprAt(t, [[1946, "dazed"], [1986, "relief_open"], [2000, "relief"]]);
      put(out, cam, W(1, CRICK, "crick"), [-4.0, -0.05, -1.0], { mode: "sit", expr, blink: lid(1) }, { shadow: false });
      fx(out, { key: "foam1", cw: 400, ch: 300, draw: (p) => fxFoam(p, 1), x: -4.0, y: 1.1, z: -0.92, w: 0.46, h: 0.3 });
      fx(out, { key: "plank", cw: 320, ch: 110, draw: fxPlank, x: -2.9, y: 0.4, z: -0.6, w: 0.9, h: 0.31, rot: 0.15 + 0.04 * Math.sin(t * 2) });
      break;
    }
    case 22: case 31: {
      const bob = 0.05 * Math.sin(t * 1.7);
      fx(out, { key: "bonnet", cw: 300, ch: 200, draw: fxBonnet, x: 1.5, y: 0.42 + bob, z: 11.2, w: 0.7, h: 0.47, rot: 0.1 * Math.sin(t) });
      fx(out, { key: "plank", cw: 320, ch: 110, draw: fxPlank, x: -1.5, y: 0.38 - bob, z: 10.2, w: 1.3, h: 0.45, rot: -0.2 });
      fx(out, { key: "plank", cw: 320, ch: 110, draw: fxPlank, x: 4.0, y: 0.36 + bob, z: 12.4, w: 1.1, h: 0.38, rot: 0.3 });
      break;
    }
    case 23: { // the wake in the cellar
      const [cx, , cz] = CELLAR, pour = t > F(2190);
      for (let i = 0; i < 5; i++) {
        const x = cx - 1.9 + i * 0.95, expr: Expr = pour ? (i % 2 ? "shock" : "nervous") : "neutral";
        put(out, cam, W(400 + i, MOURNER[i], `m${i}`), [x, 0, cz - 1.5 - (i % 2) * 0.15], { mode: "sit", expr, blink: lid(400 + i), look: pour ? -1 : 0 }, { shadow: !pour });
      }
      for (const dx of [-0.35, 0, 0.35]) { const k = q((t * 3 + dx * 7) % 1, 12); fx(out, { key: `candle${k}`, cw: 120, ch: 360, draw: (p) => fxCandle(p, k), x: cx + dx, y: 0.95, z: cz - 0.2, w: 0.09, h: 0.27 }); }
      if (pour) for (const dx of [-0.45, 0.45]) { const k = q((t * 4 + dx) % 1, 10); fx(out, { key: `stream${k}`, cw: 200, ch: 800, draw: (p) => fxStream(p, k), x: cx + dx, y: 1.3, z: cz - 2.85, w: 0.42, h: 2.6 }); }
      break;
    }
    case 24: { // the inquest
      const [ix, , iz] = INQ, god = t > F(2301) - LEAD;
      put(out, cam, W(500, CORONER, "coroner"), [ix, 0.5, iz - 2.1], { mode: "stand", expr: god ? "smile_closed" : "stern", blink: lid(500), wave: god && t < F(2346) ? q(0.6 + 0.2 * Math.sin(t * 3), 20) : undefined }, { shadow: false });
      if (god) fx(out, { key: "beam", cw: 400, ch: 800, draw: fxBeam, x: ix + 0.3, y: 2.3, z: iz - 2.3, w: 2.2, h: 3.4, soft: true });
      for (let i = 0; i < 5; i++) {
        const look = (t > F(2346) - LEAD ? [1, -1, 0, 1, -1][i] : 0) as -1 | 0 | 1;
        put(out, cam, W(510 + i, JUROR[i], `j${i}`), [ix - 2.9 + (i % 3) * 0.75, (i > 2 ? 0.3 : 0), iz - 0.9 + (i > 2 ? -0.7 : 0) + (i % 3) * 0.3], { mode: "sit", expr: t > F(2346) - LEAD ? "smile_closed" : "neutral", blink: lid(510 + i), look }, { shadow: false });
      }
      break;
    }
    case 25: {
      const expr = exprAt(t, [[2385, "nervous"], [2425, "stern"]]);
      put(out, cam, W(600, MOTHER, "mother"), [1.8, -0.08, 11.1], { mode: "stand", expr, blink: lid(600) }, { shadow: false });
      put(out, cam, W(601, CHILD, "child"), [2.55, -0.08, 11.35], { mode: "stand", expr: "nervous", blink: lid(601), look: -1 }, { scale: 0.72, shadow: false });
      const m = clamp01((t - F(2418)) / 1.2);
      fx(out, { key: `purse${q(m, 30)}`, cw: 400, ch: 400, draw: (p) => fxPurse(p, q(m, 30)), x: 2.2, y: 0.95 + 0.25 * m, z: 11.55, w: 0.42, h: 0.42 });
      break;
    }
    case 26: {
      put(out, cam, W(2, YOUNG, "young"), YOUNG_AT, { mode: "stand", expr: exprAt(t, [[2452, "smile_closed"], [2499, "grin"], [2518, "laugh"]]), blink: lid(2) }, { shadow: false });
      [[-7.9, 0], [-8.5, 0.25], [-7.5, 0.3]].forEach(([x, dz], k) => {
        const t0 = F(2499 + k * 7), u = t - t0;
        if (u < 0) return;
        const y = Math.max(0.52, 3.2 - 9.8 * u * u * 0.5 * 2) + (u > 0.55 ? 0.08 * Math.abs(Math.sin((u - 0.55) * 12)) * Math.exp(-(u - 0.55) * 6) : 0);
        fx(out, { key: "bag", cw: 300, ch: 340, draw: fxBag, x, y: y + k * 0.05, z: YOUNG_AT[2] + 0.4 + dz, w: 0.52, h: 0.59 });
      });
      for (let k = 0; k < 6; k++) { const u = t - F(2508) - k * 0.07; if (u > 0 && u < 0.7) fx(out, { key: "coin", cw: 120, ch: 120, draw: fxCoin, x: -8.0 + (hh(k) - 0.5) * 1.2 + u * (hh(k, 2) - 0.5) * 2, y: 0.5 + 2.2 * u - 4.9 * u * u, z: YOUNG_AT[2] + 0.6, w: 0.12, h: 0.12, rot: u * 9 }); }
      break;
    }
  }
  return out;
};
export { TS, TB, TB2, TW };
