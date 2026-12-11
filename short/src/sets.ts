// The static sets of the short, all in one scene: the Queen's mirror room (origin), the castle wall at the forest edge,
// the forest path with glowing flowers and the hollow log, the crooked cottage clearing, the cottage interior (x 200)
// and the chamber under the forest (z 200). Everything is merged per material (Batch) except the few moving parts,
// which build() returns as handles for world.ts.
import * as THREE from "three";
import { Batch, V, lam, boxGeo, quad, quadUp, M4 } from "./geo";
import { ctex, rng, stoneHD, grassHD, planksHD, roofHD, facadeHD, beamHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import {
  SHOTS, camAt, MIRROR, PATH_X, GATE, LOG, LOG_R, LOG_L, COTTAGE, ROOM, CHAMBER, BIG_MIRROR, ROCK_SPOT, V3,
} from "./story";

// ---------------- painted textures ----------------
const blot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, 7); g.fill(); };
const barkTex = () => ctex("bark", 256, 512, (g, r) => {
  g.fillStyle = "#7a5236"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 26; i++) { const x = r() * 256; g.strokeStyle = r() < 0.5 ? "rgba(60,36,22,.7)" : "rgba(150,108,72,.45)"; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 14, 170, x - 14, 340, x + 6, 512); g.stroke(); }
});
const leafTex = (key: string, base: string, cols: string[]) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) blot(g, r() * 512, r() * 512, 16 + r() * 34, cols[i % cols.length]);
  for (let i = 0; i < 90; i++) { g.strokeStyle = "rgba(30,60,25,.35)"; g.lineWidth = 3; const x = r() * 512, y = r() * 512; g.beginPath(); g.arc(x, y, 12 + r() * 10, 0.3, 2.6); g.stroke(); }
});
const dirtTex = () => ctex("dirt", 512, 512, (g, r) => {
  g.fillStyle = "#b9946a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) blot(g, r() * 512, r() * 512, 10 + r() * 40, r() < 0.5 ? "rgba(150,112,76,.35)" : "rgba(214,184,140,.35)");
  for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? "#9c7a55" : "#d8c2a0"; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 4, 0, 7); g.fill(); }
});
const plasterTex = () => ctex("plaster", 512, 512, (g, r) => {
  g.fillStyle = "#e6d3b3"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) blot(g, r() * 512, r() * 512, 20 + r() * 60, r() < 0.5 ? "rgba(200,170,130,.18)" : "rgba(255,245,225,.2)");
});
const carpetTex = () => ctex("carpet", 256, 512, (g) => {
  g.fillStyle = "#8e2a3c"; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "#e8c045"; g.lineWidth = 10; g.strokeRect(18, -10, 220, 540);
  for (let y = 40; y < 512; y += 90) { g.fillStyle = "#b8435a"; g.beginPath(); g.moveTo(128, y); g.lineTo(158, y + 30); g.lineTo(128, y + 60); g.lineTo(98, y + 30); g.fill(); }
});
const quiltTex = (key: string, a: string, b: string) => ctex(key, 256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = "rgba(40,25,30,.5)"; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 256); g.moveTo(0, k * 64); g.lineTo(256, k * 64); g.stroke(); }
});
/** swirling enchanted glass (multiplied by an HDR colour per frame for the bloom) */
const glassTex = (key: string, a: string, b: string) => ctex(key, 512, 768, (g, r) => {
  const gr = g.createRadialGradient(256, 360, 30, 256, 384, 420); gr.addColorStop(0, b); gr.addColorStop(1, a);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 768);
  g.lineCap = "round";
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 6 + r() * 10; g.beginPath(); g.arc(256 + (r() - 0.5) * 80, 384 + (r() - 0.5) * 120, 60 + r() * 220, r() * 6, r() * 6 + 1.6); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 16;
  g.beginPath(); g.moveTo(120, 160); g.lineTo(200, 90); g.stroke(); g.beginPath(); g.moveTo(130, 230); g.lineTo(260, 110); g.stroke();
});
const crackTex = () => ctex("cracked", 512, 768, (g, r) => {
  g.fillStyle = "#2a1f3a"; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = ["#6f5a95", "#4b3c6b", "#8c79b8", "#3a2d55"][i % 4];
    const x = r() * 512, y = r() * 768; g.beginPath(); g.moveTo(256, 384); g.lineTo(x, y); g.lineTo(x + (r() - 0.5) * 160, y + (r() - 0.5) * 160); g.fill();
  }
  g.strokeStyle = "#0b0810"; g.lineWidth = 6;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.28 + r() * 0.2; g.beginPath(); g.moveTo(256, 384); let x = 256, y = 384; for (let k = 0; k < 5; k++) { x += Math.cos(a + (r() - 0.5) * 0.6) * 70; y += Math.sin(a + (r() - 0.5) * 0.6) * 90; g.lineTo(x, y); } g.stroke(); }
});

