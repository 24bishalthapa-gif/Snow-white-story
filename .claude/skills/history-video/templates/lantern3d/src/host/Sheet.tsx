// Design sheet for the host: both colour options, the thinking pose and five expressions (2D, renders fast).
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Gutan, GutanHead, GUTAN, Face, GutanLook} from './gutan';
import {FONT} from '../stage/fonts';
import {C} from '../lib/ink';

const EXPR: [string, Face][] = [
  ['thinking', {brow: -0.4, mouth: 'line'}],
  ['not convinced', {brow: -0.2, browR: 1, eye: 'side', mouth: 'smirk'}],
  ['shocked', {brow: 1, mouth: 'o'}],
  ['talking', {brow: 0.1, mouth: 'talk'}],
];
const Column: React.FC<{L: GutanLook; x0: number; k: string}> = ({L, x0, k}) => (
  <g transform={`translate(${x0} 0)`}>
    <text x={480} y={150} fontFamily={FONT.fellSC} fontSize={46} fill={C.ink} textAnchor="middle">{L.name}</text>
    <g transform="translate(280 960) scale(0.9)"><Gutan L={L} id={k} pose="think" /></g>
    {EXPR.map(([label, f], i) => {
      const cx = 640 + (i % 2) * 190, cy = 330 + Math.floor(i / 2) * 290, s = 0.31;
      return (
        <g key={label}>
          <g transform={`translate(${cx} ${cy + 470 * s}) scale(${s})`}><GutanHead L={L} face={f} id={k + 'x' + i} /></g>
          <text x={cx} y={cy + 150} fontFamily={FONT.fell} fontStyle="italic" fontSize={26} fill="#4a4050" textAnchor="middle">{label}</text>
        </g>
      );
    })}
  </g>
);
export const GutanSheet: React.FC = () => (
  <AbsoluteFill style={{background: '#EDE0C4'}}>
    <Img src={staticFile('vellum.jpg')} style={{position: 'absolute', inset: 0, width: 1920, height: 1080}} />
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      <text x={960} y={70} fontFamily={FONT.fellSC} fontSize={34} fill="#5a4a40" textAnchor="middle" letterSpacing="4px">Historian Gutan · paper puppet design · first draft</text>
      <line x1={960} y1={110} x2={960} y2={1040} stroke="#8a7a60" strokeWidth={2} strokeDasharray="10 10" />
      <Column L={GUTAN.logo} x0={0} k="a" />
      <Column L={GUTAN.orang} x0={960} k="b" />
    </svg>
    <Img src={staticFile('grain.jpg')} style={{position: 'absolute', inset: 0, width: 1920, height: 1080, mixBlendMode: 'multiply', opacity: 0.5}} />
  </AbsoluteFill>
);
