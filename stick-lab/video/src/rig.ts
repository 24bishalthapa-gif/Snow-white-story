// One stickman rig shared by every style: a pose (angles in degrees) becomes joint points.
// Angles are measured from straight down; positive swings toward the way he faces (+x).
export type Pose = {x: number; air: number; torso: number; hipL: number; kneeL: number; hipR: number; kneeR: number; shL: number; elL: number; shR: number; elR: number; squash: number};
export type P = [number, number];
export type Body = {hip: P; neck: P; head: P; r: number; kneeL: P; footL: P; kneeR: P; footR: P; sh: P; elbL: P; handL: P; elbR: P; handR: P};
export const GROUND = 1500;
const L = {thigh: 130, shin: 130, torso: 190, upper: 108, fore: 104, head: 54};
const dir = (a: number, len: number): P => [Math.sin((a * Math.PI) / 180) * len, Math.cos((a * Math.PI) / 180) * len];
const add = (p: P, d: P): P => [p[0] + d[0], p[1] + d[1]];
export const body = (q: Pose): Body => {
  const legH = (h: number, k: number) => Math.cos((h * Math.PI) / 180) * L.thigh + Math.cos(((h - k) * Math.PI) / 180) * L.shin;
  const hipY = GROUND - Math.max(legH(q.hipL, q.kneeL), legH(q.hipR, q.kneeR)) - q.air;
  const hip: P = [q.x, hipY];
  const s = 1 - q.squash * 0.18;
  const n2: P = [hip[0] + Math.sin((q.torso * Math.PI) / 180) * L.torso, hip[1] - Math.cos((q.torso * Math.PI) / 180) * L.torso * s];
  const head = add(n2, [Math.sin((q.torso * Math.PI) / 180) * (L.head + 16), -Math.cos((q.torso * Math.PI) / 180) * (L.head + 16)]);
  const sh: P = [hip[0] + (n2[0] - hip[0]) * 0.9, hip[1] + (n2[1] - hip[1]) * 0.9];
  const kneeL = add(hip, dir(q.hipL, L.thigh)), footL = add(kneeL, dir(q.hipL - q.kneeL, L.shin));
  const kneeR = add(hip, dir(q.hipR, L.thigh)), footR = add(kneeR, dir(q.hipR - q.kneeR, L.shin));
  const elbL = add(sh, dir(q.shL, L.upper)), handL = add(elbL, dir(q.shL + q.elL, L.fore));
  const elbR = add(sh, dir(q.shR, L.upper)), handR = add(elbR, dir(q.shR + q.elR, L.fore));
  return {hip, neck: n2, head, r: L.head, kneeL, footL, kneeR, footR, sh, elbL, handL, elbR, handR};
};
// the limbs as polylines (each drawn as one stroke)
export const limbs = (b: Body): P[][] => [[b.hip, b.neck], [b.hip, b.kneeL, b.footL], [b.hip, b.kneeR, b.footR], [b.sh, b.elbL, b.handL], [b.sh, b.elbR, b.handR]];

const sm = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const mix = (a: Pose, b: Pose, t: number): Pose => { const k = sm(t); const o = {} as Pose; (Object.keys(a) as (keyof Pose)[]).forEach((n) => { o[n] = a[n] + (b[n] - a[n]) * k; }); return o; };
const STAND: Omit<Pose, 'x'> = {air: 0, torso: 2, hipL: 4, kneeL: 0, hipR: -4, kneeR: 0, shL: -10, elL: 8, shR: 12, elR: 10, squash: 0};
const walk = (f: number, x: number): Pose => { const p = f * 0.42, s = Math.sin(p); return {x, air: Math.abs(Math.cos(p)) * 10, torso: 8, hipL: 30 * s, kneeL: Math.max(0, 50 * Math.sin(p + 1.4)), hipR: -30 * s, kneeR: Math.max(0, -50 * Math.sin(p + 1.4)), shL: -32 * s, elL: 25, shR: 32 * s, elR: 25, squash: 0}; };
const CROUCH = (x: number): Pose => ({x, air: 0, torso: 30, hipL: 70, kneeL: 120, hipR: 62, kneeR: 112, shL: -50, elL: 20, shR: -40, elR: 20, squash: 0.3});
const AIR = (x: number, h: number): Pose => ({x, air: h, torso: 6, hipL: 50, kneeL: 80, hipR: 20, kneeR: 40, shL: 140, elL: 15, shR: -145, elR: -15, squash: -0.15});
// the 90-frame sample action: walk in, crouch, jump, land, wave
export const act = (f: number): Pose => {
  const xw = -120 + Math.min(f, 34) * 19;
  if (f < 34) return walk(f, xw);
  const X = 526;
  if (f < 44) return mix(walk(34, X), CROUCH(X), (f - 34) / 6);
  if (f < 66) { const t = (f - 44) / 22; const a = mix(CROUCH(X), AIR(X, 4 * t * (1 - t) * 420), Math.min(1, (f - 44) / 5)); return f < 61 ? a : mix(a, {...CROUCH(X), air: a.air}, (f - 61) / 5); }
  if (f < 76) return mix(CROUCH(X), {x: X, ...STAND}, (f - 68) / 7);
  const w = Math.sin((f - 76) * 0.7) * 22;
  return mix({x: X, ...STAND}, {x: X, ...STAND, shR: 160, elR: 10 + w, torso: -3}, (f - 76) / 5);
};
