# Problems we hit and how they were fixed (Erfurt 1184)

| Problem | Fix |
|---|---|
| Hugging Face, alphacephei and openaipublic model downloads blocked by the proxy | Use sherpa-onnx models from GitHub releases (`k2-fsa/sherpa-onnx` → asr-models). |
| Line splitter looped forever on apostrophes ("they've") | Normalise words to letters and digits only; bounded search with a clear error. |
| Thumbnail text "Failed to fetch" (Google Fonts) | Download woff2 files to `public/fonts`; load them with FontFace + delayRender. |
| React error #130 | A component was imported from the wrong file (Sword lives in puppet.tsx). |
| Thin page-edge strip on every frame | The transition edge started at −1; start it at −9999 (off screen). |
| Pit liquid visible before its reveal | Draw the cover after the liquid layer, i.e. on top. |
| People rendered below the pit floor | Keep y positions inside the pit bounds (SURF + 24..54). |
| Label underline showed dash artifacts before the letters | Use a CSS `scaleX` div instead of an SVG dash with vector-effect. |
| Labels off the frame edge or overlapping each other | Check every label in a still; use `screen: true` with screen pixels when the camera is still. |
| **Owner: effects drowned the voice around the collapse** | Voice-priority ducking (effects −10 dB, music −14 dB under voice); lower crowd murmur; re-measure in 0.5 s windows. |
| **Owner: too many labels (window seat, floor…)** | Names only, on first appearance. Arrows for explanations only when truly needed. |
| Vertical: name labels collided with the captions | Move the camera so labelled things sit above y ≈ 1100. |
| Captions lit several words yellow at once | Highlight only the most recently started word. |
| Thumbnail puppet pose looked broken | Use simple poses (small arm angles); check at full size. |
| Shorts cover text cut off in the feed | Keep text inside the middle 1080×1350. |

Speed: about 16 fps on simple scenes and about 5.5 fps on crowded ones at concurrency 4. A 3-minute video takes 11 to 17 min to render, so run it in the background.

## Köpenick 1906 (owner feedback, all fixed in v2)
| Problem | Fix |
|---|---|
| **Owner: hook felt flat, then the rewrite felt "typical AI"** | Plain hook: the whole story in 1 to 2 sentences, then a tagline line. No slogan triplets. |
| **Owner: Shorts captions too central** | `top: 1430` in `captions.tsx`. |
| **Owner: effects a bit loud** | Effects ≥14 dB under the voice, −4.5 dB extra dip in speech; about 4 dB lower overall. Kept, not removed. |
| **Owner: didn't understand "Köpenickiade"** | On-screen `note`/`title` label with a short meaning, no arrow. Same for pfennig. |
| **Owner: long-form thumbnails had too much text** | 1 to 3 words (FAKE CAPTAIN), tagline into the title, 4 options to choose from. |
| ASR misspelled names (Voigt → "Feucht/Voycht", Köpenick → "Kupinik") | `voice/anchors.txt` with the ASR spellings for `lines.py`, plus a `FIX` map in `captions.tsx`. |
| Vertical framing too small | Vertical keys at about `z*0.9`, not `z*0.62`; override per scene when needed. |
| Rifle salute arm crossed the face | Salute with the back arm (`{la:160, le:115, hd:-3}`). |
| MP4s too big to copy to the laptop (>25 MB), GitHub release blocked | Deliver MP4s as thread attachments. |

## The Turk 1770 (Long + Short pair, owner's own MP3s)
| Problem | Fix |
|---|---|
| ElevenLabs blocked by the proxy, then 401 "invalid key" | Environment allowing `api.elevenlabs.io`; key via the credential form. When it still failed, the owner voiced the scripts and uploaded MP3s. |
| `lines.py` "no match" on lines that start with years | ASR spellings in `anchors.txt` ("In eighteen oh nine"); `ANCHOR_WORDS=4` when two lines start alike. |
| Two voiceovers in one project | `mk()` in `timing.ts` → `TL` and `TS`; separate `voice/long`, `voice/short`; `SHORT=1` in the mixer. |
| Puppet arms crossed in an X | Two-bone IK: the bend sign per arm (reach arm +1, pipe arm −1). |
| Hall wall/floor edges showed in the vertical frame | Make sets much taller than the 16:9 view (wall to y −2200, floor to +2200). |
| A crate scene left the machine floating | Show the whole object intact; animate the crate, not the contents. |
| freezedetect flagged 2–7 s held shots | Add slow camera drift keys across every still shot. |
| A candle prop sat behind the Short captions | Nothing important below y ≈ 1350 in the Short; remove or move props. |
| Thumbnail text over the face | Put the words on the empty side; circle the hidden detail (thumbnail A "FAKE ROBOT" won). |
| Lakes and calm water looked impossible in 2D | `lib/water.tsx` (SVG displacement reflection) or the 3D diorama template; both tested. |
| 3D in cloud headless Chromium | `chromiumOptions.gl = 'swangle'`; three.js camera far must exceed the sky sphere radius. |

## Lake Peigneur 1980 (Long + Short pair, made outside this repo)
| Problem | Fix |
|---|---|
| The session couldn't find this skill, so the video was made in a flat vector style instead | Stop and tell the owner first. Open the session on this repo. The parts the owner liked are now in `lib/flow.tsx`, in our own style. |
| Fresh water was the same green as the fields | Keep water blue-green or blue-grey and the land brown or olive. Check in a small still. |
| The waterfall ran through solid ground | Make the crater wall steep (`crater()` does) and start the fall at its lip. |
| Trees on a collapsing bank froze halfway down the cliff | Tip them towards the hole, and let the hole grow a little past the last object so everything clears. |
| Distant trees looked like mountains | Low, small bumps for flat country. |
| A geyser was a thin puff at the top only | Fill the whole column, not just the tip. |
| Vertical frame showed the end of the whirlpool and the ground | Bigger radius (`R={2100}`) and ground drawn to y 2400. |
| Muddy water looked like wood grain on the thumbnail | Push the water blue-green on thumbnails even if it is brown in the video. |
| One bad second in a finished 3:38 render | `scripts/splice.py` instead of a full re-render. |
| Joining clips gave a one-frame timing slip | Check every timestamp after a join; `splice.py` does. |
| Sources disagreed on numbers (depth, miners, waterfall height) | Say "about" in the script, list the disagreement in the facts block, and use the earliest news report for money and dates. |
| A question marked "unresolved" in the sources was stated as fact on some sites | Give both sides and say it was never settled. |
| `render.mjs` only knew the cloud's Chrome path | `scripts/browser.mjs` finds Chrome on Windows, Mac or cloud; `CHROME=<path>` overrides it. |
| Git on Windows: "Filename too long" | Clone into a short folder path, or use `git -c core.longpaths=true`. For a quick look: `--depth 20 --filter=blob:none` and a sparse checkout of `.claude`. |
