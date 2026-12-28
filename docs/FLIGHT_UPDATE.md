# Sky Ride 1.1.0 flight update

[Development-signed Android APK](../android/app/build/outputs/apk/debug/Sky-Ride-v1.1.0-debug.apk) · Version code 3 · 19,799,031 bytes

SHA-256 `8319f2e1a41b2b0405565b1a27b751d4fd7da82f8c469c92ed2845f7e6acfb81`

## What shipped

- Separate full-bleed launcher artwork for adaptive and legacy resources, built from the supplied mark. The existing splash and in-game logo still use the original source.
- Ten rider identities and three returning alternate outfits. The garage shows each rider in 3D with articulated posing, blinking, clothing, hairstyles, a biography and an earned-coin price. Existing rider and world save IDs carry forward.
- Eight playable environments and eight campaign levels. River Valley and Snow Mountains occupy the existing Sunset Valley and Frozen Heights slots. Sky Forest remains selectable. Modern City, Desert Safari and Jungle Adventure add different scenery and surfaces, with rain in the jungle and drifting sand in the desert.
- A live lane minimap, terrain-aware following camera, bridge rails, taller structures, new tunnel frames, and world-themed obstacle finishes. The minimap draws from the active segment and pickup data.
- Minted 3D coins, cut diamonds, shaped magnet/shield/speed/multiplier pickups, and seeded reward boxes that award eight coins. Collection particles and sound provide feedback.
- Offline ambience for each world, menu and reward cues, and the existing soundtrack. Swipe remains the default on new saves. Existing swipe and button preferences, offline unlocks and progression are preserved.

## Rendered captures

[Home](screenshots/flight-update/home.png) · [Gameplay and minimap](screenshots/flight-update/gameplay.png) · [Rider lineup](screenshots/flight-update/riders.jpg) · [World previews](screenshots/flight-update/worlds.jpg) · [Rides in four worlds](screenshots/flight-update/world-gameplay.jpg) · [Menu screens](screenshots/flight-update/menus.jpg)

[Installed Android launcher](screenshots/flight-update/android-launcher.png) · [Android home](screenshots/flight-update/android-home.png) · [Android gameplay](screenshots/flight-update/android-gameplay.png) · [Android lane change](screenshots/flight-update/android-left-button.png) · [Android pause](screenshots/flight-update/android-pause.png) · [Android run results](screenshots/flight-update/android-results.png)

[Level checkpoint](screenshots/flight-update/level-checkpoint.png) · [Level completion](screenshots/flight-update/level-complete.png) · [Button controls](screenshots/flight-update/button-controls.png)

## Verification

- ESLint, 36 Vitest tests, TypeScript and the production Vite build passed.
- The full serial Playwright suite passed all 15 scenarios. It covered menus, portrait layouts, both control modes, all eight worlds, level checkpoints, saves and WebGL recovery. After the final HUD and selector fixes, the boot, world selection and checkpoint scenarios passed their targeted reruns. A touch drag also moved the rider carousel in the mobile Chrome viewport.
- In the 45-second desktop Chrome render test at a 390 x 844 viewport, all 50 periodic samples reported 60 FPS, with a maximum reported frame time of 16.7 ms. After five cycles through the worlds used by the performance test, renderer geometry count went from 352 to 351. The explicit 30 FPS setting reported 22 FPS in its first startup sample and 30 FPS / 33.3 ms in each of the next five samples.
- Capacitor sync and Gradle `assembleDebug` passed. `apksigner` verified the development signature.
- Installed the final APK as an update on the API 37 emulator. The launcher showed the supplied design without black corners. The app opened an existing save and rendered the home screen, a live ride and the results after a collision. Native taps moved the rider left and paused the run. The legacy bitmap is packaged. This emulator exercises the adaptive launcher resource.
- Captured and reviewed the main menu, selections, settings, levels, tutorial, rewards, statistics, gameplay, pause, and results in desktop Chrome at a portrait viewport. The Android captures are from the installed APK.

## Limits

- The characters and world assets are original procedural geometry using articulated pivots. No skinned GLB, motion capture, or commercial asset pack was available. The local Blender export source remains in the project.
- Sound generated an original music take, but the workspace could not materialize its audio file. The existing soundtrack ships with the new ambience and cues.
- No physical midrange Android device or release signing credentials were available. Browser FPS and emulator screenshots cannot establish physical 60 FPS, thermals, haptics, speaker output, or cutout behavior.
- Vite reports a size advisory for the 834 kB minified JavaScript chunk. The audio assets are bundled WAV files.
