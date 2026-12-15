// The London Beer Flood short: every shot, camera key and story event is timed to the voiceover word onsets
// (beer-flood/voice/words.json, forced-aligned to the user's own recording). 30 fps, 2870 frames = 95.63 s.
// tau = story time in seconds (the real clock of 17 Oct 1814, compressed): the hoop slips at TS, the big vat bursts
// at TB, the next vat at TB2, the back wall goes at TW, the wave crosses the street toward the St Giles houses.
export const FPS = 30;
export const TOTAL = 2870;
export const D0 = 0; // ground height (build.ts houses sit on it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const F = (f: number) => f / FPS;

// ---------------- story events (tau seconds) ----------------
export const TS = F(670); // "has slipped": the hoop drops
export const TB = F(1033); // "bursts"
export const TB2 = F(1074); // "smashes open the vat next door"
export const TW = F(1176); // "gives way"
export const VAT: V3 = [0, 0, -8]; export const VAT_R = 3.3; export const VAT_H = 6.7;
export const VAT2: V3 = [9.5, 0, -7]; export const VAT2_R = 2.6; export const VAT2_H = 6.0;
export const WALL_Z = 6; export const HOUSE_Z = 14; // back wall line; St Giles house fronts
export const BREACH = 6; // the wall breaks between x = -6 and 6
/** wave front (z) in the street, crest height, level behind it */
export const waveFront = (tau: number) => WALL_Z + 1.4 * Math.max(0, tau - TW);
export const waveCrest = (tau: number) => {
  const de = tau - TW;
  if (de <= 0) return 0;
  return 3.3 * smooth(de / 0.9) * Math.exp(-Math.max(0, waveFront(tau) - HOUSE_Z) / 2.2);
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Set = "main" | "cellar" | "inquest";
export type Era = "story" | "diagram" | "later" | "concrete";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; era: Era; tau: (t: number) => number; sunAz?: number; sunEl?: number };
const abs = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 56, light: "day", set: "main", era: "story", sunAz: 145, tau: (t) => t + TS - F(37) }, // hook: the hoop slips on "ring"
  { id: 2, a: 56, b: 130, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: (t) => t - F(56) + TW + 2.7 }, // hook: the wave
  { id: 3, a: 130, b: 283, light: "day", set: "main", era: "story", tau: (t) => 5 + t, sunAz: 110 }, // establishing aerial
  { id: 4, a: 283, b: 390, light: "day", set: "main", era: "story", sunAz: 145, tau: (t) => 8 + t }, // the vat, tilt up
  { id: 5, a: 390, b: 510, light: "day", set: "main", era: "story", sunAz: 145, tau: (t) => 8 + t }, // into the porter
  { id: 6, a: 510, b: 557, light: "day", set: "main", era: "story", tau: (t) => 8 + t }, // the clock, half past four
  { id: 7, a: 557, b: 647, light: "day", set: "main", era: "story", sunAz: 145, tau: abs }, // George Crick
  { id: 8, a: 647, b: 704, light: "day", set: "main", era: "story", sunAz: 145, tau: abs }, // the hoop slips
  { id: 9, a: 704, b: 794, light: "day", set: "main", era: "story", sunAz: 145, tau: abs }, // 700 pounds
  { id: 10, a: 794, b: 832, light: "day", set: "main", era: "story", tau: abs }, // he reports it
  { id: 11, a: 832, b: 953, light: "day", set: "main", era: "story", tau: abs }, // "no harm will come of it"
  { id: 12, a: 953, b: 1070, light: "golden", set: "main", era: "story", sunAz: 145, sunEl: 30, tau: abs }, // an hour later: BURST
  { id: 13, a: 1070, b: 1142, light: "golden", set: "main", era: "story", sunAz: 165, sunEl: 64, tau: abs }, // the vat next door
  { id: 14, a: 1142, b: 1200, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: abs }, // the wall gives way
  { id: 15, a: 1200, b: 1311, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: abs }, // 15 ft wave
  { id: 16, a: 1311, b: 1389, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: abs }, // into St Giles
  { id: 17, a: 1389, b: 1533, light: "golden", set: "main", era: "diagram", sunAz: 145, sunEl: 30, tau: () => 20 }, // "Wait."
  { id: 18, a: 1533, b: 1745, light: "golden", set: "main", era: "diagram", sunAz: 145, sunEl: 30, tau: () => 20 }, // planks + hoops
  { id: 19, a: 1745, b: 1894, light: "day", set: "main", era: "story", tau: () => 10, sunAz: 80 }, // belt after a huge dinner
  { id: 20, a: 1894, b: 1946, light: "golden", set: "main", era: "story", sunAz: 145, sunEl: 30, tau: (t) => t - F(1900) + TB }, // "comes out at once"
  { id: 21, a: 1946, b: 2020, light: "golden", set: "main", era: "story", sunAz: 145, sunEl: 30, tau: (t) => t + 20 }, // Crick survived
  { id: 22, a: 2020, b: 2123, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: (t) => t + 20 }, // eight people
  { id: 23, a: 2123, b: 2258, light: "golden", set: "cellar", era: "story", sunAz: 160, sunEl: 62, tau: abs }, // the wake
  { id: 24, a: 2258, b: 2385, light: "golden", set: "inquest", era: "story", sunAz: 150, sunEl: 58, tau: abs }, // inquest
  { id: 25, a: 2385, b: 2452, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: (t) => t + 20 }, // families: nothing
  { id: 26, a: 2452, b: 2553, light: "golden", set: "main", era: "story", sunAz: 145, sunEl: 30, tau: (t) => t + 20 }, // tax refund
  { id: 27, a: 2553, b: 2648, light: "day", set: "main", era: "later", sunAz: 145, tau: () => 10 }, // wooden vat...
  { id: 28, a: 2648, b: 2706, light: "day", set: "main", era: "concrete", sunAz: 145, tau: () => 10 }, // ...lined concrete
  { id: 29, a: 2706, b: 2756, light: "golden", set: "main", era: "story", sunAz: 145, sunEl: 30, tau: () => 30 }, // one loose ring
  { id: 30, a: 2756, b: 2811, light: "golden", set: "main", era: "story", sunAz: 145, sunEl: 30, tau: () => 20 }, // "it'll be fine"
  { id: 31, a: 2811, b: TOTAL, light: "golden", set: "main", era: "story", sunAz: 95, sunEl: 48, tau: (t) => t + 20 }, // one huge disaster
];
/** crossfades (frames) at place/time changes; a white flash after the hook */
export const XFADE: Record<number, number> = { 12: 8, 17: 8, 19: 8, 20: 6, 21: 8, 23: 8, 24: 8, 25: 8, 27: 8, 28: 12, 29: 6 };
export const FLASH_AT = 130;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0 (~rate per frame); `punch` raises it for the first n frames with 8 f soft edges */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// key spots of the cast
export const CRICK_AT: V3 = [-2.3, 0, -3.4];
export const YOUNG_AT: V3 = [-8.3, 0, -21.4];
export const DINER_AT: V3 = [-26, 0, 9.6];
export const CELLAR: V3 = [200, 0, 0];
export const INQ: V3 = [-200, 0, 0];

