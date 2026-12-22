// Onoda (1974): the 2D ink art printed on the paper cards. Jungle flats, people, documents and props.
import React from 'react';
import {Ink, C, R, E, Ln, Poly, Cv, Pth, rnd} from './lib/ink';
import {Look} from './lib/puppet';
import {Flame} from './lib/props';
import {FONT} from './stage/fonts';

// ---------------- people ----------------
const KHAKI = '#8a7d55', KHAKI2 = '#6f6444', FADED = '#9a8f6c', FADED2 = '#7d7356';
export const LOOK: Record<string, Look> = {
  onodaY: {robe: KHAKI, robe2: KHAKI2, hat: 'field', hatC: KHAKI, hair: '#1e1712', buttons: true, prop: 'none', young: true},
  onodaO: {robe: FADED, robe2: FADED2, hat: 'field', hatC: '#8f8563', hair: '#2a221c', prop: 'rifle', belt: true},
  onodaOnone: {robe: FADED, robe2: FADED2, hat: 'field', hatC: '#8f8563', hair: '#2a221c', prop: 'none', belt: true},
  akatsu: {robe: '#7f7450', robe2: '#655b3d', hat: 'field', hatC: '#7f7450', hair: '#1e1712', prop: 'rifle', young: true},
  shimada: {robe: '#857a52', robe2: '#6a6040', hat: 'field', hatC: '#857a52', hair: '#1e1712', prop: 'rifle', stache: true},
  kozuka: {robe: '#7a7150', robe2: '#5f573c', hat: 'field', hatC: '#7a7150', hair: '#1e1712', prop: 'rifle'},
  suzuki: {robe: '#b5532f', robe2: '#8c3f22', hat: 'none', hair: '#1a1410', prop: 'none', young: true, belt: false, collar: '#e9dfc8'},
  taniguchiOld: {robe: '#3b3a3e', robe2: '#2a292d', hat: 'none', hair: '#d8d2c4', prop: 'none', collar: '#f3eee2', belt: false, buttons: true},
  marcos: {robe: '#f1ead6', robe2: '#ddd3ba', hat: 'none', hair: '#1a1410', prop: 'none', belt: false, buttons: true},
  police: {robe: '#3d4a63', robe2: '#2c3649', hat: 'peaked', hatC: '#2c3649', hair: '#1e1712', prop: 'rifle'},
};

// ---------------- jungle ----------------
// a palm: curved trunk with ring marks and a crown of fronds
export const Palm: React.FC<{id: string; h?: number; lean?: number}> = ({id, h = 520, lean = 40}) => {
  const top: [number, number] = [lean, -h];
  const fr = [-160, -120, -60, -10, 30, 80, 140, 175];
  return (
    <g>
      <Ink id={id + 't'} s={Poly([-16, 0], [16, 0], [lean * 0.6 + 10, -h * 0.55], [lean + 8, -h], [lean - 8, -h], [lean * 0.6 - 10, -h * 0.55])} fill="#7a5a3a" sw={2} hatch={{gap: 14, ang: 0, w: 1.2}} still />
      {fr.map((a, i) => {
        const r = (a * Math.PI) / 180, L = 170 + (i % 3) * 30;
        const ex = top[0] + Math.cos(r - Math.PI / 2) * L, ey = top[1] + Math.sin(r - Math.PI / 2) * L * 0.7 + 60;
        const mx = (top[0] + ex) / 2, my = Math.min(top[1], ey) - 40;
        return <Ink key={i} id={id + 'f' + i} s={Poly(top, [mx - 14, my], [ex, ey], [mx + 14, my + 20])} fill={i % 2 ? '#3f6b3a' : '#4f7d45'} sw={1.8} hatch={{gap: 7, ang: a > 0 ? 60 : 120, w: 0.7}} still />;
      })}
      <Ink id={id + 'c'} s={E(top[0], top[1] + 8, 36, 30)} fill="#5a3f26" sw={1.6} still />
    </g>
  );
};
// a fern clump: long pointed leaves fanning up from the ground
export const Fern: React.FC<{id: string; w?: number; c?: string}> = ({id, w = 260, c = '#4d7a43'}) => {
  const r = rnd(id.length * 31 + w);
  return (
    <g>
      {[...Array(9)].map((_, i) => {
        const a = -150 + (i / 8) * 120 + (r() - 0.5) * 10, L = w * (0.55 + r() * 0.45);
        const rad = (a * Math.PI) / 180, ex = Math.cos(rad) * L, ey = Math.sin(rad) * L;
        return <Ink key={i} id={id + i} s={Poly([0, 0], [ex * 0.5 - 16, ey * 0.5 - 6], [ex, ey], [ex * 0.5 + 16, ey * 0.5 + 6])} fill={i % 2 ? c : '#3c6537'} sw={1.6} hatch={{gap: 6, ang: a + 90, w: 0.6}} still />;
      })}
    </g>
  );
};
// a broad-leaf bush (big round leaves)
export const Bush: React.FC<{id: string; w?: number}> = ({id, w = 300}) => {
  const r = rnd(w + id.length * 7);
  return <g>{[...Array(7)].map((_, i) => <Ink key={i} id={id + i} s={E((r() - 0.5) * w * 0.8, -40 - r() * w * 0.35, w * 0.32 + r() * 40, w * 0.22 + r() * 30)} fill={['#3f6b3a', '#527f47', '#35602f'][i % 3]} sw={1.6} hatch={{gap: 6, ang: 40, w: 0.5}} still />)}</g>;
};
// a far jungle ridge: a hill line with tree bumps
export const Ridge: React.FC<{id: string; w?: number; h?: number; c?: string}> = ({id, w = 2400, h = 380, c = '#5d7f66'}) => {
  const r = rnd(w + h); const pts: [number, number][] = [[-w / 2, 0]];
  for (let x = -w / 2; x <= w / 2; x += 60) pts.push([x, -h * (0.55 + 0.35 * Math.sin((x / w) * 3.2 + 1)) - r() * 40]);
  pts.push([w / 2, 0]);
  return <Ink id={id} s={Poly(...pts)} fill={c} sw={1.8} hatch={{gap: 9, ang: 70, w: 0.6}} still />;
};
// a vine hanging from above (origin at the top)
export const Vine: React.FC<{id: string; l?: number}> = ({id, l = 400}) => (
  <g><Ink id={id} s={Cv([0, 0], [12, l * 0.3], [-10, l * 0.65], [6, l])} sw={3} color="#3c5a30" still />
    {[0.2, 0.4, 0.6, 0.8].map((k, i) => <Ink key={i} id={id + 'l' + i} s={E(i % 2 ? 14 : -12, l * k, 26, 14)} fill="#4f7d45" sw={1.2} still />)}</g>
);

