# Animation styles: pick one per video (or mix per scene)

**Read `identity.md` first.** The channel's angle (the Case Files: an archivist's desk, a paper world on it, "you" inside the story) comes before any style. The default world is now **L. Lantern Box**; the styles below are the other "objects on the desk" that a scene can switch to when it needs them or when a look gets boring.

The channel's signature is paper and ink. Every style below keeps that: vellum texture, ink outlines, a warm grade and animation on twos. The style changes **how the world is built**, so that scenes the puppet engine can't carry (a lake, a mountain pass, a frozen river, a fleet at anchor, a battlefield across fields) still look right.

Choose at script time: read the shot notes, find the hardest shot, and pick the cheapest style that does it well. Write the choice in the script's style note. Styles can be mixed: a 3D lake shot cut between 2D puppet scenes works, because both share the same paper overlay and grade.

## Quick choice

| The story's key visuals | Style | Where it runs |
|---|---|---|
| Places with people in them, streets, rooms, close-ups of key objects; the desk, the case card, the host | **L. Lantern Box** paper diorama in real light (`templates/lantern3d`) (default) | Laptop for finals (cloud is slow: about 2.4 s a frame); cloud for previews |
| Explanations, diagrams, quick people scenes, a page in the file | **A. Vellum & Gall 2D puppets** | Cloud |
| Same, plus a calm lake, river, moat or harbour seen from the side | **A + 2D Lake** (`water.tsx`) | Cloud |
| Water that moves: a whirlpool, waterfall, draining lake, flooding mine or cellar, geyser; anything seen above and below ground | **A + flow kit** (`flow.tsx`) | Cloud or laptop |
| Landscapes in depth: lakes, valleys, ice, a fleet, a castle on a hill, a camera flying over country | **B. 3D paper diorama** (`templates/diorama3d`) | Cloud (slow) or laptop (fast) |
| Wars, borders, journeys, routes, "where and when" | **C. Animated ink map** | Cloud |
| Dark or eerie stories: plague, executions, ghosts, night | **D. Shadow-puppet silhouettes** | Cloud |
| Stories told by real period paintings or engravings | **E. 2.5D painted parallax** | Laptop for the depth maps, then cloud |
| Water as pattern: rain, sea, smoke, a storm at a distance | **F. Engraving/woodcut lines** | Cloud |
| One hero shot of realistic water (only if `flow.tsx` can't carry it) | **G. Blender plate** composited in | Laptop only |
| A "model" or reconstruction the archivist built; a modern-feeling scene | **T. Toon 3D** (capsule people, ink outlines, `templates/toon3d`) | Cloud |

Floods, tidal waves and large crashing water are still out, whatever the style (CLAUDE.md). Calm water, ripples, reflections, rain and distant sea are fine, and so is contained moving water (whirlpool, waterfall, draining, a shaft or room filling).

---

## L. Lantern Box (default world): paper diorama in real light
- **What:** the paper puppets and props of style A, printed on cards with a white scissor edge and paper fibre, standing in a real 3D set on the archivist's desk. Wings of house flats in depth like a toy theatre, a curved painted sky card, moon and clouds hanging on threads, cobbled base board. A low warm key light throws long shadows of every cut-out; street lamps are real point lights with bloom; haze in depth; dust in the lamp light; shallow depth of field like a macro lens on a miniature. One gold-leaf object per story (a real metal material with a glint).
- **Template:** `templates/lantern3d/` (composition `LanternDemo`, 1080×1920, 12 s). Preview: `previews/lantern.jpg`. Copy the folder, `npm install`, then edit `src/Demo.tsx`:
  - **Art:** any SVG drawn with the 2D engine (`src/lib/ink.tsx`, `puppet.tsx`, `props.tsx`, copied from `turk-1770`), plus `<text>` for lettering. Poses, `walk`, `mouth` and boil work as in 2D.
  - **Cards:** `useCards(f)` lists every card: `id`, `box` (x0, y0, w, h of the art in SVG units), `art`, `u` (world units per SVG unit), `position`, optional `rotation`. The art's (0,0) is the pivot, so puppets drawn with feet at y=0 stand on the floor. `res` sets texture sharpness (2 is enough; 2.4 for text cards), `border: 0` for cards that shouldn't have a cut edge.
  - **Camera:** `SHOTS`: each shot `{a, b, keys}`; keys `{f, p, l, fov, focus, blur}` glide with smootherstep; a new shot is a hard cut. `focus` is the depth-of-field point (put it on the eyes or the gold object), `blur` the bokeh size (wides 1–2, medium 4–5, close-ups 6).
  - **Light:** `<Lights preset="dusk" | "lamp">`, `<LampGlow at=… flicker=…>`, `<Dust>`.
- **Case Files kit:** `src/stage/casefile.tsx` (case card with slamming stamps, choice cards, name tags, `slide()`), demo `src/KitDemo.tsx` (composition `KitDemo`, 7 s), paper foley in `audio/paper_sfx.py` and the example mix `audio/kit_mix.py`. See `identity.md` section 3b.
- **How it works:** `<CardArt>` renders the SVG off screen in the normal Remotion tree, paints it onto a canvas shape by shape (synchronously, so renders are deterministic), adds the cut edge and fibre, and asks three.js to draw again. `<PaperCard>` is the lit, shadow-casting card. A card repaints only when its SVG changes, so held poses are free.
- **Rules learned on the demo:**
  - Wing flats must not block the subject: check every medium shot in a still and move the flat sideways, not the camera into it.
  - A vertical frame is narrow: a wide card on the desk needs fov 40 and some distance.
  - Gold: keep the glint light small (intensity under 0.5, distance under 1). Strong lights blow the paper to white.
  - A cylinder lies flat by default (axis Y); don't rotate a coin or seal by −90° on X.
- **Rendering:** `node scripts/render.mjs LanternDemo out/demo.mp4 all 4`; quick preview `SCALE=0.5 node scripts/render.mjs …`; one still `… out/s.png <frame>`; `REMOTION_DRAFT=1` drops the depth of field for fast timing checks. Laptop: `GL=angle`.
- **Measured speed in the cloud (December 2026, software GL, 4 CPUs):** half size about 2 s a frame (12 s demo in about 12 min), draft half size 1.6 s, full 1080×1920 about 2.4 s a frame. Of a half-size frame, depth of field is about 0.9 s, shadows 0.5 s, bloom 0.3 s. So a 2-minute Short at full size is about 2.5 hours in the cloud: **render finals on the owner's laptop** (RTX 4050, `GL=angle`), which should be many times faster (measure it on the first video and note it here). Scenery cards use `freeze: true` (painted once); only puppets repaint.
- **Versions:** as style B, plus `@react-three/postprocessing@2.16.6`, `postprocessing@6.36.6`, `roughjs@4.6.6`.

## T. Toon 3D (capsule people)
- **What:** rounded capsule bodies, big round heads, stick limbs, white eyes with small pupils, a line mouth, ink outlines (inverted hull), toon-shaded buildings with ink edges, lit windows, lamps with glow, warm haze and long evening shadows. Built from scratch in Remotion + three.js as a technique test (December 2026), not copied from any channel.
- **Template:** `templates/toon3d/` (compositions `ToonTest` 1080×1920 and `ToonTestLow`). Preview: `previews/toon3d.jpg`. Cloud speed: about 3.7 fps at full size.
- **Use in the identity:** as a "model" the archivist built, or for a modern scene; in the desk frame it reads as a different object, not a different channel. Gaps vs a polished toon channel: textures, fire escapes and street clutter, bloom and lens blur (add from `lantern3d/src/stage/world.tsx`).

## A. Vellum & Gall 2D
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
