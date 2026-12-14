// "The Sticky Flood": 1919 Boston molasses flood, our 40 s short in the flat-characters-in-a-3D-toon-world style.
// Timeline timed to the voice words (voice/words.json), the flood physics (tank burst, wave front, settling) and the
// camera grammar of the reference study: slow push-ins on every hold, smootherstep glides of 18-40 f, cuts on big
// reframes, 7-frame flip kicks on impacts, rolls of ~4 deg on emphasis beats.
export const FPS = 30;
export const TOTAL = 1215; // 40.5 s (voice ends at 39.9 s)
export const D0 = 0; // ground level (m)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- the place ----------------
export const TK: V3 = [-19, 0, -4]; // tank centre on the ground
export const TR = 12; // tank radius (m): 24 m across
export const TH = 15; // tank height: five stories
export const QUAY = -38; // harbour quay edge (water for x < QUAY)
export const EL_X = [-6.6, -3.8]; // elevated railway column lines along the street
export const EL_Y = 6.6; // girder top
export const TRAIN_Z = 31; // train car centre on the el
export const CRUSH: V3 = [-13.5, 0, 18]; // the house the wave crushes

// ---------------- flood physics (tau = story time in seconds) ----------------
export const BURST = 13.2; // "burst" (word onset 13.20)
export const FRONT_V = 8; // m/s radial speed of the wave front
export const front = (tau: number) => (tau < BURST ? 0 : TR + FRONT_V * (tau - BURST)); // radius of the front
export const crestH = (rf: number) => 1.0 + 9 * Math.exp(-(rf - TR) / 70); // front height at radius rf
export const SETTLE = 0.25; // depth of the settled sheet (aftermath)
/** surface height of the molasses over the ground at (x, z); <= 0 means dry */
export const flood = (x: number, z: number, tau: number, t: number) => {
  if (tau < BURST) return 0;
  const r = Math.hypot(x - TK[0], z - TK[2]), rf = front(tau), d = rf - r;
  if (d < 0) return 0;
  const a = Math.atan2(x - TK[0], z - TK[2]);
  // lumpy crest: the front is a row of rolling bulges, not a straight wall
  const lump = 1 + 0.09 * Math.sin(a * 17 + 1.3 * t) + 0.05 * Math.sin(a * 41 - 2.1 * t + 1.7);
  const H = crestH(rf) * lump;
  const RISE = 4.2;
  const s = smooth(d / RISE);
  const body = d < RISE ? 0.85 + 0.27 * smooth(d / RISE) : 0.3 + 0.82 * Math.exp(-(d - RISE) / 8);
  const settleK = smooth((tau - BURST - 8) / 9); // the sheet calms down ~8-17 s after the burst
  const wave = H * s * body + 0.12 * Math.sin(0.6 * x + 1.7 * t) * Math.sin(0.45 * z - 1.3 * t) * s;
  return wave * (1 - settleK) + (SETTLE + 0.03 * Math.sin(0.5 * x + 0.8 * t) * Math.sin(0.4 * z + 0.6 * t)) * s * settleK;
};
/** forward curl of the lip at distance d behind the front (metres the vertex is pushed toward the dry side) */
export const lip = (d: number, H: number, tau: number) => (1 - smooth((tau - BURST - 6) / 4)) * 0.32 * H * Math.exp(-(((d - 3.3) / 1.2) ** 2));

