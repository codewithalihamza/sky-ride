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

Browser-only performance evidence (Playwright Chromium on the development host, 390×844 emulated viewport; not an Android hardware benchmark): 49 periodic gameplay samples averaged 60 FPS, minimum 60 FPS, with reported frame time max 16.7 ms. Final sample: 472 draw calls, 114,678 triangles, 453 visible scene objects, 335 geometries, 5 textures, DPR 1.00, and 39 MB JS heap. Five cycles through the four environments reduced renderer geometry count from 340 to 335. Gameplay-session renderer geometry count varied by +31 between first and last periodic samples while JS heap fell 6 MB; this can include segment-plan variation and object-pool warm-up, so it does not prove a steady-state Android memory trend. The project has no raster texture pack or bundled GLB to compress; local procedural CanvasTextures remain small, and the optional rider GLB is idle-loaded only when the local file exists. Production build still reports an 801.8 kB main JS chunk and bundles 1.92 MB effects plus 6.14 MB ambient WAV files; audio is a significant download-free startup/storage footprint and was not transcoded in this pass.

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

## Graphics, controls and gameplay overhaul (2026-12-28)

- [x] Capture and inspect the original reference and before/after menus, rider, board, world, gameplay, settings and results in `docs/screenshots/overhaul/`.
- [x] Add mutually exclusive saved swipe/button modes, double-tap gravity, conditional control settings, reset, first-ride guidance and tutorial gestures.
- [x] Fit adjustable thumb controls at four portrait widths and verify persistence and immediate switching while preserving progression.
- [x] Fix deck orientation, floating boots, curved hair, rider facing, duck drift, detached jumping board and action/landing animation timing.
- [x] Improve rear camera framing, jump stability, underside camera/orientation and screen-relative underside steering; retain reduced-motion support.
- [x] Align lane rendering, pickups and obstacle collisions with simulated lane interpolation.
- [x] Brighten Cloud Kingdom, correct sky shader output, enable antialiasing and batch static rider parts while preserving animation pivots.
- [x] Add Auto / 30 / 60 frame caps, target-aware adaptive resolution and rendered-frame diagnostics.
- [x] Pass ESLint, 35 Vitest tests, all 14 serial Playwright tests, TypeScript/Vite build, Capacitor sync and Android debug APK build after final changes.
- [x] Inspect final swipe/button screenshots and confirm explicit 30 FPS pacing. Mean short-capture draw calls: 479.75 -> 419.00 (12.7% lower). Final 45-second browser session: 59.92 FPS average, 58 minimum, 17.2 ms maximum reported frame time. These are desktop-browser observations.
- [x] Record comparison gallery, measurement caveats, logs, APK metadata and blockers in `docs/OVERHAUL_REPORT.md` and `docs/overhaul-performance.json`.
- [ ] Generate and verify a skeletal GLB using the retained local Blender pipeline; Blender is unavailable on this host.
- [ ] Complete physical Android performance, lifecycle, audio/haptics, back-button and touch/cutout QA. The API 37 emulator rendered an intermediate build but System UI ANRs blocked reliable native interaction verification.
- [ ] Produce a signed release APK/AAB after signing credentials are provisioned. Updated debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

## Supplied app logo (2026-12-28)

- [x] Match the supplied attachment to `Sky Ride Hoverboard Adventure.png` and retain the original PNG unchanged in `src/assets/sky-ride-logo.png`.
- [x] Replace Android launcher artwork with the supplied logo, using proportional adaptive-icon padding and a shared native drawable for all densities.
- [x] Add the logo to the native launch theme, in-game splash, compact main-menu badge and favicon while retaining the live 3D scene.
- [x] Verify source/native copies match, capture and inspect `docs/screenshots/logo-home.png` and `docs/screenshots/logo-splash.png`, and extend boot-flow coverage to check that the logo loads.
- [x] Pass lint, 35 Vitest tests, all 14 serial Playwright tests, TypeScript/Vite build, Capacitor sync and Android debug build.
- [x] Confirm APK launcher resources, packaged logo assets and signature; increase Android version to 1.0.1 / code 2.
- [x] Deliver `android/app/build/outputs/apk/debug/Sky-Ride-v1.0.1-debug.apk` and refresh artifact metadata in `docs/overhaul-performance.json`.

## Endless and Level mode update

