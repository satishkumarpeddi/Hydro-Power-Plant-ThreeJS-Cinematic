# Workflow – Hydro Power Plant cinematic (Three.js)
Voice track (`assets/audio/voice.mp3`, 209.57 s) is the master clock; all timing lives in `assets/audio/voice_alignment.json` and `src/timeline.js`.

## World layout (units ≈ metres/2)
- Reservoir z<0, dam z 0–36 (crest y 50), powerhouse axis (-30, *, 49), tailrace → river downstream (+z).
- **City centre `CITY={x:60,z:620}` (world.js)** – ~620 units from the dam; terrain extended to z≈920, hills behind the city start at z 790.
- **Transmission line**: towers z 84…504 (grid.js), ends at the city edge.
- **Roads (v2)**: `ROAD_MAIN` (dam toe → city, ~560 long) and `ROAD_BR` (powerhouse apron → bridge over spill channel → joins main road), in world.js.
  `roadData()` builds a smoothed height profile; `H()` cuts/fills the terrain along it (banks, embankments); `roads.js` draws asphalt (lane markings), shoulders, bridge deck/parapets/piers, lamp posts, 34 cars/trucks with head/tail lights (time-driven, deterministic).
- Camera keys with z ≥ 300 are shifted +170 (`SZ` in timeline.js) so the old city path follows the moved city.

## Finale (205.1 → 209.57)
City → swing over road & towers → wide night shot: dam in the foreground, glowing road and city far down the valley.

## Tunables
`CITY`, `ROAD_MAIN/ROAD_BR`, `RW` (road half-width) in world.js; `NC` cars, lamp spacing in roads.js; finale keys in timeline.js.
Debug: `window.__cam=[px,py,pz,lx,ly,lz,fov]; window.seek(t)` (see `scripts/camshot.mjs`).
