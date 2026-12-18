// Paper puppets: cut-out figures joined with brass split-pins. They move in held poses on twos.
import React from 'react';
import {Ink, C, Poly, E, R, Ln, Cv, Pt} from './ink';

export type Look = {
  robe: string; robe2?: string; trim?: string; hat?: 'crown' | 'mitre' | 'helm' | 'cap' | 'hood' | 'coif' | 'tonsure' | 'none';
  hatC?: string; hair?: string; beard?: boolean; mail?: boolean; badge?: 'castle' | 'cross' | 'none'; prop?: 'sword' | 'crozier' | 'spear' | 'seal' | 'none';
  belt?: boolean; young?: boolean;
};
export type Pose = {
  la?: number; le?: number; ra?: number; re?: number; hd?: number; lean?: number; walk?: number; sit?: boolean; fall?: number; mouth?: number;
};
const Pin: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 4.2}) => (
  <g><circle cx={x} cy={y} r={r} fill={C.gold} stroke={C.ink} strokeWidth={1.4} /><circle cx={x - 1.2} cy={y - 1.2} r={r * 0.35} fill={C.goldL} /></g>
);
const Arm: React.FC<{x: number; y: number; a: number; e: number; col: string; trim?: string; front: boolean; prop?: Look['prop']; id: string}> = ({x, y, a, e, col, trim, front, prop, id}) => {
  const ua = 60, fa = 56;
  return (
    <g transform={`translate(${x} ${y}) rotate(${-a})`}>
      <Ink id={id + 'u'} s={Poly([-11, -6], [11, -6], [10, ua], [-10, ua])} fill={col} sw={2} hatch={front ? undefined : {gap: 6, ang: 50}} />
      <g transform={`translate(0 ${ua}) rotate(${-e})`}>
        <Ink id={id + 'f'} s={Poly([-10, -4], [10, -4], [14, fa - 4], [-14, fa - 4])} fill={col} sw={2} hatch={front ? undefined : {gap: 6, ang: 50}} />
        {trim ? <Ink id={id + 't'} s={R(-14, fa - 11, 28, 8)} fill={trim} sw={1.4} /> : null}
        <Ink id={id + 'h'} s={E(0, fa + 6, 15, 17)} fill={C.skin} sw={1.6} />
        {front && prop === 'sword' ? <g transform={`translate(0 ${fa + 6}) rotate(90)`}><Sword /></g> : null}
        {front && prop === 'crozier' ? <g transform={`translate(0 ${fa + 6})`}><Crozier /></g> : null}
        {front && prop === 'spear' ? <g transform={`translate(0 ${fa + 6})`}><Spear /></g> : null}
        {front && prop === 'seal' ? <g transform={`translate(0 ${fa + 14})`}><Ink id="seal" s={R(-14, 0, 28, 16)} fill={C.gold} sw={1.8} /></g> : null}
        <Pin x={0} y={0} />
      </g>
      <Pin x={0} y={0} />
    </g>
  );
};
export const Sword: React.FC<{len?: number}> = ({len = 150}) => (
  <g>
    <Ink id={'sb' + len} s={Poly([-5, 0], [5, 0], [4, len], [0, len + 14], [-4, len])} fill={C.iron} sw={1.8} />
    <Ink id="sl" s={Ln([0, 4], [0, len - 6])} sw={1} />
    <Ink id="sg" s={R(-22, -6, 44, 8)} fill={C.gold} sw={1.8} />
    <Ink id="sh" s={R(-4, -32, 8, 26)} fill={C.woodD} sw={1.6} />
    <Ink id="sp" s={E(0, -36, 14, 12)} fill={C.gold} sw={1.6} />
  </g>
);
const Crozier = () => (
  <g>
    <Ink id="cz" s={R(-3, -170, 6, 230)} fill={C.gold} sw={1.6} />
    <Ink id="czh" s={Cv([0, -168], [-4, -200], [18, -214], [30, -196], [20, -180], [10, -188])} sw={5} color={C.gold} />
    <Ink id="czh2" s={Cv([0, -168], [-4, -200], [18, -214], [30, -196], [20, -180], [10, -188])} sw={1.6} />
  </g>
);
const Spear = () => (
  <g>
    <Ink id="spr" s={R(-2.5, -200, 5, 280)} fill={C.woodD} sw={1.4} />
    <Ink id="sph" s={Poly([0, -236], [8, -204], [0, -198], [-8, -204])} fill={C.iron} sw={1.6} />
  </g>
);
const Head: React.FC<{L: Look; id: string; mouth?: number}> = ({L, id, mouth = 0}) => {
  const hair = L.hair ?? '#4a3523';
  return (
    <g>
      {L.hat !== 'helm' && L.hat !== 'hood' && L.hat !== 'coif' ? <Ink id={id + 'hr'} s={Poly([-22, -18], [-6, -34], [16, -32], [22, -14], [18, 6], [-20, 14])} fill={hair} sw={1.8} hatch={{gap: 5, ang: 70, w: 0.9}} /> : null}
      <Ink id={id + 'fc'} s={E(2, 0, L.young ? 38 : 40, L.young ? 50 : 56)} fill={C.skin} sw={2} />
      {L.beard ? <Ink id={id + 'bd'} s={Poly([-16, 6], [20, 6], [16, 26], [4, 36], [-10, 26])} fill={hair} sw={1.6} hatch={{gap: 4, ang: 80, w: 0.8}} /> : null}
      {/* almond eyes, 3/4 view facing +x */}
      <path d="M 0 -6 Q 5 -10 10 -6 Q 5 -3 0 -6 Z M 13 -6 Q 17 -9 21 -6 Q 17 -3 13 -6 Z" fill="#fbf4e4" stroke={C.ink} strokeWidth={1.3} />
      {mouth >= 5 ? null : <><circle cx={6} cy={-6} r={1.7} fill={C.ink} /><circle cx={17.5} cy={-6} r={1.5} fill={C.ink} />
      <path d="M -1 -13 Q 5 -16 10 -13 M 13 -13 Q 17 -15 21 -12" stroke={C.ink} strokeWidth={1.4} fill="none" /></>}
      <path d="M 12 -5 L 15 8 Q 13 10 10 9" stroke={C.ink} strokeWidth={1.5} fill="none" />
      {mouth >= 5 ? (
        <g>
          <ellipse cx={11} cy={18} rx={4.6} ry={6.5} fill="#3a1410" stroke={C.ink} strokeWidth={1.3} />
          <path d="M -2 -17 Q 5 -23 11 -17 M 12 -17 Q 17 -22 22 -16" stroke={C.ink} strokeWidth={1.6} fill="none" />
          <circle cx={6} cy={-4.6} r={1.3} fill={C.ink} /><circle cx={17.5} cy={-4.6} r={1.2} fill={C.ink} />
        </g>
      ) : <path d={`M 6 ${15 - mouth} Q 11 ${16 + mouth * 2} 16 ${15 - mouth}`} stroke={C.madderD} strokeWidth={1.7} fill="none" />}
      {hat(L, id)}
    </g>
  );
};
function hat(L: Look, id: string) {
  switch (L.hat) {
    case 'crown': return <g><Ink id={id + 'cr'} s={Poly([-20, -22], [-22, -44], [-12, -32], [-2, -50], [8, -32], [18, -46], [22, -22])} fill={C.gold} sw={1.8} /><circle cx={-2} cy={-30} r={3} fill={C.madder} stroke={C.ink} strokeWidth={1} /></g>;
    case 'mitre': return <g><Ink id={id + 'mt'} s={Poly([-20, -20], [-18, -54], [0, -78], [4, -60], [20, -78], [24, -20])} fill={C.fur} sw={1.9} /><Ink id={id + 'mo'} s={Poly([-1, -20], [7, -20], [8, -66], [0, -72])} fill={C.madder} sw={1.4} /><Ink id={id + 'mb'} s={R(-20, -28, 44, 8)} fill={C.gold} sw={1.4} /></g>;
    case 'helm': return <g><Ink id={id + 'hm'} s={Poly([-22, -8], [-20, -30], [2, -52], [24, -30], [24, -8])} fill={C.iron} sw={1.9} hatch={{gap: 5, ang: 60, w: 0.8}} /><Ink id={id + 'ns'} s={R(10, -10, 6, 22)} fill={C.iron} sw={1.4} /></g>;
    case 'cap': return <g><Ink id={id + 'cp'} s={Poly([-22, -18], [-16, -38], [18, -40], [26, -20])} fill={L.hatC ?? C.woad} sw={1.8} /><Ink id={id + 'cpf'} s={R(-24, -24, 52, 10)} fill={C.fur} sw={1.6} hatch={{gap: 3, ang: 90, w: 0.7}} /></g>;
    case 'hood': return <Ink id={id + 'hd'} s={Poly([-28, 30], [-30, -20], [-8, -40], [18, -38], [28, -18], [22, -24], [-6, -30], [-18, -10], [-14, 34])} fill={L.hatC ?? C.verd} sw={1.8} />;
    case 'coif': return <Ink id={id + 'cf'} s={Poly([-26, 28], [-26, -18], [-6, -36], [18, -34], [27, -18], [20, -26], [-2, -28], [-16, -8], [-12, 30])} fill={C.iron} sw={1.8} hatch={{gap: 4, style: 'cross-hatch', w: 0.6}} />;
    case 'tonsure': return <Ink id={id + 'tn'} s={E(2, -26, 26, 8)} fill={C.skin} sw={1.4} />;
    default: return null;
  }
}
export const Puppet: React.FC<{x?: number; y?: number; s?: number; flip?: boolean; L: Look; P?: Pose; id: string; t?: number; op?: number; dark?: number}> = ({x = 0, y = 0, s = 1, flip, L, P = {}, id, op, dark = 0}) => {
  const w = P.walk;
  const sw = w !== undefined ? Math.sin(w * Math.PI * 2) : 0;
  const stepB = w !== undefined ? sw * 13 : 0, stepF = -stepB;
  const bob = w !== undefined ? -Math.abs(Math.sin(w * Math.PI * 2)) * 4 : 0;
  const la = (P.la ?? 8) + (w !== undefined ? sw * 14 : 0), ra = (P.ra ?? -6) - (w !== undefined ? sw * 14 : 0);
  const robe = L.robe, robe2 = L.robe2 ?? L.robe;
  const sit = !!P.sit;
  const hemY = sit ? -100 : -12;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <g transform={`rotate(${P.fall ?? 0} 0 -140) rotate(${P.lean ?? 0} 0 0) translate(0 ${bob})`}>
        {/* back arm */}
        <Arm id={id + 'ab'} x={-24} y={-200} a={la} e={P.le ?? 10} col={robe2} trim={L.trim} front={false} prop={L.prop} />
        {/* feet */}
        {sit ? (
          <g>
            <Ink id={id + 'lap'} s={Poly([-30, -112], [58, -112], [62, -86], [-30, -86])} fill={robe2} sw={2} />
            <Ink id={id + 'shin'} s={Poly([36, -96], [62, -96], [60, -10], [38, -10])} fill={robe2} sw={2} hatch={{gap: 6}} />
            <Ink id={id + 'ft'} s={Poly([36, -12], [60, -12], [80, -2], [80, 0], [36, 0])} fill={C.ink} sw={1.4} />
          </g>
        ) : (
          <g>
            <g transform={`translate(${stepB - 8} 0)`}><Ink id={id + 'fb'} s={Poly([-18, 0], [-18, -12], [4, -13], [22, -2], [22, 0])} fill={C.woodD} sw={1.6} /></g>
            <g transform={`translate(${stepF + 6} 0)`}><Ink id={id + 'ff'} s={Poly([-18, 0], [-18, -12], [4, -13], [22, -2], [22, 0])} fill={C.woodD} sw={1.6} /></g>
          </g>
        )}
        {/* robe */}
        {L.mail ? <Ink id={id + 'ml'} s={Poly([-36, -206], [36, -206], [44, hemY - 6], [-44, hemY - 6])} fill={C.iron} sw={2} hatch={{gap: 5, style: 'cross-hatch', w: 0.6}} /> : null}
        <Ink id={id + 'rb' + (sit ? 's' : '')} s={Poly([-32, -212], [32, -212], [L.mail ? 34 : 50 + sw * 3, hemY], [L.mail ? -34 : -50 + sw * 3, hemY])} fill={robe} sw={2.3} />
        <Ink id={id + 'rbs' + (sit ? 's' : '')} s={Poly([-32, -212], [-12, -212], [-20, hemY], [L.mail ? -34 : -50, hemY])} sw={0} hatch={{gap: 6.5, ang: 60, w: 1}} />
        {L.trim ? <Ink id={id + 'tr' + (sit ? 's' : '')} s={Poly([L.mail ? -34 : -50, hemY - 12], [L.mail ? 34 : 50, hemY - 12], [L.mail ? 34 : 50, hemY], [L.mail ? -34 : -50, hemY])} fill={L.trim} sw={1.6} /> : null}
        {L.trim ? <Ink id={id + 'cl'} s={Poly([-26, -214], [26, -214], [14, -196], [-14, -196])} fill={L.trim} sw={1.6} /> : null}
        {L.belt !== false ? <Ink id={id + 'bl'} s={R(-36, -146, 72, 7)} fill={C.woodD} sw={1.4} /> : null}
        {L.badge === 'castle' ? <g transform="translate(4 -176)"><Ink id="bc" s={Poly([-12, 12], [-12, -6], [-8, -6], [-8, -2], [-2, -2], [-2, -8], [2, -8], [2, -2], [8, -2], [8, -6], [12, -6], [12, 12])} fill={C.gold} sw={1.4} /></g> : null}
        {L.badge === 'cross' ? <g transform="translate(4 -176)"><Ink id="bx" s={Poly([-3, -14], [3, -14], [3, -4], [12, -4], [12, 2], [3, 2], [3, 18], [-3, 18], [-3, 2], [-12, 2], [-12, -4], [-3, -4])} fill={C.gold} sw={1.3} /></g> : null}
        {/* head */}
        <g transform={`translate(2 -248) rotate(${P.hd ?? 0} 0 26)`}>
          <Ink id={id + 'nk'} s={R(-7, 18, 14, 20)} fill={C.skin} sw={1.5} />
          <Head L={L} id={id} mouth={P.mouth} />
        </g>
        <Pin x={2} y={-214} r={3.6} />
        {/* front arm */}
        <Arm id={id + 'af'} x={24} y={-200} a={ra} e={P.re ?? 14} col={robe} trim={L.trim} front prop={L.prop} />
      </g>
      {dark > 0 ? null : null}
    </g>
  );
};
// a few ready-made looks
export const LOOKS: Record<string, Look> = {
  henry: {robe: C.madder, robe2: C.madderD, trim: C.gold, hat: 'crown', hair: '#6b4a2a', young: true, prop: 'none'},
  conrad: {robe: C.madder, robe2: C.madderD, trim: C.gold, hat: 'mitre', hair: '#bdb3a2', beard: true, badge: 'cross', prop: 'crozier'},
  louis: {robe: C.woad, robe2: C.woadD, trim: C.fur, hat: 'cap', hatC: C.woadD, hair: '#3a2a1c', beard: true, badge: 'castle', prop: 'none'},
  soldierR: {robe: C.madder, robe2: C.madderD, hat: 'helm', mail: true, prop: 'spear', beard: true},
  soldierB: {robe: C.woad, robe2: C.woadD, hat: 'helm', mail: true, prop: 'spear'},
};
// crowd generator: deterministic variety of nobles
const robes = [C.madder, C.woad, C.verd, '#7a5a3a', '#5b4a6a', C.woadD, '#8a6d2c', C.madderD, '#4f6b5a'];
const hats: Look['hat'][] = ['cap', 'hood', 'none', 'cap', 'coif', 'tonsure', 'hood', 'none'];
export const noble = (i: number): Look => ({
  robe: robes[(i * 7) % robes.length], robe2: robes[(i * 7 + 3) % robes.length], trim: i % 3 === 0 ? C.gold : i % 3 === 1 ? C.fur : undefined,
  hat: hats[(i * 5) % hats.length], hatC: robes[(i * 3 + 1) % robes.length], beard: i % 2 === 0, hair: ['#3a2a1c', '#6b4a2a', '#8a7a62', '#2a2018'][i % 4],
  prop: i % 4 === 1 ? 'sword' : 'none',
});
