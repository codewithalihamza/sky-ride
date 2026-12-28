# Sky Ride overhaul verification - 2026-12-28

Implemented and verified improvements in the existing project. Original Zephyr geometry, the local Blender source pipeline, four worlds, progression, local audio and the offline architecture are retained. No dependencies or external services were added.

## Implemented

- Swipe is the default, with all five action buttons hidden. Buttons mode displays left, right, jump, duck and gravity, and disables gameplay swipes and double taps. Both modes use the same action handler.
- Settings now include mode, sensitivity, opacity, size, vibration, control reset and Auto / 30 / 60 FPS. Changes apply immediately and migrate into existing v2 saves without resetting progression. Only relevant control settings appear.
- Added spatially constrained double-tap gravity, pointer capture, cancellation handling, menu input isolation, first-ride guidance and gesture practice in the tutorial. Maximum-size buttons fit 320, 375, 390 and 430 pixel portrait widths.
- Corrected the upright hoverboard extrusion and floating boots; replaced cone hair locks with curved tapered geometry. The rider faces the upcoming track. Fixed repeated duck displacement, independent board lift, lingering jump poses and animation timers interrupting later actions.
- Increased camera distance and elevation, reduced jump following, placed the underside camera below the track and kept the rider facing forward through gravity changes. Underside steering follows screen direction. Reduced motion also suppresses gameplay idle oscillation.
- Lane rendering and collisions now follow the simulated interpolated position. Existing fixed-step rules, seeded tracks, pickups, power-ups, scoring and rewards remain in place.
- Brightened Cloud Kingdom's sky and orange lane palette, corrected sky shader output transforms and enabled antialiasing. Scenery remains interactive Three.js geometry and shaders.
- Moved mesh batching into a rendering module and batched static rider parts while preserving animated pivots and editable board materials. Added frame caps, a conservative low-hardware Auto cap, target-aware resolution adaptation and rendered-frame performance measurements.

## Screenshots

The baseline was captured before editing at 390 x 844 in desktop Chrome. Both modes were mixed together in the old version; separate historical swipe/button modes did not exist. Development overlays in captures are absent from production builds.

| Screen                                | Baseline                                           | Updated                                                |
| ------------------------------------- | -------------------------------------------------- | ------------------------------------------------------ |
| Main menu                             | [Before](screenshots/overhaul/before/home.png)     | [After](screenshots/overhaul/after/home.png)           |
| Zephyr rider                          | [Before](screenshots/overhaul/before/rider.png)    | [After](screenshots/overhaul/after/rider.png)          |
| Hoverboard                            | [Before](screenshots/overhaul/before/board.png)    | [After](screenshots/overhaul/after/board.png)          |
| Cloud Kingdom                         | [Before](screenshots/overhaul/before/world.png)    | [After](screenshots/overhaul/after/world.png)          |
| Gameplay                              | [Before](screenshots/overhaul/before/gameplay.png) | [After](screenshots/overhaul/after/gameplay.png)       |
| Swipe mode (baseline mixed controls)  | [Before](screenshots/overhaul/before/gameplay.png) | [After](screenshots/overhaul/after/gameplay-clean.png) |
| Button mode (baseline mixed controls) | [Before](screenshots/overhaul/before/gameplay.png) | [After](screenshots/overhaul/after/buttons.png)        |
| Settings                              | [Before](screenshots/overhaul/before/settings.png) | [After](screenshots/overhaul/after/settings.png)       |
| Game over                             | [Before](screenshots/overhaul/before/results.png)  | [After](screenshots/overhaul/after/results.png)        |

[Control settings detail](screenshots/overhaul/after/controls-settings.png) and [clean gameplay view](screenshots/overhaul/after/gameplay-clean.png). These were captured from rendered gameplay, not composed images.

## Measured browser performance

Same development host and portrait viewport; short captures contain 12 samples each. Auto resolution remained enabled, so these are observational renderer comparisons, not controlled GPU benchmarks. The previous overlay counted loop callbacks; the updated overlay counts rendered frames.

| Short capture mean  |     Before |      After |
| ------------------- | ---------: | ---------: |
| Reported FPS        |      59.83 |      60.00 |
| Draw calls          |     479.75 |     419.00 |
| Triangles           | 113,956.50 | 115,532.67 |
| Renderer geometries |     367.42 |     335.17 |