- [x] Give the rider a clear launch and a continuous center route. Space hazards by at least three segments. Align track placement and obstacle checks with simulated distance, interpolated lane position and obstacle-specific clearance.
- [x] Add five seeded levels across the five worlds, optional coin missions, a retry checkpoint in each level, completion and collision screens, and first-clear rewards. Persist level unlocks in existing v2 saves and preserve collected checkpoint currency without paying it twice.
- [x] Add a once-per-day local gift and expand earned-currency purchases with Sky Forest and Aster rider styles. Keep swipe by default and button controls as a saved preference.
- [x] Refine Zephyr's visor, flight suit and layered body pose. Add side-mounted checkpoint and finish markers, color-coded obstacles and Sky Forest cedar groves, motes, islands, cascades and traffic.
- [x] Dispose retired instance buffers, skip redundant transforms for static track items and add a sustained-load 30 FPS fallback in Auto.
- [x] Pass ESLint, all 36 Vitest tests, all 15 serial Playwright tests before the final marker art change, and a production-preview smoke after it. The smoke exercised Endless, the First Flight checkpoint and victory, Aster preview and local-only requests. Playwright also exercised a real Neon Circuit crash and retry.
- [x] Build the production web bundle, sync Capacitor and assemble the Android debug APK.
- [ ] Validate sustained frame pacing and native touch, haptics and lifecycle on physical Android hardware.
- [ ] Export and validate a skinned local Blender GLB. Blender and a ready-to-use skeletal GLB were unavailable. Runtime animation uses articulated Three.js pivots.

Baseline Chrome boot tests passed. Inspection found that the original endless seed placed a center-lane gap at 240 m and advanced track positions independently of rider distance. The new 45-second desktop Chrome performance session reported 60 FPS across 50 samples, a maximum reported frame time of 16.7 ms, and renderer geometry count of 337 before and after five world-switch cycles. Geometry varied by +34 during riding and reported JS heap fell by 32 MB. These are browser observations. Vite still reports its main-chunk size advisory.

Gameplay captures: [Endless](docs/screenshots/ride-modes/endless.png), [checkpoint](docs/screenshots/ride-modes/level-checkpoint.png), [victory](docs/screenshots/ride-modes/level-complete.png), [Sky Forest](docs/screenshots/ride-modes/sky-forest.png), and [Aster](docs/screenshots/ride-modes/aster.png).

Android debug artifact: [app-debug.apk](android/app/build/outputs/apk/debug/app-debug.apk).

## Sky Ride 1.1.0 flight update

- [x] Create separate full-bleed Android adaptive and legacy launcher assets from the supplied mark. Install the development-signed v1.1.0 APK on the API 37 emulator and inspect its launcher icon.
- [x] Keep Zephyr and the legacy outfit IDs. Add eight identities alongside Zephyr and Aster, giving the garage 10 distinct riders and 3 alternate outfits with live previews and coin prices.
- [x] Add a scrolling HUD minimap driven by active track segments, themed scenery and several new levels, smoother terrain-aware camera aim, and recognizable collectible geometry and reward boxes.
- [x] Add eight local ambience loops and menu/reward cues. Preserve the existing soundtrack and effects mix where unchanged.
- [x] Run ESLint, 36 Vitest tests, 15 serial Playwright tests and the production build. Sync Capacitor, assemble and signature-check the debug APK.
- [ ] Profile sustained frame pacing, audio output, touch, haptics, cutouts and thermals on physical Android hardware.
- [ ] Export and validate an artist-authored skinned rider rig with the local Blender pipeline. The shipped riders use articulated Three.js geometry.
- [ ] Save and verify a replacement soundtrack. Sound generated a take, but the audio file could not be materialized by this Codex session.
- [ ] Build a release-signed APK with the project's release credentials.

See [the flight update verification report](docs/FLIGHT_UPDATE.md) for captures, test results and build details.

## Rendering and rider-motion pass

- [x] Integrate the in-progress rendering upgrade with the eight existing worlds. Use local WebP surface maps, instanced scenery and track details, environment lighting, contact shadows, weather, animated water and waterfalls, and a High-tier HDR bloom and planar-reflection path.
- [x] Keep the existing rider IDs and hoverboard geometry. Add a two-joint stance with deck-local boot targets, strengthen the crouch and landing poses, and play a short rider-specific victory gesture while the level results are visible.
- [x] Exercise sustained-load graphics fallback and recovery in Vitest. Verify deck contact throughout coasting, jumping, landing, ducking, steering, gravity switching and victory.
- [x] Pass ESLint, 37 Vitest tests, the TypeScript/Vite production build and all 15 serial Playwright tests. Vite reports an 867 kB main JavaScript chunk.
- [x] Capture and inspect portrait Cloud Kingdom, Neon City and River Valley before and after screenshots. The final comparison captures recorded no JavaScript or browser console errors.
- [x] Assemble and inspect the production Android release APK. Package com.skyride.game, version 1.1.0 (3), minimum SDK 26 and target SDK 36. The distributable release still requires the project's signing credentials.
- [ ] Replace the existing 10 articulated riders with finished, artist-authored skinned GLBs. No finished rigs or Blender installation were present. The current pass keeps the original rider meshes, and it does not ship new skeleton clips or a separate running/slide locomotion system.
- [ ] Complete performance, thermals, battery, touch and haptics testing on physical low-end and midrange Android hardware.

