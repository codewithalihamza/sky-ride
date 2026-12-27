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
- [ ] Profile on a physical midrange Android device; browser emulation is not a device benchmark.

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

## Mobile performance pass

- [x] Add Low / Medium / High / Auto graphics settings with capped device pixel ratio, adaptive Auto resolution, quality-scaled particles and scenery, and shadow controls.
- [x] Batch pickups, track edge details, static island / sky scenery and traffic meshes; reuse cached track geometry/materials and pool segment roots and transient effects.
- [x] Reduce repeated allocations in frame updates, limit HUD refresh frequency, skip distant segment animation work, and keep selected-world assets lazy and local.
- [x] Add a development-only F3 / `?perf=1` overlay for FPS, frame time, renderer calls and triangles, visible objects, renderer geometry / texture counts, DPR and browser-provided memory information.
- [x] Handle WebGL loss / restoration and stop rendering while backgrounded; verify resume behavior in browser tests.
- [x] Run the serial browser suite, including environment cycling and a 45-second mobile viewport gameplay session; check geometry cleanup after repeated environment switches.
- [ ] Benchmark Low / Medium / High on actual low-end and mid-range Android devices, including sustained sessions, thermal behavior, and native lifecycle restoration.

Browser-only performance evidence (Playwright Chromium on the development host, 390Ã—844 emulated viewport; not an Android hardware benchmark): 49 periodic gameplay samples averaged 60 FPS, minimum 60 FPS, with reported frame time max 16.7 ms. Final sample: 472 draw calls, 114,678 triangles, 453 visible scene objects, 335 geometries, 5 textures, DPR 1.00, and 39 MB JS heap. Five cycles through the four environments reduced renderer geometry count from 340 to 335. Gameplay-session renderer geometry count varied by +31 between first and last periodic samples while JS heap fell 6 MB; this can include segment-plan variation and object-pool warm-up, so it does not prove a steady-state Android memory trend. The project has no raster texture pack or bundled GLB to compress; local procedural CanvasTextures remain small, and the optional rider GLB is idle-loaded only when the local file exists. Production build still reports an 801.8 kB main JS chunk and bundles 1.92 MB effects plus 6.14 MB ambient WAV files; audio is a significant download-free startup/storage footprint and was not transcoded in this pass.

## QA review (2026-12-28)

- [x] Expand deterministic track QA to 50,000 generated segments over 25 seeds, checking connected transforms, safe lanes, gravity-route hazards, item bounds, power-up count, and collectible spawn consistency.
- [x] Add Playwright checks for four portrait sizes (320×568, 360×800, 390×844, 430×932), swipe input, horizontal overflow, external requests, and browser errors.
- [x] Fix missing local favicon discovered as repeated browser 404s.
- [x] Run ESLint, TypeScript production typecheck/build, Vitest, and serial Playwright suite: lint passed; 29 Vitest tests passed; build passed; 12 Playwright tests passed.
- [x] Re-run full serial Playwright suite after the favicon fix, including the previously outstanding progression/save test.
- [ ] Physical-device QA remains outstanding: Android touch/haptics/back button, native Preferences persistence, display cutouts, sustained performance/thermal behavior, and lifecycle recovery.

QA notes: browser performance test sampled 49 frames over its 45-second mobile viewport session, averaging 59.96 FPS with 58 FPS minimum and 17.2 ms maximum frame time; geometry drift was 29 and reported heap drift was +1 MB. This is desktop Chromium emulation, not device evidence. Build succeeds with Vite's >500 kB chunk advisory (main JS 801.8 kB minified); WAV bundles are 1.92 MB and 6.14 MB. Automated checks do not prove absence of every gameplay softlock/fall-through case or native-device memory leak; no physical Android device was available in this review.

## Native Android release preparation

- [x] Configure app identity, portrait lock, version 1.0.0 / code 1, API 36 target, API 37 compile SDK, immersive system bars, native launch theme, adaptive launcher icon, and hardware-accelerated WebView.
- [x] Route Android saves through Capacitor Preferences; keep browser development on localStorage.
- [x] Configure environment/local ignored signing values and add Windows debug, release APK, and AAB build commands.
- [x] Sync production assets and build/install a debug APK on the configured API 37 emulator.
- [ ] Test final build on Android hardware for audio output, haptics, gravity switching, touch, cutouts, lifecycle recovery, and sustained performance.
- [ ] Build signed release APK/AAB after upload-key credentials are provisioned securely.

Native evidence: Google Play's current new-app target is API 36 (official policy, effective August 31, 2026). AndroidX Core 1.19.1 requires compile SDK 37, so the project compiles against API 37 and explicitly targets API 36. Final debug build succeeded at android/app/build/outputs/apk/debug/app-debug.apk and reports versionCode 1, versionName 1.0.0, minSdk 26, targetSdk 36. Emulator package permissions list only VIBRATE. The app rendered a WebGL canvas and menu; native Preferences get/set calls were observed, browser localStorage remained empty, touch-control DOM was present, pause/resume worked, and loaded resource origins were only https://localhost. No physical device or signing credentials were available. The emulator showed a System UI edge-swipe input ANR during first boot; Android last-ANR diagnostics named the System UI gesture monitor, not the Sky Ride process.
