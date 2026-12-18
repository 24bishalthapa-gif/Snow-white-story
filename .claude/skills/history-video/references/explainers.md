# Ways to explain things on screen (vary them between videos)

Use one only when the story needs an explanation the plain picture can't give. Keep it in the paper-and-ink look.

| Need | Option | Source |
|---|---|---|
| Cutaway or "how it worked" | Section drawing with hatching, the camera tracking the part that matters (like the Erfurt hall and beam close-up) | rough.js: https://github.com/rough-stuff/rough |
| What was hidden inside something | A cutaway: the object's front slides or fades away to show the mechanism or person inside, the camera pushing in (Turk cabinet with the operator) | Remotion + rough.js |
| Something happening above and below ground | One tall cutaway world, the camera travelling down through it (`Section`, `Level`, `Pour`) | `lib/flow.tsx` |
| Flow that changes direction | Arrows running along the river on a map, stopping, then turning red and running back (`FlowArrows`) | `lib/flow.tsx` |
| How many people, how many trips | Rows of small figures that ink in as they are saved or lost (`HeadCount`) | `lib/flow.tsx` |
| Two sums of money | Two ink bars at the same scale, split by who paid (`InkBar`) | `lib/flow.tsx` |
| Two sides blaming each other | Two documents side by side, one drawing each; if the evidence was lost, let water or ink wash over both | paper panels + `WaterBody` |
| An invisible force | A close-up with a simple field drawn as ink lines (Turk magnets under the board) | rough.js |
| Map, route, borders | An old-map style drawn from real geography, inked with rough.js | Natural Earth data: https://github.com/nvkelso/natural-earth-vector, drawn with d3-geo: https://github.com/d3/d3-geo |
| Numbers (dead, cost, distance) | A tally on parchment, or an ink bar chart drawn by hand | rough.js; d3-scale: https://github.com/d3/d3-scale |
| Timeline or family tree | A scroll unrolling with hand-lettered dates; a tree drawn on the page | Remotion + rough.js |
| A single diagram with steps | Numbered ink callouts that appear one at a time; one arrow per step | `labels.tsx` with `kind: 'title'` |
| Complex motion graphics | Lottie animations inside Remotion | https://github.com/airbnb/lottie-web with `@remotion/lottie` |
| Captions or other Remotion techniques | Remotion's official skills | https://github.com/remotion-dev/skills |

Starting points the owner gave: https://github.com/mromidev/claude-animated-shorts (story formula and cartoon-toolkit ideas; we replaced its visual style with our own) and https://github.com/remotion-dev/skills.
