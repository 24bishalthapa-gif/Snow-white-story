// Our cast as lit flat sprites in the 3D world (pool / Actor / Fx machinery from the bridge short), with the people
// and 2D effects of the molasses flood: workers at the tank, people running from the wave, survivors, the company man,
// floating hats, brown splashes, creaks, drips, speed lines, stink lines and the "anarchist bomb" thought.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxBurst, fxCreak, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SideOpts, SKINS, INK } from "./toon";
import { FPS, V3, clamp01, smooth } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


// ---------------- our people ----------------
const WORKER = (v: number): Outfit => ({ jacket: ["#3f5f8a", "#5a6b3a", "#7a4a34"][v % 3], pants: "#3b3f52", boots: "#4a3426", hat: "cap",
  cap: ["#6b5a48", "#4a4f5a", "#8a6a40"][v % 3], skin: SKINS[(v + 1) % 4], moustache: v === 1 ? "#4a3426" : undefined });
const FOLK = (v: number): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  if (v % 3 === 1) return { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] };
  if (v % 3 === 2) return { ...o, hat: "cap", cap: ["#5a4a3a", "#3f4a5a"][v % 2] };
  return { ...o, hat: "tophat" };
};
export const BOSS_O: Outfit = { jacket: "#56506a", pants: "#3e3a4c", boots: INK, hat: "tophat", moustache: "#3a2a20", build: "stout", buttons: "#e8c45a", skin: SKINS[0] };

export type Stage = { places: Place[]; fx: FxPlace[] };
export type World = { flood: (x: number, z: number) => number; front: number; tau: number; tk: V3; streetZ: number; H: number };

/** 0 = up to the shins in the settled sheet: characters stand on the ground, the brown sheet hides the shoes */
const runner = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, z: number, t: number, dir: [number, number], expr: Expr, rate = 2.4) => {
  const phase = q(((t * rate + hh(i, 5)) % 1 + 1) % 1, 24);
  const view = viewOf(cam, x, z, dir[0], dir[1]);
  const fo: FrontOpts = { phase, expr, mode: "march", lift: 95, look: 0, blink: 0 };
  const so: SideOpts = { phase, expr, mode: "march", stomp: 1.5, stride: 1.25 * view.fs, blink: 0 };
  out.places.push(person(cam, { i, o, okey: `r${i}` }, x, 0, z, view, fo, so));
  blob(out, x, 0, z);
};
const stander = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, y: number, z: number, t: number, expr: Expr, look = 0, okey = `w${i}`, swaps: number[] = []) => {
  const fo: FrontOpts = { mode: "stand", expr, look, blink: expr === "shock" ? 0 : lidAt(t, i, swaps) };
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, fo, {}));
  if (y < 0.05) blob(out, x, y, z);
};
/** swept up by the wave: riding the crest, tumbling */
const swept = (cam: CamInfo, out: Stage, i: number, o: Outfit, x0: number, z0: number, w: World, t: number) => {
  const dx = x0 - w.tk[0], dz = z0 - w.tk[2], r0 = Math.hypot(dx, dz);
  if (w.front < r0 - 0.5) return false;
  const r = Math.max(r0, w.front - 2.2), x = w.tk[0] + (dx / r0) * r, z = w.tk[2] + (dz / r0) * r;
  const y = Math.max(0, w.flood(x, z) - 0.9);
  const tilt = 40 * Math.sin(t * 3 + i * 2) + 25;
  const fo: FrontOpts = { mode: "fall", expr: "shock", tilt, blink: 0 };
  out.places.push(person(cam, { i, o, okey: `sw${i}` }, x, y, z, { side: false, mirror: false }, fo, {}));
  return true;
};

