import T from './timing.json';
export const FPS = 30;
export const OFF = 1.0; // seconds of picture before the voice starts
export const L: number[] = [0, ...T.lines.map((l: any) => l.s)]; // L[1]..L[37] = voice time each line starts
export const VO_END = T.words[T.words.length - 1].e;
export const END = VO_END + 3.2; // voice time the picture ends
export const TOTAL_FRAMES = Math.ceil((END + OFF) * FPS);
const W = T.words.map((w: any) => ({w: w.w.toLowerCase().replace(/[^a-z0-9]/g, ''), s: w.s, e: w.e}));
// time of the first word matching `w` at or after voice time `after`
export const wt = (w: string, after = 0) => { const x = W.find((q) => q.s >= after - 0.01 && q.w === w); if (!x) throw new Error('word ' + w + ' after ' + after); return x.s; };
// the vertical Short: no lead-in, ends after "...and vanishes." (under 3:00)
export const SHORT_END = wt('vanishes', 170) + 1.0;
export const SHORT_FRAMES = Math.ceil(SHORT_END * FPS);
