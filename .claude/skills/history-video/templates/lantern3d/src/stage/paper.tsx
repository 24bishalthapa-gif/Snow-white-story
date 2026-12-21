// Paper cards: print any SVG drawn with the 2D ink engine (puppets, props, houses, lettering) onto a card in 3D.
//
// How it works: <CardArt> renders the SVG in a hidden <div> in the normal Remotion tree (so useCurrentFrame,
// boil and poses all work as in the 2D engine). After each commit it paints that SVG onto a canvas (synchronously,
// shape by shape, using getCTM and the computed fill and stroke), adds a white scissor-cut border and paper fibre,
// and tells the three.js canvas to draw again. <PaperCard> (inside <ThreeCanvas>) shows that canvas as a lit,
// shadow-casting card. It repaints only when the SVG markup changes (a pose, a boil step), so held poses cost nothing.
import React, {useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import {fontsReady, onFontsReady} from './fonts';

type Entry = {art: HTMLCanvasElement; out: HTMLCanvasElement; tex: THREE.CanvasTexture; depth: THREE.MeshDepthMaterial; key: string};
const store = new Map<string, Entry>();
const invalidators = new Set<() => void>();
const invalidate = () => invalidators.forEach((fn) => fn());

// Put this once inside each <ThreeCanvas>: it lets the hidden SVGs ask for a redraw after they repaint.
export const PaperBridge: React.FC = () => {
  const inv = useThree((s) => s.invalidate);
  useLayoutEffect(() => { invalidators.add(inv); return () => { invalidators.delete(inv); }; }, [inv]);
  return null;
};

export type CardSpec = {
  id: string;
  box: [number, number, number, number]; // x0, y0, w, h of the art in SVG units (the art's own origin is the card's pivot)
  res?: number;    // canvas pixels per SVG unit (default 2)
  border?: number; // white cut border in SVG units (default 5)
  paper?: string;  // border colour (default warm white)
  freeze?: boolean; // paint once and never again (scenery flats: much faster; no boil)
};
const PAD = 3;
const entry = (c: CardSpec) => {
  let e = store.get(c.id);
  if (!e) {
    const res = c.res ?? 2, b = c.border ?? 5;
    const W = Math.ceil((c.box[2] + 2 * (b + PAD)) * res), H = Math.ceil((c.box[3] + 2 * (b + PAD)) * res);
    const art = document.createElement('canvas'); art.width = W; art.height = H;
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const tex = new THREE.CanvasTexture(out);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5});
    e = {art, out, tex, depth, key: ''};
    store.set(c.id, e);
  }
  return e;
};

// --- painting an SVG onto a canvas, shape by shape -------------------------------------------------------
const num = (v: string | null, d = 0) => (v == null ? d : parseFloat(v));
const pts = (s: string | null) => (s ?? '').trim().split(/[\s,]+/).map(Number);
function shapePath(el: Element): Path2D | null {
  const t = el.tagName.toLowerCase();
  if (t === 'path') return new Path2D(el.getAttribute('d') ?? '');
  const p = new Path2D();
  if (t === 'polygon' || t === 'polyline') {
    const a = pts(el.getAttribute('points'));
    if (a.length < 4) return null;
    p.moveTo(a[0], a[1]);
    for (let i = 2; i + 1 < a.length; i += 2) p.lineTo(a[i], a[i + 1]);
    if (t === 'polygon') p.closePath();
  } else if (t === 'rect') p.rect(num(el.getAttribute('x')), num(el.getAttribute('y')), num(el.getAttribute('width')), num(el.getAttribute('height')));
  else if (t === 'ellipse') p.ellipse(num(el.getAttribute('cx')), num(el.getAttribute('cy')), Math.abs(num(el.getAttribute('rx'))), Math.abs(num(el.getAttribute('ry'))), 0, 0, Math.PI * 2);
  else if (t === 'circle') p.arc(num(el.getAttribute('cx')), num(el.getAttribute('cy')), Math.abs(num(el.getAttribute('r'))), 0, Math.PI * 2);
  else if (t === 'line') { p.moveTo(num(el.getAttribute('x1')), num(el.getAttribute('y1'))); p.lineTo(num(el.getAttribute('x2')), num(el.getAttribute('y2'))); }
  else return null;
  return p;
}
function paintSvg(svg: SVGSVGElement, ctx: CanvasRenderingContext2D, k: number, ox: number, oy: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const els = svg.querySelectorAll('path,polygon,polyline,rect,ellipse,circle,line,text');
  els.forEach((el) => {
    let op = 1;
    for (let n: Element | null = el; n && n !== svg; n = n.parentElement) { const o = n.getAttribute('opacity'); if (o != null) op *= parseFloat(o); }
    if (op <= 0.001) return;
    const m = (el as SVGGraphicsElement).getCTM();
    if (!m) return;
    ctx.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, (m.e + ox) * k, (m.f + oy) * k);
    const cs = getComputedStyle(el);
    const fill = cs.fill, stroke = cs.stroke;
    if (el.tagName.toLowerCase() === 'text') {
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const anchor = cs.textAnchor;
      ctx.textAlign = anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left';
      ctx.textBaseline = 'alphabetic';
      (ctx as any).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      ctx.globalAlpha = op * parseFloat(cs.fillOpacity || '1');
      ctx.fillStyle = fill;
      ctx.fillText(el.textContent ?? '', num(el.getAttribute('x')), num(el.getAttribute('y')));
      return;
    }
    const p = shapePath(el);
    if (!p) return;
    if (fill && fill !== 'none') { ctx.globalAlpha = op * parseFloat(cs.fillOpacity || '1'); ctx.fillStyle = fill; ctx.fill(p); }
    if (stroke && stroke !== 'none') {
      ctx.globalAlpha = op * parseFloat(cs.strokeOpacity || '1');
      ctx.strokeStyle = stroke; ctx.lineWidth = parseFloat(cs.strokeWidth || '1');
      ctx.lineCap = cs.strokeLinecap as CanvasLineCap; ctx.lineJoin = cs.strokeLinejoin as CanvasLineJoin;
      ctx.stroke(p);
    }
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
}

// paper fibre: a seeded noise tile, laid over the art and the floors
const rand = (seed: number) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let fibreTile: HTMLCanvasElement | null = null;
export const fibre = () => {
  if (fibreTile) return fibreTile;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!; const r = rand(7);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  const img = g.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * 34; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 900; i++) { // fibres
    const x = r() * 512, y = r() * 512, a = r() * Math.PI, l = 4 + r() * 18;
    g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.13)'; g.lineWidth = 0.6 + r();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  fibreTile = c; return c;
};

