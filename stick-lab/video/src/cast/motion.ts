// Animation helpers for the cast: key poses with snappy easing (overshoot), walks, hops, blinks, breathing, lip sync.
import {CAST, Pose, P2, withPose} from './draw';
export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export type EaseName = 'smooth' | 'back' | 'out' | 'in' | 'snap' | 'elastic';
export const EASE: Record<EaseName, (t: number) => number> = {
  smooth: (t) => t * t * (3 - 2 * t),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, // overshoots then settles
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  snap: (t) => 1 - Math.pow(1 - t, 6),
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};
export const ease = (name: EaseName, f: number, a: number, b: number) => EASE[name](clamp01((f - a) / Math.max(1e-6, b - a)));
// key poses: [frame, pose, ease to arrive]. Each key keeps the fields of the key before it unless it sets them.
export type PK = [number, Pose, EaseName?];
const NUM = ['x', 'y', 'sq', 'lean', 'drop', 'tilt', 'turn', 'sway'] as const;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lp = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const track = (who: string, f: number, keys: PK[]): Pose => {
  const full: Required<Pose>[] = []; let prev = withPose(who, {});
  for (const [, p] of keys) { prev = {...prev, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined))} as Required<Pose>; full.push(prev); }
  let i = 0; while (i < keys.length - 1 && f >= keys[i + 1][0]) i++;
  const A = full[i], B = full[Math.min(i + 1, full.length - 1)], fa = keys[i][0], fb = keys[Math.min(i + 1, keys.length - 1)][0];
  const t = f < fa || fb === fa ? 0 : EASE[keys[Math.min(i + 1, keys.length - 1)][2] ?? 'smooth'](clamp01((f - fa) / (fb - fa)));
  const o: Required<Pose> = {...A};
  for (const k of NUM) (o as any)[k] = lerp(A[k] as number, B[k] as number, t);
  o.hands = [lp(A.hands[0], B.hands[0], t), lp(A.hands[1], B.hands[1], t)];
  o.feet = [lp(A.feet[0], B.feet[0], t), lp(A.feet[1], B.feet[1], t)];
  o.look = lp(A.look, B.look, t);
  o.expr = t > 0.35 ? B.expr : A.expr;
  return o;
};
// a walk on the spot: phase in radians (one step per PI), stride and lift in cm
export const walk = (who: string, phase: number, stride = 12, lift = 7): Pose => {
  const d = CAST[who], s = Math.sin(phase), c = Math.cos(phase), w = d.hipW * 0.7;
  return {feet: [[-w + s * stride, Math.max(0, c) * lift], [w - s * stride, Math.max(0, -c) * lift]], drop: 2 - Math.abs(s) * 3, sq: 1 - Math.abs(c) * 0.025};
};
export const blinkAt = (f: number, seed: number, every = 97) => { const k = (f + seed * 37) % every; return k < 2 ? 1 : k < 4 ? 0.6 : 0; };
export const breathe = (f: number, seed: number) => 1 + Math.sin(f * 0.1 + seed) * 0.007;
export const mouthLevel = (v: number) => (v > 0.62 ? 3 : v > 0.36 ? 2 : v > 0.12 ? 1 : 0);
export const merge = (...ps: Pose[]): Pose => Object.assign({}, ...ps);
