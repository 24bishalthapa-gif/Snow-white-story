// Timeline of "The Girl Who Broke the Mirror": shots timed to the narration (voice/lines.json + pauses found in
// voice.wav), story beats per shot, and the camera grammar of the cartoon-3D style: hard cuts on big reframes,
// smootherstep glides of 18-40 f, every hold creeps in, impact kicks that flip sign every frame for 7 f.
// World places (metres): castle mirror room at the origin, forest + cottage around x = 100, the dwarfs' cottage
// interior at x = 200, the chamber under the forest at z = 200.
import type { Light } from "./lights";

export const FPS = 30;
export const TOTAL = 1971; // 65.7 s of narration incl. tail
export type V3 = [number, number, number];
export const W = (s: number) => Math.round(s * FPS); // seconds -> frame

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---------------- places ----------------
export const MIRROR: V3 = [-1.6, 2.5, -5.92];   // castle mirror (glass centre)
export const WINDOW_X = 6;                       // castle room east wall
export const PATH_X = 100;                        // forest path centre line (runs along z)
export const GATE: V3 = [100, 0, 58];             // castle gate at the forest edge
export const LOG: V3 = [102.4, 0, -16];           // hollow log centre (axis along x), opening at x = 100.8
export const LOG_R = 0.62, LOG_L = 3.2;
export const COTTAGE: V3 = [100, 0, -76];         // cottage centre; its door faces +z at z = -72.6
export const DOOR_OUT: V3 = [100.55, 0, -72.55];
export const ROOM: V3 = [200, 0, 0];              // cottage interior (door in the west wall at x = 196.5)
export const CHAMBER: V3 = [0, 0, 200];           // chamber under the forest
export const BIG_MIRROR: V3 = [0, 3.6, 192.2];    // giant mirror glass centre
export const ROCK_SPOT: V3 = [1.15, 0, 196.4];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
// cut points from the voice (seconds -> frames)
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 108, light: "dark" },                 // hook: girl, rock, mirror (flash-forward)
  { id: 2, a: 108, b: 280, light: "day", sunAz: 140, sunEl: 62 },   // Queen asks the mirror
  { id: 3, a: 280, b: 368, light: "day", sunAz: -40, sunEl: 60 },   // Snow White zips out of the window
  { id: 4, a: 368, b: 455, light: "day" },                // running into the forest
  { id: 5, a: 455, b: 503, light: "day", sunAz: 110 },    // guards can't find their boots
  { id: 6, a: 503, b: 594, light: "day", sunAz: 120 },    // glowing flowers
  { id: 7, a: 594, b: 648, light: "day", sunAz: 100 },    // dive into the log
  { id: 8, a: 648, b: 735, light: "day", sunAz: 160 },    // boots march past
  { id: 9, a: 735, b: 795, light: "day", sunAz: 80 },     // crooked cottage
  { id: 10, a: 795, b: 908, light: "day", sunAz: 150, sunEl: 70 }, // chairs, beds, zero dwarfs
  { id: 11, a: 908, b: 958, light: "day", sunAz: 150, sunEl: 70 }, // knock knock knock
  { id: 12, a: 958, b: 1168, light: "day", sunAz: 70 },   // the old woman and the odd apple
  { id: 13, a: 1168, b: 1240, light: "day", sunAz: 70 },  // the slap
  { id: 14, a: 1240, b: 1342, light: "day", sunAz: 70 },  // the cloak melts: the Queen. Obviously.
  { id: 15, a: 1342, b: 1526, light: "dark" },            // dragged to the chamber; the mirror hisses
  { id: 16, a: 1526, b: 1580, light: "dark" },            // picks up a rock
  { id: 17, a: 1580, b: 1784, light: "dark" },            // one swing: the mirror shatters, the magic rips out
  { id: 18, a: 1784, b: TOTAL, light: "golden", sunAz: 125, sunEl: 20 }, // quiet forest, one girl, good arm
];
export const XFADE: Record<number, number> = { 4: 8, 9: 10, 10: 8, 15: 10, 18: 12 };
export const FLASH_AT = [104, 1611]; // white flashes: end of the hook, the smash

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- key story moments (frames) ----------------
export const K = {
  withRock: W(2.55),
  fairest: W(6.2), answer: W(7.75),
  zip: W(10.1),
  guards: 455,
  lookBack: W(18.0), lookAway: W(18.7),
  dive: W(20.6),
  nose: W(23.15),
  chairs: 795, beds: W(27.75), dwarfs: W(28.95),
  knocks: [W(30.42), W(30.8), W(31.18)],
  apple: 958, glowed: W(34.25), black: W(35.4), fruit: W(37.0),
  slap: W(40.0),
  melt: W(41.5), queen: W(42.75), obviously: W(43.75),
  hissed: W(47.7), fairest2: W(49.3),
  pick: W(51.0),
  swing: W(52.75), smash: W(53.7), rip: W(56.45),
  noCurse: W(59.6), noCrown: W(60.4), quiet: W(61.25), girl: W(62.6),
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k),
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0 (subject grows ~rate per frame), `punch` raises it for n frames with soft 8 f edges */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// --- character paths shared by camera + cast ---
/** Snow White running down the forest path toward -z (shot 4) */
export const runZ = (f: number) => 26 - 5.2 * ((f - 368) / FPS);
/** flowers walk (shot 6) */
export const walkZ = (f: number) => 7 - 2.3 * ((f - 503) / FPS);
/** run to the log (shot 7): position of Snow White until the dive lands */
export const diveAt = (f: number): { p: V3; mode: "run" | "dive" | "in"; tilt: number } => {
  const d = K.dive;
  if (f < d) { const z = -11 - 3.2 * ((f - 594) / FPS); return { p: [PATH_X + 0.15 * (f - 594) / (d - 594), 0, Math.max(z, -14.6)], mode: "run", tilt: 0 }; }
  const u = clamp01((f - d) / 12);
  if (u >= 1) return { p: [LOG[0] - LOG_L / 2 + 0.6, 0.15, LOG[2]], mode: "in", tilt: 0 };
  return { p: [lerp(PATH_X + 0.15, LOG[0] - LOG_L / 2 + 0.4, u), 0.55 * Math.sin(Math.PI * u) + 0.1 * u, lerp(-14.6, LOG[2], u)], mode: "dive", tilt: -70 * u };
};
/** guards on the path (shot 8): z of guard i, marching toward -z past the log */
export const guardZ = (f: number, i: number) => -13.4 - 1.7 * ((f - 648) / FPS) + i * 1.1;

