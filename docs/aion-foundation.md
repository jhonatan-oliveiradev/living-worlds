# AION — Slice 00 / Engineering foundation

## Source audit

Read-only inspection of Jhonatan's portfolio at [7005337](https://github.com/jhonatan-oliveiradev/portfolio-2025/tree/70053378887a28e5e08fd176c0cb6229b4aaa362).

- [singularity.js](https://github.com/jhonatan-oliveiradev/portfolio-2025/blob/70053378887a28e5e08fd176c0cb6229b4aaa362/src/components/singularity.js): original full-screen fragment shader, directional plasma advection, half-float geodesic lookup, seeded grain, pointer-reactive nebula, and separate hero scroll/glyph-disintegration runtime.
- [observatory.js](https://github.com/jhonatan-oliveiradev/portfolio-2025/blob/70053378887a28e5e08fd176c0cb6229b4aaa362/src/components/aion/observatory.js): instrument concept and fictional record, already shares the hero shader. The new renderer initializes every uniform explicitly rather than importing the observatory DOM.
- [singularity.css](https://github.com/jhonatan-oliveiradev/portfolio-2025/blob/70053378887a28e5e08fd176c0cb6229b4aaa362/src/components/singularity.css): site-specific hero composition and fallback.
- [catalog.ts](https://github.com/jhonatan-oliveiradev/portfolio-2025/blob/70053378887a28e5e08fd176c0cb6229b4aaa362/src/lib/visual-notebook/catalog.ts): identifies approved desktop and phone posters. No poster or music copied in this slice; the renderer is entirely procedural.

In Slice 00 the GLSL was preserved from the source commit; Slice 01 extends it without replacing the geodesic lookup. The TypeScript renderer adapts the original seeded grain and geodesic generation. Lab mode removes the hero's horizontal darkening; center and radius are derived from the viewport. Scroll, font capture, site-specific overlays, popups, navigation and music are intentionally excluded. The portfolio repository has not been changed.

## Decisions

- npm workspaces, plain TypeScript, Vite and Three.js (same Three.js minor as the portfolio).
- Shared core owns framing and frame pacing; shared bridge owns the host property listener. Settings and renderer stay AION-specific.
- Balanced cap 2.1 MP follows the portfolio's existing budget; Eco cap 0.9 MP; Native uses device resolution subject to max texture dimensions. These are manual profiles, not adaptive GPU benchmarks. 4K/ultrawide composition supports the same relative radius across aspect ratios.
- Wallpaper output is a classic bundled script with relative URLs, not runtime imports from node_modules. No remote services, requests, or uploaded audio.
- Host FPS, pause/resume, visibility, context loss/restoration, disposal, user properties, and reduced-motion preference have separate handling. Actual host pause and graphics driver behavior must be checked in Windows.
- The shader models a visual approximation with a Schwarzschild lookup, not a full physical simulation. Gravity, temperature and emission are artistic controls.

## Run

Use Node 22.12+ (tested with Node 24), then:

```sh
npm ci
npm run dev
npm run check
npm run preview
```

Open the preview URL with `?preview` for the control panel; without the query the production wallpaper is clean. Development mode always shows the controls. Production output is `apps/aion/dist/index.html`.

## Import into Wallpaper Engine (Windows)

1. Run `npm ci` and `npm run build`.
2. Open Wallpaper Engine > Wallpaper Editor > File > New. Select `apps/aion/dist/index.html`. Import only the dist folder, not sources or node_modules.
3. Name the project AION — The Living Singularity. The editor creates the project's own project.json.
4. For an existing imported AION project, use the [sync command](aion-desktop-acceptance.md#existing-local-project-install-properties-and-preview) to merge all properties and install a preview. Alternatively use Edit > Change Project Settings to create the user properties below. The bundled `wallpaper-properties.json` is a proposed property-map reference (not an auto-installed manifest). Alternatively, after closing the editor, merge its entries into the generated project.json's general.properties object, preserving the existing project metadata. Reopen and verify every property; editor-generated definitions are authoritative.
5. Apply the wallpaper. Check visual settings, FPS limit, pause/resume when a fullscreen application opens, and GPU load.

| Key | Type | Range / options | Default |
| --- | --- | --- | --- |
| speed | Slider | 0–200 | 70 |
| gravity | Slider | 65–145 | 100 |
| tilt | Slider | 10–85 | 16 |
| heat | Slider | -100–100 | 0 |
| emission | Slider | 0–250 | 100 |
| scale | Slider | 60–150 | 100 |
| position | Slider | 25–75 | 58 |
| quality | Combo | eco, balanced, native | balanced |
| hud | Checkbox | on/off | off |
| preset | Combo | original, horizon, redshift, amber | original |
| cinematic | Checkbox | on/off | on |
| events | Checkbox | on/off | on |
| background | Slider | 0–100 | 65 |
| intensity | Slider | 20–150 | 100 |
| cursor | Slider | 0–100 | 75 |
| diagnostics | Checkbox | on/off | off |

References: [import](https://docs.wallpaperengine.io/en/web/first/gettingstarted.html), [property listener](https://docs.wallpaperengine.io/en/web/api/propertylistener.html), [user properties](https://docs.wallpaperengine.io/en/web/customization/properties.html).

See [desktop compatibility follow-up](aion-desktop-acceptance.md) for the first Windows report and reimport/retest instructions.

## Validation and next gate

- npm run check: TS typecheck, pure unit tests, Vite build.
- Optional browser smoke test: install Python Playwright and Chromium (`python -m playwright install chromium`), then run `python tooling/smoke-browser.py`. Override executable with CHROMIUM_PATH. Software WebGL is a functional check, not a benchmark.
- Windows acceptance is still needed: CEF shader compatibility, actual host properties, 4K native GPU load and frame times, pause policy, monitor spanning.
- Slice 01 adds palette, drift, background and rare-event controls. See [cinematic slice notes](aion-cinematic.md). Audio response, GPU measurements and automatic adaptive quality remain deferred.

### Recorded results — 2026-12-29

- Node 24.24.0, npm install completed and lockfile generated.
- TypeScript strict typecheck: passed.
- Node tests: 6/6 passed.
- Vite production build: passed (~481 kB JS, ~124 kB gzip).
- Chromium/SwiftShader smoke: passed from a local file URL with a rendered canvas, no JavaScript/console errors, viewport changes, simulated host properties, FPS settings and preview controls.
- Balanced pixel buffers at 1x DPR: 1932 × 1086 (4K), 2239 × 937 (3440 × 1440), 2231 × 941 (5120 × 2160), 2732 × 768 (5120 × 1440). Native dimensions validated by unit tests; full-resolution GPU performance not measured.
- Visual inspection: original red/magenta plasma and foreground disk visible, shadow and background intact. This is a renderer baseline, not final art acceptance.
