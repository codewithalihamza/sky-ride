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

## Additional environments

- [x] Keep Cloud Kingdom as the free default and add Neon City, Sunset Valley and Frozen Heights with independent lighting, fog, scenery, particles, track palettes and ambient mix settings.
- [x] Reuse the seeded procedural track and gameplay item systems with per-environment track materials.
- [x] Preview, unlock and equip worlds through offline coin progression; migrate selected-world saves through all four environment IDs.
- [x] Build only the selected environment scenery, dispose its scene objects when switching, and retain the capped track pool.
- [x] Verify each environment switch and equipment flow in serial mobile browser tests.
- [ ] Profile frame rate, audio mix and graphics quality on a midrange Android device.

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

## Complete mobile interface

- [x] Add animated branded splash and a portrait main menu with a live Zephyr / Cloud Kingdom scene and coin / crystal balances.
- [x] Add rotatable Three.js rider and hoverboard previews using the existing renderer; include three Zephyr suit finishes and preview locked boards before spending earned coins.
- [x] Add selectable Cloud Kingdom, Neon City, Sunset Valley and Frozen Heights environments with live scene previews.
- [x] Add compact score, distance, coins, power-up, gravity status and touch-control HUD.
- [x] Add pause, settings, resume, restart, end-run and home navigation, final results and new-record animation.
- [x] Add persisted sound, haptics and reduced-motion settings; bundle the licensed Oxanium font locally.
- [x] Add local achievements, daily challenges with once-only crystal claims, cumulative statistics and top-five personal scores.
- [x] Add five-step interactive 3D practice tutorial with touch buttons and keyboard controls.
- [x] Add safe-area layout, 48px minimum touch targets, focus indicators, reduced-motion transitions and Capacitor Android back-button routing.
- [x] Reuse one canvas and one animation loop; stop scene rendering on pause, results, information screens and app backgrounding.
- [x] Correct the existing hair offset for the close-up rider preview and preserve source geometry.
- [x] Verify ESLint, 23 Vitest tests, TypeScript / Vite production build, and 7 serial Chrome Playwright tests covering all screens, navigation, purchases, persistence, tutorial, pause/resume/restart and backgrounding.
- [x] Inspect interface screenshots in `docs/screenshots/interface-home.png`, `interface-garage.png` and `interface-results.png`.
- [ ] Verify native Android hardware back-button events, haptics, display cutouts and midrange-device frame rate on a physical device.

Validation notes: browser WebGL tests run with `npm run test:e2e -- --workers=1`; concurrent GPU contexts produced shader validation errors on this host, while the serial suite passed. Vite still reports its large main-bundle advisory (approximately 787 kB uncompressed). The game remains fully offline; daily challenges use the device's local calendar. Rider choices are Zephyr suit finishes, and environment choices are four distinct local worlds.

## Audio and effects polish

- [x] Generate and bundle an original 32-second instrumental menu / gameplay loop and an original separated gameplay sound-effects pack as local WAV files in `src/assets`; load with Howler.js sprites and no runtime URLs.
- [x] Add independent background music, effects, haptics and reduced-motion preferences, stored with the offline profile.
- [x] Wire coin, jump, landing, gravity, engine, boost, shield, collision, pickup, menu and game-over feedback; Haptics uses Capacitor on supported devices.
- [x] Pause effect playback and music on pause, app background and game over; resume music only after explicit continue or a fresh ride.
- [x] Pool hoverboard trail meshes and particle instances; add instanced speed lines, landing ring, gravity ring and shield aura.
- [x] Honour reduced motion for rider / environment animation and transient effects; keep gameplay functional.
- [x] Verify ESLint, 23 Vitest tests, TypeScript / Vite build and 7 serial Playwright tests. Confirm no HTML5 audio pool warnings in the final browser run.
- [ ] Physical Android listening, haptics and frame-rate validation remains device dependent.

Audio provenance: `sky-ride-ambient.wav` (original instrumental game cue) and `sky-ride-fx.wav` (original game sound-design cue pack) were generated for this project using the OpenAI Sound plugin. Project-created recordings; no third-party samples. The `music` Howler sprite is authored from the 32-second cue; effect sprite cue starts / durations are documented in `src/services/feedback.ts`.

## Offline progression and rewards

- [x] Add versioned v2 save data through Capacitor Preferences on Android and the Capacitor-compatible localStorage adapter in browser development.
- [x] Validate and normalize save fields, migrate legacy progress, back up malformed data for recovery, and confirm destructive progress resets.
- [x] Persist wallets, run totals, unlocked/equipped items, achievements, deterministic local-date challenges, tutorial completion and audio / graphics settings.
- [x] Add offline character, board and environment selection with live 3D previews, prices, ownership state and equipped indicators.
- [x] Require an explicit unlock action after preview; atomically deduct earned coins, unlock and equip. Repeated reward claims are blocked by save state.
- [x] Add achievement and daily reward claims, plus gameplay coin and crystal progression.
- [x] Verify ESLint, 26 Vitest tests, TypeScript / Vite production build, and 4 serial interface Playwright tests after updating obsolete screen-label and locked-achievement assertions. The full 9-test e2e suite was not rerun after those final assertion updates.
- [ ] Complete the final serial Playwright rerun and validate native Android persistence and lifecycle behavior on device.