// ---------------- reusable pieces ----------------
const rnd = rng(7);
type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number };
/** sight lines of every camera position in the film toward its look point and the frame's sides */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 6; f < s.b + 6; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length(); fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.8, 0], [0.8, 0], [0, 0.8], [0, -0.6], [-0.7, 0.7], [0.7, 0.7]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty).normalize(), len: len * 1.15 + 1 });
  }
  return out;
};
let RAYS: Ray[] | null = null;
/** true when a sphere (c, r) blocks any camera's view of its subject */
const blocks = (c: THREE.Vector3, r: number) => {
  RAYS ??= sightLines();
  const v = new THREE.Vector3();
  for (const ray of RAYS) {
    v.copy(c).sub(ray.o);
    const t = v.dot(ray.d);
    if (t < -r || t > ray.len) continue;
    if (v.addScaledVector(ray.d, -Math.max(0, t)).length() < r) return true;
  }
  return false;
};

const sphere = new THREE.SphereGeometry(1, 18, 12);
const cyl = (r0: number, r1: number, h: number, n = 10, open = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, open).translate(0, h / 2, 0);

/** cartoon tree: tapered trunk + 3-4 squashed foliage balls; returns false when it would block a camera */
const nearLens = (x: number, z: number, r: number) => { RAYS ??= sightLines(); return RAYS.some((ray) => Math.hypot(ray.o.x - x, ray.o.z - z) < r); };
const tree = (b: Batch, M: Record<string, THREE.Material>, x: number, z: number, h: number, kind: number) => {
  const crown = V(x, h * 0.72, z);
  if (nearLens(x, z, h * 0.45 + 1.5) || blocks(crown, h * 0.4) || blocks(V(x, h * 0.45, z), h * 0.3) || blocks(V(x, h * 0.3, z), 0.6)) return false;
  const tr = 0.16 + 0.04 * h;
  b.add(cyl(tr * 1.25, tr * 0.7, h * 0.62, 9), M.bark, M4(x, 0, z, rnd() * 6));
  const leaf = [M.leafA, M.leafB, M.leafC][kind % 3];
  const n = 3 + (kind % 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(), d = i === 0 ? 0 : 0.32 * h * 0.5;
    const r = h * (i === 0 ? 0.28 : 0.2) * (0.9 + 0.2 * rnd());
    b.add(sphere, leaf, M4(x + Math.cos(a) * d, h * (i === 0 ? 0.78 : 0.62) + rnd() * 0.3, z + Math.sin(a) * d, 0, 0, 0, [r, r * 0.85, r]));
  }
  return true;
};
const pine = (b: Batch, M: Record<string, THREE.Material>, x: number, z: number, h: number) => {
  if (nearLens(x, z, h * 0.35 + 1.5) || blocks(V(x, h * 0.75, z), h * 0.18) || blocks(V(x, h * 0.5, z), h * 0.28) || blocks(V(x, h * 0.3, z), h * 0.32)) return false;
  b.add(cyl(0.2, 0.12, h * 0.3, 8), M.bark, M4(x, 0, z));
  for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry(h * (0.3 - 0.06 * i), h * 0.42, 10).translate(0, h * 0.21, 0), M.pine, M4(x, h * (0.2 + 0.22 * i), z, rnd()));
  return true;
};

export type SetHandles = {
  mirrorMat: THREE.MeshBasicMaterial;            // castle mirror glass (HDR colour per frame)
  bigGlass: THREE.Mesh; bigMat: THREE.MeshBasicMaterial; bigCracked: THREE.Mesh;
  flowerMat: THREE.MeshBasicMaterial; flowerHearts: THREE.MeshBasicMaterial;
  cottageDoor: THREE.Object3D; roomDoor: THREE.Object3D;
  torches: V3[];
};