### Portrait desktop Chrome comparison

The captures use a 390 × 844 viewport. Each row averages eight overlay readings. Graphics preset is the saved setting, and the adaptive renderer can change the active tier. These observations are sensitive to route position, shadow updates, and host scheduling. They do not establish hardware FPS, GPU timings, or sustained thermal performance.

| Scene and requested preset | FPS before → after | Mean draw calls before → after | Active tier sampled after |
| --- | ---: | ---: | --- |
| Cloud Kingdom, Auto | 60.00 → 60.00 | 427.25 → 322.13 | PBR and atmosphere |
| Neon City, High | 59.25 → 59.75 | 347.13 → 283.63 | PBR and atmosphere |
| River Valley, High | 59.75 → 59.75 | 378.25 → 307.25 | HDR bloom and planar water |
| River Valley, Low | 59.75 → 60.00 | 162.50 → 157.75 | Base materials |

The track surface pattern is visible in all three worlds. Cloud Kingdom's trackside water reads more clearly, and River Valley's textured bluffs remain readable on Low. Neon City reduced to the middle effects tier during its samples. The River Valley comparison camera is centered on the track, so the screenshot offers a limited view of the river itself. A separate 45-second Playwright session averaged 59.69 FPS across 49 samples, with a 45 FPS low and maximum reported interval of 22.4 ms. Geometry count was 346 before and 336 after five world cycles. Ride-session geometry count changed by +54 and reported JS heap by −9 MB. These snapshots do not establish steady-state memory behavior.

[Cloud before](docs/screenshots/rendering/before/cloud.png) · [Cloud after](docs/screenshots/rendering/after/cloud.png) · [Neon before](docs/screenshots/rendering/before/neon.png) · [Neon after](docs/screenshots/rendering/after/neon.png) · [River before](docs/screenshots/rendering/before/river.png) · [River after](docs/screenshots/rendering/after/river.png) · [Rider preview](docs/screenshots/rendering/after/rider.png) · [Raw before metrics](docs/screenshots/rendering/before/metrics.json) · [Raw after metrics](docs/screenshots/rendering/after/metrics.json)

The API 37 emulator installed a development-signed copy of the minified release APK and rendered the home screen and a 70 m ride with touch controls and a retained save. The unsigned release artifact remains separate. Emulator diagnostics also reported an edge-swipe gesture monitor timeout, so this smoke test does not establish reliable native gesture latency. [Android home](docs/screenshots/rendering/after/android-home.png) · [Android gameplay](docs/screenshots/rendering/after/android-ride.png)

## Ride controls, survival and world detail

- [x] Added a five-second 35% speed boost with a ten-second recharge, timer ring, instanced twin trails and local sound effects.
- [x] Added two hearts, 1.75 seconds of protection after damage and one revival per run. One saved crystal restores one heart in the safe center lane with three seconds of protection. The run settles once at the end.
- [x] Added road vehicles, loaders, logs, boulders, overhead and low barricades and marked bridge gaps. Shared geometry, instanced curbs and pooled trails limit rendering work.
- [x] Updated rider faces, hair, jackets, articulated limbs, slides, landings, camera framing, lighting, materials, vegetation, city skylines and waterfall shading.

[Boost](docs/screenshots/ride-boost.png) · [Continue](docs/screenshots/ride-continue.png) · [Zephyr](docs/screenshots/interface-home.png)

Lint, 40 Vitest checks, the production build and all 16 Playwright tests passed. Four boot and revival tests passed again after the boost focus and trail adjustments. A separate empty-wallet run verified disabled revival and Back to results. Vite warned about the main bundle exceeding 500 kB.

The 45-second Chrome portrait run averaged 58.9 FPS with a minimum of 29 FPS. Ten fallback readings with four reported CPU cores ranged from 29 to 30 FPS. Physical Android performance remains unverified because no device was connected.