const S = (pos: V3, look: V3, rest: Partial<Cam> = {}) => (_f: number): Shot => ({ pos, look, ...rest });
const D = (pos: V3, look: V3, f0: number, rate: number, rest: Partial<Cam> = {}, punch = 0, n = 30) => (f: number): Shot => dolly(pos, look, pushK(f, f0, rate, punch, n), rest);

const CH = CHAMBER;
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: D([CH[0] + 1.7, 1.35, 199.9], [0.55, 2.05, 196.0], 0, 0.0035, { fov: 44, roll: -0.03 }) },
    { f: K.withRock - 2, cut: true, s: D([1.45, 1.45, 198.0], [0.88, 1.42, 196.3], K.withRock, 0.0025, { fov: 36, roll: 0.05 }, 0.008, 22) },
  ],
  2: [
    { f: 108, s: D([3.6, 1.75, 0.8], [-0.9, 2.0, -5.0], 108, 0.002, { fov: 42 }) },
    { f: K.fairest - 6, dur: 26, s: D([0.4, 2.0, -2.2], [-1.6, 2.45, -5.9], K.fairest - 6, 0.0025, { fov: 38, roll: 0.03 }) },
    { f: K.answer - 2, cut: true, s: D([0.8, 1.75, -2.3], [0.25, 1.95, -4.3], K.answer, 0.002, { fov: 38, roll: -0.05 }, 0.007, 24) },
  ],
  3: [
    { f: 280, s: D([1.0, 1.6, 3.0], [4.8, 1.55, 0.6], 280, 0.0025, { fov: 42 }) },
    { f: K.zip - 6, dur: 20, s: D([1.6, 1.7, 2.9], [5.6, 1.9, 0.6], K.zip, 0.0015, { fov: 44, roll: 0.04 }) },
  ],
  4: [
    { f: 364, s: (f) => { const z = runZ(f); return dolly([PATH_X + 1.1, 1.45, z - 5.6], [PATH_X, 1.15, z], pushK(f, 364, 0.002), { fov: 42 }); } },
    { f: 415, dur: 30, s: (f) => { const z = runZ(f); return dolly([PATH_X - 2.2, 2.6, z - 7.5], [PATH_X, 1.0, z - 0.5], 1, { fov: 46, roll: -0.04 }); } },
  ],
  5: [
    { f: 455, s: D([GATE[0] + 2.4, 1.7, GATE[2] - 6.2], [GATE[0] - 0.2, 1.45, GATE[2] - 1.0], 455, 0.003, { fov: 42, roll: 0.03 }) },
  ],
  6: [
    { f: 503, s: (f) => { const z = walkZ(f); return dolly([PATH_X + 3.4, 1.25, z - 2.4], [PATH_X - 0.1, 0.95, z + 0.6], pushK(f, 503, 0.0015), { fov: 40 }); } },
    { f: K.lookAway - 4, dur: 22, s: (f) => { const z = walkZ(f); return dolly([PATH_X + 2.4, 0.75, z + 3.2], [PATH_X - 0.6, 0.45, z + 1.9], pushK(f, K.lookAway, 0.002), { fov: 42, roll: 0.04 }); } },
  ],
  7: [
    { f: 594, s: D([PATH_X - 3.0, 1.7, -20.5], [PATH_X + 0.9, 0.7, -15.2], 594, 0.0025, { fov: 42 }) },
  ],
  8: [
    { f: 648, s: D([PATH_X - 2.35, 0.42, LOG[2] - 0.35], [LOG[0] - LOG_L / 2, 0.55, LOG[2]], 648, 0.002, { fov: 46 }) },
    { f: K.nose - 4, dur: 20, s: D([PATH_X - 1.55, 0.5, LOG[2] - 0.2], [LOG[0] - LOG_L / 2 + 0.1, 0.55, LOG[2]], K.nose, 0.003, { fov: 40, roll: -0.04 }) },
  ],
  9: [
    { f: 730, s: D([COTTAGE[0] + 6.5, 2.6, COTTAGE[2] + 13.5], [COTTAGE[0], 2.6, COTTAGE[2]], 730, 0.0022, { fov: 44, roll: 0.02 }) },
  ],
  10: [
    { f: 791, s: D([ROOM[0] + 0.3, 3.0, 4.7], [ROOM[0] - 0.2, 0.3, 0.95], 791, 0.003, { fov: 48 }) },
    { f: K.beds - 2, cut: true, s: D([ROOM[0] + 1.6, 1.35, 1.6], [ROOM[0] + 0.1, 0.35, -2.2], K.beds, 0.003, { fov: 44, roll: -0.03 }) },
    { f: K.dwarfs - 2, cut: true, s: D([ROOM[0] - 0.2, 1.3, 2.75], [ROOM[0] - 0.55, 1.05, -0.3], K.dwarfs, 0.0025, { fov: 40, roll: 0.03 }, 0.006, 20) },
  ],
  11: [
    { f: 908, s: D([ROOM[0] + 0.1, 1.35, 2.6], [ROOM[0] - 3.5, 1.15, 0.35], 908, 0.004, { fov: 40 }) },
  ],
  12: [
    { f: 958, s: D([DOOR_OUT[0] + 2.6, 1.55, DOOR_OUT[2] + 4.6], [DOOR_OUT[0] - 0.4, 1.3, DOOR_OUT[2] + 0.4], 958, 0.002, { fov: 40 }) },
    { f: K.glowed - 2, cut: true, s: D([DOOR_OUT[0] - 0.2, 1.3, DOOR_OUT[2] + 2.4], [DOOR_OUT[0] - 0.62, 1.22, DOOR_OUT[2] + 1.05], K.glowed, 0.003, { fov: 34 }) },
    { f: K.black - 2, dur: 18, s: D([DOOR_OUT[0] - 0.35, 1.25, DOOR_OUT[2] + 1.95], [DOOR_OUT[0] - 0.62, 1.22, DOOR_OUT[2] + 1.05], K.black, 0.004, { fov: 32, roll: 0.05 }) },
    { f: K.fruit - 2, cut: true, s: D([DOOR_OUT[0] + 0.3, 1.62, DOOR_OUT[2] + 2.6], [DOOR_OUT[0], 1.6, DOOR_OUT[2] + 0.05], K.fruit, 0.0025, { fov: 36 }) },
  ],
  13: [
    { f: 1168, s: D([DOOR_OUT[0] + 1.6, 1.5, DOOR_OUT[2] + 4.4], [DOOR_OUT[0] - 0.5, 1.3, DOOR_OUT[2] + 0.5], 1168, 0.002, { fov: 42 }) },
    { f: K.slap, dur: 14, s: D([DOOR_OUT[0] + 1.3, 1.45, DOOR_OUT[2] + 3.8], [DOOR_OUT[0] - 0.9, 1.4, DOOR_OUT[2] + 0.6], K.slap, 0.002, { fov: 44, roll: -0.06 }) },
  ],
  14: [
    { f: 1240, s: D([DOOR_OUT[0] - 0.1, 1.5, DOOR_OUT[2] + 3.6], [DOOR_OUT[0] - 1.0, 1.35, DOOR_OUT[2] + 0.9], 1240, 0.0025, { fov: 40 }) },
    { f: K.queen - 2, cut: true, s: D([DOOR_OUT[0] - 0.6, 1.25, DOOR_OUT[2] + 2.8], [DOOR_OUT[0] - 1.0, 1.75, DOOR_OUT[2] + 0.9], K.queen, 0.002, { fov: 40, roll: 0.05 }, 0.007, 24) },
    { f: K.obviously - 2, cut: true, s: D([DOOR_OUT[0] + 0.25, 1.62, DOOR_OUT[2] + 2.1], [DOOR_OUT[0], 1.62, DOOR_OUT[2] + 0.05], K.obviously, 0.002, { fov: 34 }) },
  ],
  15: [
    { f: 1337, s: (f) => { const z = dragZ(f); return dolly([CH[0] + 1.3, 1.75, z - 4.4], [CH[0] - 0.75, 1.3, z + 0.6], pushK(f, 1337, 0.0015), { fov: 44 }); } },
    { f: K.hissed - 2, cut: true, s: D([0.6, 1.0, 197.4], [BIG_MIRROR[0], BIG_MIRROR[1] + 0.2, BIG_MIRROR[2]], K.hissed, 0.002, { fov: 46, roll: -0.04 }) },
    { f: K.fairest2 - 4, dur: 24, s: D([0.3, 2.9, 196.0], [BIG_MIRROR[0], BIG_MIRROR[1] + 0.1, BIG_MIRROR[2]], K.fairest2, 0.004, { fov: 40, roll: 0.03 }) },
  ],
  16: [
    { f: 1526, s: D([ROCK_SPOT[0] + 0.9, 1.25, ROCK_SPOT[2] + 2.4], [ROCK_SPOT[0] + 0.05, 1.3, ROCK_SPOT[2]], 1526, 0.004, { fov: 38, roll: 0.03 }) },
  ],
  17: [
    { f: 1580, s: D([2.6, 1.6, 200.2], [0.3, 2.3, 194.6], 1580, 0.003, { fov: 48, roll: -0.03 }) },
    { f: K.smash - 1, cut: true, s: D([0.9, 2.2, 196.9], [BIG_MIRROR[0], BIG_MIRROR[1], BIG_MIRROR[2]], K.smash, 0.0015, { fov: 50 }) },
    { f: K.rip - 2, cut: true, s: D([-1.6, 1.6, 199.4], [-0.2, 1.9, 195.8], K.rip, 0.0025, { fov: 42, roll: 0.04 }, 0.006, 24) },
  ],
  18: [
    { f: 1778, s: D([PATH_X + 4.5, 3.4, -45.0], [PATH_X, 2.2, -28.0], 1778, 0.0018, { fov: 46 }) },
    { f: K.noCrown - 2, cut: true, s: D([PATH_X + 0.75, 0.55, -31.6], [PATH_X + 0.35, 0.08, -30.3], K.noCrown, 0.003, { fov: 40, roll: 0.04 }) },
    { f: K.quiet - 2, cut: true, s: D([PATH_X - 5.5, 4.2, -46.5], [PATH_X, 1.8, -30.0], K.quiet, 0.002, { fov: 46 }) },
    { f: K.girl - 2, cut: true, s: D([PATH_X + 0.9, 1.5, -31.1], [PATH_X - 0.05, 1.45, -34.2], K.girl, 0.002, { fov: 38 }) },
    { f: 1915, dur: 56, s: (f) => { const u = glide((f - 1915) / 56); return { pos: [PATH_X + 0.9 + 2.0 * u, 1.5 + 4.5 * u, -31.1 + 4.5 * u], look: [PATH_X - 0.05, 1.45 + 0.5 * u, -34.2 - 4 * u], fov: 38 + 8 * u, roll: 0 }; } },
  ],
};

