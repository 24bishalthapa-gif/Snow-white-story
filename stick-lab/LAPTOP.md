# Rendering stick-lab on your own laptop (much faster than the cloud)

The cloud machine has no graphics card, so every frame is drawn in software (about 3 s a frame at full size).
A laptop with a graphics card usually does the same frame 10–20 times faster.

## One-time setup (about 15 minutes)
1. Install these three free programs, each with the default options:
   - Git: https://git-scm.com/downloads
   - Node.js (the "LTS" version): https://nodejs.org
   - Python 3: https://www.python.org/downloads (on Windows tick "Add python.exe to PATH")
2. Open the Claude desktop app, go to the Claude Code tab, choose a normal folder (for example Documents\videos)
   and paste the prompt below. Claude on the laptop does the rest.

## The prompt to paste on the laptop
```
Clone https://github.com/24bishalthapa-gif/Snow-white-story into this folder and check out the branch
claude/eager-davinci-6h2so7. Then in stick-lab/video run "npm install". Then download the free 3D assets with:
  python stick-lab/tools_get_ph.py 1k model:modular_factory_facade model:modular_chainlink_fence model:street_lamp_01 model:flood_lights model:security_camera_01 model:concrete_road_barrier model:metal_trash_can model:barrel_stove model:utility_box_01 model:old_military_crate hdri:rogland_clear_night hdri:meadow_2 tex:asphalt_02
  python stick-lab/tools_get_ph.py 2k model:dandelion_01 model:grass_medium_01 model:rock_moss_set_01 model:food_apple_01 model:rubber_duck_toy model:flower_gazania tex:forest_ground_04 tex:grass_path_2
Then test the speed: in stick-lab/video run "node scripts/render.mjs Tiny out/test.mp4 0-59 4" and tell me how
many seconds it took. Read stick-lab/LAPTOP.md first.
```

## Rendering a video
From `stick-lab/video`:
- a full video in one go: `node scripts/render.mjs Tiny out/tiny_video.mp4 0-494 4`
- then add the sound: `ffmpeg -i out/tiny_video.mp4 -i public/tiny_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -shortest ../tiny_final.mp4`
  (or run `bash scripts/chunks.sh Tiny 495 ../tiny_final.mp4` in Git Bash, which does both and can resume)

The scripts notice they are not in the cloud and switch to Remotion's own browser and the graphics card
(`gl: angle`). If a render looks wrong or black, try `GL=vulkan` or `GL=egl` before the command (Git Bash), or
`set GL=vulkan` first (Windows Command Prompt).