Average draw calls fell 12.7%. Hair detail increased triangle count slightly. Raw captures: [before](screenshots/overhaul/before/performance.json), [after](screenshots/overhaul/after/performance.json).

The final 45-second browser session produced 49 periodic samples: **59.92 FPS average**, 58 FPS minimum, 17.2 ms maximum reported frame time. Geometry drift was +34; heap drift was -17 MB. Five cycles through all four worlds left renderer geometries at 303 -> 303. Segment variation and cache warm-up prevent treating this as proof of long-term leak freedom.

The explicit 30 FPS setting measured **30 FPS / 33.3 ms** ([sample](screenshots/overhaul/after/frame-rate-30.json)). Browser emulation does not establish Android device FPS, thermal behavior or battery consumption. [Machine-readable results](overhaul-performance.json).

## Verification and Android artifact

- `npm run lint`: passed.
- `npm test`: **35 tests passed**, including preference normalization, frame-cap selection, interpolated collisions, duck stability, deck orientation, boot contact and underside camera/rider orientation, plus existing seeded generation and progression coverage.
- `npm run test:e2e -- --workers=1`: **14 tests passed**, including both modes, persistence, tutorial gestures, cancellation, double taps, enlarged buttons, menus, purchases, pause/resume/restart, backgrounding, WebGL recovery, four worlds, portrait sizes, external-request checks and the long session.
- `npm run build`: TypeScript and production Vite build passed as part of `npm run android:debug`.
- Capacitor Android sync and Gradle `assembleDebug`: passed. [Browser log](overhaul-browser-tests.log), [Android build log](overhaul-android-build.log).

**APK:** [app-debug.apk](../android/app/build/outputs/apk/debug/app-debug.apk), 16.93 MB, signed with the development key. Absolute path: `D:\Github\sky-ride\android\app\build\outputs\apk\debug\app-debug.apk`.

## Remaining limits

- Blender was not found on PATH or in its standard installation directories. No skeletal GLB was generated or verified. Runtime animations remain procedural pivot animations; artist-authored/skinned asset polish and the full commercial-art benchmark remain outstanding. The original local export pipeline is preserved.
- An intermediate debug build installed and rendered in the API 37 emulator, and native Preferences loaded existing progression. A System UI ANR interrupted reliable native interaction testing ([capture](screenshots/overhaul/after/android-system-ui-anr.png)); diagnostics named the System UI edge-swipe gesture monitor. The emulator was stopped before final browser measurements. Final native touch, lifecycle, back-button, cutout, audio and haptic checks remain unverified, as does sustained performance on physical Android hardware.
- Release signing credentials are absent. This deliverable is a debug APK; no signed release APK/AAB was produced.
- Vite reports the existing large-chunk advisory (main JS about 809 kB). Bundled WAV audio remains about 8.06 MB. Audio transcoding, compressed artist textures and GLB compression were not performed; no source texture pack or GLB is bundled.

To refresh screenshots, start Vite on port 4173 and run `node scripts/capture-overhaul.mjs after`. This overwrites only the selected capture directory. Use `npm run android:debug` with the installed Android SDK and Android Studio JBR to rebuild the APK.

## Supplied logo update - version 1.0.1

The user's original 1254 x 1254 Sky Ride logo is now used for Android adaptive/legacy launcher icons, the native launch theme, web splash, main-menu badge and favicon. The source artwork is unchanged; Android icon safe-area padding uses proportional XML insets so it scales with launcher size. Superseded density-specific glyph icons were removed.

[Updated menu](screenshots/logo-home.png) and [updated splash](screenshots/logo-splash.png) were captured and inspected. ESLint, 35 Vitest tests, all 14 serial Playwright tests, TypeScript/Vite build, Capacitor sync and Gradle assembleDebug passed. APK resource inspection confirmed the bundled native PNG and original web PNG; apksigner verification passed. Android package version is 1.0.1 / code 2.

[Download Sky-Ride-v1.0.1-debug.apk](../android/app/build/outputs/apk/debug/Sky-Ride-v1.0.1-debug.apk). This remains a development-signed APK. APK metadata and hash in `overhaul-performance.json` now describe this logo update; the earlier overhaul capture measurements are retained as historical evidence.