const S1a = (f: number) => dolly([1.0, 1.55, -1.3], [0.2, 1.05, -4.7], pushK(f, 0, 0.003, 0.007, 30), { fov: 34, roll: -0.03 });
const S2a = (f: number) => dolly([0.8, 4.2, 21.5], [0, 2.2, 8.5], pushK(f, 56, 0.0025), { fov: 52, roll: 0.03 });
const S3a = (f: number) => zoom([-40, 32, 44], [0, 3, -8], 40, pushK(f, 130, 0.0015));
const S3b = (f: number) => zoom([-24, 21, 30], [0, 4, -10], 42, pushK(f, 220, 0.002, 0.005, 30));
const S4a = (f: number) => dolly([5.2, 1.2, 3.6], [0, 2.0, -8], pushK(f, 283, 0.0025), { fov: 44 });
const S4b = (f: number) => zoom([5.0, 1.0, 3.4], [0, 6.6, -8], 52, pushK(f, 334, 0.002), { roll: -0.04 });
const S5a = (f: number) => dolly([2.4, 9.9, -4.6], [0, 6.5, -8.3], pushK(f, 390, 0.003, 0.006, 30), { fov: 44 });
const S6a = (f: number) => zoom([1.0, 5.5, -11], [0, 9.6, -24.9], 34, pushK(f, 510, 0.004, 0.008, 25));
const S7a = (f: number) => dolly([-1.3, 1.6, 0.6], [-2.3, 1.55, -3.4], pushK(f, 557, 0.0025), { fov: 38 });
const S7b = (f: number) => dolly([-0.9, 1.5, 0.2], [-2.1, 1.5, -3.4], pushK(f, 609, 0.002, 0.006, 30), { fov: 36, roll: 0.04 });
const S8a = (f: number) => dolly([0.9, 1.2, -1.2], [0.2, 0.85, -4.8], pushK(f, 647, 0.003), { fov: 44 });
const S9a = (f: number) => dolly([-0.4, 1.15, -0.2], [-0.7, 0.75, -4.6], pushK(f, 704, 0.0025, 0.006, 30), { fov: 40 });
const S10a = (f: number) => dolly([-2.4, 1.7, -12.2], [-7.4, 1.35, -20.2], pushK(f, 794, 0.002), { fov: 42 });
const S11a = (f: number) => dolly([-7.3, 1.75, -18.7], [-8.3, 1.75, -21.4], pushK(f, 832, 0.0025, 0.006, 30), { fov: 36 });
const S11b = (f: number) => dolly([-4.6, 1.6, -15.8], [-7.6, 1.3, -21.0], pushK(f, 900, 0.002), { fov: 42, roll: -0.03 });
const S12a = (f: number) => dolly([-3.5, 2.2, 5.2], [-1.0, 3.0, -8], pushK(f, 953, 0.0018, 0.005, 40), { fov: 56 });
const S13a = (f: number) => dolly([12.5, 4.8, 4.8], [8.6, 2.2, -7.5], pushK(f, 1070, 0.0025), { fov: 54, roll: 0.03 });
const S14a = (f: number) => dolly([0.4, 1.5, 17.5], [0, 2.4, 6], pushK(f, 1142, 0.003), { fov: 52 });
const S15a = (f: number) => dolly([0.5, 1.0, 18.5], [0, 2.4, 7.5], pushK(f, 1200, 0.002), { fov: 54 });
const S15b = (f: number) => zoom([0.5, 0.8, 18.5], [0, 4.4, 8.5], 58, pushK(f, 1257, 0.002, 0.005, 30), { roll: -0.05 });
const S16a = (f: number) => dolly([-22, 8.5, 10.2], [4, 1.2, 10], pushK(f, 1311, 0.002), { fov: 50 });
const S17a = (f: number) => dolly([-0.4, 1.7, 2.8], [-1.3, 1.9, -5], pushK(f, 1389, 0.002, 0.008, 25), { fov: 48 });
const S17b = (f: number) => dolly([0.5, 1.45, -0.6], [0, 1.25, -4.7], pushK(f, 1437, 0.003), { fov: 48, roll: 0.03 });
const S18a = (f: number) => dolly([2.5, 6.5, 9.5], [0, 3.4, -8], pushK(f, 1533, 0.0015), { fov: 50 });
const S18b = (f: number) => dolly([1.8, 4.6, 6.5], [0, 3.4, -8], pushK(f, 1659, 0.002), { fov: 50, roll: 0.03 });
const S19a = (f: number) => dolly([-25.5, 1.4, 13.0], [-25.8, 1.05, 9.6], pushK(f, 1745, 0.002), { fov: 40 });
const S19b = (f: number) => dolly([-25.8, 1.15, 12.3], [-26, 0.95, 9.6], pushK(f, 1819, 0.002, 0.007, 30), { fov: 40, roll: -0.04 });
const S20a = (f: number) => dolly([2.5, 1.8, 5.0], [0, 3.0, -8], pushK(f, 1894, 0.003), { fov: 56, roll: 0.03 });
const S21a = (f: number) => dolly([-3.0, 1.0, 2.3], [-4.0, 0.75, -1.0], pushK(f, 1946, 0.0025), { fov: 38 });
const S22a = (f: number) => dolly([-14, 2.6, 10.0], [4, 0.8, 10.4], pushK(f, 2020, 0.002), { fov: 48 });
const S23a = (f: number) => dolly([200, 1.55, 2.6], [200, 1.15, -2], pushK(f, 2123, 0.0015), { fov: 52 });
const S23b = (f: number) => dolly([200.4, 1.2, 1.9], [200, 1.4, -2.4], pushK(f, 2190, 0.002), { fov: 50, roll: 0.03 });
const S24a = (f: number) => dolly([-200, 1.7, 2.8], [-200, 1.95, -2], pushK(f, 2258, 0.002, 0.006, 30), { fov: 46 });
const S24b = (f: number) => dolly([-198.6, 1.45, 1.6], [-202.2, 1.05, -0.4], pushK(f, 2346, 0.002), { fov: 46, roll: -0.03 });
const S25a = (f: number) => dolly([2.4, 1.35, 15.6], [2.1, 1.0, 11.2], pushK(f, 2385, 0.0025), { fov: 40 });
const S26a = (f: number) => dolly([-7.6, 1.8, -17.2], [-8.2, 1.15, -21.4], pushK(f, 2452, 0.002, 0.006, 30), { fov: 44 });
const S27a = (f: number) => dolly([2.4, 4.2, 4.2], [0, 3.3, -8], pushK(f, 2553, 0.0012), { fov: 52 });
const S29a = (f: number) => dolly([0.9, 1.2, -1.2], [0.2, 0.85, -4.8], pushK(f, 2706, 0.003, 0.007, 30), { fov: 44 });
const S30a = (f: number) => dolly([-7.3, 1.75, -18.7], [-8.3, 1.75, -21.4], pushK(f, 2756, 0.003, 0.006, 30), { fov: 36, roll: 0.03 });
const CRANE0: V3 = [-1.5, 13.5, 19], CRANE1: V3 = [-30, 30, 46];
const S31a = (f: number): Shot => {
  const s = glide((f - 2811) / 59);
  return { pos: [0, 1, 2].map((i) => CRANE0[i] + (CRANE1[i] - CRANE0[i]) * s) as V3, look: [0, 1.0 + 1.5 * s, 2 - 6 * s], fov: 46 - 4 * s, roll: 0 };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 56, s: S2a }],
  3: [{ f: 130, s: S3a }, { f: 212, dur: 30, s: S3b }],
  4: [{ f: 283, s: S4a }, { f: 326, dur: 34, s: S4b }],
  5: [{ f: 390, s: S5a }],
  6: [{ f: 510, s: S6a }],
  7: [{ f: 557, s: S7a }, { f: 600, dur: 18, s: S7b }],
  8: [{ f: 647, s: S8a }],
  9: [{ f: 704, s: S9a }],
  10: [{ f: 794, s: S10a }],
  11: [{ f: 832, s: S11a }, { f: 898, cut: true, s: S11b }],
  12: [{ f: 949, s: S12a }],
  13: [{ f: 1070, s: S13a }],
  14: [{ f: 1142, s: S14a }],
  15: [{ f: 1200, s: S15a }, { f: 1248, dur: 26, s: S15b }],
  16: [{ f: 1311, s: S16a }],
  17: [{ f: 1385, s: S17a }, { f: 1437, cut: true, s: S17b }],
  18: [{ f: 1533, s: S18a }, { f: 1650, dur: 30, s: S18b }],
  19: [{ f: 1741, s: S19a }, { f: 1819, cut: true, s: S19b }],
  20: [{ f: 1891, s: S20a }],
  21: [{ f: 1942, s: S21a }],
  22: [{ f: 2020, s: S22a }],
  23: [{ f: 2119, s: S23a }, { f: 2186, dur: 26, s: S23b }],
  24: [{ f: 2254, s: S24a }, { f: 2346, cut: true, s: S24b }],
  25: [{ f: 2381, s: S25a }],
  26: [{ f: 2452, s: S26a }],
  27: [{ f: 2549, s: S27a }],
  29: [{ f: 2703, s: S29a }],
  30: [{ f: 2756, s: S30a }, { f: 2774, dur: 20, s: rolled(S30a, -0.035) }],
  31: [{ f: 2811, s: S31a }],
};
CAMS[28] = CAMS[27];

