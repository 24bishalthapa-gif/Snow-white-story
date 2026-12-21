// The Case Files kit: the pieces every episode reuses, drawn in ink so they print onto paper cards.
//   <CaseCardArt>  the filing card (No., Where, When, Who) with stamps that slam in on their frame
//   <ChoiceArt>    one of the two choice cards for "the choice" beat
//   <NameTagArt>   a paper tag on a thread for a name's first appearance (instead of an arrow label)
//   slide()        moves a card along keys (for cards pushed across the desk)
// Sounds to match are in audio/paper_sfx.py (stamp, card_slide, card_drop, pin_push, file_close, gold_glint).
import React from 'react';
import {Ink, C, R, Ln, Poly, E} from '../lib/ink';
import {FONT} from './fonts';
import {smoother, V3} from './world';

// A stamp lands in 3 frames: big and faint, then hard down, then a slight ink spread. Before `at` it isn't there.
export type Stamp = {text: string; at: number; x: number; y: number; rot?: number; color?: string; w?: number};
const StampMark: React.FC<{s: Stamp; f: number; id: string}> = ({s, f, id}) => {
  const k = f - s.at;
  if (k < 0) return null;
  const sc = k === 0 ? 1.35 : k === 1 ? 1.06 : 1;
  const op = k === 0 ? 0.35 : 0.88;
  const w = s.w ?? s.text.length * 26 + 50;
  const col = s.color ?? C.madder;
  return (
    <g transform={`translate(${s.x} ${s.y}) rotate(${s.rot ?? -8}) scale(${sc})`} opacity={op}>
      <Ink id={id} s={R(-w / 2, -34, w, 66)} sw={4} color={col} still />
      <text x={0} y={14} fontFamily={FONT.caption} fontSize={40} fill={col} textAnchor="middle" letterSpacing="2px">{s.text}</text>
    </g>
  );
};

export const CaseCardArt: React.FC<{no: string; where: string; when: string; who: string; stamps?: Stamp[]; f: number}> = ({no, where, when, who, stamps = [], f}) => (
  <g>
    <Ink id="cc" s={R(0, 0, 600, 380)} fill="#F3EAD6" sw={1.6} off={[0, 0]} still />
    <Ink id="ccr" s={Ln([0, 70], [600, 70])} color={C.madder} sw={2.4} still />
    {[118, 166, 214, 262, 310].map((y, i) => <Ink key={y} id={'ccl' + i} s={Ln([18, y], [582, y])} color="#8fa3b5" sw={1} still />)}
    <text x={28} y={52} fontFamily={FONT.fellSC} fontSize={40} fill={C.ink} letterSpacing="3px">Case File</text>
    <text x={572} y={52} fontFamily={FONT.fell} fontSize={30} fill={C.ink} textAnchor="end">No. {no}</text>
    {([['Where', where, 158], ['When', when, 206], ['Who', who, 254]] as const).map(([k, v, y]) => (
      <g key={k}>
        <text x={28} y={y} fontFamily={FONT.fellSC} fontSize={26} fill={C.ink}>{k}</text>
        <text x={150} y={y} fontFamily={FONT.fell} fontStyle="italic" fontSize={32} fill="#2a3550">{v}</text>
      </g>
    ))}
    {stamps.map((s, i) => <StampMark key={i} s={s} f={f} id={'st' + i} />)}
  </g>
);

// A choice card: 360 x 230, a big letter and one short line (keep it under ~22 characters).
export const ChoiceArt: React.FC<{letter: string; text: string; id: string; picked?: boolean}> = ({letter, text, id, picked}) => (
  <g>
    <Ink id={id} s={R(0, 0, 360, 230)} fill={picked ? '#F7EFD9' : '#EDE3CC'} sw={1.8} off={[0, 0]} still />
    <Ink id={id + 'c'} s={E(60, 62, 76, 76)} sw={2.4} color={C.madder} still />
    <text x={60} y={80} fontFamily={FONT.fellSC} fontSize={52} fill={C.madder} textAnchor="middle">{letter}</text>
    <Ink id={id + 'l'} s={Ln([24, 130], [336, 130])} color="#8fa3b5" sw={1} still />
    <text x={180} y={180} fontFamily={FONT.fell} fontStyle="italic" fontSize={34} fill={C.ink} textAnchor="middle">{text}</text>
  </g>
);

// A name tag: a luggage-tag shape with a reinforced hole; hang it on a <Thread> above the hole.
// Art origin is the hole, so the thread's lower end is the card's position.
export const NameTagArt: React.FC<{name: string; sub?: string; id: string}> = ({name, sub, id}) => {
  const w = Math.max(220, name.length * 19 + 60);
  return (
    <g>
      <Ink id={id} s={Poly([-w / 2 + 26, 10], [w / 2 - 26, 10], [w / 2, 36], [w / 2, sub ? 128 : 96], [-w / 2, sub ? 128 : 96], [-w / 2, 36])} fill="#F3EAD6" sw={1.8} off={[0, 0]} still />
      <Ink id={id + 'h'} s={E(0, 26, 18, 18)} fill={C.gold} sw={1.4} still />
      <text x={0} y={74} fontFamily={FONT.fellSC} fontSize={34} fill={C.ink} textAnchor="middle">{name}</text>
      {sub ? <text x={0} y={110} fontFamily={FONT.fell} fontStyle="italic" fontSize={24} fill="#4a4050" textAnchor="middle">{sub}</text> : null}
    </g>
  );
};

// Slide a card between keys [{f, p, rz}] with smootherstep (cards are pushed, they never bounce).
export const slide = (keys: {f: number; p: V3; rz?: number}[], f: number): {p: V3; rz: number} => {
  let i = 0; while (i < keys.length - 1 && f >= keys[i + 1].f) i++;
  const A = keys[i], B = keys[Math.min(i + 1, keys.length - 1)];
  const t = B === A ? 0 : smoother((f - A.f) / (B.f - A.f));
  return {p: [A.p[0] + (B.p[0] - A.p[0]) * t, A.p[1] + (B.p[1] - A.p[1]) * t, A.p[2] + (B.p[2] - A.p[2]) * t], rz: (A.rz ?? 0) + ((B.rz ?? 0) - (A.rz ?? 0)) * t};
};