// ---------------- documents (desk cards) ----------------
const paper = (id: string, w: number, h: number, fill = '#F1E7CF') => <Ink id={id} s={R(0, 0, w, h)} fill={fill} sw={1.6} off={[0, 0]} still />;
const typed = (id: string, x: number, y: number, n: number, w: number, gap = 26, c = '#5a4f45') =>
  [...Array(n)].map((_, i) => <Ink key={i} id={id + i} s={Ln([x, y + i * gap], [x + w * (i === n - 1 ? 0.55 : 0.85 + ((i * 7) % 3) * 0.05), y + i * gap])} sw={3} color={c} rough={0.6} still />);

// the year counter: a desk flip-calendar, years from 1945 to 1974
export const YearFlip: React.FC<{year: number; flip: number}> = ({year, flip}) => (
  <g>
    <Ink id="yfb" s={R(0, 0, 520, 300)} fill="#2a2420" sw={2} off={[0, 0]} still />
    <Ink id="yfp" s={R(20, 20, 480, 260)} fill="#F3EAD6" sw={1.6} still />
    <Ink id="yfm" s={Ln([20, 150], [500, 150])} sw={2} color="#b9ad97" still />
    {[60, 160, 360, 460].map((x) => <circle key={x} cx={x} cy={14} r={8} fill={C.iron} stroke={C.ink} strokeWidth={1.4} />)}
    <text x={260} y={218} fontFamily={FONT.caption} fontSize={190} fill={C.ink} textAnchor="middle" letterSpacing="6px">{year}</text>
    {flip > 0 ? <rect x={20} y={20 + 130 * (1 - flip)} width={480} height={130 * flip} fill="#e6dcc4" opacity={0.9} /> : null}
  </g>
);
// the orders: a typed sheet with a gold border (the story's gold object)
export const OrderSheet: React.FC<{lines: number; title?: string; seal?: boolean}> = ({lines, title = 'ORDERS', seal = true}) => (
  <g>
    {paper('osp', 420, 560, '#F4EBD4')}
    <Ink id="osg" s={R(14, 14, 392, 532)} sw={5} color={C.gold} still />
    <Ink id="osg2" s={R(24, 24, 372, 512)} sw={1.4} color={C.gold} still />
    <text x={210} y={86} fontFamily={FONT.fellSC} fontSize={42} fill={C.ink} textAnchor="middle" letterSpacing="4px">{title}</text>
    <Ink id="osr" s={Ln([60, 108], [360, 108])} sw={1.6} color={C.madder} still />
    {typed('ost', 60, 160, 4, 300)}
    {lines >= 1 ? <text x={210} y={330} fontFamily={FONT.fell} fontSize={36} fill={C.madderD} textAnchor="middle">Never surrender.</text> : null}
    {lines >= 2 ? <text x={210} y={392} fontFamily={FONT.fell} fontSize={32} fill={C.madderD} textAnchor="middle">Never take your own life.</text> : null}
    {seal ? <g transform="translate(320 470)"><Ink id="oss" s={E(0, 0, 70, 70)} fill={C.madder} sw={1.6} still /><Ink id="oss2" s={E(0, 0, 46, 46)} sw={1.4} color="#f3d9c4" still /></g> : null}
  </g>
);
// the islanders' note, in a rough hand
export const Note: React.FC = () => (
  <g>
    <Ink id="ntp" s={Poly([0, 8], [380, 0], [392, 250], [6, 262])} fill="#EADFC3" sw={1.6} off={[0, 0]} still />
    <text x={196} y={92} fontFamily={FONT.fell} fontStyle="italic" fontSize={34} fill="#2a3550" textAnchor="middle">The war ended</text>
    <text x={196} y={134} fontFamily={FONT.fell} fontStyle="italic" fontSize={34} fill="#2a3550" textAnchor="middle">on 15 August.</text>
    <text x={196} y={196} fontFamily={FONT.fell} fontStyle="italic" fontSize={30} fill="#2a3550" textAnchor="middle">Come down from the mountains!</text>
    <circle cx={196} cy={20} r={7} fill={C.iron} stroke={C.ink} strokeWidth={1.2} />
  </g>
);
// an air-dropped leaflet with the general's surrender order (type shown as lines, the signature named)
export const Leaflet: React.FC<{id: string; big?: boolean}> = ({id, big}) => (
  <g>
    {paper(id + 'p', 300, 400, '#EFE6CE')}
    <Ink id={id + 'h'} s={R(24, 24, 252, 56)} fill="#2b2622" sw={1.2} still />
    <text x={150} y={64} fontFamily={FONT.caption} fontSize={34} fill="#efe6ce" textAnchor="middle" letterSpacing="3px">ORDER</text>
    {typed(id + 't', 36, 120, 7, 228, 28)}
    {big ? <text x={270} y={368} fontFamily={FONT.fell} fontStyle="italic" fontSize={24} fill={C.ink} textAnchor="end">Gen. Tomoyuki Yamashita</text> : <Ink id={id + 's'} s={Cv([150, 362], [190, 350], [220, 368], [264, 356])} sw={2} still />}
  </g>
);
export const Envelope: React.FC<{id: string}> = ({id}) => (
  <g>
    {paper(id, 320, 200, '#E9DDBF')}
    <Ink id={id + 'f'} s={Ln([0, 0], [160, 110], [320, 0])} sw={1.4} color="#8a7a5a" still />
    {typed(id + 'a', 120, 140, 2, 150, 22, '#3a3040')}
    <Ink id={id + 'st'} s={R(256, 18, 44, 52)} fill="#a3463a" sw={1.2} still />
  </g>
);
// a sepia family photograph: parents and a child, a painted backdrop
export const FamilyPhoto: React.FC<{id: string}> = ({id}) => (
  <g>
    <Ink id={id} s={R(0, 0, 300, 380)} fill="#F2EAD8" sw={1.4} off={[0, 0]} still />
    <Ink id={id + 'i'} s={R(18, 18, 264, 300)} fill="#b89b72" sw={1.2} still />
    {[[90, 300, 70, 1], [210, 300, 66, 1], [150, 300, 44, 0.75]].map(([x, y, w, k], i) => (
      <g key={i}><Ink id={id + 'b' + i} s={Poly([x - w / 2, y], [x - w / 3, y - 150 * k], [x + w / 3, y - 150 * k], [x + w / 2, y])} fill={i === 1 ? '#5b4a3a' : '#4a3a2c'} sw={1.2} still />
        <Ink id={id + 'h' + i} s={E(x, y - 150 * k - 24 * k, 40 * k, 50 * k)} fill="#d8c09a" sw={1.2} still /></g>
    ))}
    <text x={150} y={356} fontFamily={FONT.fell} fontStyle="italic" fontSize={22} fill="#5a4f45" textAnchor="middle">come home</text>
  </g>
);
// the government's file: his photo and a red stamp
export const DeadFile: React.FC<{stamp: boolean}> = ({stamp}) => (
  <g>
    {paper('dfp', 560, 380, '#F3EAD6')}
    <Ink id="dfr" s={Ln([0, 64], [560, 64])} sw={2.2} color={C.madder} still />
    <text x={26} y={46} fontFamily={FONT.fellSC} fontSize={34} fill={C.ink} letterSpacing="3px">Missing soldier</text>
    <Ink id="dfph" s={R(26, 92, 150, 190)} fill="#b89b72" sw={1.2} still />
    <Ink id="dfpb" s={Poly([56, 282], [66, 200], [136, 200], [146, 282])} fill="#4f4a36" sw={1.1} still />
    <Ink id="dfpf" s={E(101, 168, 52, 64)} fill="#d8c09a" sw={1.1} still />
    <Ink id="dfpc" s={Poly([72, 146], [78, 120], [126, 118], [132, 146])} fill="#6f6444" sw={1.1} still />
    <text x={204} y={130} fontFamily={FONT.fell} fontStyle="italic" fontSize={34} fill="#2a3550">Hiroo Onoda</text>
    <text x={204} y={178} fontFamily={FONT.fell} fontStyle="italic" fontSize={28} fill="#2a3550">Lubang, Philippines</text>
    {typed('dft', 204, 222, 3, 300, 26)}
    {stamp ? <g transform="translate(360 300) rotate(-9)" opacity={0.88}><Ink id="dfs" s={R(-170, -36, 340, 70)} sw={4} color={C.madder} still /><text x={0} y={15} fontFamily={FONT.caption} fontSize={44} fill={C.madder} textAnchor="middle" letterSpacing="2px">DECLARED DEAD</text></g> : null}
  </g>
);
// Suzuki's list, in his order
export const SearchList: React.FC<{n: number; ticks: number}> = ({n, ticks}) => {
  const items = ['Lieutenant Onoda', 'A panda', 'The Abominable Snowman'];
  return (
    <g>
      {paper('slp', 520, 400, '#F6EEDB')}
      {[...Array(7)].map((_, i) => <Ink key={i} id={'sll' + i} s={Ln([0, 90 + i * 46], [520, 90 + i * 46])} sw={1} color="#9fb1c4" still />)}
      <Ink id="slm" s={Ln([64, 0], [64, 400])} sw={1.4} color="#d08b8b" still />
      <text x={84} y={64} fontFamily={FONT.fell} fontStyle="italic" fontSize={36} fill="#2a3550">Looking for:</text>
      {items.slice(0, n).map((t, i) => (
        <g key={i}>
          <text x={84} y={134 + i * 92} fontFamily={FONT.fell} fontStyle="italic" fontSize={38} fill="#2a3550">{i + 1}. {t}</text>
          {ticks > i ? <Ink id={'slt' + i} s={Ln([34, 120 + i * 92], [44, 132 + i * 92], [60, 104 + i * 92])} sw={3.4} color={C.madder} still /> : null}
        </g>
      ))}
    </g>
  );
};
export const Panda: React.FC = () => (
  <g>
    <Ink id="pdb" s={E(0, -90, 150, 150)} fill="#f4f0e6" sw={2} still />
    <Ink id="pda" s={E(-48, -70, 44, 70)} fill="#1e1a18" sw={1.6} still /><Ink id="pdc" s={E(52, -70, 44, 70)} fill="#1e1a18" sw={1.6} still />
    <Ink id="pdh" s={E(0, -190, 110, 96)} fill="#f4f0e6" sw={2} still />
    <Ink id="pde1" s={E(-46, -232, 36, 34)} fill="#1e1a18" sw={1.4} still /><Ink id="pde2" s={E(46, -232, 36, 34)} fill="#1e1a18" sw={1.4} still />
    <Ink id="pdp1" s={E(-22, -196, 26, 30)} fill="#1e1a18" sw={1.2} still /><Ink id="pdp2" s={E(22, -196, 26, 30)} fill="#1e1a18" sw={1.2} still />
    <circle cx={-20} cy={-198} r={4} fill="#fff" /><circle cx={24} cy={-198} r={4} fill="#fff" />
    <Ink id="pdn" s={E(0, -172, 16, 10)} fill="#1e1a18" sw={1} still />
    <Ink id="pdf1" s={E(-40, -12, 46, 30)} fill="#1e1a18" sw={1.4} still /><Ink id="pdf2" s={E(40, -12, 46, 30)} fill="#1e1a18" sw={1.4} still />
  </g>
);
export const Yeti: React.FC = () => (
  <g>
    <Ink id="ytb" s={Poly([-70, 0], [-84, -170], [-56, -250], [0, -280], [56, -250], [84, -170], [70, 0])} fill="#e8e6e0" sw={2} hatch={{gap: 6, ang: 80, w: 0.7, c: '#b8b4aa'}} still />
    <Ink id="ytf" s={E(0, -222, 62, 56)} fill="#9a9aa6" sw={1.6} still />
    <circle cx={-12} cy={-230} r={5} fill={C.ink} /><circle cx={12} cy={-230} r={5} fill={C.ink} />
    <Ink id="ytm" s={Ln([-12, -206], [12, -206])} sw={2} still />
    <Ink id="ytal" s={Poly([-80, -190], [-118, -90], [-98, -84], [-66, -160])} fill="#e8e6e0" sw={1.6} still />
    <Ink id="ytar" s={Poly([80, -190], [118, -90], [98, -84], [66, -160])} fill="#e8e6e0" sw={1.6} still />
  </g>
);
// two snapshots of Suzuki and Onoda (the proof)
export const Snapshot: React.FC<{id: string; v: number}> = ({id, v}) => (
  <g>
    <Ink id={id} s={R(0, 0, 260, 300)} fill="#f7f4ec" sw={1.4} off={[0, 0]} still />
    <Ink id={id + 'i'} s={R(16, 16, 228, 220)} fill={v ? '#5b6a4a' : '#4c5f44'} sw={1} still />
    {[[90, '#9a8f6c'], [170, '#b5532f']].map(([x, c], i) => (
      <g key={i}><Ink id={id + 'p' + i} s={Poly([(x as number) - 26, 236], [(x as number) - 18, 140], [(x as number) + 18, 140], [(x as number) + 26, 236])} fill={c as string} sw={1} still />
        <Ink id={id + 'h' + i} s={E(x as number, 120, 30, 36)} fill="#d8c09a" sw={1} still /></g>
    ))}
    {v ? null : <Ink id={id + 'r'} s={Ln([96, 236], [100, 60])} sw={3} color="#4a3a28" still />}
  </g>
);
// the order to cease fighting (same gold border: the object that ends the story)
export const CeaseOrder: React.FC<{read: number}> = ({read}) => (
  <g>
    {paper('cop', 420, 560, '#F4EBD4')}
    <Ink id="cog" s={R(14, 14, 392, 532)} sw={5} color={C.gold} still />
    <Ink id="cog2" s={R(24, 24, 372, 512)} sw={1.4} color={C.gold} still />
    <text x={210} y={86} fontFamily={FONT.fellSC} fontSize={42} fill={C.ink} textAnchor="middle" letterSpacing="4px">ORDERS</text>
    <Ink id="cor" s={Ln([60, 108], [360, 108])} sw={1.6} color={C.madder} still />
    {[0, 1, 2].map((i) => (
      <g key={i} opacity={read > i ? 1 : 0.35}>
        <text x={56} y={178 + i * 120} fontFamily={FONT.fellSC} fontSize={34} fill={C.madder}>{i + 1}.</text>
        {typed('cot' + i, 98, 168 + i * 120, 3, 262, 30)}
      </g>
    ))}
    <Ink id="cos" s={Cv([230, 506], [270, 488], [300, 510], [360, 494])} sw={2.2} still />
  </g>
);