function finish(e: Entry, c: CardSpec) {
  const res = c.res ?? 2, b = (c.border ?? 5) * res;
  const {art, out} = e;
  const sil = document.createElement('canvas'); sil.width = art.width; sil.height = art.height;
  const s = sil.getContext('2d')!;
  const o = out.getContext('2d')!;
  o.clearRect(0, 0, out.width, out.height);
  // the cut edge: a slightly darker rim, then the white border, then the art
  const ring = (rad: number, col: string) => {
    s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, sil.width, sil.height); s.drawImage(art, 0, 0);
    s.globalCompositeOperation = 'source-in'; s.fillStyle = col; s.fillRect(0, 0, sil.width, sil.height);
    const n = 16;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.drawImage(sil, Math.cos(a) * rad, Math.sin(a) * rad); }
  };
  if (b > 0) { ring(b + res * 0.8, '#b9ad97'); ring(b, c.paper ?? '#F7F0E1'); }
  o.drawImage(art, 0, 0);
  // fibre and a faint print grain, only where there is paper
  o.globalCompositeOperation = 'source-atop';
  o.globalAlpha = 0.16; o.fillStyle = o.createPattern(fibre(), 'repeat')!; o.fillRect(0, 0, out.width, out.height);
  o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
  // a soft multiply of the fibre (darkens and lightens a little)
  e.tex.needsUpdate = true;
}

// Renders the SVG off screen and keeps its card texture up to date. Put it OUTSIDE <ThreeCanvas>.
export const CardArt: React.FC<CardSpec & {children: React.ReactNode}> = (c) => {
  const ref = useRef<SVGSVGElement>(null);
  const f = useCurrentFrame();
  const [ready, setReady] = useState(fontsReady());
  useLayoutEffect(() => { if (!ready) onFontsReady(() => setReady(true)); }, [ready]);
  const [x0, y0, w, h] = c.box;
  const pad = (c.border ?? 5) + PAD;
  useLayoutEffect(() => {
    const svg = ref.current; if (!svg) return;
    const e = entry(c);
    const key = svg.innerHTML + (ready ? '1' : '0');
    if (key === e.key || (c.freeze && e.key.endsWith('1'))) return;
    e.key = key;
    paintSvg(svg, e.art.getContext('2d')!, c.res ?? 2, pad, pad);
    finish(e, c);
    invalidate();
  });
  void f;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0, pointerEvents: 'none'}}>
      <svg ref={ref} width={w} height={h} style={{overflow: 'visible'}}><g transform={`translate(${-x0} ${-y0})`}>{c.children}</g></svg>
    </div>
  );
};

// The card in 3D. `u` = world units per SVG unit. The SVG origin (0,0) sits at the group's position, so a puppet
// drawn with its feet at y=0 stands on whatever height you put it at.
export const PaperCard: React.FC<CardSpec & {u: number; position?: [number, number, number]; rotation?: [number, number, number];
  shadow?: boolean; lit?: boolean; emissive?: number; renderOrder?: number}> = ({u, position, rotation, shadow = true, lit = true, emissive = 0, renderOrder, ...c}) => {
  const e = entry(c);
  const b = (c.border ?? 5) + PAD;
  const [x0, y0, w, h] = c.box;
  const W = w + 2 * b, H = h + 2 * b;
  const geo = useMemo(() => new THREE.PlaneGeometry(W * u, H * u), [W, H, u]);
  const cx = (x0 - b + W / 2) * u, cy = -(y0 - b + H / 2) * u;
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} position={[cx, cy, 0]} castShadow={shadow} receiveShadow customDepthMaterial={e.depth} renderOrder={renderOrder}>
        {lit
          ? <meshLambertMaterial map={e.tex} alphaTest={0.5} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={e.tex} emissiveIntensity={emissive} />
          : <meshBasicMaterial map={e.tex} alphaTest={0.5} side={THREE.DoubleSide} />}
      </mesh>
    </group>
  );
};

// A tiled paper or wood surface texture (for floors, desks, backdrops).
export const surfaceTex = (base: string, repeat: number, extra?: (g: CanvasRenderingContext2D, r: () => number) => void) => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.globalAlpha = 0.5; g.globalCompositeOperation = 'overlay'; g.drawImage(fibre(), 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  extra?.(g, rand(11));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
