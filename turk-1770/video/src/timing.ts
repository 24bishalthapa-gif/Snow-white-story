import TLJ from './timing_long.json';
import TSJ from './timing_short.json';
export const FPS = 30;
export type Tm = {L: number[]; wt: (w: string, after?: number) => number; we: (w: string, after?: number) => number; VO_END: number; END: number; OFF: number; FRAMES: number};
// L[n] = voice time line n starts; wt(word, after) = start of the first matching word at or after `after`
const mk = (T: any, off: number, tail: number): Tm => {
  const W = T.words.map((w: any) => ({w: w.w.toLowerCase().replace(/[^a-z0-9]/g, ''), s: w.s, e: w.e}));
  const find = (w: string, after = 0) => { const x = W.find((q: any) => q.s >= after - 0.01 && q.w === w); if (!x) throw new Error('word ' + w + ' after ' + after); return x; };
  const VO_END = T.words[T.words.length - 1].e;
  const END = VO_END + tail;
  return {L: [0, ...T.lines.map((l: any) => l.s)], wt: (w, a) => find(w, a).s, we: (w, a) => find(w, a).e, VO_END, END, OFF: off, FRAMES: Math.ceil((END + off) * FPS)};
};
export const TL = mk(TLJ, 1.0, 3.2); // long form: 1 s of picture before the voice
export const TS = mk(TSJ, 0, 1.6);   // Short: starts on the first word