// ---------------- effects ----------------
const BROWN = "#6b3414", BROWN_L = "#a8622c", BROWN_D = "#3e1d0b";
const P = (x: number, y: number): [number, number] => [x, y];
/** molasses splash crown on an 800 x 800 canvas */
const fxSplashBrown = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  if (rise > 0.02) {
    const pts: [number, number][] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 270 : 140) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], BROWN_L, 10);
    p.ell(c, size - 100, 360, 46, BROWN, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((200 + i * 18) * Math.PI) / 180, d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.3, BROWN_L, 7);
  }
};
/** brown ring on the molasses surface (top-down) 600 x 600 */
const fxRingBrown = (p: Pen, t: number) => {
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#c98a4a" : "#9a5a2a"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};
/** floating hat, side-on, 220 x 160 */
const fxHat = (p: Pen, kind: number) => {
  if (kind === 0) { // top hat lying on its side
    p.poly([P(40, 40), P(150, 52), P(140, 120), P(32, 108)], "#2e2a36", 8);
    p.ell(158, 86, 16, 52, "#1d1b22", 8);
    p.poly([P(52, 44), P(70, 46), P(60, 112), P(44, 110)], "#8c3b4a", 0);
  } else if (kind === 1) { // flat cap
    p.ell(110, 100, 86, 30, "#6b5a48", 8);
    p.ell(96, 84, 62, 34, "#7d6a55", 8, 180, 360);
    p.ell(178, 104, 30, 10, "#4a3c30", 7);
  } else { // bonnet with a ribbon
    p.ell(110, 92, 70, 46, "#d9a441", 8);
    p.ell(110, 108, 92, 18, "#e8c070", 8);
    p.stroke([P(150, 110), P(190, 136), P(200, 150)], 8, "#c25a7a");
  }
};
/** wobbly stink lines, 300 x 400; t animates */
const fxStink = (p: Pen, t: number, col = "#7aa04a") => {
  for (let k = 0; k < 3; k++) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 16; i++) { const y = 370 - i * 21; pts.push([70 + k * 80 + 18 * Math.sin(i * 0.9 + t * 6.283 + k), y]); }
    p.line(pts, col, 14);
  }
};
/** brown drip 120 x 300; t 0..1 slides down */
const fxDrip = (p: Pen, t: number) => {
  const y = 30 + 200 * t;
  p.poly([P(52, 0), P(68, 0), P(66, y), P(54, y)], BROWN, 6);
  p.ell(60, y + 18, 18, 24, BROWN, 6);
  p.ell(54, y + 10, 5, 8, BROWN_L, 0);
};
/** thought bubble with a cartoon bomb, 600 x 560 */
const fxBomb = (p: Pen) => {
  for (const [x, y, r] of [[80, 520, 22], [130, 470, 34]] as const) p.ell(x, y, r, r * 0.85, "#fbf7ee", 8);
  const cl: [number, number, number][] = [[300, 230, 170], [190, 260, 110], [410, 260, 110], [240, 140, 110], [370, 140, 110], [300, 330, 120]];
  for (const [x, y, r] of cl) p.ell(x, y, r, r * 0.85, "#fbf7ee", 9);
  for (const [x, y, r] of cl) p.ell(x, y, r - 9, r * 0.85 - 9, "#fbf7ee", 0);
  p.ell(300, 250, 92, 92, "#26232e", 9);
  p.ell(268, 216, 24, 18, "#5a5666", 0);
  p.poly([P(278, 152), P(322, 152), P(326, 176), P(274, 176)], "#4a4656", 7);
  p.line([P(300, 150), P(318, 118), P(346, 104)], "#c9a36a", 7);
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; p.stroke([P(352 + 12 * Math.cos(a), 98 + 12 * Math.sin(a)), P(352 + 30 * Math.cos(a), 98 + 30 * Math.sin(a))], 7, "#ffb02e"); }
  p.ell(352, 98, 11, 11, "#fff3b0", 5);
};
/** flying molasses droplet 120 x 140 */
const fxDrop = (p: Pen, k: number) => {
  p.poly([P(60, 8), P(96, 70), P(100, 96), P(60, 132), P(20, 96), P(24, 70)], [BROWN, "#5a2c10", "#7a3c16"][k], 7);
  p.ell(46, 84, 9, 14, BROWN_L, 0);
};
/** speed streak 600 x 60 */
const fxStreak = (p: Pen) => { p.line([P(30, 30), P(570, 30)], "#fdf6e6", 16); };

