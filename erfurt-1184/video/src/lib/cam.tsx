// Camera: keyed moves (hold, then an eased move to the next key) and parallax layers.
import React, {createContext, useContext} from 'react';
import {useVideoConfig} from 'remotion';
import {lerp, easeOut, easeIO, easeIn, clamp} from './ink';
export type Cam = {x: number; y: number; z: number; r: number};
export type Key = {t: number; d?: number; x: number; y: number; z: number; r?: number; e?: 'o' | 'io' | 'in'};
export function camAt(keys: Key[], t: number): Cam {
  let c: Cam = {x: keys[0].x, y: keys[0].y, z: keys[0].z, r: keys[0].r ?? 0};
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.t) break;
    const d = k.d ?? 0.6;
    const p = clamp((t - k.t) / d);
    const f = k.e === 'io' ? easeIO(p) : k.e === 'in' ? easeIn(p) : easeOut(p);
    const tgt = {x: k.x, y: k.y, z: k.z, r: k.r ?? 0};
    // zoom interpolates in log space so pushes feel even
    c = {x: lerp(c.x, tgt.x, f), y: lerp(c.y, tgt.y, f), z: Math.exp(lerp(Math.log(c.z), Math.log(tgt.z), f)), r: lerp(c.r, tgt.r, f)};
  }
  return c;
}
const Ctx = createContext<Cam>({x: 0, y: 0, z: 1, r: 0});
export const Stage: React.FC<{cam: Cam; children: React.ReactNode}> = ({cam, children}) => {
  const {width: W, height: H} = useVideoConfig();
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <Ctx.Provider value={cam}>{children}</Ctx.Provider>
    </svg>
  );
};
export const useVertical = () => { const {width, height} = useVideoConfig(); return height > width; };
// d = 1 moves with the world; d < 1 is further away (moves and zooms less); d > 1 is foreground.
export const Layer: React.FC<{d?: number; children: React.ReactNode; op?: number}> = ({d = 1, children, op}) => {
  const c = useContext(Ctx);
  const {width: W, height: H} = useVideoConfig();
  const s = 1 + (c.z - 1) * d;
  return <g opacity={op} transform={`translate(${W / 2} ${H / 2}) rotate(${c.r * Math.min(d, 1)}) scale(${s}) translate(${-c.x * d} ${-c.y * d})`}>{children}</g>;
};
export const useCam = () => useContext(Ctx);
