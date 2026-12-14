// The whole place as one three.js scene: sky, harbour, the waterfront street with brick blocks, the elevated railway
// and its train car, the molasses tank (riveted plates that burst apart), the house the wave crushes and the
// molasses itself (a height field rebuilt every frame from story.ts flood()). update(id, f, camera) poses everything
// for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, setSight, Ray, quad } from "./build";
import { rep, ctex, rng, stoneHD, cobbleHD, waterNear, waterFar, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, ShotDef, V3, camAt, TK, TR, TH, QUAY, EL_X, EL_Y, TRAIN_Z, CRUSH, BURST, front, crestH, flood, lip, streetFront,
  smooth, clamp01, BOSS,
} from "./story";

export type Kit = Record<string, THREE.Object3D>;
export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- painted textures ----------------
/** one riveted steel plate of the tank (3.14 m x 2.5 m), with brown leak streaks (the real tank leaked so much that
 *  the company painted it brown) */
const plateTex = (k: number) => ctex("plate" + k, 512, 408, (g, r) => {
  const base = ["#80685a", "#786254", "#886e5f"][k % 3];
  g.fillStyle = base; g.fillRect(0, 0, 512, 408);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,45,40" : "150,135,120"},0.06)`; g.fillRect(r() * 512, r() * 408, 40 + r() * 120, 6 + r() * 20); }
  // leak streaks from the seams
  for (let i = 0; i < 3 + k; i++) {
    const x = 30 + r() * 450, l = 80 + r() * 300, wdt = 6 + r() * 10;
    const gr = g.createLinearGradient(0, 0, 0, l);
    gr.addColorStop(0, "rgba(90,40,14,0.85)"); gr.addColorStop(1, "rgba(90,40,14,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - wdt / 2, 0); g.lineTo(x + wdt / 2, 0); g.lineTo(x + wdt * 0.2, l); g.lineTo(x - wdt * 0.2, l); g.closePath(); g.fill();
    g.fillStyle = "rgba(90,40,14,0.9)"; g.beginPath(); g.ellipse(x, l * 0.55, wdt * 0.35, wdt * 0.6, 0, 0, 7); g.fill();
  }
  // seams + rivets
  g.fillStyle = "rgba(35,25,30,0.85)"; g.fillRect(0, 0, 512, 7); g.fillRect(0, 401, 512, 7); g.fillRect(0, 0, 6, 408); g.fillRect(506, 0, 6, 408);
  for (let x = 14; x < 512; x += 22) for (const y of [16, 392]) { g.fillStyle = "#3a302c"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = "#a39488"; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.2, 0, 7); g.fill(); }
  for (let y = 30; y < 390; y += 22) for (const x of [16, 496]) { g.fillStyle = "#3a302c"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
});
/** Boston Elevated car side: orange body, cream window band, dark windows, 14 m x 2.8 m */
const carTex = () => ctex("carSide", 1400, 280, (g) => {
  g.fillStyle = "#c8622d"; g.fillRect(0, 0, 1400, 280);
  g.fillStyle = "#efe0b8"; g.fillRect(0, 60, 1400, 110);
  for (let i = 0; i < 12; i++) {
    const x = 70 + i * 108;
    g.fillStyle = "#2c3a4a"; g.fillRect(x, 72, 78, 86);
    g.fillStyle = "rgba(200,225,255,0.35)"; g.fillRect(x + 6, 76, 18, 78);
    g.strokeStyle = "rgba(30,20,20,0.9)"; g.lineWidth = 5; g.strokeRect(x, 72, 78, 86);
  }
  g.fillStyle = "rgba(30,20,20,0.85)"; g.fillRect(0, 0, 1400, 6); g.fillRect(0, 274, 1400, 6); g.fillRect(0, 196, 1400, 5);
  g.fillStyle = "#7a3418"; g.fillRect(0, 230, 1400, 44);
});
const carEnd = () => ctex("carEnd", 280, 280, (g) => {
  g.fillStyle = "#c8622d"; g.fillRect(0, 0, 280, 280);
  g.fillStyle = "#efe0b8"; g.fillRect(0, 60, 280, 110);
  g.fillStyle = "#2c3a4a"; g.fillRect(30, 72, 60, 86); g.fillRect(190, 72, 60, 86);
  g.fillStyle = "#5a3020"; g.fillRect(105, 60, 70, 214);
  g.strokeStyle = "rgba(30,20,20,0.9)"; g.lineWidth = 5; g.strokeRect(105, 60, 70, 214); g.strokeRect(30, 72, 60, 86); g.strokeRect(190, 72, 60, 86);
});
const smokeTex = () => ctex("smoke", 256, 256, (g) => {
  for (const [x, y, r, c] of [[90, 150, 60, "#8f8d96"], [150, 120, 70, "#a3a1aa"], [170, 165, 55, "#8f8d96"], [120, 100, 50, "#b4b2ba"]] as const) {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.85, 0, 0, 7); g.fill();
  }
});
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** every lens position of the film looking at its subject (houses in the way are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
/** horizontal quad at height y covering x0..x1, z0..z1, uv in metres / tile */
function quadUp(x0: number, x1: number, z0: number, z1: number, tile: number, y = 0) {
  const g = new THREE.BufferGeometry(), u = (x1 - x0) / tile, v = (z1 - z0) / tile;
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}

// ---------------- tank plates ----------------
const NA = 24, NV = 6, PH = TH / NV, DA = (2 * Math.PI) / NA;
const plateGeo = (() => {
  const g = new THREE.CylinderGeometry(TR, TR, PH, 6, 1, true, -DA / 2, DA);
  g.translate(0, 0, -TR); // plate centred on the origin, outward +z
  return g;
})();
const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const A_STREET = Math.atan2(19, 8); // outward angle (x = sin a, z = cos a) from the tank toward the street
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type Plate = { a: number; j: number; fly: boolean; vo: number; vu: number; axis: THREE.Vector3; w: number; tex: number; idx: number };

// ---------------- the world ----------------
export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private plates: Plate[] = [];
  private plateMeshes: THREE.InstancedMesh[] = [];
  private roof: THREE.Group;
  private crush = new THREE.Group();
  private train = new THREE.Group();
  private goo: THREE.Mesh; private gooGeo: THREE.BufferGeometry;
  private gd: number[] = []; private gn = 0;
  private smoke: { m: THREE.Mesh; mat: THREE.MeshLambertMaterial; top: V3; k: number }[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light (as the bridge short) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground ----
    const b = new Batch();
    const cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const pave = lam("paveHD", () => ({ map: stoneHD("paveHD", ["#cfc3b0", "#c6b9a5", "#d6cab8", "#bfb29d"], "#9c8f7c") }));
    const yard = lam("yardHD", () => ({ map: stoneHD("yardHD", ["#a89a86", "#9f907b", "#b0a38f", "#998a75"], "#7d705f") }));
    const quayM = lam("quayHD", () => ({ map: stoneHD("quayHD", ["#b9ad9a", "#b0a38f", "#c1b5a3", "#a89b87"], "#857967") }));
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3c4a46", specular: "#7a7a7a", shininess: 40 }), 0.15);
    // streets (cobbles) on a grid of blocks, pavement everywhere else on land, the tank yard, quay and harbour
    b.add(quadUp(QUAY, 160, -90, 260, 4, -0.02), pave);
    b.add(quadUp(-8, 8, -90, 260, 4, 0.0), cobble);
    for (const sx of [34, 66, -32]) b.add(quadUp(sx - 4, sx + 4, -90, 260, 4, 0.005), cobble);
    b.add(quadUp(QUAY, 160, -24, -16, 4, 0.006), cobble);
    b.add(quadUp(-34, -8, -20, 12, 4, 0.004), yard);
    b.add(boxGeo(V(QUAY - 0.8, -3, -90), V(QUAY, 0.0, 260), 2), quayM); // quay wall
    b.add(boxGeo(V(QUAY - 0.8, 0, -90), V(QUAY + 0.3, 0.35, 260), 2), quayM);
    // far shore of the harbour (low land, far roofs), only as a skyline in the fog
    b.add(boxGeo(V(-330, -2, -300), V(-260, 3, 400), 20), lam("farshore", () => ({ color: "#8d9a7a" })));
    for (let k = 0; k < 14; k++) b.add(boxGeo(V(-300 + (k % 3) * 9, 2, -250 + k * 45), V(-288 + (k % 3) * 9, 8 + (k % 4) * 3, -232 + k * 45)), lam("farbox" + (k % 3), () => ({ color: ["#b98a6a", "#a8a090", "#c4b08a"][k % 3] })));
    // tank base (concrete plinth)
    const plinth = new THREE.CylinderGeometry(TR + 0.7, TR + 0.9, 0.5, 48, 1); plinth.translate(TK[0], 0.25, TK[2]);
    b.add(plinth, lam("concrete", () => ({ color: "#c9c0b0" })));
    // elevated railway along the street: columns every 9 m, girders, deck, rails, knee braces
    for (let z = -79.5; z <= 252; z += 9) {
      for (const x of EL_X) {
        b.add(boxGeo(V(x - 0.22, 0, z - 0.22), V(x + 0.22, EL_Y - 0.9, z + 0.22)), iron);
        b.add(boxGeo(V(x - 0.4, 0, z - 0.4), V(x + 0.4, 0.4, z + 0.4)), lam("concrete", () => ({ color: "#c9c0b0" })));
      }
      b.add(boxGeo(V(EL_X[0] - 0.3, EL_Y - 1.2, z - 0.25), V(EL_X[1] + 0.3, EL_Y - 0.9, z + 0.25)), iron); // cross beam
    }
    for (const x of EL_X) b.add(boxGeo(V(x - 0.28, EL_Y - 0.9, -88), V(x + 0.28, EL_Y, 256)), iron); // girders
    b.add(boxGeo(V(EL_X[0] - 0.5, EL_Y, -88), V(EL_X[1] + 0.5, EL_Y + 0.18, 256)), lam("eldeck", () => ({ color: "#6a5a4c" })));
    for (const x of [-5.85, -4.55]) b.add(boxGeo(V(x - 0.05, EL_Y + 0.18, -88), V(x + 0.05, EL_Y + 0.3, 256)), iron);

    // ---- buildings ----
    setSight(sightLines());
    const r = rng(7);
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
    const row = (xc: number, yaw: number, z0: number, z1: number, d = 10) => {
      let z = z0;
      while (z < z1) {
        const w = pick([8, 9, 10, 11]), h = pick([9, 10.5, 12, 13.5]);
        house(b, xc, z + w / 2, yaw, w, d, h, Math.floor(r() * 8));
        z += w + (r() < 0.12 ? 3 : 0.2);
      }
    };
    row(13, -Math.PI / 2, -86, 250); row(24, Math.PI / 2, -86, 250);
    row(45, -Math.PI / 2, -86, 250); row(56, Math.PI / 2, -86, 250);
    row(77, -Math.PI / 2, -60, 230); row(-13, Math.PI / 2, 23, 250); row(-24, -Math.PI / 2, 23, 250);
    // warehouses behind the tank yard, on the quay
    house(b, -20, -38, 0, 26, 14, 9, 2); house(b, -20, -60, 0, 26, 14, 10, 0);
    b.build(R);
    // the house the wave crushes: its own group, pivoting on its far bottom edge
    setSight([]);
    const cb = new Batch();
    house(cb, 0, -4.5, Math.PI / 2, 9, 10, 11, 4, 0);
    const inner = new THREE.Group(); cb.build(inner); inner.position.set(0, 0, 0);
    this.crush.add(inner); this.crush.position.set(CRUSH[0], 0, CRUSH[2] + 4.5);
    R.add(this.crush);

    // ---- harbour water (river shader of the bridge short) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "harbour1";
    const wm = new THREE.Mesh(quadUp(-900, QUAY - 0.8, -600, 700, 1, -1.4), waterM);
    wm.receiveShadow = true;
    R.add(wm);

    // ---- the tank: riveted plates (3 paint variants), roof ----
    const plateMats = [0, 1, 2].map((k) => lam("plate" + k, () => ({ map: plateTex(k), side: THREE.DoubleSide })));
    const counts = [0, 0, 0];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) {
      const a = i * DA, da = Math.abs(wrap(a - A_STREET)), tex = (i * 7 + j * 3) % 3;
      const fly = da < 1.75 || (j >= 3 && da < 2.4);
      this.plates.push({ a, j, fly, vo: (5 + 8 * hsh(i, j)) * (0.55 + 0.45 * Math.cos(da)), vu: 2 + 5 * hsh(i, j + 9) * (0.4 + j / NV),
        axis: V(hsh(i, 3) - 0.5, hsh(i, 4) - 0.5, hsh(i, 5) - 0.5).normalize(), w: 4 + 8 * hsh(i, j + 2), tex, idx: counts[tex]++ });
    }
    this.plateMeshes = plateMats.map((m, k) => {
      const im = new THREE.InstancedMesh(plateGeo, m, counts[k]); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; R.add(im); return im;
    });
    this.roof = new THREE.Group();
    const roofM = lam("tankRoof", () => ({ color: "#6f6259" }));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(TR + 0.35, 2.6, 48, 1), roofM); cone.position.y = 1.3;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(TR + 0.4, TR + 0.4, 0.35, 48, 1), roofM); rim.position.y = 0.1;
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.6, 16), lam("hatch", () => ({ color: "#5a4f48" }))); hatch.position.y = 2.7;
    for (const m of [cone, rim, hatch]) { m.castShadow = true; m.receiveShadow = true; this.roof.add(m); }
    R.add(this.roof);
    // a little smoke from a harbour tug's stack and a factory chimney (life in the distance)
    const smokeT = smokeTex();
    for (const [top, n] of [[[-60, 30, -120], 7], [[95, 34, 140], 6]] as const)
      for (let k = 0; k < n; k++) {
        const mat = new THREE.MeshLambertMaterial({ map: smokeT, transparent: true, depthWrite: false });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.layers.set(NOINK);
        this.smoke.push({ m, mat, top: top as unknown as V3, k: k / n }); R.add(m);
      }
    const ch = new Batch();
    ch.add(boxGeo(V(93, 0, 138), V(97, 30, 142), 2), lam("chimBrick", () => ({ color: "#a5523a" })));
    ch.build(R);

    // ---- train car on the el ----
    const sideM = lam("carSide", () => ({ map: carTex() })), endM = lam("carEnd", () => ({ map: carEnd() }));
    const cb2 = new Batch(), W2 = 2.6, H2 = 2.8, L2 = 14;
    // local frame: pivot on the car's bottom right edge (+x side), so the car tips over toward +x
    const x0 = -W2, x1 = 0, y0 = 0.55, y1 = y0 + H2;
    cb2.add(quad(V(x1, y0, L2 / 2), V(x1, y0, -L2 / 2), V(x1, y1, -L2 / 2), V(x1, y1, L2 / 2)), sideM);
    cb2.add(quad(V(x0, y0, -L2 / 2), V(x0, y0, L2 / 2), V(x0, y1, L2 / 2), V(x0, y1, -L2 / 2)), sideM);
    cb2.add(quad(V(x0, y0, L2 / 2), V(x1, y0, L2 / 2), V(x1, y1, L2 / 2), V(x0, y1, L2 / 2)), endM);
    cb2.add(quad(V(x1, y0, -L2 / 2), V(x0, y0, -L2 / 2), V(x0, y1, -L2 / 2), V(x1, y1, -L2 / 2)), endM);
    cb2.add(boxGeo(V(x0 - 0.12, y1, -L2 / 2 - 0.12), V(x1 + 0.12, y1 + 0.22, L2 / 2 + 0.12), 0, true), lam("carRoof", () => ({ color: "#4a4440" })));
    cb2.add(boxGeo(V(x0 + 0.5, y1 + 0.22, -L2 / 2 + 1), V(x1 - 0.5, y1 + 0.6, L2 / 2 - 1), 0, true), lam("carRoof", () => ({ color: "#4a4440" })));
    cb2.add(boxGeo(V(x0, y0 - 0.1, -L2 / 2), V(x1, y0, L2 / 2), 0, true), lam("carFloor", () => ({ color: "#3a2a22" })));
    for (const zz of [-4.6, 4.6]) cb2.add(boxGeo(V(x0 + 0.3, 0, zz - 1.1), V(x1 - 0.3, y0 - 0.1, zz + 1.1), 0, true), iron);
    const carIn = new THREE.Group(); cb2.build(carIn);
    this.train.add(carIn); R.add(this.train);

    // ---- molasses: polar grid around the tank whose rings ride the wave front (smooth crest at any distance) ----
    const ds: number[] = [-0.6];
    for (let d = 0; d < 3.0; d += 0.15) ds.push(d);
    for (let d = 3.0; d < 10; d += 0.5) ds.push(d);
    for (let d = 10; d < 40; d += 1.5) ds.push(d);
    for (let d = 40; d < 240; d += 4) ds.push(d);
    this.gd = ds;
    const NS = 600, nr = ds.length;
    this.gn = NS;
    this.gooGeo = new THREE.BufferGeometry();
    this.gooGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NS + 1) * nr * 3), 3));
    this.gooGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((NS + 1) * nr * 3), 3));
    this.gooGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array((NS + 1) * nr * 3), 3));
    const idx: number[] = [];
    for (let j = 0; j < nr - 1; j++) for (let i = 0; i < NS; i++) {
      const a = j * (NS + 1) + i, b2 = a + 1, c = a + NS + 1, d = c + 1;
      idx.push(a, b2, c, b2, d, c);
    }
    this.gooGeo.setIndex(idx);
    const gooM = twoTone(new THREE.MeshPhongMaterial({ color: "#ffffff", vertexColors: true, specular: "#7a5a40", shininess: 60, side: THREE.DoubleSide }), 0.04);
    this.goo = new THREE.Mesh(this.gooGeo, gooM);
    this.goo.castShadow = true; this.goo.receiveShadow = true; this.goo.frustumCulled = false;
    R.add(this.goo);
  }

  /** camera-relative sun, frozen per shot */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 3: { az: 125, el: 40 }, 11: { az: 130, el: 38 }, 9: { az: -60, el: 22 }, 10: { az: 130, el: 28 }, 12: { az: -35, el: 22 } };
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 9, 14, 110);
    if (s.light === "golden") Rr = Math.max(Rr, 34);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    for (const sm of this.smoke) {
      const u = (t * 0.11 + sm.k) % 1, sz = 3 + u * 9;
      sm.m.position.set(sm.top[0] - u * 18, sm.top[1] + u * 13 + u * u * 4, sm.top[2] + u * 3);
      sm.m.scale.set(sz, sz, 1); sm.m.quaternion.copy(cam.quaternion);
      sm.mat.opacity = 0.85 * (1 - u) ** 1.2;
    }
    // ---- tank, crushed house, train, molasses ----
    const stress = id === 11 ? 1 : id === 3 ? smooth((t - 9.4) / 2) : id === 4 ? 1 : 0;
    this.poseTank(tau, t, stress);
    const crushU = this.poseCrush(tau);
    const train = this.poseTrain(tau, t);
    this.poseGoo(tau, t);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const world = { flood: (x: number, z: number) => flood(x, z, tau, t), front: front(tau), tau, tk: TK, streetZ: streetFront(tau), H: crestH(front(tau)) };
    const wallPts: V3[] = [[-8.9, 5.4, 3.6], [-10.6, 8.2, 6.0], [-7.6, 2.8, 1.6]];
    const st = stage(id, t, world, { pos: cam.position, right }, s.light, {
      boss: BOSS, wallPts, crush: { u: crushU, at: CRUSH }, train: { land: train.land, at: [-0.5, 0, TRAIN_Z] },
    });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }

  private poseTank(tau: number, t: number, stress: number) {
    const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), one = V(1, 1, 1), pos = V(0, 0, 0), ry = new THREE.Quaternion();
    const flat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
    const ts = tau - BURST;
    for (const p of this.plates) {
      const n = V(Math.sin(p.a), 0, Math.cos(p.a));
      ry.setFromAxisAngle(V(0, 1, 0), p.a);
      const y0 = p.j * PH + PH / 2;
      let m: THREE.Matrix4;
      if (!p.fly || ts < p.j * 0.015) {
        // intact; under stress the street-side plates breathe outward a few cm
        const da = Math.abs(wrap(p.a - A_STREET));
        const bulge = stress * (da < 1.3 ? 1 : 0) * (0.06 + 0.05 * Math.sin(t * 9 + p.a * 5 + p.j)) * (p.j < 4 ? 1 : 0.4);
        pos.set(TK[0] + n.x * (TR + bulge), y0, TK[2] + n.z * (TR + bulge));
        m = this.m4.compose(pos, ry, one);
      } else {
        const tt = ts - p.j * 0.015;
        const tl = (p.vu + Math.sqrt(p.vu * p.vu + 2 * 9.8 * (y0 - 0.3))) / 9.8, tf = Math.min(tt, tl);
        const r = TR + p.vo * tf;
        if (tt < tl) {
          pos.set(TK[0] + n.x * r, y0 + p.vu * tf - 4.9 * tf * tf, TK[2] + n.z * r);
          qa.setFromAxisAngle(p.axis, p.w * tf);
          m = this.m4.compose(pos, q.copy(qa).multiply(ry), one);
        } else {
          pos.set(TK[0] + n.x * r, 0.12 + 0.05 * p.j, TK[2] + n.z * r);
          qa.setFromAxisAngle(V(0, 1, 0), p.a + p.w);
          m = this.m4.compose(pos, q.copy(qa).multiply(flat), one);
        }
      }
      this.plateMeshes[p.tex].setMatrixAt(p.idx, m);
    }
    for (const im of this.plateMeshes) im.instanceMatrix.needsUpdate = true;
    // roof: drops into the tank and tilts
    if (ts < 0) { this.roof.position.set(TK[0], TH, TK[2]); this.roof.rotation.set(0, 0, 0); }
    else {
      const u = Math.min(ts, 0.9), y = Math.max(2.2, TH + 1.5 * u - 4.9 * u * u * 3.5);
      this.roof.position.set(TK[0] + 1.5 * smooth(ts / 0.9), y, TK[2] + 1.0 * smooth(ts / 0.9));
      this.roof.rotation.set(0.3 * smooth(ts / 0.9), 0, -0.22 * smooth(ts / 0.9));
    }
  }
  private poseCrush(tau: number) {
    const dx = CRUSH[0] + 5 - TK[0], dz = CRUSH[2] - 4.5 - TK[2];
    const u = clamp01((front(tau) - Math.hypot(dx, dz) + 1) / 7), k = smooth(u);
    this.crush.rotation.set(0.32 * k, 0, -0.38 * k);
    this.crush.scale.set(1, 1 - 0.42 * k, 1);
    this.crush.position.set(CRUSH[0] + 1.5 * k, -1.4 * k, CRUSH[2] + 4.5);
    return u;
  }
  private poseTrain(tau: number, t: number) {
    const t0 = BURST + 3.55, u = clamp01((tau - t0) / 0.9), th = (Math.PI / 2 + 0.12) * u * u;
    const px = EL_X[1] + 0.35 + 3.4 * u * u + 1.2 * smooth((tau - t0 - 0.9) / 2);
    const pz = TRAIN_Z + 5 * smooth((tau - t0 - 0.5) / 2.5);
    const py = Math.max((EL_Y + 0.3) * (1 - u * u), u > 0 ? flood(px - 1.3, pz, tau, t) - 0.35 : 0);
    this.train.position.set(px, py, pz);
    this.train.rotation.set(0, 0, -th);
    return { land: tau >= t0 + 0.9 ? (tau - t0 - 0.9) : -1 };
  }
  private poseGoo(tau: number, t: number) {
    const P = this.gooGeo.attributes.position.array as Float32Array, C = this.gooGeo.attributes.color.array as Float32Array;
    const NS = this.gn, rf = front(tau), H = crestH(rf);
    const dark = new THREE.Color("#2e1a0a"), lite = new THREE.Color("#9a5c26"), mid = new THREE.Color("#3e2410"), cc = new THREE.Color();
    const vis = tau >= BURST;
    this.goo.visible = vis;
    if (!vis) return;
    for (let j = 0; j < this.gd.length; j++) {
      const d = this.gd[j], r = Math.max(0, Math.min(rf, 236) - d);
      const k = Math.exp(-(((d - 3.4) / 1.8) ** 2)) * (1 - smooth((tau - BURST - 8) / 4)); // light-brown crest band
      cc.copy(mid).lerp(lite, k * 0.9);
      for (let i = 0; i <= NS; i++) {
        const a = (i / NS) * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a), o = (j * (NS + 1) + i) * 3;
        const x = TK[0] + sx * r, z = TK[2] + sz * r;
        const base = x < QUAY ? -1.4 : 0;
        if (d < 0) { P[o] = x; P[o + 1] = base - 0.5; P[o + 2] = z; C[o] = dark.r; C[o + 1] = dark.g; C[o + 2] = dark.b; continue; }
        const dd = rf - Math.hypot(x - TK[0], z - TK[2]);
        const h = Math.max(0.02, flood(x, z, tau, t)), l = lip(dd, H, tau);
        P[o] = x + sx * l; P[o + 1] = base + h; P[o + 2] = z + sz * l;
        const sv = 0.9 + 0.1 * Math.sin(a * 140 + Math.sin(a * 53) * 3) * k;
        C[o] = cc.r * sv; C[o + 1] = cc.g * sv; C[o + 2] = cc.b * sv;
      }
    }
    this.gooGeo.attributes.position.needsUpdate = true; this.gooGeo.attributes.color.needsUpdate = true;
    this.gooGeo.computeVertexNormals();
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.0, 0.25 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
// keep the import used (rep is part of the paint API we share)
void rep;
