// The beer-flood world as one three.js scene: sky + light rig (the toolkit's camera-relative frozen sun and two-tone
// shading), the Horse Shoe Brewery yard with the 22 ft vat (36 staves + 7 iron hoops, all posed per frame), the vat
// next door, the back wall that breaks, the St Giles street, the porter flood (a heightfield re-shaped every frame),
// a cellar and an inquest room. update(id, f, camera) poses everything for shot `id` at frame f (pure function).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, quad } from "./build";
import { ctex, rep, stoneHD, cobbleHD, brick, beamHD, planksHD, cloudHD, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./castcore";
import { stage } from "./cast";
import { signBoard, clockFace, porterTop, beerTile, PORTER, FOAM } from "./fx";
import {
  FPS, SHOTS, ShotDef, V3, camAt, smooth, clamp01, TS, TB, TB2, TW, VAT, VAT_R, VAT_H, VAT2, VAT2_R, VAT2_H, WALL_Z, HOUSE_Z, BREACH,
  waveFront, waveCrest, CELLAR, INQ, DINER_AT,
} from "./story";

export type Kit = Record<string, THREE.Object3D>;
export const loadKit = () => Promise.resolve({} as Kit);

const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);

/** wooden stave texture: vertical grain, darker edges (seams painted in as dark tints) */
const staveTex = () => ctex("stave", 128, 512, (g, r) => {
  g.fillStyle = "#c98f55"; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${90 + 40 * r()},${55 + 20 * r()},30,0.25)`; const x = r() * 128; g.fillRect(x, 0, 2 + r() * 4, 512); }
  g.fillStyle = "rgba(60,35,20,0.55)"; g.fillRect(0, 0, 8, 512); g.fillRect(120, 0, 8, 512);
});
const concreteTex = () => ctex("concrete", 512, 512, (g, r) => {
  g.fillStyle = "#bdb8ae"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 90 : 230},${r() < 0.5 ? 90 : 225},${r() < 0.5 ? 85 : 215},0.12)`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  g.fillStyle = "rgba(70,70,70,0.35)"; for (const y of [128, 256, 384]) g.fillRect(0, y, 512, 4);
});
const panelTex = () => ctex("panel", 512, 512, (g) => {
  g.fillStyle = "#7a4f33"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(40,22,14,0.8)"; g.lineWidth = 10;
  for (const x of [0, 256]) for (const y of [0, 256]) g.strokeRect(x + 24, y + 24, 208, 208);
  g.fillStyle = "rgba(255,220,170,0.08)"; for (const x of [0, 256]) for (const y of [0, 256]) g.fillRect(x + 34, y + 34, 188, 40);
});

