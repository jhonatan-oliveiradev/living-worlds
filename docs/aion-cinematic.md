# AION — Slice 01 / Cinematic Singularity

## Creative direction

The README now includes the original Living Worlds collection concept: orbital mark, five visual worlds and the editorial taglines. The artwork is an AI-generated exploration of the brand and character direction, not screenshots of the renderer nor final character model sheets. The optimized WebP lives under assets/brand, outside the wallpaper runtime.

## Renderer changes

- **Cinematic drift:** a bounded 180-second smooth periodic path with a subtle translation, zoom (up to 7.5%) and roll. It acts on the image-plane composition, not a physical camera or a new 3D simulation. Toggle via cinematic. Reduced-motion preference starts paused.
- **Four palettes:** AION Original (source red/magenta), Event Horizon (silver-blue), Redshift (red), Amber (warm gold). The shader now receives distinct primary, secondary, highlight, halo, sky, base and nebula parameters. Gravity and temperature remain artistic controls.
- **Accretion refinement:** subtle fine bands driven by the existing turbulent field plus disk intensity control. The original near/far disk ordering and Schwarzschild lookup remain intact.
- **Deep space:** aspect-correct procedural distant stars with a lens displacement and shadow occlusion; independent strength control. No textures added, no extra requests.
- **Ambient pulses:** deterministic, optional gradual 24-second accretion activity every six minutes of active playback, first pulse at 216 seconds. No flash or random abrupt cuts. Active time does not advance while paused or invisible and is separate from plasma speed. Cross-device synchronization is not a goal.

## Validation

- npm run check: strict TS, 9/9 unit tests, production Vite bundle (~485 kB JS, ~125 kB gzip).
- Chromium/SwiftShader smoke from file://: shader rendered, four Balanced display sizes, host property dispatch and reset, plus visual camera controls and actual palette changes (canvas screenshots differ). No console errors.
- Deterministic cinematic pose and pulse envelope tested at boundaries and across cycles; not a motion quality or frame-rate benchmark.
- Actual Windows Wallpaper Engine CEF, live playback, property editor import, GPU time and full native resolution still require acceptance. The bundled property map is a reference, not an editor-created project manifest.

## Next slice

Audio-reactive bridge, refined filmic exposure and background art, runtime GPU profiling and automatic quality strategy. Keep user controls opt-in where appropriate. No music is bundled.