/** dragged into the chamber (shot 15): the Queen leads, Snow White is pulled behind her toward the mirror */
export function dragZ(f: number) { return 205.5 - 1.25 * ((Math.min(f, K.hissed) - 1342) / FPS); }

// impact kicks (seconds): the image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = [
  [K.answer / FPS, 0.9], [K.zip / FPS, 0.5], ...K.knocks.map((k) => [k / FPS, 0.9] as [number, number]),
  [K.slap / FPS, 1.4], [K.queen / FPS, 0.8], [K.smash / FPS, 2.4], [(K.smash + 9) / FPS, 1.0], [K.rip / FPS, 1.1], [K.withRock / FPS, 0.5],
];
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

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 14 }, { f: K.withRock - 2, cInf: 15 },
  { f: 108, cInf: 8 }, { f: K.answer - 2, cInf: 13 },
  { f: 280, cInf: 10 },
  { f: 364, cInf: 9 }, { f: 415, dur: 30, cInf: 0 },
  { f: 455, cInf: 8 },
  { f: 503, cInf: 10 }, { f: K.lookAway - 4, dur: 22, cInf: 13 },
  { f: 594, cInf: 0 },
  { f: 648, cInf: 15 },
  { f: 730, cInf: 0 },
  { f: 791, cInf: 12 }, { f: K.beds - 2, cInf: 8 }, { f: K.dwarfs - 2, cInf: 12 },
  { f: 908, cInf: 10 },
  { f: 958, cInf: 9 }, { f: K.glowed - 2, cInf: 16 }, { f: K.fruit - 2, cInf: 13 },
  { f: 1168, cInf: 8 }, { f: 1240, cInf: 10 }, { f: K.obviously - 2, cInf: 13 },
  { f: 1337, cInf: 6 }, { f: K.hissed - 2, cInf: 4 }, { f: K.fairest2 - 4, dur: 24, cInf: 10 },
  { f: 1526, cInf: 14 },
  { f: 1580, cInf: 6 }, { f: K.smash - 1, cInf: 0 }, { f: K.rip - 2, cInf: 10 },
  { f: 1778, cInf: 0 }, { f: K.noCrown - 2, cInf: 16 }, { f: K.quiet - 2, cInf: 0 }, { f: K.girl - 2, cInf: 12 }, { f: 1915, dur: 56, cInf: 2 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