// impact kicks: the image offset flips sign every frame and decays over 7 f
const KICKS: [number, number][] = [[F(672 + 9), 0.6], [TB, 1.8], [F(1900), 1.6], [TB2, 1.0], [TW, 1.2], [F(1819), 0.6], [F(1311), 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens blur per beat ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 14 }, // hoop CU
  { f: 56, cInf: 0 }, // wave wide
  { f: 283, cInf: 7 }, // vat low angle (workers at the base)
  { f: 390, cInf: 10 }, // into the porter
  { f: 510, cInf: 10 }, // clock
  { f: 557, cInf: 12, focus: () => [-2.3, 1.6, -3.4] }, // Crick MS
  { f: 647, cInf: 14 }, // hoop CU
  { f: 704, cInf: 10, focus: () => [-1.1, 1.0, -4.1] }, // Crick at the hoop
  { f: 794, cInf: 6 }, // walk to the office
  { f: 832, cInf: 12, focus: () => [-8.3, 1.7, -21.4] }, // Young MS
  { f: 898, cInf: 7 }, // two-shot
  { f: 949, cInf: 0 }, // burst wide, vat 2, wall, wave, aerial
  { f: 1389, cInf: 8, focus: () => [-1.4, 1.7, -3.6] }, // "Wait": Crick + vat
  { f: 1437, cInf: 13 }, // the missing ring
  { f: 1533, cInf: 0 }, // diagram
  { f: 1745, cInf: 12, focus: () => [-26, 1.2, 9.6] }, // diner
  { f: 1894, cInf: 0 }, // replay burst
  { f: 1946, cInf: 12, focus: () => [-4.0, 0.7, -1.0] }, // Crick in the beer
  { f: 2020, cInf: 0 }, // flooded street
  { f: 2123, cInf: 9 }, // cellar
  { f: 2258, cInf: 9 }, // inquest
  { f: 2385, cInf: 12, focus: () => [1.8, 1.3, 11.1] }, // mother
  { f: 2452, cInf: 8, focus: () => [-8.3, 1.6, -21.4] }, // Young + money
  { f: 2553, cInf: 0 }, // vats
  { f: 2706, cInf: 14 }, // hoop CU
  { f: 2756, cInf: 12, focus: () => [-8.3, 1.7, -21.4] }, // Young
  { f: 2811, cInf: 0 }, // crane out
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
