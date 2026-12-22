// The cast sheet: everyone at true scale, then each face in every expression.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile, continueRender, delayRender} from 'remotion';
import {CAST, ORDER, drawActor, Pose, Expr, INK} from './draw';
const hF = delayRender('font');
new FontFace('Anton', `url(${staticFile('fonts/anton.woff2')})`).load().then((x) => { document.fonts.add(x); continueRender(hF); });
const Actor: React.FC<{who: string; pose: Pose; px: number; style?: React.CSSProperties}> = ({who, pose, px, style}) => {
  const r = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { if (r.current) drawActor(r.current, who, pose, px, {dx: -1, dy: 0.4, color: '#ffd49a', k: 0.7}); });
  return <canvas ref={r} style={style} />;
};
const POSES: Record<string, Pose> = {
  bo: {expr: 'neutral', hands: [[-14, -80], [14, -80]]},
  nell: {expr: 'determined', hands: [[-14, -50], [18, -10]], turn: 0.2},
  pim: {expr: 'happy', hands: [[-10, 28], [6, -30]], mouth: 2, sq: 1.02},
  mags: {expr: 'smug', turn: 0.4},
  rook: {expr: 'smug', hands: [[-3, -70], [10, -40]], lean: -3, turn: -0.3},
};
const EXPRS: Expr[] = ['neutral', 'happy', 'worried', 'angry', 'shock', 'smug', 'determined'];
export const Lineup: React.FC = () => {
  const px = 2.2, base = 760;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, #3a3456 0%, #15131f 75%)'}}>
      <div style={{position: 'absolute', left: 80, top: 46, fontFamily: 'Anton', fontSize: 64, color: '#fff', letterSpacing: 2}}>THE CAST</div>
      <div style={{position: 'absolute', left: 0, top: base, width: 1920, height: 4, background: 'rgba(255,255,255,0.12)'}} />
      {ORDER.map((w, i) => {
        const d = CAST[w], x = 190 + i * 330;
        return (
          <React.Fragment key={w}>
            <div style={{position: 'absolute', left: x - (d.cw * px) / 2, top: base - d.ch * px + 4 * px}}><Actor who={w} pose={POSES[w]} px={px} /></div>
            <div style={{position: 'absolute', left: x - 150, width: 300, top: base + 16, textAlign: 'center', fontFamily: 'Anton', fontSize: 48, color: '#fff'}}>{d.name}</div>
            <div style={{position: 'absolute', left: x - 150, width: 300, top: base + 76, textAlign: 'center', fontFamily: 'sans-serif', fontSize: 24, color: '#b8b2d0'}}>{d.role}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// every face in every expression: head crops from the same live drawing
const Head: React.FC<{who: string; pose: Pose; box: number}> = ({who, pose, box}) => {
  const d = CAST[who], top = d.h + (who === 'rook' || who === 'pim' ? 20 : who === 'mags' ? 16 : 10), bot = d.sh - 6, span = top - bot, px = box / span;
  return (
    <div style={{width: box, height: box, overflow: 'hidden', position: 'relative'}}>
      <div style={{position: 'absolute', left: box / 2 - (d.cw * px) / 2, top: -(d.ch - 4 - top) * px}}><Actor who={who} pose={pose} px={px} /></div>
    </div>
  );
};
export const Faces: React.FC = () => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, #3a3456 0%, #15131f 75%)', padding: '40px 60px'}}>
    <div style={{display: 'grid', gridTemplateColumns: `140px repeat(${EXPRS.length}, 220px)`, gap: 10, alignItems: 'center'}}>
      <div />{EXPRS.map((e) => <div key={e} style={{fontFamily: 'Anton', fontSize: 30, color: '#d8d2f0', textAlign: 'center'}}>{e.toUpperCase()}</div>)}
      {ORDER.map((w) => (
        <React.Fragment key={w}>
          <div style={{fontFamily: 'Anton', fontSize: 40, color: '#fff'}}>{CAST[w].name}</div>
          {EXPRS.map((e) => <div key={e} style={{display: 'flex', justifyContent: 'center'}}><Head who={w} pose={{expr: e, mouth: e === 'shock' ? 4 : 0, look: e === 'smug' ? [0.6, 0] : e === 'worried' ? [-0.5, 0.3] : [0, 0]}} box={180} /></div>)}
        </React.Fragment>
      ))}
    </div>
  </AbsoluteFill>
);
