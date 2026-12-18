# Outside tools that suit the "Vellum & Gall" paper-puppet style

Checked December 2026. Everything here is open source and installs from npm, PyPI or GitHub, which the cloud sessions can reach. Add only what a video needs; the engine already covers the basics.

## Already in the engine
- **Remotion** (github.com/remotion-dev/remotion): the video framework. Docs: remotion.dev/docs. Its list of community resources is at remotion.dev/docs/resources.
- **Rough.js** (github.com/rough-stuff/rough): the sketchy ink shapes in `ink.tsx`.
- **sherpa-onnx** (github.com/k2-fsa/sherpa-onnx): the offline speech recognition for word timings.

## Official Remotion packages worth adding
Install with `npx remotion add <name>` or npm, matching the project's Remotion version.
- **@remotion/paths**: `evolvePath()` makes any SVG path draw itself, like ink. Good for maps, routes, signatures and the label arrows.
- **@remotion/noise**: smooth random wobble for paper flutter, candle flicker and hand-held camera drift, without jitter.
- **@remotion/transitions**: ready-made wipes, slides and fades through `TransitionSeries`. Use as a base for new page-turn style transitions.
- **@remotion/captions**: caption types and `createTikTokStyleCaptions()` for word-by-word chunks; a possible replacement for our own chunking in `captions.tsx`.
- **@remotion/layout-utils**: `fitText()` and `measureText()` to size thumbnail and title words so they always fit.
- **@remotion/motion-blur**: `<CameraMotionBlur>` for fast pans or a falling object. Use rarely; it costs render time.
- **@remotion/install-whisper-cpp**: Whisper word timings, a fallback if sherpa-onnx struggles with names.
- **template-tiktok** (github.com/remotion-dev/template-tiktok): the official Remotion example of word-by-word captions from a voiceover.

## Hand-drawn look
- **rough-notation** (github.com/rough-stuff/rough-notation): hand-drawn circles, underlines, boxes, strike-throughs and highlights that animate in. Good for marking a date, a name on a document, or a thumbnail circle.
- **svg2roughjs** (github.com/fskpf/svg2roughjs): turns any SVG (a map, a coat of arms, a diagram) into rough.js style. Useful for quick props.
- **perfect-freehand** (github.com/steveruizok/perfect-freehand): pressure-style brush strokes. Good for quill lines, signatures and marker scribbles on thumbnails.
- **flubber** (github.com/veltman/flubber): smooth morphing between two shapes, e.g. a border changing on a map or a seal turning into a coin.
- **simplex-noise** (github.com/jwagner/simplex-noise.js): the noise maths if more control is needed than @remotion/noise.

## Animation helpers
- **remotion-animated** (github.com/stefanwittwer/remotion-animated): short `Move`, `Scale`, `Fade` and `Rotate` animations in a few lines. Handy for props popping in.
- **remotion-templates by React Video Editor** (github.com/reactvideoeditor/remotion-templates): a collection of free Remotion effects and text animations to borrow ideas from. Restyle anything into ink and paper; don't use the slick default look.

## Maps for history stories
- **d3-geo** (github.com/d3/d3-geo): map projections that turn GeoJSON into SVG paths; combine with rough.js for inked maps.
- **historical-basemaps** (github.com/aourednik/historical-basemaps): free GeoJSON world borders for many years in history. Great for "where and when" shots.
- **Natural Earth** (github.com/nvkelso/natural-earth-vector): clean public-domain coastlines, rivers and cities.

## 3D and other styles (see `styles.md`)
Checked December 2026 with `npm view` / `git ls-remote`; all reachable from the cloud.
- **three.js** (github.com/mrdoob/three.js, MIT): the 3D engine. Pin `three@0.170.0` with the versions below.
- **@remotion/three** (MIT for small teams, as Remotion): `<ThreeCanvas>` renders three.js frame-by-frame inside Remotion. Match the Remotion version.
- **@react-three/fiber** (github.com/pmndrs/react-three-fiber, MIT): React for three.js. **v8.18 for React 18** (our projects); v9 needs React 19.
- **@react-three/drei** (MIT): helpers (Text, Outlines, MeshReflectorMaterial, Cloud). **v9 for fiber 8.**
- **@react-three/postprocessing** / **postprocessing** (MIT): bloom for lanterns and candles, film grain.
- **maath** (MIT): easing and random-point helpers. **three-custom-shader-material** (MIT): tweak toon materials with a shader.
- **@theatre/core** + **@theatre/studio** (github.com/theatre-js/theatre, Apache-2.0 core): a keyframe timeline for three.js scenes; use on the laptop to block camera moves.
- **KhronosGroup/glTF-Sample-Assets**: test models only; our scenes use flat cut-out cards, not realistic models.
- **lottie-web** (MIT) with **@remotion/lottie**; **@rive-app/canvas** (MIT): small animated loops.
- **pixi.js** (MIT): fast 2D WebGL if a scene needs thousands of sprites (a crowd, snow, a swarm).
- **d3-geo** + **topojson-client** (ISC): map projections for the ink map style.
- **Depth-Anything-V2** (github.com/DepthAnything/Depth-Anything-V2; Small model Apache-2.0, larger ones non-commercial): depth maps for 2.5D painted parallax. Laptop only (model files are on Hugging Face).
- **Blender** (blender.org, GPL; laptop): Line Art modifier for inked 3D, only for a single hero water shot.
- Reference: **mromidev/claude-animated-shorts** uses three.js in Remotion for a cartoon look; ours replaces its look with paper and ink.

## Sound
- **pyloudnorm** (github.com/csteinmetz1/pyloudnorm): LUFS loudness measurement in Python, to check the −14 LUFS master and the effects-vs-voice gap.
- **pedalboard** (github.com/spotify/pedalboard): Spotify's Python audio effects (reverb, compressor, EQ, limiter). Could replace hand-written DSP for room reverb or a final limiter.
- **Freesound** (freesound.org, API code at github.com/MTG/freesound): a large library of real recorded effects. Use only CC0 sounds, and keep them under the voice like our own effects. Our code-made effects stay the default.

## Rules when using any of these
- Keep the owner's rules: plain hooks, names-only labels, foreign words as text with no arrow, effects under the voice, short thumbnail text.
- Restyle everything into the paper-puppet look; nothing should look like a stock template.
- Check the licence before using any asset, and note it in the release folder.