export function buildSets(R: THREE.Object3D): SetHandles {
  const M: Record<string, THREE.Material> = {};
  const rep = (t: THREE.Texture, rx = 1, ry = 1) => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
  M.grass = lam("grass", () => ({ map: grassHD() }));
  M.dirt = lam("dirt", () => ({ map: dirtTex() }));
  M.bark = lam("bark", () => ({ map: barkTex() }));
  M.leafA = lam("leafA", () => ({ map: leafTex("leafA", "#4f9a3e", ["#5fae48", "#3f8434", "#6cba52"]) }));
  M.leafB = lam("leafB", () => ({ map: leafTex("leafB", "#3f8a44", ["#4f9e50", "#357a3a", "#5aa957"]) }));
  M.leafC = lam("leafC", () => ({ map: leafTex("leafC", "#68a83c", ["#7cba48", "#55922f", "#8cc457"]) }));
  M.pine = lam("pine", () => ({ map: leafTex("pineL", "#2f7350", ["#3a845d", "#286444", "#43906a"]) }));
  M.stone = lam("stone", () => ({ map: stoneHD("castleStone", ["#c9c2cf", "#bdb5c4", "#d3ccd8", "#b2aabb"], "#8a8294") }));
  M.darkStone = lam("darkStone", () => ({ map: stoneHD("chamberStone", ["#6d6283", "#625877", "#776c8d", "#5a506e"], "#3a3249") }));
  M.floor = lam("floor", () => ({ map: stoneHD("floorStone", ["#a99f96", "#9d938a", "#b3a99f", "#958b82"], "#6e655e") }));
  M.planks = lam("planks", () => ({ map: planksHD() }));
  M.beam = lam("beam", () => ({ map: beamHD() }));
  M.plaster = lam("plaster", () => ({ map: plasterTex() }));
  M.carpet = lam("carpet", () => ({ map: carpetTex() }));
  M.gold = twoTone(new THREE.MeshPhongMaterial({ color: "#f7cf55", specular: "#fff0b0", shininess: 50 }), 0.6);
  M.wood = lam("wood", () => ({ color: "#9a6a45" }));
  M.darkWood = lam("darkWood", () => ({ color: "#6b4630" }));
  M.purple = lam("banner", () => ({ color: "#5b2d86", side: THREE.DoubleSide }));
  M.roof = lam("roof", () => ({ map: roofHD("#8a5a3c") }));
  M.slate = lam("slate", () => ({ map: roofHD("#5c5a7a", true) }));
  M.iron = lam("iron", () => ({ color: "#3d414c" }));
  M.rock = lam("rock", () => ({ color: "#8f8a86" }));
  M.mush = lam("mush", () => ({ color: "#d8323e" }));
  M.cream = lam("cream", () => ({ color: "#f4eee0" }));
  M.logIn = lam("logIn", () => ({ color: "#2a1a14", side: THREE.DoubleSide }));
  M.logEnd = lam("logEnd", () => ({ color: "#d9b27c" }));
  const quilts = [0, 1, 2, 3, 4, 5, 6].map((i) => lam("quilt" + i, () => ({ map: quiltTex("quilt" + i, ["#d8323e", "#3f6fb5", "#e8a33c", "#5d9a4a", "#8a4fb0", "#e06e9a", "#3aa0a0"][i], "#f4eee0") })));
  const b = new Batch();

  // ================= castle mirror room (origin) =================
  b.add(quadUp(-6, 6, -6, 6, 4, 4), M.floor);
  b.add(quadUp(-1.2, 1.2, -5.8, 5.8, 1, 4, 0.01), M.carpet);
  b.add(boxGeo(V(-6, 0, -6.4), V(6, 6.5, -6), 2), M.stone);                     // back wall
  b.add(boxGeo(V(-6.4, 0, -6.4), V(-6, 6.5, 6), 2), M.stone);                   // west wall
  for (const [z0, z1] of [[-6.4, -1.1], [1.1, 6]]) b.add(boxGeo(V(6, 0, z0), V(6.4, 6.5, z1), 2), M.stone); // east wall with window gap
  b.add(boxGeo(V(6, 0, -1.1), V(6.4, 1.1, 1.1), 2), M.stone);
  b.add(boxGeo(V(6, 3.3, -1.1), V(6.4, 6.5, 1.1), 2), M.stone);
  b.add(boxGeo(V(5.9, 1.05, -1.2), V(6.5, 1.15, 1.2)), M.wood);                  // sill
  for (const z of [-0.02]) b.add(boxGeo(V(6.15, 1.1, z - 0.04), V(6.25, 3.3, z + 0.04)), M.wood); // mullion
  // mirror: gold oval frame + glass
  const frame = new THREE.TorusGeometry(1, 0.09, 10, 48); frame.scale(0.78, 1.15, 1);
  b.add(frame, M.gold, M4(MIRROR[0], MIRROR[1], MIRROR[2] + 0.04));
  b.add(boxGeo(V(MIRROR[0] - 0.12, MIRROR[1] + 1.15, MIRROR[2] - 0.05), V(MIRROR[0] + 0.12, MIRROR[1] + 1.45, MIRROR[2] + 0.1)), M.gold);
  const mirrorMat = new THREE.MeshBasicMaterial({ map: glassTex("glassA", "#4f7fae", "#cfe9ff"), toneMapped: true, fog: false });
  const mg = new THREE.Mesh(new THREE.CircleGeometry(1, 48).scale(0.76, 1.13, 1), mirrorMat);
  mg.position.set(MIRROR[0], MIRROR[1], MIRROR[2] + 0.03); R.add(mg);
  // banners + pillars
  for (const x of [-4.2, 1.8]) { b.add(quad(V(x - 0.55, 2.0, -5.95), V(x + 0.55, 2.0, -5.95), V(x + 0.55, 5.6, -5.95), V(x - 0.55, 5.6, -5.95)), M.purple); b.add(boxGeo(V(x - 0.62, 5.6, -5.98), V(x + 0.62, 5.72, -5.85)), M.gold); }
  for (const [x, z] of [[-5.3, -5.3], [5.3, -5.3], [-5.3, 3.5], [5.3, 3.5]]) { b.add(cyl(0.45, 0.4, 6.5, 14), M.stone, M4(x, 0, z)); b.add(boxGeo(V(x - 0.55, 0, z - 0.55), V(x + 0.55, 0.4, z + 0.55)), M.stone); }
  // a vanity table under the mirror and a stool
  b.add(boxGeo(V(-3.0, 0, -5.9), V(-2.2, 0.85, -5.3)), M.darkWood);
  b.add(cyl(0.22, 0.22, 0.5, 12), M.purple, M4(0.9, 0, -4.6));
  // outside the window: a strip of hills
  b.add(quadUp(6.4, 60, -40, 40, 10, 10, -2), M.grass);

  // ================= castle wall at the forest edge =================
  b.add(boxGeo(V(70, 0, GATE[2]), V(96.8, 8, GATE[2] + 3), 3), M.stone);
  b.add(boxGeo(V(103.2, 0, GATE[2]), V(130, 8, GATE[2] + 3), 3), M.stone);
  b.add(boxGeo(V(96.8, 5.2, GATE[2]), V(103.2, 8, GATE[2] + 3), 3), M.stone);
  b.add(boxGeo(V(96.8, 0, GATE[2] + 1.4), V(103.2, 5.2, GATE[2] + 3)), lam("gateDark", () => ({ color: "#3a2a24" })));
  for (let x = 70.5; x < 130; x += 1.6) if (x < 96.5 || x > 103.5 || true) b.add(boxGeo(V(x, 8, GATE[2]), V(x + 0.8, 8.8, GATE[2] + 0.5)), M.stone);
  for (const x of [94.8, 105.2, 78, 122]) { b.add(cyl(2.0, 1.9, 12, 16), M.stone, M4(x, 0, GATE[2] + 1)); b.add(new THREE.ConeGeometry(2.5, 4.2, 16).translate(0, 2.1, 0), M.slate, M4(x, 12, GATE[2] + 1)); }

  // ================= forest =================
  b.add(quadUp(60, 140, -110, GATE[2] + 3, 16, 34), M.grass);
  // winding dirt path along z, a little wider in the clearing
  const PW = 1.5;
  b.add(quadUp(PATH_X - PW, PATH_X + PW, -66, GATE[2], 1, 40, 0.012), M.dirt);
  const clr = new THREE.CircleGeometry(9.5, 36); clr.rotateX(-Math.PI / 2);
  b.add(clr, M.dirt, M4(COTTAGE[0], 0.011, COTTAGE[2] + 4));
  let nt = 0;
  for (let z = GATE[2] - 4; z > -108; z -= 2.6) for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = PATH_X + side * (3.2 + k * 4.2 + rnd() * 2.6), zz = z + (rnd() - 0.5) * 2.2;
    if (Math.hypot(x - COTTAGE[0], zz - COTTAGE[2] - 2) < 11) continue;
    if (Math.abs(zz - LOG[2]) < 2.6 && x > PATH_X && x < LOG[0] + LOG_L) continue;
    const h = 5 + rnd() * 4;
    if (rnd() < 0.3 ? pine(b, M, x, zz, h + 2) : tree(b, M, x, zz, h, nt)) nt++;
  }
  // bushes + mushrooms + rocks along the path
  for (let z = GATE[2] - 6; z > -66; z -= 3.1) for (const side of [-1, 1]) {
    const x = PATH_X + side * (2.0 + rnd() * 0.8), zz = z + rnd() * 2;
    if (Math.abs(zz - LOG[2]) < 2 && side > 0) continue;
    const r = 0.45 + rnd() * 0.35;
    if (!blocks(V(x, r, zz), r)) b.add(sphere, M.leafB, M4(x, r * 0.6, zz, 0, 0, 0, [r * 1.3, r, r * 1.1]));
    if (rnd() < 0.35) { const mx = x + side * 0.5, mz = zz + 0.6; b.add(cyl(0.05, 0.05, 0.16, 6), M.cream, M4(mx, 0, mz)); b.add(new THREE.SphereGeometry(0.13, 10, 6, 0, 6.3, 0, 1.6), M.mush, M4(mx, 0.14, mz)); }
  }
  // the hollow log, lying across the path's east edge, opening toward the path
  const logOut = new THREE.CylinderGeometry(LOG_R, LOG_R, LOG_L, 18, 1, true); logOut.rotateZ(Math.PI / 2);
  b.add(logOut, M.bark, M4(LOG[0], LOG_R - 0.08, LOG[2]));
  const logIn = new THREE.CylinderGeometry(LOG_R - 0.1, LOG_R - 0.1, LOG_L - 0.02, 18, 1, true); logIn.rotateZ(Math.PI / 2);
  b.add(logIn, M.logIn, M4(LOG[0], LOG_R - 0.08, LOG[2]));
  const ring = new THREE.RingGeometry(LOG_R - 0.1, LOG_R, 24); ring.rotateY(-Math.PI / 2);
  b.add(ring, M.logEnd, M4(LOG[0] - LOG_L / 2, LOG_R - 0.08, LOG[2]));
  const cap = new THREE.CircleGeometry(LOG_R, 24); cap.rotateY(Math.PI / 2);
  b.add(cap, M.logIn, M4(LOG[0] + LOG_L / 2 - 0.05, LOG_R - 0.08, LOG[2]));
  // the glowing flowers: stems batched, heads instanced (one material switches glow -> black)
  const flowerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1) });
  const flowerHearts = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1) });
  const heads: THREE.Matrix4[] = [], hearts: THREE.Matrix4[] = [];
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, z = 10 - (i / 70) * 17 + rnd() * 0.4, x = PATH_X + side * (1.35 + rnd() * 1.1), h = 0.4 + rnd() * 0.35;
    b.add(cyl(0.022, 0.018, h, 5), lam("stem", () => ({ color: "#3f8a3a" })), M4(x, 0, z));
    b.add(sphere, lam("stem", () => ({ color: "#3f8a3a" })), M4(x + 0.06, h * 0.45, z, rnd() * 3, 0, 0.6, [0.09, 0.02, 0.04]));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; heads.push(M4(x + Math.cos(a) * 0.1, h + 0.01, z + Math.sin(a) * 0.1, -a, 0, 0, [0.11, 0.035, 0.07])); }
    hearts.push(M4(x, h + 0.035, z, 0, 0, 0, 0.055));
  }
  const pet = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), flowerMat, heads.length); heads.forEach((m, i) => pet.setMatrixAt(i, m));
  const hrt = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), flowerHearts, hearts.length); hearts.forEach((m, i) => hrt.setMatrixAt(i, m));
  for (const im of [pet, hrt]) { im.frustumCulled = false; R.add(im); }

  // ================= crooked cottage =================
  const [cx, , cz] = COTTAGE, crook = 0.05;
  const cot = new THREE.Group(); cot.position.set(cx, 0, cz); cot.rotation.set(0, 0.08, crook); R.add(cot);
  const cb = new Batch();
  const wallM = (key: string, w: number, h: number, door = false) => lam("cot" + key, () => ({ map: facadeHD("cot" + key, w, h, { wall: "#eadbbd", shutter: "#3f7a5a", timber: true, door }) }));
  cb.add(quad(V(-3, 0, 3.4), V(3, 0, 3.4), V(3, 3.2, 3.4), V(-3, 3.2, 3.4)), wallM("F", 6, 3.2));
  cb.add(quad(V(3, 0, -3.4), V(-3, 0, -3.4), V(-3, 3.2, -3.4), V(3, 3.2, -3.4)), wallM("B", 6, 3.2));
  cb.add(quad(V(-3, 0, -3.4), V(-3, 0, 3.4), V(-3, 3.2, 3.4), V(-3, 3.2, -3.4)), wallM("L", 6.8, 3.2));
  cb.add(quad(V(3, 0, 3.4), V(3, 0, -3.4), V(3, 3.2, -3.4), V(3, 3.2, 3.4)), wallM("R", 6.8, 3.2));
  // gables
  { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-3, 3.2, 3.4, 3, 3.2, 3.4, 0.2, 5.6, 3.4], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 0.6], 2)); cb.add(g, M.plaster); }
  { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([3, 3.2, -3.4, -3, 3.2, -3.4, 0.2, 5.6, -3.4], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 0.6], 2)); cb.add(g, M.plaster); }
  // roof: two slabs from the ridge, overhanging, a little saggy (crooked)
  for (const s of [-1, 1]) {
    const ex = s * 3.6, ey = 2.85;
    cb.add(quad(V(0.2, 5.75, s > 0 ? -4.0 : 4.0), V(0.2, 5.75, s > 0 ? 4.0 : -4.0), V(ex, ey, s > 0 ? 4.0 : -4.0), V(ex, ey, s > 0 ? -4.0 : 4.0), 3, 2), M.roof);
  }
  { const g = new THREE.BoxGeometry(0.18, 0.18, 8.1); cb.add(g, M.beam, M4(0.2, 5.75, 0)); }
  cb.add(boxGeo(V(1.2, 3.8, -1.8), V(2.0, 6.6, -1.0), 1), M.stone);                     // chimney
  cb.add(boxGeo(V(1.1, 6.6, -1.9), V(2.1, 6.85, -0.9)), M.stone);
  cb.add(boxGeo(V(-0.2, 0, 3.4), V(1.4, 0.18, 4.0)), M.stone);                          // door step
  cb.build(cot);
  // door (hinged on its left edge), in the front wall
  const cottageDoor = new THREE.Group();
  const dm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.08).translate(0.5, 1.0, 0), lam("door", () => ({ map: planksHD() })));
  dm.castShadow = dm.receiveShadow = true; cottageDoor.add(dm);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M.iron); knob.position.set(0.85, 1.0, 0.06); cottageDoor.add(knob);
  cottageDoor.position.set(0.05, 0.02, 3.42); cot.add(cottageDoor);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), lam("doorway", () => ({ color: "#3b2a26" }))); dark.position.set(0.55, 1.02, 3.405); cot.add(dark);
  // flower boxes + a fence around the clearing
  for (let a = 0.6; a < 5.7; a += 0.18) { const x = cx + Math.cos(a + 1.57) * 9.2, z = cz + 4 + Math.sin(a + 1.57) * 9.2; if (Math.abs(x - PATH_X) < 1.8 && z > cz) continue; if (!blocks(V(x, 0.5, z), 0.4)) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.9, z + 0.05)), M.wood); }

  // ================= cottage interior (x 200) =================
  const [rx, , rz] = ROOM;
  b.add(quadUp(rx - 3.5, rx + 3.5, rz - 3, rz + 3.2, 3, 3), M.planks);
  b.add(boxGeo(V(rx - 3.5, 0, rz - 3.3), V(rx + 3.5, 3.6, rz - 3)), M.plaster);         // back wall
  b.add(boxGeo(V(rx + 3.5, 0, rz - 3.3), V(rx + 3.8, 3.6, rz + 3.2)), M.plaster);       // east wall
  b.add(boxGeo(V(rx - 3.8, 0, rz - 3.3), V(rx - 3.5, 3.6, rz - 0.15)), M.plaster);      // west wall, door gap z -0.15..0.95
  b.add(boxGeo(V(rx - 3.8, 0, rz + 0.95), V(rx - 3.5, 3.6, rz + 3.2)), M.plaster);
  b.add(boxGeo(V(rx - 3.8, 2.1, rz - 0.15), V(rx - 3.5, 3.6, rz + 0.95)), M.plaster);
  for (const x of [-3.4, -1.2, 1.0, 3.2]) b.add(boxGeo(V(rx + x - 0.1, 0, rz - 2.98), V(rx + x + 0.1, 3.6, rz - 2.88)), M.beam);
  b.add(boxGeo(V(rx - 3.5, 3.3, rz - 2.98), V(rx + 3.5, 3.5, rz - 2.88)), M.beam);
  // window in the back wall (bright painted outside)
  b.add(quad(V(rx + 1.6, 1.5, rz - 2.97), V(rx + 2.6, 1.5, rz - 2.97), V(rx + 2.6, 2.5, rz - 2.97), V(rx + 1.6, 2.5, rz - 2.97)), lam("winOut", () => ({ color: "#bfe3ff", emissive: new THREE.Color("#9fd0ff"), emissiveIntensity: 0.8 })));
  // table + 7 tiny chairs
  const T: V3 = [rx - 0.2, 0, rz + 1.0];
  b.add(boxGeo(V(T[0] - 1.1, 0.55, T[2] - 0.45), V(T[0] + 1.1, 0.62, T[2] + 0.45)), M.wood);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(boxGeo(V(T[0] + sx * 1.0 - 0.04, 0, T[2] + sz * 0.36 - 0.04), V(T[0] + sx * 1.0 + 0.04, 0.55, T[2] + sz * 0.36 + 0.04)), M.darkWood);
  const chairCols = ["#d8323e", "#3f6fb5", "#e8a33c", "#5d9a4a", "#8a4fb0", "#e06e9a", "#3aa0a0"];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3, x = T[0] + Math.cos(a) * 1.45, z = T[2] + Math.sin(a) * 0.85, yaw = Math.atan2(T[0] - x, T[2] - z);
    const cm = lam("chair" + i, () => ({ color: chairCols[i] }));
    b.add(boxGeo(V(-0.17, 0.26, -0.17), V(0.17, 0.31, 0.17)), cm, M4(x, 0, z, yaw));
    for (const [lx, lz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) b.add(boxGeo(V(lx - 0.025, 0, lz - 0.025), V(lx + 0.025, 0.26, lz + 0.025)), M.darkWood, M4(x, 0, z, yaw));
    b.add(boxGeo(V(-0.17, 0.31, -0.19), V(0.17, 0.62, -0.15)), cm, M4(x, 0, z, yaw));
  }
  // 7 tiny beds along the back wall
  for (let i = 0; i < 7; i++) {
    const x = rx - 3.0 + i * 0.95, z0 = rz - 2.9;
    b.add(boxGeo(V(x - 0.36, 0, z0), V(x + 0.36, 0.3, z0 + 1.2)), M.wood);
    b.add(boxGeo(V(x - 0.38, 0, z0 - 0.02), V(x + 0.38, 0.62, z0 + 0.06)), M.darkWood);
    b.add(boxGeo(V(x - 0.33, 0.3, z0 + 0.35), V(x + 0.33, 0.4, z0 + 1.22)), quilts[i]);
    b.add(boxGeo(V(x - 0.25, 0.3, z0 + 0.08), V(x + 0.25, 0.42, z0 + 0.32)), M.cream);
  }
  b.add(boxGeo(V(rx + 2.6, 0, rz + 0.3), V(rx + 3.45, 1.1, rz + 1.6)), M.stone);         // little hearth
  const roomDoor = new THREE.Group();
  const rd = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.05, 1.1).translate(0, 1.02, 0), lam("door", () => ({ map: planksHD() })));
  rd.castShadow = rd.receiveShadow = true; roomDoor.add(rd);
  const rk = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M.iron); rk.position.set(0.07, 1.0, 0.38); roomDoor.add(rk);
  roomDoor.position.set(rx - 3.58, 0, rz + 0.4); R.add(roomDoor);

  // ================= chamber under the forest (z 200) =================
  const [kx, , kz] = CHAMBER;
  b.add(quadUp(kx - 10, kx + 10, kz - 10, kz + 10, 5, 5), M.floor);
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + Math.PI / 8, a1 = a0 + Math.PI / 4, r = 9.2;
    const p0 = V(kx + Math.cos(a0) * r, 0, kz + Math.sin(a0) * r), p1 = V(kx + Math.cos(a1) * r, 0, kz + Math.sin(a1) * r);
    const w = p0.distanceTo(p1);
    b.add(quad(V(p0.x, 0, p0.z), V(p1.x, 0, p1.z), V(p1.x, 8, p1.z), V(p0.x, 8, p0.z), w / 2, 4), M.darkStone);
    const pc = V(kx + Math.cos(a0) * (r - 0.4), 0, kz + Math.sin(a0) * (r - 0.4));
    b.add(cyl(0.55, 0.45, 8, 12), M.darkStone, M4(pc.x, 0, pc.z));
  }
  // the giant mirror: gold frame (with a crest), dark backing
  const big = new THREE.TorusGeometry(1, 0.16, 12, 64); big.scale(1.45, 2.15, 1);
  b.add(big, M.gold, M4(BIG_MIRROR[0], BIG_MIRROR[1], BIG_MIRROR[2]));
  b.add(new THREE.ConeGeometry(0.5, 0.9, 4).translate(0, 0.45, 0), M.gold, M4(BIG_MIRROR[0], BIG_MIRROR[1] + 2.2, BIG_MIRROR[2], Math.PI / 4));
  b.add(boxGeo(V(BIG_MIRROR[0] - 1.9, 0, BIG_MIRROR[2] - 0.6), V(BIG_MIRROR[0] + 1.9, 1.2, BIG_MIRROR[2] + 0.3)), M.darkStone);
  b.add(boxGeo(V(BIG_MIRROR[0] - 1.8, 1.2, BIG_MIRROR[2] - 0.45), V(BIG_MIRROR[0] + 1.8, 6.2, BIG_MIRROR[2] - 0.15)), M.darkStone);
  const bigMat = new THREE.MeshBasicMaterial({ map: glassTex("glassB", "#5b2d86", "#e6c8ff"), fog: false });
  const bigGlass = new THREE.Mesh(new THREE.CircleGeometry(1, 64).scale(1.42, 2.12, 1), bigMat);
  bigGlass.position.set(BIG_MIRROR[0], BIG_MIRROR[1], BIG_MIRROR[2] + 0.02); R.add(bigGlass);
  const bigCracked = new THREE.Mesh(new THREE.CircleGeometry(1, 64).scale(1.42, 2.12, 1), lam("cracked", () => ({ map: crackTex() })));
  bigCracked.position.copy(bigGlass.position); bigCracked.visible = false; R.add(bigCracked);
  // steps up to the mirror, rubble + the rock pile by ROCK_SPOT
  b.add(boxGeo(V(BIG_MIRROR[0] - 3, 0, BIG_MIRROR[2] + 0.3), V(BIG_MIRROR[0] + 3, 0.25, BIG_MIRROR[2] + 1.6), 2), M.floor);
  for (let i = 0; i < 7; i++) { const r = 0.12 + rnd() * 0.15; b.add(new THREE.DodecahedronGeometry(r), M.rock, M4(ROCK_SPOT[0] + 0.3 + rnd() * 0.8, r * 0.6, ROCK_SPOT[2] - 0.4 - rnd() * 0.8, rnd() * 3)); }
  const torches: V3[] = [];
  for (const a of [-2.2, -1.2, -0.2, 0.9, 1.9]) {
    const r = 8.6, x = kx + Math.cos(a - Math.PI / 2) * r, z = kz + Math.sin(a - Math.PI / 2) * r;
    b.add(boxGeo(V(x - 0.08, 2.4, z - 0.08), V(x + 0.08, 3.0, z + 0.08)), M.iron);
    b.add(cyl(0.14, 0.2, 0.25, 8), M.iron, M4(x, 3.0, z));
    torches.push([x, 3.25, z]);
  }
  b.build(R);
  // underground glow: nothing; the chamber ceiling is open, its sky is the dark preset's
  return { mirrorMat, bigGlass, bigMat, bigCracked, flowerMat, flowerHearts, cottageDoor, roomDoor, torches };
}

export { NOINK };
