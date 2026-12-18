import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Paper, Grain, Vignette, Grade} from './lib/fx';
import {Stage, Layer} from './lib/cam';
import {Ink, C, Poly, R} from './lib/ink';
import {Lake} from './lib/water';
import {Puppet, LOOKS} from './lib/puppet';
const Shore: React.FC = () => (
  <g>
    <Ink id="hill1" s={Poly([-1100, 0], [-700, -260], [-300, -120], [100, -300], [500, -140], [1100, -240], [1100, 0])} fill="#7d8f6a" sw={2.4} still hatch={{gap: 10, ang: 30, w: 0.7}} />
    <g transform="translate(250 0)">
      <Ink id="cas" s={R(-120, -260, 240, 260)} fill={C.stone} sw={2.4} still hatch={{gap: 12, ang: -30, w: 0.6}} />
      <Ink id="cast" s={R(-60, -420, 120, 170)} fill={C.stone} sw={2.4} still />
      <Ink id="casr" s={Poly([-80, -420], [0, -520], [80, -420])} fill={C.madder} sw={2.2} still />
    </g>
    {[-800, -620, -480].map((x, i) => <g key={i} transform={`translate(${x} 0)`}><Ink id={'tr' + i} s={Poly([0, -300], [60, -80], [-60, -80])} fill={C.verdD} sw={2} still /><Ink id={'tt' + i} s={R(-8, -80, 16, 80)} fill={C.woodD} sw={1.6} still /></g>)}
  </g>
);
export const LakeTest: React.FC<{night?: boolean}> = ({night}) => {
  const T = useCurrentFrame() / 30;
  return (
    <AbsoluteFill><Paper />
      <Stage cam={{x: 0, y: 40, z: 0.9, r: 0}}>
        <Layer d={0.3}><Ink id="sky" s={R(-1400, -900, 2800, 900)} fill={night ? '#2b3550' : '#cfd8d6'} sw={0} off={[0, 0]} still /></Layer>
        <Layer>
          <Shore />
          <Lake id="lk" T={T} x0={-1200} x1={1200} y={0} depth={560} reflect={<Shore />} night={night} />
          <g transform={`translate(${-200 + T * 20} 70)`}>
            <Ink id="boat" s={Poly([-90, 0], [90, 0], [70, 30], [-70, 30])} fill={C.woodD} sw={2} still />
            <Puppet id="row" x={0} y={10} s={0.7} L={LOOKS.operator} P={{sit: true, ra: 60, re: 30}} />
          </g>
        </Layer>
      </Stage>
      <Grade color="#f0d6a8" op={0.3} /><Grain /><Vignette op={0.5} /></AbsoluteFill>
  );
};
