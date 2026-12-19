# Hydroelectric Power Plant – 3D Telugu Explainer (Three.js)

A ~210 s cinematic explainer. The **voice track is the master clock**: every camera move, label, animation and light change is keyed to
the measured sentence times in `assets/audio/voice_alignment.json` (55 beats), so visuals follow the narration exactly.

```
npm install
node build.mjs src/main.js output/explainer.html   # single self-contained HTML (voice + ambience + Telugu font embedded)
```
Open `output/explainer.html` (9:16 vertical Short, stage auto-fits the window), click **Play**. Space = pause/resume.

## Structure
- `src/timeline.js` – camera segments, HUD labels, cuts (all in narration seconds)
- `src/main.js` – renderer, audio clock, per-frame state machine (day/night, spillway, gates, x-ray, flows, rotation, grid, city wave)
- `src/world.js plant.js grid.js gallery.js flows.js` – procedural valley, dam, powerhouse, towers, city, turbine gallery
- `scripts/frames.mjs` – headless stills at given times: `node scripts/frames.mjs output/explainer.html out "10,45,120"`
- Debug: `explainer.html?render` then `window.seek(t)`.

## v2 additions
City ~620 units downstream, highway + bridge from the powerhouse, moving traffic, wide night finale. See `documentation/WORKFLOW.md`.
Render arbitrary viewpoints: `node scripts/camshot.mjs output/explainer.html outdir '[[t,[px,py,pz,lx,ly,lz,fov]]]'`.
Re-align a new voice recording: `python3 scripts/align_voice.py` (see script header), then rebuild.
