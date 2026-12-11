// The cast as lit flat sprites in the 3D world (pool / Actor / Fx from the bridge short's cast.ts), and the staging of
// every shot: who stands where, with which pose and face, plus the 2D effect cards (mirror faces, apple, shards...).
import * as THREE from "three";
import {
  Pen, bodyFront, Outfit, Expr, FrontOpts, SNOW, QUEEN, HAG, GUARD, fxContact, fxShadow, fxPuff, fxBurst, fxCreak, fxStars,
  fxApple, fxRock, fxMirrorFace, fxShard, fxWisp, fxSparkle, fxEyes, fxFlame, fxZip, fxCrown, fxShock, fxSmoke, mix,
} from "./toon";
import {
  FPS, SHOTS, K, V3, W, clamp01, smooth, lerp, lerp3, easeOut, MIRROR, PATH_X, GATE, LOG, LOG_L, COTTAGE, DOOR_OUT, ROOM,
  CHAMBER, BIG_MIRROR, ROCK_SPOT, runZ, walkZ, diveAt, guardZ, dragZ,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import type { Light } from "./lights";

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
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; roll?: number; size?: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; glow?: number; yaw?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: Light; torches: V3[] };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tmp = new THREE.Vector3();
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design] */
const tier = (d: number): [number, number, number] => d < 2.6 ? [1500, 2500, 2.5] : d < 5 ? [1080, 1800, 1.8] : d < 12 ? [600, 1000, 1.0] : [300, 500, 0.5];
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps */
const light2D = (cam: CamInfo) => Math.round(Math.atan2(-cam.sun.y, cam.sun.dot(cam.right)) / (Math.PI / 4)) * (Math.PI / 4);
const LID = [0.5, 1, 1, 0.5];
/** eyelid 0 open .. 1 shut: a blink every 0.5-2.3 s */
const lidAt = (f: number, i: number) => {
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

export const SCALE = { snow: 0.94, queen: 1.07, hag: 0.9, guard: 1.0 };
type Who = { i: number; o: Outfit; okey: string; s: number };
const SNOWW: Who = { i: 1, o: SNOW, okey: "snow", s: SCALE.snow };
const QUEENW: Who = { i: 2, o: QUEEN, okey: "queen", s: SCALE.queen };
const QUEEN_BARE: Who = { i: 2, o: { ...QUEEN, hat: "bob", ribbon: undefined }, okey: "queenBare", s: SCALE.queen };
const HAGW: Who = { i: 3, o: HAG, okey: "hag", s: SCALE.hag };
const GUARDS: Who[] = [0, 1, 2].map((v) => ({ i: 10 + v, o: GUARD(v), okey: "guard" + v, s: SCALE.guard }));

const person = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, shadow = true, f = 0) => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2 * who.s, z)) / who.s;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { blink: fo.expr === "deadpan" || fo.expr === "rage" ? lidAt(f, who.i) * 0.5 : lidAt(f, who.i), ...fo, light: light2D(cam), seed: who.i * 3 + 1 };
  out.places.push({ key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale: who.s, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] });
  if (shadow && y < 0.05) blob(out, cam, x, z, who.s);
};
/** world position of a design-space point (u, v) of a card standing at base (x, y, z) with scale s */
export const cardPt = (cam: CamInfo, base: V3, s: number, u: number, v: number): V3 => {
  const SU = 0.00216, du = (u - 300) * SU * s, dv = (975 - v) * SU * s;
  return [base[0] + cam.right.x * du, base[1] + dv, base[2] + cam.right.z * du];
};
const CONTACT: Record<Light, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], dark: [0.25, 0.2, 0.35] };
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, cam: CamInfo, x: number, z: number, sc = 1) => {
  const S = cam.sun, hl = Math.hypot(S.x, S.z) || 1, ox = -S.x / hl, oz = -S.z / hl, rot = Math.atan2(-ox, -oz);
  if (cam.light !== "dark") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, S.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf([0.42, 0.44, 0.62], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[cam.light], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: 0.022, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot });
};
/** run / walk phase from distance travelled */
const ph = (dist: number, stride = 1.5) => ((dist / stride) % 1 + 1) % 1;