// ---------------- props and places ----------------
// a Type 99 rifle lying flat (about 1200 long)
export const RifleFlat: React.FC = () => (
  <g>
    <Ink id="rfst" s={Poly([0, 20], [330, 6], [560, 4], [560, 30], [340, 34], [210, 70], [40, 86], [0, 70])} fill="#7a5233" sw={2} hatch={{gap: 10, ang: 10, w: 0.7}} still />
    <Ink id="rfbr" s={R(560, 8, 560, 14)} fill="#5f625f" sw={1.6} still />
    <Ink id="rfhg" s={Poly([560, 2], [860, 4], [860, 32], [560, 32])} fill="#83593a" sw={1.6} still />
    <Ink id="rfbo" s={Poly([430, -6], [500, -6], [500, 6], [430, 6])} fill="#4a4c4a" sw={1.4} still />
    <Ink id="rfbk" s={E(512, -10, 18, 18)} fill="#4a4c4a" sw={1.2} still />
    <Ink id="rftg" s={Cv([420, 34], [430, 56], [460, 58], [468, 36])} sw={2.4} still />
    <Ink id="rfbd1" s={R(700, 0, 14, 38)} fill="#5f625f" sw={1.2} still /><Ink id="rfbd2" s={R(980, 4, 12, 30)} fill="#5f625f" sw={1.2} still />
    <Ink id="rfsl" s={Cv([150, 70], [400, 120], [700, 90], [900, 36])} sw={3} color="#5a4630" still />
  </g>
);
// a katana in its scabbard (horizontal, about 600 long)
export const Sword: React.FC = () => (
  <g>
    <Ink id="swsc" s={Poly([0, -10], [440, -12], [470, 0], [440, 12], [0, 10])} fill="#2b2420" sw={1.8} still />
    <Ink id="swtb" s={E(-8, 0, 22, 44)} fill={C.gold} sw={1.4} still />
    <Ink id="swhl" s={R(-160, -9, 150, 18)} fill="#3a3632" sw={1.6} hatch={{gap: 6, style: 'cross-hatch', w: 0.7, c: '#cfc6b4'}} still />
    <Ink id="swkc" s={R(-172, -10, 14, 20)} fill={C.gold} sw={1.2} still />
  </g>
);
// a propeller plane seen from below/side (about 700 wide)
export const Plane: React.FC = () => (
  <g>
    <Ink id="plb" s={Poly([-330, 0], [-280, -26], [240, -30], [330, -8], [240, 18], [-280, 16])} fill="#8f9692" sw={2} still />
    <Ink id="plw" s={Poly([-60, -6], [60, -6], [130, 90], [70, 96], [-10, 4])} fill="#7d8480" sw={1.8} still />
    <Ink id="plw2" s={Poly([-40, -18], [50, -18], [100, -96], [50, -98], [-20, -20])} fill="#717874" sw={1.6} still />
    <Ink id="plt" s={Poly([250, -24], [300, -96], [330, -96], [316, -14])} fill="#7d8480" sw={1.6} still />
    {[-200, -140, -80, 0, 80, 160].map((x, i) => <Ink key={i} id={'plwi' + i} s={E(x, -12, 18, 14)} fill="#2d3540" sw={1} still />)}
    <Ink id="plp" s={E(-336, -4, 12, 70)} fill="#3a3a3a" sw={1.2} still />
  </g>
);
// a landing craft (a box with a ramp), seen from the side
export const LandingCraft: React.FC<{id: string}> = ({id}) => (
  <g>
    <Ink id={id} s={Poly([-200, -70], [200, -70], [230, 0], [-200, 0])} fill="#5e6b5e" sw={2} still />
    <Ink id={id + 'r'} s={Poly([200, -70], [240, -90], [252, -20], [230, 0])} fill="#4f5b4f" sw={1.6} still />
    {[-150, -90, -30, 30, 90].map((x, i) => <Ink key={i} id={id + 'h' + i} s={E(x, -84, 26, 24)} fill="#4a5a40" sw={1.2} still />)}
  </g>
);
// a nipa hut on stilts
export const Hut: React.FC<{id: string; lit?: boolean}> = ({id, lit}) => (
  <g>
    {[-110, -40, 40, 110].map((x, i) => <Ink key={i} id={id + 's' + i} s={R(x - 6, -90, 12, 90)} fill="#6e5233" sw={1.4} still />)}
    <Ink id={id + 'w'} s={R(-130, -230, 260, 140)} fill="#b8995e" sw={2} hatch={{gap: 8, ang: 90, w: 0.7}} still />
    <Ink id={id + 'r'} s={Poly([-170, -220], [0, -340], [170, -220])} fill="#8a7444" sw={2} hatch={{gap: 7, ang: 70, w: 0.8}} still />
    <Ink id={id + 'd'} s={R(-26, -200, 52, 110)} fill={lit ? '#ffc96e' : '#2a2018'} sw={1.6} still />
  </g>
);
// a rice paddy strip (rows of plants)
export const Paddy: React.FC<{id: string; w?: number}> = ({id, w = 1400}) => (
  <g>
    <Ink id={id} s={R(-w / 2, -60, w, 60)} fill="#7f8e4e" sw={1.4} off={[0, 0]} still />
    {[...Array(Math.floor(w / 40))].map((_, i) => <Ink key={i} id={id + i} s={Poly([-w / 2 + 20 + i * 40, -40], [-w / 2 + 10 + i * 40, -110], [-w / 2 + 22 + i * 40, -70], [-w / 2 + 34 + i * 40, -118], [-w / 2 + 30 + i * 40, -40])} fill={i % 2 ? '#a3a85a' : '#8f9a4c'} sw={1.1} still />)}
  </g>
);
export const Fire: React.FC<{t: number; w?: number}> = ({t, w = 600}) => (
  <g>{[...Array(Math.floor(w / 70))].map((_, i) => <g key={i} transform={`translate(${-w / 2 + 35 + i * 70} 0) scale(${1.6 + (i % 3) * 0.4})`}><Flame t={t + i * 0.37} seed={i} /></g>)}</g>
);
export const Campfire: React.FC<{t: number}> = ({t}) => (
  <g>
    <Ink id="cfl1" s={Poly([-60, -6], [50, -22], [56, -10], [-54, 6])} fill="#5a3f26" sw={1.6} still />
    <Ink id="cfl2" s={Poly([-50, -22], [60, -6], [54, 6], [-56, -10])} fill="#6e5233" sw={1.6} still />
    <g transform="translate(-8 -12) scale(1.5)"><Flame t={t} /></g>
    <g transform="translate(14 -10) scale(1.1)"><Flame t={t + 0.4} seed={2} /></g>
  </g>
);
export const Tent: React.FC = () => (
  <g>
    <Ink id="tnb" s={Poly([-180, 0], [0, -200], [180, 0])} fill="#c8743c" sw={2} still />
    <Ink id="tnd" s={Poly([-40, 0], [0, -150], [40, 0])} fill="#3a2a1c" sw={1.6} still />
    <Ink id="tnp" s={Ln([0, -200], [0, -226])} sw={2.4} still />
  </g>
);
export const Backpack: React.FC = () => (
  <g>
    <Ink id="bpb" s={R(-50, -130, 100, 130)} fill="#3e5872" sw={1.8} still />
    <Ink id="bpf" s={R(-38, -70, 76, 50)} fill="#2d4157" sw={1.4} still />
    <Ink id="bpr" s={E(0, -138, 100, 30)} fill="#8a6d2c" sw={1.4} still />
  </g>
);
// a shelf of books (w wide, 5 rows)
export const Shelf: React.FC<{id: string; w?: number}> = ({id, w = 600}) => {
  const r = rnd(w * 3 + id.length);
  const cols = ['#7e2420', '#3e5872', '#5e7f5a', '#8a6d2c', '#5b4a6a', '#9a774d', '#2d4157', '#a3302a'];
  return (
    <g>
      <Ink id={id} s={R(-w / 2, -900, w, 900)} fill="#6e5233" sw={2} still />
      {[0, 1, 2, 3, 4].map((row) => {
        const y = -880 + row * 176; let x = -w / 2 + 16; const out: React.ReactNode[] = [];
        let k = 0;
        while (x < w / 2 - 40) { const bw = 18 + r() * 22, bh = 110 + r() * 40; out.push(<Ink key={k} id={id + row + '_' + k} s={R(x, y + 160 - bh, bw, bh)} fill={cols[Math.floor(r() * cols.length)]} sw={1.1} still />); x += bw + 2; k++; }
        return <g key={row}>{out}<Ink id={id + 'sh' + row} s={R(-w / 2, y + 160, w, 14)} fill="#5a3f26" sw={1.4} still /></g>;
      })}
    </g>
  );
};
// a map of the northern Philippines with Lubang marked (rough, hand-drawn: a picture of a map, not a survey)
export const PhilMap: React.FC<{route: number; mark: number}> = ({route, mark}) => {
  const luzon: [number, number][] = [[372, 60], [420, 70], [440, 140], [430, 230], [452, 300], [440, 360], [470, 420], [520, 460], [560, 470], [600, 520], [560, 540], [500, 520], [460, 500], [420, 470], [392, 430], [360, 420], [336, 380], [350, 330], [330, 270], [346, 200], [340, 130]];
  const mindoro: [number, number][] = [[330, 520], [370, 506], [400, 540], [410, 600], [380, 640], [340, 630], [320, 580]];
  const lubang: [number, number][] = [[268, 488], [292, 482], [298, 494], [274, 500]];
  const pts = [[420, -40], [430, 120], [380, 300], [300, 440], [282, 488]];
  const n = Math.max(0, Math.min(pts.length - 1, route * (pts.length - 1)));
  const path = pts.slice(0, Math.floor(n) + 1).concat(n % 1 > 0 ? [[pts[Math.floor(n)][0] + (pts[Math.ceil(n)][0] - pts[Math.floor(n)][0]) * (n % 1), pts[Math.floor(n)][1] + (pts[Math.ceil(n)][1] - pts[Math.floor(n)][1]) * (n % 1)]] : []);
  return (
    <g>
      <Ink id="mpb" s={R(0, 0, 800, 760)} fill="#E8DCC0" sw={1.8} off={[0, 0]} still />
      <Ink id="mps" s={R(20, 20, 760, 720)} fill="#9fb4bd" sw={1.4} hatch={{gap: 10, ang: 0, w: 0.5, c: '#7f98a3'}} still />
      <Ink id="mpl" s={Poly(...luzon)} fill="#d9c9a0" sw={2} still />
      <Ink id="mpm" s={Poly(...mindoro)} fill="#d9c9a0" sw={1.8} still />
      <Ink id="mpu" s={Poly(...lubang)} fill={mark > 0 ? '#e0b24a' : '#d9c9a0'} sw={1.6} still />
      <circle cx={410} cy={470} r={6} fill={C.ink} />
      <text x={426} y={470} fontFamily={FONT.fell} fontStyle="italic" fontSize={24} fill={C.ink}>Manila</text>
      <text x={500} y={250} fontFamily={FONT.fellSC} fontSize={30} fill={C.ink} letterSpacing="3px">Luzon</text>
      <text x={430} y={640} fontFamily={FONT.fellSC} fontSize={26} fill={C.ink} letterSpacing="2px">Mindoro</text>
      <text x={60} y={90} fontFamily={FONT.fellSC} fontSize={36} fill={C.ink} letterSpacing="4px">The Philippines</text>
      <text x={60} y={128} fontFamily={FONT.fell} fontStyle="italic" fontSize={24} fill={C.ink}>1944</text>
      <g transform="translate(700 660)"><Ink id="mpc" s={Poly([0, -40], [8, 0], [0, 40], [-8, 0])} fill={C.ink} sw={1} still /><text x={0} y={-48} fontFamily={FONT.fellSC} fontSize={22} textAnchor="middle" fill={C.ink}>N</text></g>
      {path.length > 1 ? <polyline points={path.map((p) => p.join(',')).join(' ')} fill="none" stroke={C.madder} strokeWidth={4} strokeDasharray="12 9" /> : null}
      {mark > 0 ? <circle cx={282} cy={490} r={20 + 6 * (1 - mark)} fill="none" stroke={C.madder} strokeWidth={3.5} opacity={mark} /> : null}
      {mark > 0.5 ? <text x={226} y={540} fontFamily={FONT.fellSC} fontSize={28} fill={C.madderD} textAnchor="middle" letterSpacing="2px">Lubang</text> : null}
    </g>
  );
};
// a sun or a moon disc for the day/night cycle
export const Sun: React.FC = () => <g><Ink id="sun" s={E(0, 0, 160, 160)} fill="#f2c65a" sw={2} still />{[...Array(12)].map((_, i) => { const a = (i / 12) * Math.PI * 2; return <Ink key={i} id={'snr' + i} s={Ln([Math.cos(a) * 96, Math.sin(a) * 96], [Math.cos(a) * 130, Math.sin(a) * 130])} sw={3} color="#c9a23a" still />; })}</g>;
export const Moon: React.FC = () => <Ink id="moon" s={Pth('M 40 -80 A 80 80 0 1 0 40 80 A 62 62 0 1 1 40 -80 Z')} fill="#f2e6c2" sw={2.2} hatch={{gap: 9, ang: 30, w: 0.6, c: '#b8a77a'}} still />;
// a palace backdrop: panelled wall with tall windows and a flag stand
export const PalaceWall: React.FC<{w?: number}> = ({w = 2400}) => (
  <g>
    <Ink id="pww" s={R(-w / 2, -1000, w, 1000)} fill="#e6dcc4" sw={0} off={[0, 0]} still />
    {[...Array(Math.floor(w / 480))].map((_, i) => {
      const x = -w / 2 + 240 + i * 480;
      return (
        <g key={i}>
          <Ink id={'pwp' + i} s={R(x - 170, -420, 340, 380)} sw={1.6} still />
          {i % 2 === 0 ? <Ink id={'pwn' + i} s={Poly([x - 100, -460], [x - 100, -880], [x, -940], [x + 100, -880], [x + 100, -460])} fill="#a8bcc6" sw={2} still /> : <Ink id={'pwc' + i} s={R(x - 120, -900, 240, 380)} fill="#8f3f34" sw={1.6} still />}
        </g>
      );
    })}
    <Ink id="pwf" s={R(-w / 2, -30, w, 30)} fill="#6e5233" sw={1.6} still />
  </g>
);