const ring = (out: Stage, x: number, y: number, z: number, t: number, s: number, k: number) => {
  const u = q((t * 0.5 + k * 0.37) % 1, 30);
  out.fx.push({ key: `bring${u}`, cw: 600, ch: 600, draw: (p) => fxRingBrown(p, u), x, y: y + 0.02, z, w: s, h: s, flat: true });
};
const burstAt = (out: Stage, key: string, u: number, x: number, y: number, z: number, s: number, col = "#fff3b0") =>
  out.fx.push({ key: `${key}${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), col), x, y, z, w: s, h: s });
const splashAt = (out: Stage, u: number, x: number, y: number, z: number, s: number) => {
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `bsplash${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxSplashBrown(p, q(u, 30)), x, y: y + 0.32 * s, z, w: s, h: s });
};
const puffAt = (out: Stage, u: number, x: number, y: number, z: number, s: number) => {
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `puff${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 30)), x, y, z, w: s, h: s, soft: true });
};
const stinkAt = (out: Stage, t: number, x: number, y: number, z: number, s: number, k: number) => {
  const u = q(((t * 0.6 + k * 0.31) % 1), 24);
  out.fx.push({ key: `stink${u}`, cw: 300, ch: 400, draw: (p) => fxStink(p, u), x, y: y + 0.25 * s * u, z, w: 0.75 * s, h: s, soft: false });
};
const creakAt = (out: Stage, t: number, x: number, y: number, z: number, s: number, k: number, rot = 0) => {
  const u = q((t * 1.3 + k * 0.37) % 1, 30);
  out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x, y, z, w: s, h: s, rot });
};

// ---------------- by shot ----------------
const WORKERS: [number, number, number][] = [[-6.6, 0, 6.2], [-4.4, 0, 2.6], [-8.6, 0, 9.8]];
const LEADX = 2 / FPS;
export const stage = (id: number, t: number, w: World, cam: CamInfo, light: "day" | "golden", extra: { boss?: V3; wallPts?: V3[]; crush?: { u: number; at: V3 }; train?: { land: number; at: V3 } } = {}): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = light;
  findSun(cam, SUN);
  const tau = w.tau;
  if ((id === 1 || id === 2 || id === 4 || id === 5) && tau > 13.3 && tau < 13.2 + 7) {
    const ca = Math.atan2(cam.pos.x - w.tk[0], cam.pos.z - w.tk[2]);
    for (let k = 0; k < 26; k++) {
      const a = ca + (hh(k, 21) - 0.5) * (id === 1 ? 0.5 : 0.9), life = 0.9 + 0.5 * hh(k, 22), age = ((t + hh(k, 23) * 3) % life) / life;
      const r0 = w.front - 2.2 + 0.55 * w.H * 0.9, vo = 2 + 3 * hh(k, 24), vu = 2.5 + 3 * hh(k, 25), tt = age * life;
      const r = r0 + vo * tt, y = w.H * 1.05 + vu * tt - 4.9 * tt * tt;
      if (y < 0.3) continue;
      const s = 0.18 + 0.25 * hh(k, 26);
      out.fx.push({ key: `drop${k % 3}`, cw: 120, ch: 140, draw: (p) => fxDrop(p, k % 3), x: w.tk[0] + Math.sin(a) * r, y, z: w.tk[2] + Math.cos(a) * r, w: s, h: s * 1.15, rot: hh(k, 27) * 2 - 1 });
    }
  }
  if (id === 1) {
    const zf = w.streetZ;
    const X = [-3.2, 1.4, -0.8, 3.4, -2.2, 0.4, 2.6, -4.0];
    X.forEach((x, i) => {
      const z = zf + 5 + 2.4 * i + 1.3 * Math.sin(i * 2.1) + 0.6 * Math.sin(t * 1.3 + i);
      runner(cam, out, i, FOLK(i), x + 0.3 * Math.sin(t * 2 + i), z, t, [0, 1], i % 3 === 2 ? "nervous" : "shock", 2.3 + 0.2 * (i % 3));
    });
  }
  if (id === 2) {
    const zf = w.streetZ;
    runner(cam, out, 0, FOLK(3), -1.2, zf + 3.4, t, [0, 1], "shock", 2.6);
    runner(cam, out, 1, FOLK(1), -3.4, zf + 6.8, t, [0, 1], "shock", 2.5);
    // speed streaks in the air near the lens
    for (let k = 0; k < 5; k++) {
      const u = ((t * 2.2 + k * 0.23) % 1);
      out.fx.push({ key: "streak", cw: 600, ch: 60, draw: fxStreak, x: -2.5 - k * 0.6, y: 1.2 + ((k * 0.77) % 1) * 3, z: zf + 8 - 14 * u, w: 2.4, h: 0.12, soft: false });
    }
  }
  if (id === 3 || id === 4 || id === 5 || id === 11) {
    WORKERS.forEach(([x, , z], i) => {
      if (tau >= 13.2 && swept(cam, out, 10 + i, WORKER(i), x, z, w, t)) return;
      let expr: Expr = i === 0 ? "neutral" : i === 1 ? "smile" : "smile_closed";
      if (id === 3 && t > 9.4 - LEADX && i === 0) expr = "nervous";
      if (id === 11) expr = i === 0 ? "nervous" : "neutral";
      if (tau >= 13.2) expr = "shock";
      stander(cam, out, 10 + i, WORKER(i), x, 0, z, t, expr, i === 0 && id !== 4 ? -1 : 0);
    });
  }
  if (id === 4 && tau >= 13.2) {
    const u = (tau - 13.2) / 0.5;
    if (u < 1) burstAt(out, "bigb", u, -7.5, 8, 6.5, 14);
    splashAt(out, (tau - 13.25) / 1.0, -7.5, 0, 5.5, 9);
  }
  if (id === 5) {
    for (let i = 0; i < 5; i++) {
      const z = 40 + i * 5 + (t - 14.33) * 4.5, x = -3 + i * 1.5;
      if (w.flood(x, z) > 0.3) continue;
      runner(cam, out, 20 + i, FOLK(i + 2), x, z, t, [0, 1], "shock", 2.4);
    }
  }
  if (id === 6 && extra.crush) {
    const { u, at } = extra.crush;
    for (let k = 0; k < 4; k++) puffAt(out, u * 1.4 - k * 0.12, at[0] + 4 - k * 1.2, 0.8 + k * 0.6, at[2] - 3 + k * 2.2, 3.5 + k * 0.6);
    splashAt(out, u * 1.5 - 0.1, at[0] + 5.5, 0, at[2] + 1, 7);
  }
  if (id === 7 && extra.train) {
    const { land, at } = extra.train;
    splashAt(out, land / 1.0, at[0], 0, at[2] - 2, 8);
    splashAt(out, land / 1.0 - 0.1, at[0], 0, at[2] + 4, 7);
    if (land > 0 && land < 0.5) burstAt(out, "tb", land / 0.5, at[0] - 0.5, 1.6, at[2], 5);
  }
  if (id === 8) {
    const HATS: [number, number, number][] = [[0.2, 23.5, 0], [-1.8, 19.5, 1], [2.0, 17.5, 2], [-0.6, 14.5, 1], [3.4, 21.0, 0]];
    HATS.forEach(([x, z, k], i) => {
      const yy = w.flood(x, z), bob = 0.04 * Math.sin(t * 1.8 + i * 1.3);
      out.fx.push({ key: `hat${k}`, cw: 220, ch: 160, draw: (p) => fxHat(p, k), x: x + 0.12 * Math.sin(t * 0.4 + i), y: yy + 0.12 + bob, z, w: 0.62, h: 0.45, rot: 0.15 * Math.sin(t * 1.1 + i) });
      ring(out, x, yy, z, t, 1.6, i);
    });
  }
  if (id === 9) {
    const S: [number, number, Expr][] = [[5.6, 60.2, "pained"], [7.0, 59.4, "dazed"], [6.6, 61.6, "nervous"]];
    S.forEach(([x, z, e], i) => {
      stander(cam, out, 30 + i, i === 1 ? WORKER(2) : FOLK(i * 2 + 1), x, 0, z, t, e, 0);
      stinkAt(out, t, x, 2.3, z, 0.9, i);
      ring(out, x, SETTLE_Y, z, t, 1.4, i);
    });
    if (t > 25.6) for (let k = 0; k < 9; k++) {
      const x = -20 + (k % 3) * 16 + 4 * Math.sin(k), z = 5 + Math.floor(k / 3) * 22;
      stinkAt(out, t, x, 16 + (k % 2) * 4, z, 9, k);
    }
  }
  if (id === 10 && extra.boss) {
    const [bx, , bz] = extra.boss;
    const expr: Expr = t < 31.05 ? "stern" : t < 32.0 ? "neutral" : "nervous";
    stander(cam, out, 50, BOSS_O, bx, 0, bz, t, expr, t < 31.05 ? 0 : -1, "boss", [31.05, 32.0]);
    const pop = smooth((t - 29.25) / 0.2) * (1 - smooth((t - 31.0) / 0.12));
    if (pop > 0.02) {
      const r = cam.right;
      out.fx.push({ key: "bomb", cw: 600, ch: 560, draw: fxBomb, x: bx + r.x * 0.78, y: 2.72 + 0.04 * Math.sin(t * 3), z: bz + r.z * 0.78 + 0.15, w: 1.15 * pop, h: 1.07 * pop });
    }
    puffAt(out, (t - 31.0) / 0.5, bx + cam.right.x * 0.78, 2.72, bz + cam.right.z * 0.78 + 0.2, 1.3);
    ring(out, bx, SETTLE_Y, bz, t, 1.5, 3);
  }
  if (id === 11 && extra.wallPts) {
    extra.wallPts.forEach(([x, y, z], k) => {
      creakAt(out, t, x, y, z, 1.1, k, k * 0.5 - 0.5);
      const u = ((t * 0.35 + k * 0.29) % 1);
      out.fx.push({ key: `drip${q(u, 24)}`, cw: 120, ch: 300, draw: (p) => fxDrip(p, q(u, 24)), x: x + 0.6, y: y - 1.2, z: z + 0.4, w: 0.3, h: 0.75 });
    });
    const pt = extra.wallPts[0];
    for (const [t0, dx, dy] of [[34.85, 0.0, 0.3], [35.05, -0.9, -0.8], [35.25, 0.8, 0.9]] as const) {
      const u = (t - t0) / 0.2;
      if (u >= 0 && u < 1) burstAt(out, "rivet", u, pt[0] + dx, pt[1] + dy, pt[2] + 0.5, 1.2);
    }
  }
  if (id === 12) {
    for (let k = 0; k < 9; k++) {
      const x = -30 + (k % 3) * 11 + 4 * Math.sin(k * 1.7), z = -6 + Math.floor(k / 3) * 22;
      stinkAt(out, t, x, 14 + (k % 2) * 5, z, 8, k);
    }
  }
  return out;
};
const SETTLE_Y = 0.25;
