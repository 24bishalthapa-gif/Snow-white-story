# The Floor at Erfurt (1184) — script and style

> **Now a long-form video:** 1920x1080, 30 fps, 3:04, with no burned-in captions. The project is in `video/` (Remotion + rough.js), the soundtrack in `audio/`, the voice timing in `voice/`, and the thumbnail and an optional subtitle file in `release/`. Rebuild with `cd video && npm i && node scripts/render.mjs Erfurt out/picture.mp4`, then `python3 ../audio/erfurt_audio.py` and mux.


Working title: **"The Peace Talks That Fell Through"**
Format: vertical 1080x1920, 30 fps. Target length 2:20–3:10, depending on your read.
Narration: ~525 words. At a brisk 3.7 words/s that is ~2:20; at a calm documentary pace (~2.8 words/s) it is ~3:05.

---

## 1. Facts (check these before recording)

Source: Wikipedia, "Erfurt latrine disaster", and the sources it cites (Erfurt chronicles of St Peter's).

- Date: 26 July 1184, Erfurt, Thuringia.
- King Henry VI (born 1165, so 18), son of Emperor Frederick Barbarossa, held a court assembly (Hoftag) there.
- Its purpose: settle the feud between Archbishop Conrad of Mainz and Landgrave Louis III of Thuringia.
- The assembly met on an upper floor of a building by St Mary's church (the cathedral provost's house).
- The wooden floor gave way under the crowd. People fell through the floor below into the latrine cesspit underneath.
- About 60 died (some accounts give more), drowned or suffocated in the pit.
- Henry and Conrad survived. They were in a stone window niche and held on there.
- Victims named in the record include Count Friedrich of Abenberg, Count Gozmar of Ziegenhain and Count Henry of Schwarzburg. **Check these three names against the Wikipedia list before you record line 21.** If any differ, swap in the names it gives.
- The cause was not written down. The script blames weight on old timber over a damp pit. That is the likely mechanism, and the script never claims more than that.

---

## 2. Visual style: "Vellum & Gall"

The toolkit's look is bright, saturated bean-head cartoons in a painted toy town. This one replaces it completely. The video looks like **a medieval chronicle that has come alive**: the 3D world is built and shaded like a woodcut page, and the people are hinged paper puppets cut from it.

**World**
- Everything sits on a vellum ground: warm cream paper grain, fibre, faint ruled lines and pricking holes. The grain is a screen-space overlay, so the paper stays still while the camera moves through 3D space, like ink moving over a page.
- No smooth gradients. Shade with **cross-hatching**: a toon shader with 3 hatch bands (clear, single hatch, cross-hatch) instead of colour ramps. Outlines are thick, slightly wobbly oak-gall ink lines that boil (redraw every 3 frames with small offsets).
- Architecture is drawn as **cutaway sections**, as in an engineer's diagram: we see the hall, the beams, the floor below and the pit as stacked layers in one vertical frame. The 9:16 format exists for this story: the camera can fall.

**Palette** (5 inks and one metal, nothing else)
| Name | Hex | Used for |
|---|---|---|
| Vellum | `#EDE0C4` | paper, daylight, skin |
| Gall ink | `#1E1712` | lines, hatching, shadow |
| Madder red | `#A3302A` | the king, the church, blood of the feud |
| Woad blue | `#3E5872` | the landgrave's side, night, cold |
| Verdigris | `#5E7F5A` | the pit: its glow, its gas, its rot |
| Gold leaf | `#C9A23A` + specular | crowns, rings, seals: a metallic material that catches the light |

The colours are flat and slightly mis-registered (offset 2–3 px from the ink line), like hand-coloured prints.

