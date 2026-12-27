# Sky Ride project instructions

## Permanent requirements

- Build an original, single-player, fully offline, portrait Android hoverboard game.
- Use strict TypeScript, Three.js, Vite, Howler.js, Capacitor and its Preferences, Haptics and App plugins. Use Rapier only if simulation needs rigid-body physics.
- Never add advertisements, analytics, authentication, databases, payment systems or external services.
- Preserve existing working features. Inspect relevant code before every change. Implement working behavior, not placeholders.

## Architecture

- Keep core loop, rendering, camera, input, gameplay rules, procedural generation, persistence, audio and UI in separate modules.
- Prefer simple data and small modules over framework-like abstraction. Dispose removed Three.js objects and cap active segments.
- Add assets in `src/assets`; GLB/GLTF may be loaded locally when introduced. Never depend on a network asset at runtime.
- Keep the original Zephyr rider identity and hoverboard geometry/material source in the repository. Optional GLB output must be generated only from the local Blender pipeline and load from `src/assets`.

## Visual direction

- Premium stylized cartoon look: luminous sky, floating sculpted tracks, saturated teal and violet, gold collectibles, readable silhouettes and polished compact UI.
- Treat `docs/reference/sky-ride.webp` as the primary reference when available. Keep portrait composition and safe-area spacing.
- Keep Cloud Kingdom scenery as actual Three.js geometry and shaders: floating grassy islands, rock mountains, waterfalls, cloud banks, flying traffic, and a turquoise and orange three-lane elevated track. Never use the reference image as a gameplay backdrop.

## Code and verification

- Use strict types, ESLint and Prettier. Avoid unneeded dependencies.
- Add meaningful Vitest coverage for game rules and Playwright coverage for the boot flow and controls.
- Run `npm run lint`, `npm test`, and `npm run build` after changes; run e2e tests when UI behavior changes. Fix failures before completing work.
- Update `TASKS.md` and report actual results and blockers.

## Performance targets

- Aim for 60 FPS on midrange Android hardware; keep draw calls and geometry bounded.
- Cap pixel ratio at 2, cap active track segments, avoid per-frame allocations where practical, and pause rendering when the app is backgrounded.
