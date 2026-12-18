# Animation styles: pick one per video (or mix per scene)

The channel's signature is paper and ink. Every style below keeps that: vellum texture, ink outlines, a warm grade and animation on twos. The style changes **how the world is built**, so that scenes the puppet engine can't carry (a lake, a mountain pass, a frozen river, a fleet at anchor, a battlefield across fields) still look right.

Choose at script time: read the shot notes, find the hardest shot, and pick the cheapest style that does it well. Write the choice in the script's style note. Styles can be mixed: a 3D lake shot cut between 2D puppet scenes works, because both share the same paper overlay and grade.

## Quick choice

| The story's key visuals | Style | Where it runs |
|---|---|---|
| People, rooms, objects, close-ups, diagrams | **A. Vellum & Gall 2D puppets** (default) | Cloud |
| Same, plus a calm lake, river, moat or harbour seen from the side | **A + 2D Lake** (`water.tsx`) | Cloud |
| Water that moves: a whirlpool, waterfall, draining lake, flooding mine or cellar, geyser; anything seen above and below ground | **A + flow kit** (`flow.tsx`) | Cloud or laptop |
| Landscapes in depth: lakes, valleys, ice, a fleet, a castle on a hill, a camera flying over country | **B. 3D paper diorama** (`templates/diorama3d`) | Cloud (slow) or laptop (fast) |
| Wars, borders, journeys, routes, "where and when" | **C. Animated ink map** | Cloud |
| Dark or eerie stories: plague, executions, ghosts, night | **D. Shadow-puppet silhouettes** | Cloud |
| Stories told by real period paintings or engravings | **E. 2.5D painted parallax** | Laptop for the depth maps, then cloud |
| Water as pattern: rain, sea, smoke, a storm at a distance | **F. Engraving/woodcut lines** | Cloud |
| One hero shot of realistic water (only if `flow.tsx` can't carry it) | **G. Blender plate** composited in | Laptop only |

Floods, tidal waves and large crashing water are still out, whatever the style (CLAUDE.md). Calm water, ripples, reflections, rain and distant sea are fine, and so is contained moving water (whirlpool, waterfall, draining, a shaft or room filling).

---

## A. Vellum & Gall 2D (default)
- **What:** rough.js ink shapes, paper puppets on pins, parallax layers, keyed camera. Engine in `turk-1770/video/src/lib/`.
- **Best for:** characters, interiors, objects, cutaways, diagrams.
- **Calm water:** `lib/water.tsx`, the `Lake` component. It draws a gradient water band, a mirrored copy of whatever you pass as `reflect`, wobbled by an SVG turbulence/displacement filter on twos, plus drifting ink ripple strokes, glints and a shore line. Example: `turk-1770/video/src/LakeTest.tsx` (composition `LakeTest`).
  ```tsx
  <Lake id="moat" T={T} x0={-1400} x1={1400} y={120} depth={700}
        reflect={<><Castle .../><Trees .../></>} ripples={14} night={false} />
  ```
  Put the shore scenery in a component so the same JSX is drawn once upright and once in `reflect`.
- **Moving water and cutaways:** `lib/flow.tsx`, made after Lake Peigneur. It keeps that video's water, whirlpool and cross-section ideas, redrawn with ink lines, hatching and off-register colour. Everything moves on twos from voice time `T` and works in 16:9 and vertical. Example of every piece: `turk-1770/video/src/FlowTest.tsx` (compositions `FlowTest`, `FlowTestV`). Preview: `previews/flow.jpg`.

  | Piece | Use it for |
  |---|---|
  | `WaterBody` | Any water seen side-on, with a moving ink surface. Animate `y` to drain, fill or flood a room. Draw the ground over it. |
  | `Whirlpool`, `orbit()`, `HoleClip` | A whirlpool from the shore. `orbit()` carries boats or trees round and down; `HoleClip` sinks something into the middle. In vertical use `q={0.62}` and `R={2100}`. |
  | `Waterfall`, `Pour`, `Geyser`, `Foam` | Water going over an edge, boring down through rock (animate `w`), thrown up from a shaft, and splashes. |
  | `Section`, `crater()`, `Level` | The ground cut open: hatched strata, a hole that grows with `c`, and lamp-lit rooms that flood with `fill`. |
  | `FlowArrows`, `smooth()` | Which way a river or canal flows on a map, including the moment it reverses. |
  | `Measure`, `InkBar`, `HeadCount` | A height or depth, two amounts at the same scale, and how many people got out. |

  Colours: `WATER.fresh` (green-grey), `WATER.sea` (woad blue), `WATER.mud` (brown). Fresh water must never be the same green as the land.
- **Speed:** 10–16 fps at concurrency 4 in the cloud.

## B. 3D paper diorama (three.js inside Remotion)
- **What:** a little stage set in 3D. Flat cut-out cards (trees, castles, boats, people) extruded a few units thick, toon-shaded in three flat bands with a black "inverted hull" ink outline. Hills are a noise-displaced plane. Water is a shader plane: painted colour bands, ink ripple contour lines, glints, see-through over a mirrored copy of the scenery for the reflection. The same vellum, grain, warm tint and vignette sit on top, so it cuts in with style A.
- **Template:** `.claude/skills/history-video/templates/diorama3d/` (compositions `Diorama`, `DioramaNight`, `DioramaShort`). Copy the folder, `npm install`, then edit `src/Diorama.tsx`:
  - `Scenery`: the cards. Make shapes with `shp([[x,y],...])`; any 2D outline works (trace from an SVG if needed).
  - `Cam`: frame-keyed camera, like `camAt`. Key it to voice time from `timing.ts`.
  - `Water`: colours, ripple speed (`h()`), glint amount (`step(0.996, …)`).
  - Night: the `night` prop swaps sky, water and light colours.
- **Versions (React 18 needs fiber v8):** `remotion@4.0.550`, `@remotion/three@4.0.550`, `@react-three/fiber@8.18.0`, `three@0.170.0`, `react@18.3.1`.
- **Rendering:** `node scripts/render.mjs Diorama out.mp4 0-299 4`. WebGL needs a GL backend:
  - Cloud: `GL=swangle` (the default in the script; software, about 6 fps at 1080p).
  - Laptop with a GPU: `GL=angle node scripts/render.mjs ...` (much faster).
- **To combine with a 2D video:** render the 3D shot as its own MP4 (or PNG sequence), copy it into the 2D project's `public/`, and play it as a scene with `<OffthreadVideo>`; the 2D paper overlay then grades both the same.
- **Extras when needed (all MIT):** `@react-three/drei` (text, outlines, `MeshReflectorMaterial` for true reflections, v9 for fiber 8), `@react-three/postprocessing` (bloom for candles and lanterns), `maath` (easing, random points), `three-custom-shader-material` (shader tweaks on toon materials). `@theatre/core` (Apache-2.0) is a visual keyframe editor for three.js; use it on the laptop to block complex camera moves, then export the keys.
- **Don't:** use realistic PBR materials, HDRIs or photo textures. Everything stays flat-coloured cards with ink edges.

## C. Animated ink map
- **What:** real geography drawn as an old hand-inked map: coastlines and rivers that draw themselves, borders that change by year, routes with a moving marker, city names lettered in.
- **Tools:** `d3-geo` (projection to SVG paths), `topojson-client`, data from `nvkelso/natural-earth-vector` (public domain) and `aourednik/historical-basemaps` (GPL-3.0 data; credit it in the description). Draw paths with rough.js or `@remotion/paths` `evolvePath()`. Sea as hatching lines (style F), never flat blue.
- **Best for:** campaigns, voyages, empires, "this happened here".

## D. Shadow-puppet silhouettes
- **What:** black cut-out figures against a glowing paper screen, lit from behind (a candle-flicker on the backlight via `@remotion/noise`). The existing puppets work: render them in pure ink with no fills, plus a soft blur on the backlight.
- **Best for:** dark stories, night scenes, violence that should be implied, not shown. Cheap and very fast to render.

## E. 2.5D painted parallax
- **What:** a public-domain painting or engraving split into depth layers, with a slow camera push that moves the layers at different speeds. Add small life: smoke, a flag, candle flicker, slow water ripple on a painted lake (a displacement filter like `water.tsx` masked to the water area).
- **Depth maps:** `DepthAnything/Depth-Anything-V2` (Apache-2.0 for the Small model; the larger models are CC-BY-NC). Runs on the laptop (its model files are on Hugging Face, which cloud sessions can't reach). Then cut 3–5 layers by depth, or use the depth map as a displacement texture on a three.js plane.
- **Images:** Wikimedia Commons public-domain works only; note each source in `release/`.
- **Best for:** stories with famous paintings or portraits; gives a "documentary" feel between puppet scenes.

## F. Engraving / woodcut lines
- **What:** everything drawn as parallel hatching like an 18th-century print. Water, sky and smoke become moving line patterns (shifted sine-wave hatching, animated on twos), which reads as water without simulating fluid.
- **Tools:** rough.js hachure fills with `hachureGap` and `hachureAngle` animated; SVG `<pattern>` of wavy lines with a moving `patternTransform`.
- **Best for:** sea voyages at a distance, storms, rain, a whole video with a "printed broadside" look.

## G. Blender plate (laptop only)
- **What:** for one hero shot that must have real fluid (a ship going down, a dam breaking far away), build it in Blender with a toon/Freestyle line render (Blender's "Line Art" modifier gives ink outlines), export a PNG sequence with alpha, and composite it in Remotion under the paper overlay.
- **Use sparingly:** one shot per video at most; keep it at a distance. The flood rule still applies to the story's main visual.

## Small loops: Lottie and Rive
For a repeating detail (a flag, a flame, a clock, birds), `lottie-web` with `@remotion/lottie`, or `@rive-app/canvas` (both MIT). Restyle any downloaded loop into ink and paper colours, or draw your own.

## Cloud vs laptop
- **Cloud session:** A, C, D, F fully; B works with `GL=swangle` (slower); E only once the depth maps exist.
- **Owner's laptop (has three.js and GPU):** everything, and much faster 3D. To use it from a cloud session, attach the laptop folder through Remote Control, or run the template there: `npm install`, then `GL=angle node scripts/render.mjs Diorama out/d.mp4 all 8`.

Previews: `previews/lake2d.jpg` (style A + `water.tsx`), `previews/flow.jpg` (style A + `flow.tsx`), `previews/d3.jpg` and `previews/d3n.jpg` (style B, day and night).
