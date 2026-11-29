# Workshop Sorter film

A 30-second 3D simulation of the robotic version of the station: an SO-101 arm with a wrist camera picks each item from the intake tray, turns it in front of the station camera until the barcode reads, then drops it in **Counted** (count +1, logged) or, if the barcode isn't registered, sets it aside and alerts the manager's phone.

- `index.html`: plays the film live in the browser, with play/pause and a scrubber. Serve the folder over HTTP (for example `npx serve .`) and open it; `file://` can't load the meshes.
- `workshop-sorter-sim.mp4`: the rendered video (1920×1080, 30 fps, with scanner sound effects).
- `workshop-sorter-demo-60s.mp4`: the 1-minute demo: the title card, real SO-101 footage from the hackathon (grip, pickup, inspection, release, empty-wrapper trial) and then the simulated scan, count and unknown-item loop.
- `render.mjs`: renders the MP4 frame by frame. Every frame is a pure function of time, so renders are exact.

```
npm install
FFMPEG=/path/to/ffmpeg npm run render
```

Rendering needs Google Chrome and an ffmpeg build with libx264.

## How it's built

- **Arm**: the real SO-101 follower with wrist camera (`so101/`), from TheRobotStudio's [SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) URDF and STL meshes (Apache-2.0), loaded by a small URDF reader in `robot.js`. The motion comes from inverse kinematics within the arm's joint limits. The tool can't point straight down above about 9 cm, so grasps come in at 45°.
- **Scene** (`film.js`, `props.js`): the layout follows the real station photo (`real.webp`): the arm behind the blue tray, a webcam on a gooseneck to the right, the laptop and desk clutter. The snacks are generic stand-ins, and each one has a valid EAN-13 barcode on the back.
- **Overlays**: the station result card, logs rows, catalog prints and manager chat reuse the app's own styles (Archivo Black, Courier Prime, curtain red).
