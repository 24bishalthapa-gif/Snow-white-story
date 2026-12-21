// Word-by-word Shorts captions (same look as the 2D engine): chunks of up to 3 words, the spoken word in yellow,
// cream letters with a thick ink outline, placed low (top 1430 of 1920) above the Shorts UI.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FONT} from './fonts';
export type Word = {w: string; s: number; e: number};
const INK = '#17110D';
const chunk = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const nx = words[i + 1];
    if (cur.length >= 3 || cur.map((x) => x.w).join(' ').length >= 14 || /[.,?!]$/.test(w.w) || (nx && nx.s - w.e > 0.35) || !nx) { out.push(cur); cur = []; }
  });
  return out;
};
export const Captions: React.FC<{words: Word[]; t: number; top?: number}> = ({words, t, top = 1430}) => {
  const chunks = React.useMemo(() => chunk(words), [words]);
  const k = chunks.findIndex((c, i) => t >= c[0].s - 0.05 && t < (chunks[i + 1] ? Math.min(chunks[i + 1][0].s - 0.05, c[c.length - 1].e + 0.6) : c[c.length - 1].e + 0.6));
  if (k < 0) return null;
  const c = chunks[k];
  const cur = c.reduce((a, w, i) => (t >= w.s - 0.03 ? i : a), -1);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top, left: 50, right: 50, textAlign: 'center', fontFamily: FONT.caption, fontSize: 96, lineHeight: 1.05, textTransform: 'uppercase', letterSpacing: 1.5}}>
        {c.map((w, i) => (
          <span key={i} style={{color: i === cur ? '#FFD23F' : '#F6ECD2', WebkitTextStroke: `12px ${INK}`, paintOrder: 'stroke fill', textShadow: `4px 6px 0 ${INK}`,
            marginRight: i < c.length - 1 ? 22 : 0, opacity: t >= w.s - 0.03 ? 1 : 0.55}}>{w.w.replace(/[.,]$/, '')}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