/** Snow White's face inside the castle mirror (unlit card, clipped to the oval glass) */
const portrait = (p: Pen) => {
  const g = p.g;
  g.save();
  g.beginPath(); g.ellipse(200, 300, 196, 296, 0, 0, Math.PI * 2); g.clip();
  const gr = g.createRadialGradient(200, 260, 20, 200, 300, 320); gr.addColorStop(0, "#fff8e8"); gr.addColorStop(1, "#9fd0f0");
  g.fillStyle = gr; g.fillRect(0, 0, 400, 600);
  g.translate(200 - 300 * 1.35, 300 - 330 * 1.35); g.scale(1.35, 1.35);
  bodyFront(p, SNOW, { mode: "stand", expr: "smile_closed", seed: 4 });
  g.restore();
};
const flame = (out: Stage, cam: CamInfo, f: number) => cam.torches.forEach(([x, y, z], i) => {
  const t = q(((f + i * 7) % 24) / 24, 24) * 2;
  out.fx.push({ key: `flame${q(t, 12)}`, cw: 200, ch: 300, draw: (p) => fxFlame(p, t), x, y: y + 0.22, z, w: 0.32, h: 0.48, glow: 2.6 });
});
const mirrorFace = (out: Stage, at: V3, w: number, h: number, mood: number, open: number, glow: number) =>
  out.fx.push({ key: `mface${mood}|${q(open, 10)}`, cw: 600, ch: 800, draw: (p) => fxMirrorFace(p, mood, q(open, 10)), x: at[0], y: at[1], z: at[2] + 0.05, w, h, glow, yaw: 0 });
const sparkle = (out: Stage, at: V3, f: number, size: number, col = "#fff2a8", glow = 1.8) => {
  const t = q((f % 30) / 30, 30);
  out.fx.push({ key: `spk${col}${t}`, cw: 400, ch: 400, draw: (p) => fxSparkle(p, t, col), x: at[0], y: at[1], z: at[2], w: size, h: size, glow });
};
/** talking mouth for the mirror (opens on the voice syllables, approximated) */
const talk = (f: number) => clamp01(0.5 + 0.5 * Math.sin(f * 1.9) * Math.sin(f * 0.7 + 1));

