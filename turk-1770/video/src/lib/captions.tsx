// Word-by-word captions for the vertical Short: two or three words at a time, the spoken word in yellow.
import React from 'react';
import {AbsoluteFill, staticFile, delayRender, continueRender} from 'remotion';
import T0 from '../timing_short.json';

const h = delayRender('caption font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load().then((f) => { (document as any).fonts.add(f); continueRender(h); });

type W = {w: string; s: number; e: number};
const FIX: Record<string, string> = {candles: 'candle'};
const words: W[] = (() => {
  const src: W[] = (T0 as any).words.map((w: any) => ({w: FIX[w.w] ?? w.w, s: w.s, e: w.e}));
  const out: W[] = [];
  const n = (x?: string) => (x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  for (let i = 0; i < src.length; i++) {
    if (n(src[i].w) === 'eighteen' && n(src[i + 1]?.w) === 'oh' && n(src[i + 2]?.w) === 'nine') { out.push({w: '1809' + (/[.,]$/.test(src[i + 2].w) ? src[i + 2].w.slice(-1) : ''), s: src[i].s, e: src[i + 2].e}); i += 2; continue; }
    if (n(src[i].w) === 'on' && n(src[i + 1]?.w) === 'to') { out.push({w: 'onto', s: src[i].s, e: src[i + 1].e}); i += 1; continue; }
    out.push(src[i]);
  }
  return out;
})();
// group into chunks: max 3 words / 16 characters, break after punctuation or a pause
const chunks: W[][] = (() => {
  const out: W[][] = []; let cur: W[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const len = cur.map((x) => x.w).join(' ').length;
    const nx = words[i + 1];
    if (cur.length >= 3 || len >= 14 || /[.,?!]$/.test(w.w) || (nx && nx.s - w.e > 0.35) || !nx) { out.push(cur); cur = []; }
  });
  return out;
})();
const INK = '#17110D';
export const Captions: React.FC<{T: number}> = ({T}) => {
  const k = chunks.findIndex((c, i) => T >= c[0].s - 0.05 && T < (chunks[i + 1] ? Math.min(chunks[i + 1][0].s - 0.05, c[c.length - 1].e + 0.6) : c[c.length - 1].e + 0.6));
  if (k < 0) return null;
  const c = chunks[k];
  const cur = c.reduce((a, w, i) => (T >= w.s - 0.03 ? i : a), -1);
  const p = Math.min(1, (T - (c[0].s - 0.05)) / 0.12);
  const sc = 0.88 + 0.12 * (1 - Math.pow(1 - p, 3));
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: 1430, width: 980, textAlign: 'center', transform: `scale(${sc})`, opacity: Math.min(1, p * 2.5),
        fontFamily: 'Anton', fontSize: 96, lineHeight: 1.05, textTransform: 'uppercase', letterSpacing: 1.5}}>
        {c.map((w, i) => {
          const on = T >= w.s - 0.03;
          return (
            <span key={i} style={{color: i === cur ? '#FFD23F' : '#F6ECD2', WebkitTextStroke: `12px ${INK}`, paintOrder: 'stroke fill',
              textShadow: `4px 6px 0 ${INK}`, marginRight: i < c.length - 1 ? 22 : 0, opacity: on ? 1 : 0.55}}>{w.w.replace(/[.,]$/, '')}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
