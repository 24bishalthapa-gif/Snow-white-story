// Camera: keyed moves (hold, then an eased move to the next key) and parallax layers.
import React, {createContext, useContext} from 'react';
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
export const Stage: React.FC<{cam: Cam; children: React.ReactNode}> = ({cam, children}) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
    <Ctx.Provider value={cam}>{children}</Ctx.Provider>
  </svg>
);
// d = 1 moves with the world; d < 1 is further away (moves and zooms less); d > 1 is foreground.
export const Layer: React.FC<{d?: number; children: React.ReactNode; op?: number}> = ({d = 1, children, op}) => {
  const c = useContext(Ctx);
  const s = 1 + (c.z - 1) * d;
  return <g opacity={op} transform={`translate(960 540) rotate(${c.r * Math.min(d, 1)}) scale(${s}) translate(${-c.x * d} ${-c.y * d})`}>{children}</g>;
};
export const useCam = () => useContext(Ctx);
