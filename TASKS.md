# Sky Ride tasks

## Initial build

- [x] Initialize strict TypeScript, Vite, Three.js and Capacitor project.
- [x] Implement offline endless hoverboard run, swipe controls, gravity switch, pickups, hazards, scoring and unlocks.
- [x] Add procedural floating track and stylized portrait UI.
- [x] Add unit and browser tests.
- [x] Place the supplied visual reference at `docs/reference/sky-ride.webp`.
- [x] Generate the Android native project and lock it to portrait orientation.
- [x] Pass ESLint, Vitest, Playwright in Chrome, production build, and Capacitor Android sync.
- [ ] Build a signed Android release on a machine with Android Studio and SDK.

## Next polish

- [ ] Add original local GLB character and environment assets.
- [ ] Profile on a midrange Android device and tune rendering quality.

## Cloud Kingdom environment

- [x] Build a gradient sky, atmospheric fog, sun and fill lighting, and instanced cloud banks.
- [x] Add segmented grassy islands, rock foundations, trees, bushes, grass, mountains, waterfalls, distant structures, and animated flying cars.
- [x] Build a continuous three-lane 3D track with turquoise outer lanes, orange center lane, white markings, segmented borders, elevation curves, ramps, and energy details.
- [x] Keep the rider and pickups aligned to the procedural road surface and preserve gravity switching.
- [x] Scroll and recycle island scenery during runs for endless parallax.
- [x] Capture and inspect phone and desktop WebGL previews in `docs/screenshots/`.
- [ ] Measure frame rate and adjust quality on a midrange Android device.

## Playable character

- [x] Replace the simple rider with original detailed Three.js character and aerodynamic hoverboard geometry.
- [x] Add blended hover, lane lean, gravity switch, running, jump, landing, duck, collision, and victory animation states.
- [x] Add board core, pulsing thrusters, and energy trails.
- [x] Add cinematic character preview and optional local GLB loader.
- [x] Add reproducible Blender Python character, rig, action, and GLB export script.
- [ ] Run the Blender pipeline and inspect the exported GLB (Blender is not installed in this environment).

## Endless procedural track

- [x] Add seeded segment plans for straight, curves, slopes, ramps, bridges, gaps, platforms, gravity gates, alternative paths, boosts, and coin trails.
- [x] Add entry and exit transforms, lanes, collision surfaces, spawn points, gravity modes, difficulty, and reaction distance metadata.
- [x] Guarantee safe lanes, generate ahead, and recycle a fixed number of segment roots.
- [x] Add visible gap sections, moving platforms, boosts, narrow bridge details, and gravity gates.
- [x] Test deterministic generation, connectivity, route safety, difficulty, reaction distance, and bounded pool behavior.

## Obstacles, collectibles, and power-ups

- [x] Add distinct energy barriers, rotating gates, floating rocks, jump barriers, duck barriers, and gravity hazards to procedural item plans.
- [x] Add animated coin, rare crystal, and four themed power-up pickups with segment reuse.
- [x] Implement collision profiles, near misses, magnet range, shield charge, speed boost, duration refresh/expiry, and double-score behavior.
- [x] Add coin, distance, gravity, near-miss, and combo scoring plus HUD power-up timers.
- [x] Add sound and haptic hooks for pickups, crystals, shield saves, near misses, and power-ups.
- [x] Test obstacle profiles, pickup timer refresh/expiry, shield consumption, magnet reach, and score multipliers.
