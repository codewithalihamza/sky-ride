# Sky Ride

**Ride the Sky. Defy Gravity.** An original, offline, portrait hoverboard endless runner for Android and the browser.

## Run

```sh
npm install
npm run dev
```

Open `/?preview=1` for a clean cinematic view of the live 3D environment; click the scene to start a ride. Mobile and desktop captures are in `docs/screenshots/`.

Swipe left or right to change lanes. Swipe up or down to switch gravity and ride the opposite side of the track. Collect gold orbs, dodge crystal obstacles, and unlock board colors in the garage. Keyboard: left/right arrows or A/D for lanes; up/down arrows or W/S/space for gravity; Escape to pause.

## Verify

```sh
npm run lint
npm test
npm run build
npm run test:e2e
```

## Android

The Android project is included. Install Android Studio and the Android SDK, then run `npm run android:sync` and `npm run android:open`. Build the APK or AAB in Android Studio. The app bundles all game code and assets, requires no account or network connection, and stores progress on-device.

## Architecture

`src/core` runs the game; `src/engine` owns the Three.js scene and frame loop; `src/procedural` builds track segments; `src/entities` builds the rider; `src/gameplay` holds run rules; `src/input` handles gestures; `src/ui` renders menus and HUD; `src/storage` saves progress; `src/services` handles sound and haptics. `src/camera`, `src/rendering`, `src/environments`, `src/animations`, `src/effects`, `src/config`, `src/types`, `src/utils`, `src/assets`, and `src/physics` are focused supporting modules. Physics uses deterministic lane and proximity checks, so a rigid-body engine is unnecessary for the current movement model.

The primary visual reference is saved at `docs/reference/sky-ride.webp`.