/** street position of the front along x = 0 (z where the wave edge crosses the street centre) */
export const streetFront = (tau: number) => { const rf = front(tau); return rf > -TK[0] ? Math.sqrt(rf * rf - TK[0] * TK[0]) + TK[2] : -999; };

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const B = BURST;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 120, light: "day", tau: (t) => B + 2.5 + 0.75 * t },                     // hook: the wave down the street
  { id: 2, a: 120, b: 190, light: "day", tau: (t) => B + 5.2 + 0.8 * (t - 4) },              // "35 miles per hour": side track
  { id: 3, a: 190, b: 375, light: "day", tau: (t) => t - 4 },                                 // the tank (before)
  { id: 4, a: 375, b: 430, light: "day", tau: (t) => t },                                     // "burst apart"
  { id: 5, a: 430, b: 521, light: "day", tau: (t) => B + 0.8 + (t - 14.33) },                 // "a wall of sticky syrup swept"
  { id: 6, a: 521, b: 560, light: "day", tau: (t) => t - 17.85 + B + 1.45 },                 // "crushing buildings"
  { id: 7, a: 560, b: 617, light: "day", tau: (t) => t - 19.25 + B + 3.59 },                  // "flipping a train"
  { id: 8, a: 617, b: 685, light: "day", tau: (t) => B + 15 + (t - 20.6) },                    // "drowning twenty one people"
  { id: 9, a: 685, b: 843, light: "golden", tau: (t) => 200 + t },                            // survivors, smell
  { id: 10, a: 843, b: 980, light: "golden", tau: (t) => 200 + t },                           // the company blamed anarchists
  { id: 11, a: 980, b: 1094, light: "day", tau: (t) => 12.4 + 0.012 * (t - 32.7) },          // flashback: never built for it
  { id: 12, a: 1094, b: TOTAL, light: "golden", tau: (t) => 200 + t },                        // outro crane
];
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 9: 8, 11: 8, 12: 8 };
export const FLASH_AT = 120;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const tauOf = (id: number, f: number) => SHOTS[id - 1].tau(f / FPS);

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
const T = (f: number) => f / FPS;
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
/** z of the wave edge on the street centre in shot id at frame f */
export const Zf = (id: number, f: number) => streetFront(tauOf(id, f));