**Characters**
- **Paper puppets** with visible brass split-pin joints at the shoulders, elbows and knees. They move in held poses that snap from one to the next (animate on twos), never with smooth rubber-hose motion.
- Long faces, almond eyes and small mouths, taken from 12th-century manuscript faces, not modern cartoons. Rank shows through **height**, as in real medieval art: the king is drawn larger than the counts, and the counts larger than the servants. This is the visual key to the ending.
- No speaking mouths. When a character "talks", a red-ink scroll banner unfurls from them with no text, only squiggle lines (this keeps the toolkit's no-captions rule).

**Camera and transitions**
- Moves come from the toolkit's ease-out bursts, but the main move is **vertical**: tilt and drop through cutaway layers.
- Transitions are **ink bleeds** (black ink floods the paper and drains to the next scene) and **page-turns** for jumps in place or time.
- Lighting tells the story: warm window light in the hall → hard, cold light at the collapse → a sickly verdigris glow rising from the pit → pale dawn for the ending.

**Sound**: no march. A low hurdy-gurdy drone and a frame drum. Timber creaks are the main sound effect and rise through the escalation. At the collapse, the music cuts out completely for 1.5 s.

---

## 3. Narration + shot plan

Read the **bold lines** as your voiceover. The italic notes under them are for the picture only.

### Hook
1. **In the summer of 1184, a king called the most powerful men in Germany into one room to stop a war.**
   *Cold open on a gilded crown on vellum. Pull back: a ruled manuscript page where tiny puppet nobles walk in from the margins toward a drawn hall.*
2. **By that afternoon, about sixty of them were dead, and not one had been killed by a weapon.**
   *Swords drop out of their hands one by one and stick upright in the page. Ink bleed.*

### Setting
3. **The town is Erfurt. The king is Henry the Sixth, eighteen years old, son of the emperor Frederick Barbarossa.**
   *Erfurt as a woodcut skyline with St Mary's on its hill. Henry's puppet, in madder red, stands too tall for his throne and looks young.*
4. **And Henry has a problem.**
   *Push in on his face. Two shadows fall across him from either side.*
5. **On one side is Conrad, Archbishop of Mainz, a churchman with his own soldiers.**
   *Conrad in red and gold, mitre, a line of armoured puppets behind him.*
6. **On the other is Louis, Landgrave of Thuringia, the lord of the land around the town.**
   *Louis in woad blue, a castle on his shoulder like a hat badge.*
7. **They've been fighting over land and castles, and it's turning into open war.**
   *A map drawn on vellum. Red and blue ink spread toward each other across it and start burning little drawn villages.*
8. **So Henry does what a king is supposed to do. He orders them both to Erfurt, to settle it in front of him.**
   *Henry stamps a gold seal. Wax splashes up and becomes the town.*

### The room
9. **They meet on the upper floor of a building beside St Mary's church.**
   *The first cutaway: the building sliced open like a diagram. Hall on top, a storey below, and, faintly hatched at the bottom, something we can't make out yet.*
10. **It's the twenty-sixth of July. Counts, lords, abbots, knights. Every one of them brings his own men, because nobody in this room goes anywhere alone.**
    *Puppets file in on twos. The hall fills. Each lord brings 3–4 smaller puppets behind him.*
11. **Henry takes the place of honour, in a stone window niche. The archbishop sits beside him.**
    *The niche is drawn in solid stone hatching, completely different from the wood. Hold on that contrast.*
12. **Everyone else stands on the wooden floor, shoulder to shoulder, and the arguing begins.**
    *Red and blue scroll banners unfurl and overlap above the crowd.*

### Escalation
13. **Under their boots, the floorboards sit on wooden beams.**
    *The camera tilts down through the floor in cutaway. The beams are hatched dark with age.*
14. **Under the beams is the floor below. And under that is the one part of the building nobody has thought about all day.**
    *Keep tilting. The verdigris glow begins.*
15. **The latrine pit. Years of the building's waste, collected in a deep cesspit, out of sight.**
    *Reveal the pit: a deep stone shaft, its surface a flat sheet of verdigris with slow bubbles. Faint hatched fumes curl up between the beams.*
16. **Upstairs, the voices get louder. More men squeeze in to hear.**
    *Back up to the hall. More puppets enter; the crowd packs tighter. First creak.*
17. **The beams were built to hold a room. Not a crowd this size, standing over a damp pit, for hours.**
    *Macro on a joint: the wood fibres are drawn as hatching lines that start to separate, one at a time.*

### Collapse
18. **Then the floor goes.**
    *Music cuts. 1.5 s of silence apart from one crack. Every puppet freezes mid-gesture.*
19. **Not a plank. The whole floor. It smashes down onto the storey below, and that floor can't take it either.**
    *Dutch tilt. The camera drops with them through both cutaway layers in one vertical fall. Paper splinters fly as ink sprites.*
20. **Dozens of men in their best robes, rings and sword belts fall straight through, into the pit.**
    *Verdigris splash in flat 2D sprites. Gold rings tumble and glint on the way down.*

### Mystery → mechanism
21. **Wait, why didn't they just climb out?**
    *Hold on the pit's edge: smooth, wet stone walls, no handholds.*
22. **You see, a cesspit isn't a puddle. It's deep, soft at the bottom, and the air above it is barely breathable.**
    *A cross-section diagram of the pit, drawn like a chronicler's illustration, with depth marks along the side.*
23. **The men landed on top of each other. The ones underneath were pinned. The ones on top had nothing solid to stand on, and nothing to grab.**
    *Layered puppets, shown as a diagram rather than graphically. Hands reach for smooth walls.*
24. **And the timber kept coming down on top of them.**
    *Beams fall into frame from above, in silhouette.*
25. **Think of falling through ice, except the water is thick, and forty other people fell in with you.**
    *Hold on a single gold ring sinking slowly through verdigris.*

### Cost
26. **Chroniclers counted around sixty dead.**
    *A manuscript page fills with a column of ink tally marks.*
27. **Among them were Count Friedrich of Abenberg, Count Gozmar of Ziegenhain, and Count Henry of Schwarzburg, men from some of the oldest families in the region.**
    *Three coats of arms are painted onto the page, then crossed through in ink.*

### Payoff
28. **And the king? Henry survived. So did Archbishop Conrad.**
    *Ink bleed up from black to reveal the hall from below: a gaping hole and two figures in the stone niche.*
29. **When the wooden floor fell away, the stone niche they'd been given as an honour stayed where it was. They held on there, above the pit, until they could be brought down.**
    *Henry and Conrad cling to the niche. Their puppets, drawn larger by rank, now look small against the hole.*
30. **Henry left Erfurt soon after.**
    *Page-turn to a pale dawn road. One small red puppet rides away.*
31. **The meeting was called to stop powerful men from killing each other. In the end, nobody drew a sword. The building did it for them.**
    *Back to the swords from the opening, still stuck upright in the page.*
32. **And who lived and who died came down to one thing: who was important enough to be given a seat by the window.**
    *The final frame: the cutaway diagram complete. Stone niche at the top, empty pit at the bottom. Cut on the last word.*

---

## 4. Voice notes
- One narrator, no character voices.
- Dry and serious. The irony works because you **don't** play it for laughs. No smirk on "latrine" or "pit".
- Leave real pauses at: after line 2, before line 18 ("Then the floor goes."), and before line 32. These are where the picture does the work.
- Line 18 should be the quietest line in the video.
- Record as one take or one file per section (Hook / Setting / Room / Escalation / Collapse / Mechanism / Cost / Payoff). Either works. I'll time the shots to your audio.
