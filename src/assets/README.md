Store original local GLB/GLTF models, textures and audio here. The live rider and hoverboard currently use detailed original Three.js geometry. To create the optional skinned GLB and eleven named animation clips, install Blender 3.6+ with the glTF 2.0 exporter and run `blender --background --python scripts/generate_sky_ride_assets.py`. The output path is `src/assets/sky-ride-rider.glb`; it loads automatically when present. The app has no network asset dependency.

The interface bundles the Oxanium variable font in `fonts/Oxanium.ttf`, from the Google Fonts Oxanium project. Its SIL Open Font License is included in `fonts/OFL.txt`. No font requests are made at runtime.

## Audio and license notes

- `sky-ride-ambient.wav`: original 32-second instrumental soundtrack generated for Sky Ride. No speech or third-party samples.
- `sky-ride-fx.wav`: original 10-second separated effects cue generated for Sky Ride. Cue offsets and durations are defined as Howler sprites in `src/services/feedback.ts`.
- Both audio files are bundled and loaded locally. They have no external runtime URL or third-party sample dependency.
- `fonts/Oxanium.ttf` and `fonts/OFL.txt`: Oxanium font with its included SIL Open Font License.

## App logo

`sky-ride-logo.png` is the original 1254 x 1254 PNG supplied by the user on 2026-12-28 (source file: `Sky Ride Hoverboard Adventure.png`). The artwork is copied unchanged. It brands the web splash, main-menu badge and favicon, and is mirrored byte-for-byte to Android `drawable-nodpi/sky_ride_logo.png`. Android adaptive-icon padding is defined in XML so the title and character remain visible across launcher masks. No generated replacement or raster modification is used.
