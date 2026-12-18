// Calm water in the paper style: a flat lake or river with drifting ink ripple lines, a few glints,
// and a mirrored reflection of whatever stands on the shore, wobbled by an SVG displacement filter.
// For still or gently moving water only (lakes, moats, a river at rest, a harbour). Not for floods or waves.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Ink, C, Ln, R, rnd} from './ink';

export type LakeProps = {
  id: string; T: number; x0: number; x1: number; y: number; depth: number;
  col?: string; colD?: string; reflect?: React.ReactNode; wobble?: number; ripples?: number; night?: boolean;
};
// y is the far shoreline; the water fills y..y+depth. Pass the shore scenery as `reflect` (same world coords):
// it is drawn mirrored about y, squashed a little, wobbled and tinted.
export const Lake: React.FC<LakeProps> = ({id, T, x0, x1, y, depth, col = '#6f8f99', colD = '#3e5c66', reflect, wobble = 1, ripples = 26, night}) => {
  const f = useCurrentFrame();
  const t2 = Math.floor(f / 2) * 2 / 30; // on twos, like the puppets
  const w = x1 - x0;
  const R0 = rnd(id.length * 977 + 13);
  const lines = [...Array(ripples)].map(() => ({u: R0(), v: R0(), l: 0.4 + R0(), s: R0()}));
  return (
    <g>
      <defs>
        <linearGradient id={id + 'g'} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={col} /><stop offset="1" stopColor={colD} />
        </linearGradient>
        <clipPath id={id + 'c'}><rect x={x0} y={y} width={w} height={depth} /></clipPath>
        <filter id={id + 'f'} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.003 0.045" numOctaves={2} seed={7} result="n" />
          <feOffset in="n" dx={0} dy={(t2 * 18) % 400} result="m" />
          <feDisplacementMap in="SourceGraphic" in2="m" scale={22 * wobble} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x={x0} y={y} width={w} height={depth} fill={`url(#${id}g)`} />
      {reflect ? (
        <g clipPath={`url(#${id}c)`}>
          <g filter={`url(#${id}f)`} opacity={night ? 0.35 : 0.5}>
            <g transform={`translate(0 ${y * 2 + 6}) scale(1 -0.92)`}>{reflect}</g>
          </g>
          <rect x={x0} y={y} width={w} height={depth} fill={col} opacity={0.35} style={{mixBlendMode: 'multiply'}} />
        </g>
      ) : null}
      {/* ripple lines: short, rough, denser and thinner near the far shore, drifting sideways */}
      <g clipPath={`url(#${id}c)`}>
        {lines.map((q, i) => {
          const d = Math.pow(q.v, 1.6);                       // 0 = far shore, 1 = near
          const yy = y + 6 + d * (depth - 12);
          const len = (30 + q.l * 90) * (0.4 + d);
          const xx = x0 + ((q.u * w + t2 * (6 + q.s * 10) * (q.s > 0.5 ? 1 : -1)) % w + w) % w;
          const on = 0.55 + 0.45 * Math.sin(t2 * 1.3 + i);    // lines fade in and out
          return <Ink key={i} id={id + 'r' + i} s={Ln([xx, yy], [xx + len, yy])} sw={0.8 + d * 1.4} color={night ? '#c9d2d6' : C.ink} op={on * (night ? 0.5 : 0.65)} rough={0.6} bow={2} />;
        })}
        {[...Array(6)].map((_, i) => {
          const gx = x0 + ((i * 0.17 + 0.08) * w + t2 * 4) % w, gy = y + 10 + ((i * 37) % 60);
          return <rect key={'gl' + i} x={gx} y={gy} width={14} height={2.4} rx={1.2} fill="#f3ead6" opacity={0.5 + 0.5 * Math.sin(t2 * 3 + i * 2)} />;
        })}
      </g>
      <Ink id={id + 'shore'} s={Ln([x0, y], [x1, y])} sw={2.6} still />
    </g>
  );
};