// ---------------- staging per shot ----------------
export function stage(id: number, f: number, cam: CamInfo): Stage {
  const out: Stage = { places: [], fx: [] };
  const P = (who: Who, x: number, y: number, z: number, fo: FrontOpts, shadow = true) => person(out, cam, who, x, y, z, fo, shadow, f);
  switch (id) {
    case 1: { // hook: Snow White with the rock raised, the giant mirror glowing behind her
      flame(out, cam, f);
      const base: V3 = [0.7, 0, 196.3];
      P(SNOWW, ...base, { mode: "stand", prop: "rockUp", expr: f < K.withRock ? "determined" : "smug", look: f < K.withRock ? 0 : 0.6 });
      mirrorFace(out, BIG_MIRROR, 1.9, 2.5, 0, 0.1, 1.3);
      if (f >= K.withRock - 2) sparkle(out, cardPt(cam, base, SCALE.snow, 445, 250), f, 0.35, "#ffffff", 1.6);
      break;
    }
    case 2: { // the Queen asks her mirror
      const qd: V3 = [0.25, 0, -4.3];
      const expr: Expr = f < K.fairest ? "smug" : f < K.answer ? "smile" : "rage";
      P(QUEENW, ...qd, { mode: "stand", expr, wave: f < K.fairest ? 0.4 : undefined, headTilt: f >= K.answer ? -4 : 0 });
      if (f < K.fairest + 4) mirrorFace(out, MIRROR, 1.25, 1.75, 0, f > 150 ? talk(f) * 0.3 : 0, 1.0);
      else out.fx.push({ key: "portrait", cw: 400, ch: 600, draw: portrait, x: MIRROR[0], y: MIRROR[1], z: MIRROR[2] + 0.06, w: 1.5, h: 2.25, glow: 1.05, yaw: 0 });
      if (f >= K.fairest - 6 && f < K.fairest + 14) sparkle(out, [MIRROR[0], MIRROR[1], MIRROR[2] + 0.2], f, 1.4, "#ffffff", 1.8);
      if (f >= K.answer) {
        const u = q(((f - K.answer) % 12) / 12, 12);
        out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), ...xyz(cardPt(cam, qd, SCALE.queen, 300, 120)), w: 0.55, h: 0.55 });
      }
      break;
    }
    case 3: { // Snow White by the window hears it -> zips out
      const at: V3 = [4.6, 0, 0.9];
      if (f < K.zip) P(SNOWW, ...at, { mode: "stand", expr: f < 296 ? "nervous" : "shock", look: 1 });
      else if (f < K.zip + 3) { const u = (f - K.zip + 1) / 3; P(SNOWW, lerp(at[0], 6.8, u), 0.4 * u, lerp(at[2], 0.2, u), { mode: "fall", expr: "shock", tilt: -30 }, false); }
      if (f >= K.zip) {
        const u = q(Math.min(1, (f - K.zip) / 24), 24);
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: at[0], y: 0.6, z: at[2], w: 1.7, h: 1.7 });
        out.fx.push({ key: `zip${u}`, cw: 600, ch: 300, draw: (p) => fxZip(p, u), x: at[0] + 0.6, y: 1.0, z: at[2] - 0.2, w: 1.6, h: 0.8 });
      }
      break;
    }
    case 4: { // running into the forest
      const z = runZ(f);
      P(SNOWW, PATH_X + 0.15, 0, z, { mode: "march", phase: ph(26 - z, 1.6), lift: 75, expr: "nervous", look: f > 400 ? -1 : 0 });
      break;
    }
    case 5: { // the guards can't find their boots
      const spots: V3[] = [[GATE[0] - 1.3, 0, GATE[2] - 1.6], [GATE[0] + 0.2, 0, GATE[2] - 2.6], [GATE[0] + 1.6, 0, GATE[2] - 1.4]];
      spots.forEach((s, i) => {
        const hop = Math.abs(Math.sin(f * 0.32 + i * 2.1)), y = 0.16 * hop;
        P(GUARDS[i], s[0], y, s[2], { mode: "stand", expr: i === 1 ? "shock" : "nervous", tilt: 9 * Math.sin(f * 0.16 + i), look: i - 1 }, true);
        if (i !== 1) out.fx.push({ key: "boot", cw: 200, ch: 200, draw: bootDraw, ...xyz(cardPt(cam, s, 1, 470, 560 - 120 * hop)), w: 0.32, h: 0.32, rot: 0.6 * Math.sin(f * 0.2 + i) });
      });
      break;
    }
    case 6: { // glowing flowers turn black the second she looks away
      const z = walkZ(f), back = f >= K.lookBack && f < K.lookAway;
      P(SNOWW, PATH_X - 0.1, 0, z, { mode: "stroll", phase: ph(7 - z, 1.4), expr: back ? "smile" : f >= K.lookAway + 6 ? "nervous" : "smile_closed", look: back ? 1 : 0, headTilt: back ? 5 : 0 });
      if (f >= K.lookAway + 2 && f < K.lookAway + 22) {
        const u = q((f - K.lookAway - 2) / 20, 20);
        for (const [dx, dz] of [[-1.5, 1.0], [-1.6, 2.3], [1.4, 0.1], [-1.4, -0.5], [1.5, -1.2]]) out.fx.push({ key: `smoke${u}`, cw: 500, ch: 500, draw: (p) => fxSmoke(p, u), x: PATH_X + dx, y: 0.5, z: z + dz, w: 0.6, h: 0.6 });
      }
      break;
    }
    case 7: { // run, dive into the hollow log
      const d = diveAt(f);
      if (d.mode === "run") P(SNOWW, ...d.p, { mode: "march", phase: ph((f - 594) * 0.107, 1.6), lift: 75, expr: "shock", look: 1 });
      else if (d.mode === "dive") P(SNOWW, ...d.p, { mode: "fall", expr: "shock", tilt: d.tilt }, false);
      if (f >= K.dive + 10 && f < K.dive + 32) {
        const u = q((f - K.dive - 10) / 22, 22);
        out.fx.push({ key: `puff${u}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, u), x: LOG[0] - LOG_L / 2 - 0.2, y: 0.4, z: LOG[2], w: 1.4, h: 1.4 });
      }
      break;
    }
    case 8: { // boots march past, inches from her nose
      for (let i = 0; i < 3; i++) {
        const z = guardZ(f, i);
        P(GUARDS[i], PATH_X - 0.45 + 0.25 * (i % 2), 0, z, { mode: "march", phase: ph(-z, 1.5), lift: 55, expr: "stern" });
      }
      const near = Math.min(...[0, 1, 2].map((i) => Math.abs(guardZ(f, i) - LOG[2])));
      const look = clamp01(1 - near / 3) * Math.sign(guardZ(f, 0) - LOG[2]) * -1;
      out.fx.push({ key: `eyes${q(lidAt(f, 5), 2)}${q(look, 4)}`, cw: 400, ch: 200, draw: (p) => fxEyes(p, lidAt(f, 5), q(look, 4)), x: LOG[0] - LOG_L / 2 + 0.3, y: 0.52, z: LOG[2], w: 0.34, h: 0.17, glow: 1.0 });
      break;
    }
    case 9: { // the crooked cottage
      const u = (f - 730) / 65, z = lerp(-61.5, -66.0, u);
      P(SNOWW, PATH_X + 0.3, 0, z, { mode: "stroll", phase: ph(-z, 1.4), expr: "smile", look: 0 });
      break;
    }
    case 10: { // seven tiny chairs, seven tiny beds, zero dwarfs
      if (f >= K.dwarfs - 2) P(SNOWW, ROOM[0] - 0.55, 0, -0.3, { mode: "stand", shrug: smooth((f - K.dwarfs + 2) / 8), expr: "deadpan" });
      break;
    }
    case 11: { // knock knock knock
      P(SNOWW, ROOM[0] - 2.35, 0, -0.75, { mode: "stand", expr: f < K.knocks[0] ? "neutral" : "shock", look: -1 });
      for (const k of K.knocks) if (f >= k && f < k + 7) {
        const u = q((f - k) / 7, 7);
        out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x: ROOM[0] - 3.35, y: 1.55, z: 0.55, w: 0.6, h: 0.6 });
      }
      break;
    }
    case 12: case 13: case 14: return doorstep(id, f, cam, out, P);
    case 15: { // dragged to the chamber, the mirror hisses
      flame(out, cam, f);
      const z = dragZ(f), walking = f < K.hissed;
      P(QUEENW, -0.35, 0, z, { mode: walking ? "stroll" : "stand", phase: ph(205.5 - z, 1.4), expr: "smug", reach: 1 });
      P(SNOWW, -1.8, 0, z + 1.2, { mode: walking ? "stroll" : "stand", phase: ph(205.5 - z + 0.7, 1.4), expr: "deadpan", wave: 0.2 });
      const hiss = f >= K.hissed;
      mirrorFace(out, BIG_MIRROR, 1.9, 2.5, hiss ? 1 : 0, hiss ? talk(f) : 0, hiss ? 1.6 : 1.25);
      break;
    }
    case 16: { // picks up a rock
      flame(out, cam, f);
      const up = smooth((f - 1530) / 14);
      P(SNOWW, ...ROCK_SPOT, { mode: "stand", prop: up > 0.5 ? "rock" : "palm", tilt: 14 * (1 - up), expr: f < K.pick + 8 ? "neutral" : "determined" });
      if (f > K.pick + 8) sparkle(out, cardPt(cam, ROCK_SPOT, SCALE.snow, 370, 470), f, 0.3, "#ffffff", 1.5);
      mirrorFace(out, BIG_MIRROR, 1.9, 2.5, 1, 0.2, 1.4);
      break;
    }
    case 17: return smash(f, cam, out, P);
    case 18: { // the quiet golden forest
      out.fx.push({ key: "crown", cw: 400, ch: 300, draw: fxCrown, x: PATH_X + 0.35, y: 0.11, z: -30.3, w: 0.34, h: 0.255, rot: 0.35 });
      const base: V3 = [PATH_X - 0.05, 0, -34.2];
      const T = 34, u = ((f - K.girl + 6) % T) / T, air = f >= K.girl - 6 && u > 0.08 && u < 0.92;
      P(SNOWW, ...base, { mode: "stand", prop: air ? "palm" : "rock", expr: f >= K.girl ? "smile_closed" : "smile" });
      if (air) { const hp = cardPt(cam, base, SCALE.snow, 360, 460), y = 0.55 * Math.sin(Math.PI * (u - 0.08) / 0.84); out.fx.push({ key: "rock", cw: 400, ch: 400, draw: fxRock, x: hp[0], y: hp[1] + y, z: hp[2] + 0.02, w: 0.085, h: 0.085, rot: u * 9 }); }
      break;
    }
  }
  return out;
}
const xyz = (p: V3) => ({ x: p[0], y: p[1], z: p[2] });
const bootDraw = (p: Pen) => {
  p.poly([[60, 30], [120, 30], [120, 120], [170, 140], [170, 170], [60, 170]], "#2a1f24", 9);
  p.stroke([[70, 60], [110, 60]], 6, "#5a4a52");
};

type PFn = (who: Who, x: number, y: number, z: number, fo: FrontOpts, shadow?: boolean) => void;
/** shots 12-14 at the cottage door: the odd apple, the slap, the cloak melting into the Queen */
function doorstep(id: number, f: number, cam: CamInfo, out: Stage, P: PFn) {
  const snowAt: V3 = [DOOR_OUT[0], 0, DOOR_OUT[2] + 0.05], hagAt: V3 = [DOOR_OUT[0] - 1.0, 0, DOOR_OUT[2] + 0.95];
  const handApple = cardPt(cam, hagAt, SCALE.hag, 563, 424);
  if (id === 12) {
    const odd = f >= K.glowed;
    P(HAGW, ...hagAt, { mode: "stand", expr: "smug", reach: 1, tilt: 6 });
    P(SNOWW, ...snowAt, { mode: "stand", expr: f < K.glowed ? "smile" : f < K.fruit ? "nervous" : "deadpan", look: f < K.fruit ? -1 : 0 });
    out.fx.push({ key: odd ? "appleOdd" : "apple", cw: 400, ch: 400, draw: (p) => fxApple(p, odd ? 1 : 0), x: handApple[0], y: handApple[1], z: handApple[2] + 0.02, w: 0.2, h: 0.2, glow: odd ? 2.4 : 1.0 });
    if (odd) sparkle(out, [handApple[0] - 0.05, handApple[1] + 0.06, handApple[2] + 0.05], f, 0.28, "#fff6b8", 2.2);
  } else if (id === 13) {
    const k = smooth((f - (K.slap - 9)) / 9);
    P(HAGW, ...hagAt, { mode: "stand", expr: f < K.slap ? "smug" : "shock", reach: f < K.slap ? 1 : 0.3, tilt: f < K.slap ? 6 : -6 });
    P(SNOWW, ...snowAt, { mode: "stand", expr: f < K.slap - 9 ? "deadpan" : "determined", slap: k });
    if (f < K.slap) out.fx.push({ key: "appleOdd", cw: 400, ch: 400, draw: (p) => fxApple(p, 1), x: handApple[0], y: handApple[1], z: handApple[2] + 0.02, w: 0.2, h: 0.2, glow: 2.4 });
    else {
      const t = (f - K.slap) / FPS, x = handApple[0] - 3.2 * t * Math.abs(cam.right.x), y = handApple[1] + 3.6 * t - 6 * t * t, z = handApple[2] - 3.2 * t * cam.right.z;
      if (y > -0.2) out.fx.push({ key: "appleOdd", cw: 400, ch: 400, draw: (p) => fxApple(p, 1), x, y, z, w: 0.2, h: 0.2, glow: 2.4, rot: t * 14 });
      if (f < K.slap + 8) { const u = q((f - K.slap) / 8, 8); out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u), ...xyz(handApple), w: 0.6, h: 0.6 }); }
    }
  } else {
    const melt = smooth((f - K.melt) / 26), gone = f >= K.melt + 20;
    if (!gone) P(HAGW, ...hagAt, { mode: "stand", expr: "shock", tilt: -6 + 10 * melt * Math.sin(f * 0.8) });
    else P(QUEENW, ...hagAt, { mode: "stand", expr: f < K.queen + 10 ? "rage" : "smug", wave: f >= K.queen ? 0.7 : undefined });
    if (f >= K.melt && f < K.melt + 44) {
      const u = q((f - K.melt) / 44, 44);
      out.fx.push({ key: `smoke${u}`, cw: 500, ch: 500, draw: (p) => fxSmoke(p, u), x: hagAt[0], y: 0.9 + 0.3 * u, z: hagAt[2] + 0.1, w: 2.2, h: 2.2 });
    }
    if (f >= K.queen) sparkle(out, cardPt(cam, hagAt, SCALE.queen, 300, 140), f, 0.7, "#d9b8ff", 1.8);
    P(SNOWW, ...snowAt, { mode: "stand", expr: f < K.obviously ? "nervous" : "deadpan" });
  }
  return out;
}

/** shot 17: the swing, the rock, the shattering mirror, the magic ripping out of the Queen */
function smash(f: number, cam: CamInfo, out: Stage, P: PFn) {
  flame(out, cam, f);
  const qAt: V3 = [-0.3, 0, 195.9];
  const k = smooth((f - K.swing) / 9);
  P(SNOWW, ...ROCK_SPOT, { mode: "stand", prop: ["swing", k], expr: f < K.smash ? "determined" : "smug" });
  const ripping = f >= K.rip;
  const crownOff = ripping && f >= K.rip + 22;
  P(crownOff ? QUEEN_BARE : QUEENW, ...qAt, { mode: "stand", expr: f < K.smash ? "shock" : ripping ? (crownOff ? "dazed" : "pained") : "shock", tilt: ripping ? 7 * Math.sin(f * 1.3) : 0 });
  if (f < K.smash) {
    mirrorFace(out, BIG_MIRROR, 1.9, 2.5, 1, 0.5, 1.4);
    // the rock in flight from her hand to the glass
    if (f >= K.swing + 5) {
      const u = (f - K.swing - 5) / (K.smash - K.swing - 5), hand = cardPt(cam, ROCK_SPOT, SCALE.snow, 0, 400);
      const p = lerp3(hand, [BIG_MIRROR[0], BIG_MIRROR[1], BIG_MIRROR[2] + 0.1], u);
      out.fx.push({ key: "rock", cw: 400, ch: 400, draw: fxRock, x: p[0], y: p[1] + 0.8 * Math.sin(Math.PI * u), z: p[2], w: 0.17, h: 0.17, rot: u * 12 });
    }
  } else {
    const t = (f - K.smash) / FPS;
    if (f < K.smash + 14) { const u = q((f - K.smash) / 14, 14); out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u, "#ffffff", 14, 40, 240), x: BIG_MIRROR[0], y: BIG_MIRROR[1], z: BIG_MIRROR[2] + 0.3, w: 4.2, h: 4.2, glow: 2.2 }); }
    if (f < K.smash + 20) { const u = q((f - K.smash) / 20, 20); out.fx.push({ key: `shock${u}`, cw: 600, ch: 600, draw: (p) => fxShock(p, u), x: BIG_MIRROR[0], y: BIG_MIRROR[1], z: BIG_MIRROR[2] + 0.25, w: 6, h: 6, glow: 2.0 }); }
    for (let i = 0; i < 36; i++) {
      const a = hh(i, 1) * Math.PI * 2, sp = 2.5 + 4 * hh(i, 2), up = 1.5 + 3 * hh(i, 3), fw = 2 + 4 * hh(i, 4);
      const x = BIG_MIRROR[0] + Math.cos(a) * sp * t * 0.8, y = BIG_MIRROR[1] + Math.sin(a) * 1.6 + up * t - 4.9 * t * t, z = BIG_MIRROR[2] + 0.2 + fw * t;
      if (y < 0.03) continue;
      const s = 0.12 + 0.2 * hh(i, 5);
      out.fx.push({ key: `shard${i % 8}`, cw: 200, ch: 200, draw: (p) => fxShard(p, i % 8), x, y, z, w: s, h: s, rot: t * (6 + 8 * hh(i, 6)), glow: 1.6 });
    }
    if (f < K.rip) sparkle(out, [BIG_MIRROR[0], BIG_MIRROR[1], BIG_MIRROR[2] + 0.4], f, 2.6, "#ffffff", 2.0);
  }
  if (ripping) {
    for (let i = 0; i < 6; i++) {
      const u = ((f - K.rip) / 40 + i / 6) % 1;
      if ((f - K.rip) / 40 < i / 6) continue;
      const pt = cardPt(cam, qAt, SCALE.queen, 220 + 30 * i, 600 - 520 * u);
      const uq = q(u, 20);
      out.fx.push({ key: `wisp${uq}`, cw: 300, ch: 600, draw: (p) => fxWisp(p, uq), x: pt[0], y: pt[1] + 0.6 * u, z: pt[2] + 0.05, w: 0.5, h: 1.0, glow: 1.9, rot: 0.3 * Math.sin(i) });
    }
    if (f >= K.rip + 22) { // the crown pops off and tumbles away
      const t = (f - K.rip - 22) / FPS, top = cardPt(cam, qAt, SCALE.queen, 300, 160);
      const y = top[1] + 2.4 * t - 4.9 * t * t;
      if (y > 0.1) out.fx.push({ key: "crown", cw: 400, ch: 300, draw: fxCrown, x: top[0] + 1.1 * t * cam.right.x, y, z: top[2] + 1.1 * t * cam.right.z, w: 0.34, h: 0.255, rot: t * 8 });
    }
  }
  return out;
}

export { NOINK, mix, fxStars, easeOut, W, SHOTS };
