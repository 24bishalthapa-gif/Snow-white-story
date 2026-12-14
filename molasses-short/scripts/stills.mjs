// node scripts/stills.mjs <outPrefix> <f1,f2,...> [scale]  -> renders stills with one bundle
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, ensureBrowser } from "@remotion/renderer";
import path from "node:path";
const [out, frames, scale = "0.5", fmt = "jpeg"] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const opts = { serveUrl, id: "MolassesShort", chromiumOptions: { gl: "angle" }, browserExecutable: "/opt/pw-browsers/chromium" };
const comp = await selectComposition(opts);
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ ...opts, composition: comp, frame: f, output: `${out}${String(f).padStart(4, "0")}.${fmt === "png" ? "png" : "jpg"}`, imageFormat: fmt, scale: Number(scale),
    onBrowserLog: (l) => { if (l.type === "error") console.log("[browser]", l.text.slice(0, 300)); } });
  console.log("frame", f, Date.now() - t0, "ms");
}