// shot 1 (hook): the camera backs down the street ahead of the wave and the people running from it
const S1a = (f: number) => { const z = Zf(1, f); return dolly([2.2, 2.3, z + 27], [0, 4.6, z - 2], pushK(f, 0, 0.0025), { fov: 50 }); };
const S1b = (f: number) => { const z = Zf(1, f); return dolly([1.2, 1.7, z + 21], [0, 4.2, z], pushK(f, 40, 0.002), { fov: 48, roll: -0.04 }); };
const S1c = (f: number) => { const z = Zf(1, f); return dolly([-1.1, 0.75, z + 13.5], [0.4, 3.6, z], pushK(f, 84, 0.003), { fov: 52, roll: 0.04 }); };
// shot 2: side track running with the front ("thirty five miles per hour")
const S2a = (f: number) => { const z = Zf(2, f); return { pos: [4.8, 1.9, z + 7.0] as V3, look: [-6, 2.8, z + 1.8] as V3, fov: 46, roll: -0.03 }; };
const S2b = (f: number) => { const z = Zf(2, f); return { pos: [4.2, 1.5, z + 7.6] as V3, look: [-6, 3.2, z + 1.4] as V3, fov: 44, roll: 0.04 }; };
// shot 3: the tank: low wide from the street, tilt up the wall ("five stories tall"), close on the wall + worker
const S3a = (f: number) => dolly([7, 1.6, 27], [-16, 6.5, -4], pushK(f, 190, 0.0022), { fov: 50 });
const S3b = (f: number) => dolly([-10.2, 1.4, 11.8], [-16.5, 15.5, -1.5], pushK(f, 241, 0.0018, 0.005, 30), { fov: 50, roll: -0.035 });
const S3c = (f: number) => dolly([-2.6, 1.7, 10.5], [-8.6, 2.9, 4.6], pushK(f, 281, 0.0025), { fov: 44 });
// shot 4: wide, the burst (kick), pull back and up as the wave comes out
const S4a = (f: number) => zoom([9, 2.6, 38], [-15, 6.5, -3], 48, pushK(f, 375, 0.0025));
const S4b = (f: number) => ({ pos: [13, 7.5, 50] as V3, look: [-12, 4, 0] as V3, fov: 50, roll: 0.03 });
// shot 5: high over the street, the wave sweeping toward us, then lower
const S5a = (f: number) => dolly([6, 17, 66], [-7, 0, 6], pushK(f, 430, 0.002), { fov: 48 });
const S5b = (f: number) => dolly([3.5, 6.5, 50], [-4, 2, 14], pushK(f, 479, 0.0025), { fov: 48, roll: -0.04 });
// shot 6: the crushed house
const S6a = (f: number) => dolly([6.0, 2.6, 27], [-12, 4.6, 15], pushK(f, 521, 0.003, 0.006, 25), { fov: 52 });
// shot 7: the train on the el
const S7a = (f: number) => dolly([6.5, 2.0, 52], [-3.2, 5.0, TRAIN_Z], pushK(f, 560, 0.0025), { fov: 48, roll: 0.03 });
// shot 8: low over the brown surface, hats floating
const S8a = (f: number) => dolly([-1.4, 2.3, 30], [0.2, 0.3, 20.5], pushK(f, 617, 0.002), { fov: 42 });
// shot 9: survivors on the sidewalk (golden), then the aerial with the smell over the town
const S9a = (f: number) => dolly([1.6, 1.7, 67.5], [6.6, 1.45, 60.5], pushK(f, 685, 0.0022), { fov: 42 });
const S9b = (f: number) => dolly([34, 34, 92], [-8, 2, 14], pushK(f, 771, 0.0018), { fov: 48 });
// shot 10: the company man in front of the wreck, closer on "the truth was simpler"
const BOSS: V3 = [-9.6, 0, 10.4];
export { BOSS };
const S10a = (f: number) => dolly([-8.4, 1.95, 3.9], [BOSS[0] - 0.4, 1.85, BOSS[2]], pushK(f, 843, 0.0022), { fov: 40 });
const S10b = (f: number) => dolly([-8.9, 1.95, 5.6], [BOSS[0] - 0.1, 1.95, BOSS[2]], pushK(f, 935, 0.0025, 0.006, 30), { fov: 38, roll: 0.035 });
// shot 11: flashback on the tank wall
const S11a = (f: number) => dolly([-3.4, 2.4, 12.6], [-9.2, 5.6, 3.6], pushK(f, 980, 0.0022, 0.006, 30), { fov: 42 });
const S11b = (f: number) => dolly([-4.6, 3.4, 9.5], [-8.7, 5.2, 4.1], pushK(f, 1044, 0.002), { fov: 40, roll: -0.04 });
// shot 12: golden crane out over the flooded waterfront
const S12a = (f: number) => dolly([7, 10, 42], [-12, 4, 0], pushK(f, 1094, 0.002), { fov: 46 });
const S12b = (f: number) => ({ pos: [42, 52, 118] as V3, look: [-14, 0, 6] as V3, fov: 46, roll: 0 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 40, dur: 30, s: S1b }, { f: 84, cut: true, s: S1c }],
  2: [{ f: 120, s: S2a }, { f: 150, dur: 30, s: S2b }],
  3: [{ f: 190, s: S3a }, { f: 241, cut: true, s: S3b }, { f: 281, cut: true, s: S3c }],
  4: [{ f: 375, s: S4a }, { f: 400, dur: 30, s: S4b }],
  5: [{ f: 430, s: S5a }, { f: 479, dur: 36, s: S5b }],
  6: [{ f: 521, s: S6a }],
  7: [{ f: 560, s: S7a }],
  8: [{ f: 617, s: S8a }],
  9: [{ f: 685, s: S9a }, { f: 771, cut: true, s: S9b }],
  10: [{ f: 843, s: S10a }, { f: 925, dur: 26, s: S10b }],
  11: [{ f: 980, s: S11a }, { f: 1044, cut: true, s: S11b }],
  12: [{ f: 1094, s: S12a }, { f: 1100, dur: 112, s: S12b }],
};

// impact kicks: image offset flips sign every frame, decays over 7 f
const KICKS: [number, number][] = [[BURST, 1.6], [17.95, 0.9], [20.12, 1.2], [34.9, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const shotFrames = (id: number) => { const s = SHOTS[id - 1]; return [s.a, s.b]; };

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },                                    // hook wide
  { f: 84, cInf: 10, focus: (f) => [0.3, 1.6, Zf(1, f) + 6.5] }, // low close on the runner
  { f: 120, cInf: 0 },                                  // side track
  { f: 190, cInf: 0 },                                  // tank wides
  { f: 281, cInf: 12, focus: () => [-6.6, 1.6, 6.2] },  // worker at the wall
  { f: 375, cInf: 0 },                                  // burst, sweep, crush, train
  { f: 617, cInf: 12, focus: () => [0.2, 0.4, 23.5] },    // floating hats
  { f: 685, cInf: 12, focus: () => [6.4, 1.6, 60] },    // survivors
  { f: 771, cInf: 0 },                                  // aerial
  { f: 843, cInf: 13, focus: () => [BOSS[0], 1.9, BOSS[2]] }, // the company man
  { f: 980, cInf: 7 },                                  // flashback wall
  { f: 1094, cInf: 0 },                                 // crane out
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