type VatParts = { staves: THREE.InstancedMesh; hoops: THREE.Mesh[]; top: THREE.Mesh; slump: THREE.Mesh; n: number; c: V3; r: number; h: number; hy: number[] };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private v1: VatParts; private v2: VatParts; private concrete: THREE.Group;
  private bricks: THREE.InstancedMesh; private brickHome: V3[] = [];
  private beer: THREE.Mesh; private beerGeo: THREE.BufferGeometry; private NX = 0; private NZ = 0; private GX: number[] = []; private GZ: number[] = [];
  private cellarBeer: THREE.Mesh;
  private slipHoop = 1;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private q1 = new THREE.Quaternion(); private q2 = new THREE.Quaternion();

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
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" })) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- static set ----
    const b = new Batch();
    const cob = lam("cobbleHD", () => ({ map: cobbleHD() }));
    const brk = lam("brickWall", () => ({ map: rep(brick(), 1, 1) }));
    const cope = lam("copeHD", () => ({ map: stoneHD("copeHD", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    const wood = lam("beamHD", () => ({ map: beamHD() }));
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    b.add(quadUp(-120, 120, -90, 90, 60, 45), cob);
    // brewery building behind the yard (front at z = -25), its sign and clock
    house(b, 0, -30, 0, 30, 10, 12.6, 7);
    house(b, -27, -30, 0, 18, 10, 10, 5); house(b, 27, -30, 0, 18, 10, 10, 2);
    // yard walls (x = +-16) and the back wall at z = 6 with the breakable middle
    for (const s of [-1, 1]) b.add(boxGeo(V(s * 16 - 0.3, 0, -25), V(s * 16 + 0.3, 5, WALL_Z + 0.6), 1), brk);
    for (const [x0, x1] of [[-16.3, -BREACH], [BREACH, 16.3]]) {
      b.add(boxGeo(V(x0, 0, WALL_Z), V(x1, 5, WALL_Z + 0.6), 1), brk);
      b.add(boxGeo(V(x0 - 0.05, 5, WALL_Z - 0.05), V(x1 + 0.05, 5.25, WALL_Z + 0.65), 2), cope);
    }
    // St Giles: a row of houses facing the wall across the street (alley gap at x = -4..4), houses beside the yard
    const r = rng(7);
    for (const sx of [-1, 1]) {
      let x = 4.2;
      while (x < 70) { const w = [6, 7, 8][Math.floor(r() * 3)], h = [7, 8.4, 9.8][Math.floor(r() * 3)]; house(b, sx * (x + w / 2), HOUSE_Z + 4, Math.PI, w, 8, h, Math.floor(r() * 8)); x += w + 0.2; }
      x = 16.8;
      while (x < 70) { const w = [6, 7, 8][Math.floor(r() * 3)], h = [7, 8.4, 9.8][Math.floor(r() * 3)]; house(b, sx * (x + w / 2), WALL_Z - 4, 0, w, 8, h, Math.floor(r() * 8)); x += w + 0.2; }
    }
    // houses at the far end of the alley and a back row (skyline)
    house(b, 0, 30, Math.PI, 9, 8, 9.8, 3);
    for (let x = -60; x < 60; x += 9) house(b, x + 4, 40, Math.PI, 8.6, 8, 11 + (Math.abs(x) % 3), Math.abs(x) % 8);
    // barrels round the yard and a work bench
    const barrelG = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 18).translate(0, 0.5, 0);
    const barrelM = lam("barrel", () => ({ map: rep(staveTex(), 6, 1) }));
    for (const [x, z] of [[-12, -18], [-11.1, -18.2], [-12.5, -17.1], [12, -14], [12.9, -14.5], [-13.5, 2.5], [-12.6, 3.2], [13.5, 1.5]]) b.add(barrelG, barrelM, new THREE.Matrix4().makeTranslation(x, 0, z));
    for (const [x, z] of [[-11.6, -17.6], [12.4, -14.2]]) b.add(barrelG, barrelM, new THREE.Matrix4().makeTranslation(x, 1.0, z));
    // the diner's table in the street (the belt analogy)
    b.add(boxGeo(V(DINER_AT[0] + 0.55, 0.72, DINER_AT[2] - 0.2), V(DINER_AT[0] + 1.75, 0.8, DINER_AT[2] + 0.6)), wood);
    for (const dx of [0.65, 1.65]) b.add(boxGeo(V(DINER_AT[0] + dx - 0.05, 0, DINER_AT[2] - 0.15), V(DINER_AT[0] + dx + 0.05, 0.72, DINER_AT[2] + 0.55)), wood);
    const plate = new THREE.CylinderGeometry(0.2, 0.17, 0.03, 20);
    b.add(plate, lam("plate", () => ({ color: "#f1ece0" })), new THREE.Matrix4().makeTranslation(DINER_AT[0] + 1.0, 0.82, DINER_AT[2] + 0.25));
    b.add(new THREE.SphereGeometry(0.07, 12, 8), lam("bone", () => ({ color: "#efe0c4" })), new THREE.Matrix4().makeTranslation(DINER_AT[0] + 1.0, 0.86, DINER_AT[2] + 0.25));

    // ---- cellar (the wake) ----
    const [cx, , cz] = CELLAR;
    const stoneW = lam("cellarStone", () => ({ map: stoneHD("cellarStone", ["#a9a092", "#9d9486", "#b2a99b", "#958c7e"], "#6f685d") }));
    b.add(quadUp(cx - 3.5, cx + 3.5, cz - 3, cz + 4, 3, 3), lam("flags", () => ({ map: stoneHD("flags", ["#8f877a", "#857d70", "#998f82", "#7d7568"], "#5a544b") })));
    b.add(quad(V(cx - 3.5, 0, cz - 3), V(cx + 3.5, 0, cz - 3), V(cx + 3.5, 3.4, cz - 3), V(cx - 3.5, 3.4, cz - 3), 3, 1.5), stoneW); // back wall faces +z
    b.add(quad(V(cx - 3.5, 0, cz + 4), V(cx - 3.5, 0, cz - 3), V(cx - 3.5, 3.4, cz - 3), V(cx - 3.5, 3.4, cz + 4), 3, 1.5), stoneW);
    b.add(quad(V(cx + 3.5, 0, cz - 3), V(cx + 3.5, 0, cz + 4), V(cx + 3.5, 3.4, cz + 4), V(cx + 3.5, 3.4, cz - 3), 3, 1.5), stoneW);
    b.add(boxGeo(V(cx - 2.4, 0.42, cz - 2.0), V(cx + 2.4, 0.5, cz - 1.3)), wood); // bench
    b.add(boxGeo(V(cx - 0.7, 0.78, cz - 0.55), V(cx + 0.7, 0.85, cz + 0.15)), wood); // table with the candles
    for (const dx of [-0.6, 0.6]) b.add(boxGeo(V(cx + dx - 0.05, 0, cz - 0.45), V(cx + dx + 0.05, 0.78, cz + 0.05)), wood);
    // the high street window (light) with its iron bars
    b.add(quad(V(cx - 0.9, 2.3, cz - 2.98), V(cx + 0.9, 2.3, cz - 2.98), V(cx + 0.9, 3.0, cz - 2.98), V(cx - 0.9, 3.0, cz - 2.98)), lam("winLight", () => ({ color: "#ffe6b0", emissive: new THREE.Color("#c8a060") })));
    for (const dx of [-0.45, 0, 0.45]) b.add(boxGeo(V(cx + dx - 0.03, 2.3, cz - 2.97), V(cx + dx + 0.03, 3.0, cz - 2.93)), iron);

    // ---- inquest room ----
    const [ix, , iz] = INQ;
    const panel = lam("panel", () => ({ map: panelTex() }));
    b.add(quadUp(ix - 4, ix + 4, iz - 3, iz + 4, 4, 3), lam("floorPl", () => ({ map: planksHD() })));
    b.add(quad(V(ix - 4, 0, iz - 3), V(ix + 4, 0, iz - 3), V(ix + 4, 3.6, iz - 3), V(ix - 4, 3.6, iz - 3), 4, 2), panel);
    b.add(quad(V(ix - 4, 0, iz + 4), V(ix - 4, 0, iz - 3), V(ix - 4, 3.6, iz - 3), V(ix - 4, 3.6, iz + 4), 4, 2), panel);
    b.add(quad(V(ix + 4, 0, iz - 3), V(ix + 4, 0, iz + 4), V(ix + 4, 3.6, iz + 4), V(ix + 4, 3.6, iz - 3), 4, 2), panel);
    b.add(boxGeo(V(ix - 1.4, 0, iz - 2.9), V(ix + 1.4, 0.5, iz - 1.4)), wood); // dais
    b.add(boxGeo(V(ix - 1.2, 0.5, iz - 1.9), V(ix + 1.2, 1.55, iz - 1.6)), panel); // the coroner's desk
    b.add(boxGeo(V(ix - 1.3, 1.55, iz - 2.0), V(ix + 1.3, 1.62, iz - 1.5)), wood);
    b.add(quad(V(ix - 0.6, 2.2, iz - 2.98), V(ix + 1.2, 2.2, iz - 2.98), V(ix + 1.2, 3.4, iz - 2.98), V(ix - 0.6, 3.4, iz - 2.98)), lam("winLight", () => ({ color: "#ffe6b0" })));
    b.add(boxGeo(V(ix - 3.3, 0, iz - 1.9), V(ix - 1.7, 0.3, iz + 0.6)), wood); // jury riser
    for (const [x0, z0, y0] of [[-3.25, -0.9, 0], [-3.25, -1.6, 0.3]]) b.add(boxGeo(V(ix + x0, y0 + 0.42, iz + z0 - 0.2), V(ix + x0 + 1.6, y0 + 0.5, iz + z0 + 0.95)), wood);
    b.build(R);

    // sign + clock on the brewery front (unlit painted faces so they stay readable)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.25), new THREE.MeshBasicMaterial({ map: ctex("brewSign", 1600, 360, (g) => signBoard(g)), color: 0xe8e8e8 }));
    sign.position.set(0, 8.3, -24.88); sign.layers.set(NOINK); R.add(sign);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.MeshBasicMaterial({ map: ctex("clock430", 512, 512, (g) => clockFace(g)), color: 0xeeeeee }));
    clock.position.set(0, 10.7, -24.85); clock.layers.set(NOINK); R.add(clock);

    // ---- vats ----
    this.v1 = this.makeVat(VAT, VAT_R, VAT_H, 36, [0.45, 1.35, 2.35, 3.35, 4.35, 5.35, 6.3]);
    this.v2 = this.makeVat(VAT2, VAT2_R, VAT2_H, 28, [0.45, 1.4, 2.5, 3.6, 4.7, 5.7]);
    this.concrete = new THREE.Group();
    const cm = lam("concreteM", () => ({ map: rep(concreteTex(), 3, 1), color: "#a39d92" }));
    const cv = new THREE.Mesh(new THREE.CylinderGeometry(VAT_R + 0.15, VAT_R + 0.25, VAT_H, 48, 1, true).translate(0, VAT_H / 2, 0), cm);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(VAT_R + 0.08, 0.16, 8, 48).rotateX(Math.PI / 2).translate(0, VAT_H, 0), cm);
    const lining = new THREE.Mesh(new THREE.CylinderGeometry(VAT_R - 0.05, VAT_R - 0.05, 0.5, 48, 1, true).translate(0, VAT_H - 0.25, 0), lam("lining", () => ({ color: "#d8c79a", side: THREE.BackSide })));
    const ctop = new THREE.Mesh(new THREE.CircleGeometry(VAT_R - 0.05, 48).rotateX(-Math.PI / 2).translate(0, VAT_H - 0.35, 0), new THREE.MeshLambertMaterial({ map: ctex("porterTop", 1024, 1024, (g) => porterTop(g)) }));
    for (const m of [cv, lip, lining, ctop]) { m.castShadow = true; m.receiveShadow = true; this.concrete.add(m); }
    this.concrete.position.set(...VAT); R.add(this.concrete);

    // ---- the breakable back wall: 12 x 5 brick blocks ----
    this.bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.98, 0.6), brk, 60);
    this.bricks.castShadow = true; this.bricks.receiveShadow = true; this.bricks.frustumCulled = false;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) this.brickHome.push([-BREACH + 0.5 + i, 0.5 + j, WALL_Z + 0.3]);
    R.add(this.bricks);

    // ---- porter flood: heightfield over yard + street ----
    for (let x = -46; x <= 46.001; x += 0.5) this.GX.push(x);
    for (let z = -25; z <= 32.001; z += 0.4) this.GZ.push(z);
    this.NX = this.GX.length; this.NZ = this.GZ.length;
    const n = this.NX * this.NZ, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx: number[] = [];
    for (let j = 0; j < this.NZ; j++) for (let i = 0; i < this.NX; i++) { const k = j * this.NX + i; pos[k * 3] = this.GX[i]; pos[k * 3 + 2] = this.GZ[j]; uv[k * 2] = this.GX[i] / 2.2; uv[k * 2 + 1] = this.GZ[j] / 2.2; }
    for (let j = 0; j < this.NZ - 1; j++) for (let i = 0; i < this.NX - 1; i++) { const a = j * this.NX + i, b2 = a + 1, c = a + this.NX, d = c + 1; idx.push(a, c, b2, b2, c, d); }
    this.beerGeo = new THREE.BufferGeometry();
    this.beerGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.beerGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.beerGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    this.beerGeo.setIndex(idx);
    this.beerGeo.computeVertexNormals();
    const bt = ctex("beerTile", 512, 512, (g) => beerTile(g)); bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
    const beerM = twoTone(new THREE.MeshPhongMaterial({ vertexColors: true, map: bt, specular: "#b08a60", shininess: 50, emissive: new THREE.Color("#1c0c04") }), 0.6);
    this.beer = new THREE.Mesh(this.beerGeo, beerM);
    this.beer.receiveShadow = true; this.beer.castShadow = false; this.beer.frustumCulled = false;
    R.add(this.beer);
    this.cellarBeer = new THREE.Mesh(new THREE.PlaneGeometry(6.96, 6.96).rotateX(-Math.PI / 2), twoTone(new THREE.MeshPhongMaterial({ color: "#5a3018", map: bt, specular: "#b08a60", shininess: 50, emissive: new THREE.Color("#3a1a08") }), 0.6));
    this.cellarBeer.position.set(CELLAR[0], -0.1, CELLAR[2] + 0.5); this.cellarBeer.receiveShadow = true; R.add(this.cellarBeer);
  }

  private makeVat(c: V3, r: number, h: number, n: number, hy: number[]): VatParts {
    const sw = ((2 * Math.PI * r) / n) * 1.02;
    const sm = lam("staveM", () => ({ map: staveTex() }));
    const staves = new THREE.InstancedMesh(new THREE.BoxGeometry(sw, h, 0.16), sm, n);
    staves.castShadow = true; staves.receiveShadow = true; staves.frustumCulled = false;
    this.root.add(staves);
    const iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    const hoops = hy.map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(r + 0.1, 0.075, 8, 72).rotateX(Math.PI / 2), iron); m.castShadow = true; this.root.add(m); return m; });
    const top = new THREE.Mesh(new THREE.CircleGeometry(r - 0.05, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: ctex("porterTop", 1024, 1024, (g) => porterTop(g)) }));
    top.position.set(c[0], h - 0.35, c[2]); this.root.add(top);
    const slump = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40).translate(0, 0.5, 0), twoTone(new THREE.MeshPhongMaterial({ color: "#5a3018", specular: "#b08a60", shininess: 50, emissive: new THREE.Color("#3a1a08") }), 0.6));
    slump.position.set(c[0], 0, c[2]); this.root.add(slump);
    return { staves, hoops, top, slump, n, c, r, h, hy };
  }

  /** pose a vat. burst = seconds since it burst (<0 intact); spread = diagram gap (m); hoopDrop = diagram hoops lifted (0..1);
   *  slip = 0..1 progress of the slipped hoop (index slipHoop); missing = hide that hoop; bulge = creak wobble */
  private poseVat(V: VatParts, o: { burst: number; spread?: number; hoopLift?: number; slip?: number; missing?: boolean; bulge?: number; visible?: boolean; t: number }) {
    const { c, r, h, n } = V, vis = o.visible !== false;
    V.staves.visible = vis; V.top.visible = vis && o.burst < 0; V.slump.visible = vis && o.burst >= 0 && o.burst < 1.6;
    const pos = this.v, up = new THREE.Vector3(), one = V3one;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      let rr = r + (o.spread ?? 0), tilt = 0, yb = 0, yaw = 0;
      if (o.bulge) rr += o.bulge * (0.05 + 0.05 * Math.sin(o.t * 37 + i * 1.7));
      if (o.burst >= 0) {
        const front = 0.5 + 0.5 * Math.sin(a), vr = 3 + 5.5 * hash(i, 1) * (0.4 + 0.6 * front), vy = 1.5 + 3 * hash(i, 2), tl = 0.85 + 0.35 * hash(i, 3);
        const u = Math.min(o.burst, tl);
        rr += vr * u * (1 - (0.35 * u) / tl);
        tilt = (Math.PI / 2) * smooth(o.burst / tl) * (0.85 + 0.15 * hash(i, 4));
        yb = Math.max(0, vy * u - 4.9 * u * u);
        yaw = (hash(i, 5) - 0.5) * 0.8 * smooth(o.burst / tl);
      }
      this.q1.setFromAxisAngle(Y_AXIS, Math.PI / 2 - a + yaw);
      this.q2.setFromAxisAngle(X_AXIS, tilt);
      const q = this.q1.clone().multiply(this.q2);
      up.set(0, 1, 0).applyQuaternion(q);
      pos.set(c[0] + dx * rr, yb, c[2] + dz * rr).addScaledVector(up, h / 2);
      if (o.burst >= 0) pos.y = Math.max(pos.y, 0.09 + (h / 2) * Math.abs(Math.cos(tilt)) * 0);
      V.staves.setMatrixAt(i, this.m4.compose(pos, q, one));
    }
    V.staves.instanceMatrix.needsUpdate = true;
    V.hoops.forEach((m, k) => {
      m.visible = vis && !(o.missing && k === this.slipHoop);
      let y = V.hy[k], sc = 1 + (o.spread ?? 0) / r, rx = 0, rz = 0, ox = 0, oz = 0;
      if (o.hoopLift !== undefined) y += (h + 1.2 + k * 0.55 - V.hy[k]) * o.hoopLift;
      if (o.slip !== undefined && k === this.slipHoop && o.slip > 0) { y = V.hy[k] + (0.66 - V.hy[k]) * o.slip; rx = 0.07 * smooth((o.slip - 0.8) / 0.2); oz = 0.08 * o.slip; }
      if (o.burst >= 0) {
        const u = smooth(o.burst / 0.75);
        sc = 1 + 0.55 * smooth(o.burst / 0.35) + 0.15 * hash(k, 7);
        y = y + (0.08 + 0.04 * k - y) * u + 1.2 * Math.sin(Math.PI * clamp01(o.burst / 0.75)) * hash(k, 8);
        rx = (hash(k, 9) - 0.5) * 0.25 * u; rz = (hash(k, 10) - 0.5) * 0.25 * u; ox = (hash(k, 11) - 0.5) * 1.6 * u; oz = (hash(k, 12) - 0.3) * 1.6 * u;
      }
      m.position.set(c[0] + ox, y, c[2] + oz); m.rotation.set(rx, 0, rz); m.scale.set(sc, 1, sc);
    });
    if (V.slump.visible) {
      const u = smooth(o.burst / 0.9);
      V.slump.scale.set(r * (1 + 2.2 * u), Math.max(0.05, (h - 0.4) * (1 - u) ** 1.5 + 0.3 * (1 - smooth(o.burst / 1.6))), r * (1 + 2.2 * u));
    }
  }

  /** porter depth at (x, z) for story time tau */
  private beerH(x: number, z: number, tau: number) {
    const dt = tau - TB;
    if (dt < 0) return 0;
    const inYard = Math.abs(x) < 15.7 && z < WALL_Z && z > -24.7;
    const settled = 0.32;
    if (inYard) {
      let L = 2.3 * smooth(dt / 0.7) * (1 - 0.45 * smooth((dt - 1) / 6));
      if (tau > TW) L = L + (settled - L) * smooth((tau - TW) / 6);
      const d = Math.hypot(x - VAT[0], z - VAT[2]), rr = VAT_R + 7 * dt;
      L += 1.7 * Math.exp(-(((d - rr) / 1.4) ** 2)) * Math.exp(-dt / 1.6);
      const d2 = Math.hypot(x - VAT2[0], z - VAT2[2]), dt2 = tau - TB2;
      if (dt2 > 0) L += 1.1 * Math.exp(-(((d2 - VAT2_R - 6 * dt2) / 1.2) ** 2)) * Math.exp(-dt2 / 1.4);
      return Math.max(L, 0) + 0.04 * Math.sin(x * 1.3 + tau * 2) * Math.sin(z * 1.1 - tau * 1.7);
    }
    const de = tau - TW;
    if (de <= 0) return 0;
    const inWall = z >= WALL_Z && z < WALL_Z + 0.6;
    if (inWall && Math.abs(x) > BREACH) return 0;
    const inStreet = z >= WALL_Z && z < HOUSE_Z && Math.abs(x) < 46;
    const inAlley = z >= HOUSE_Z && z < 26 && Math.abs(x) < 4;
    if (!inStreet && !inAlley) return 0;
    const zz = inAlley ? HOUSE_Z - 0.1 : z;
    const zf = waveFront(tau), Hc = waveCrest(tau), Lb = settled + 1.5 * Math.exp(-de / 5) * smooth(de / 0.8);
    const w = BREACH + 3.5 * de, lat = Math.exp(-((Math.max(0, Math.abs(x) - w)) ** 2) / 6);
    const s = zz - zf;
    let hgt = s > 0 ? (Lb + Hc) * Math.exp(-((s / 0.7) ** 2)) : Lb + Hc * Math.exp(-((s / 2.8) ** 2));
    hgt *= lat;
    if (inAlley) hgt *= Math.exp(-(z - HOUSE_Z) / 5) * smooth((zf - HOUSE_Z + 2) / 3);
    return hgt + 0.04 * Math.sin(x * 1.3 + tau * 2) * Math.sin(z * 1.1 - tau * 1.7);
  }

  private poseBeer(tau: number, show: boolean) {
    this.beer.visible = show && tau >= TB;
    if (!this.beer.visible) return;
    const pos = this.beerGeo.attributes.position.array as Float32Array, col = this.beerGeo.attributes.color.array as Float32Array;
    const hs = new Float32Array(this.NX * this.NZ);
    for (let j = 0; j < this.NZ; j++) for (let i = 0; i < this.NX; i++) hs[j * this.NX + i] = this.beerH(this.GX[i], this.GZ[j], tau);
    const P = BEER_C, Fm = FOAM_C, de = tau - TW, crestTop = de > 0 ? 0.32 + 1.5 * Math.exp(-de / 5) + waveCrest(tau) : 0;
    for (let j = 0; j < this.NZ; j++) for (let i = 0; i < this.NX; i++) {
      const k = j * this.NX + i, h = hs[k];
      pos[k * 3 + 1] = h > 0.03 ? h : -0.08;
      const hx = hs[k + (i < this.NX - 1 ? 1 : 0)] - hs[k - (i > 0 ? 1 : 0)], hz = hs[k + (j < this.NZ - 1 ? this.NX : 0)] - hs[k - (j > 0 ? this.NX : 0)];
      const x = this.GX[i], z = this.GZ[j], nse = Math.sin(x * 0.9 + tau * 1.3) * Math.sin(z * 1.3 - tau * 0.9) + 0.6 * Math.sin(x * 2.3 - z * 1.7 + tau * 2.1);
      const slope = Math.hypot(hx / 1.0, hz / 0.8), lip = crestTop > 1 && z > WALL_Z ? smooth((h - crestTop * 0.74) / (crestTop * 0.2)) : 0;
      const foam = Math.min(1, lip + clamp01((slope - 1.2) * 0.6) * (z < WALL_Z ? 0.8 : 0) + clamp01((nse - 1.0) * 1.5) * 0.45 + clamp01((0.2 - h) * 4) * 0.3 * (h > 0.03 ? 1 : 0));
      col[k * 3] = P.r + (Fm.r - P.r) * foam; col[k * 3 + 1] = P.g + (Fm.g - P.g) * foam; col[k * 3 + 2] = P.b + (Fm.b - P.b) * foam;
    }
    this.beerGeo.attributes.position.needsUpdate = true; this.beerGeo.attributes.color.needsUpdate = true;
    this.beerGeo.computeVertexNormals();
  }

  private poseWall(tau: number, intact: boolean) {
    const one = V3one, q = new THREE.Quaternion(), e = new THREE.Euler();
    this.brickHome.forEach(([x0, y0, z0], k) => {
      const i = k / 5 | 0, j = k % 5;
      let x = x0, y = y0, z = z0;
      e.set(0, 0, 0);
      if (!intact) {
        const pre = smooth((tau - (TW - 1.4)) / 1.4) * Math.exp(-((x0 / 4) ** 2)) * (j < 4 ? 1 : 0.5);
        z += 0.25 * pre + 0.03 * pre * Math.sin(tau * 40 + k);
        const dt = tau - TW;
        if (dt > 0) {
          const vz = 3 + 5 * hash(k, 1) * Math.exp(-((x0 / 5) ** 2)), vy = 1 + 3 * hash(k, 2), tl = 0.45 + 0.35 * hash(k, 3) + y0 * 0.1;
          const u = Math.min(dt, tl);
          z += vz * u + 0.6 * smooth((dt - tl) / 0.6) * hash(k, 4); x += (hash(k, 5) - 0.5) * 2 * u;
          y = Math.max(0.35 + 0.2 * hash(k, 6), y0 + vy * u - 4.9 * u * u * 1.6);
          if (dt > tl) y = 0.3 + 0.25 * hash(k, 6) * (i % 3 === 0 ? 1 : 0);
          e.set(hash(k, 7) * 2 * smooth(dt / tl), hash(k, 8) * 1.5 * smooth(dt / tl), hash(k, 9) * smooth(dt / tl));
        }
      }
      q.setFromEuler(e);
      this.bricks.setMatrixAt(k, this.m4.compose(this.v.set(x, y, z), q, one));
    });
    this.bricks.instanceMatrix.needsUpdate = true;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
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
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 70);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    // ---- story state ----
    const era = s.era, story = era === "story";
    const b1 = story ? tau - TB : -1, b2 = story ? tau - TB2 : -1;
    const slip = story ? clamp01((tau - TS) / 0.42) ** 2 : 0;
    const diag = era === "diagram";
    let spread = 0, hoopLift: number | undefined;
    if (id === 18) {
      spread = 1.3 * smooth((f - 1560) / 30) * (1 - smooth((f - 1690) / 33));
      hoopLift = 1 - smooth((f - 1659) / 40);
    }
    const bulge = id === 12 ? smooth((tau - (TB - 2.2)) / 2.0) * (tau < TB ? 1 : 0) : 0;
    this.poseVat(this.v1, { burst: b1, spread, hoopLift, slip: diag ? 0 : slip, missing: id === 17, bulge, visible: era !== "concrete", t });
    this.poseVat(this.v2, { burst: b2, t });
    this.concrete.visible = era === "concrete";
    this.poseWall(tau, !story);
    this.poseBeer(tau, story);
    this.cellarBeer.visible = id === 23;
    if (id === 23) this.cellarBeer.position.y = 0.02 + 0.75 * smooth((f - 2195) / 63);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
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
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}
const Y_AXIS = new THREE.Vector3(0, 1, 0), X_AXIS = new THREE.Vector3(1, 0, 0), V3one = new THREE.Vector3(1, 1, 1);
const BEER_C = new THREE.Color("#2e170a"), FOAM_C = new THREE.Color(FOAM);