// a rubber stamp mark on its own little transparent card: k = frames since it landed
export const StampArt: React.FC<{text: string; k: number; w?: number}> = ({text, k, w}) => {
  if (k < 0) return null;
  const sc = k === 0 ? 1.35 : k === 1 ? 1.06 : 1, op = k === 0 ? 0.35 : 0.9, W = w ?? text.length * 30 + 60;
  return (
    <g transform={`scale(${sc})`} opacity={op}>
      <Ink id={'stm' + text} s={R(-W / 2, -38, W, 74)} sw={4.5} color={C.madder} still />
      <text x={0} y={16} fontFamily={FONT.caption} fontSize={46} fill={C.madder} textAnchor="middle" letterSpacing="3px">{text}</text>
    </g>
  );
};
// a plain photographer's backdrop (a painted cloth)
export const Backdrop: React.FC<{w?: number; h?: number; c?: string}> = ({w = 900, h = 1100, c = '#8d8a80'}) => (
  <g><Ink id="bdr" s={R(-w / 2, -h, w, h)} fill={c} sw={0} off={[0, 0]} still />
    {[...Array(14)].map((_, i) => <Ink key={i} id={'bdm' + i} s={E(-w / 2 + ((i * 137) % w), -((i * 251) % h), 160, 120)} fill="#9a978c" sw={0} op={0.35} still />)}</g>
);
