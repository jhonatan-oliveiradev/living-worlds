# AION — The Living Singularity · 0.1.0-rc.1

Release candidate, not a published Workshop item. The original portfolio shader and desktop baseline remain the foundation. On 2026-12-29, the creator confirmed real native audio response, including the bass-driven apparent disk expansion and luminosity. Physical testing of the new phenomena, observatory and final package remains required.

## Cosmic phenomena

Two optional properties join the existing 20: **Cosmic phenomena** (Off, Tidal streams & echoes, All phenomena) and **Phenomena intensity** (0–100). The ambient accretion event continues to be controlled separately by Ambient events. All new phenomena default to Off to preserve the accepted desktop look.

| Phenomenon | Active interval after enabling | Visual |
| --- | --- | --- |
| Tidal stream | 8–36 seconds | A spiral of luminous matter outside the shadow |
| Bipolar outflow | 78–106 seconds (All phenomena only) | Two softly tapered luminous jets perpendicular to the image-plane disk |
| Lensing echo | 160–181 seconds | A diffuse outward ring that gradually disappears |

The schedule repeats every five active minutes. The clock suspends with the wallpaper, resets when the mode changes, and uses the existing stable frame clock. These are artistic effects, not a physical simulation of relativistic jets or gravitational waves. No extra render pass or external media. Each effect fades at boundaries and the original shadow mask remains occluded. Browser preview includes a **Preview next phenomenon** control that seeks event peaks; the preview UI is hidden in the installed wallpaper.

## Observatory

Enable Observatory for an understated fictional JO–001 telemetry overlay. It shows the current phenomenon, accretion state, audio resonance status and active playback time. These are derived from the wallpaper state, not real astronomical observations. It is noninteractive, disabled by default, and independent of runtime diagnostics. The default wallpaper remains text-free.

## Update the existing wallpaper

Exit Wallpaper Engine completely. From WSL in the existing checkout:

```bash
git pull --ff-only
npm run build
# If WINPATH is no longer set, use read -r WINPATH and paste the imported
# AION folder from Windows Explorer. Do not use apps/aion/dist.
npm run wallpaper:sync -- "$(wslpath -u "$WINPATH")"
```

Reopen and reapply. Set Cosmic phenomena to All phenomena, intensity to 80–100, and enable Observatory for the first test. Give it time to run through the schedule or use the dev preview event button (`npm run dev`). Return to Off if you prefer the contemplative baseline.

## Clean package for Workshop review

```sh
npm ci
npm run check
npm run wallpaper:package
```

The generated folder is printed by the command: `release/aion-0.1.0-rc.1-<content fingerprint>/`. It contains only the offline build, existing renderer preview JPEG, clean project.json with all 22 properties and native audio support, and Three.js MIT notice. It contains no sources, node_modules, Git metadata, previous manifest backups or Workshop ID. Repeated runs reuse identical packages but refuse to overwrite modified packages. Generated output is ignored by Git.

1. Back up your local development project outside the Steam project folder. Preserve your presets separately.
2. Use the clean package as the basis for a dedicated release project in the Wallpaper Engine editor (import the index.html, and verify the generated native manifest and custom properties are applied; editor import may generate its own project.json).
3. Verify the title, description, preview, 22 properties, native audio recording and default values. If you use the existing sync command, move its manifest backup outside the release project before publishing. Do not publish your development folder blindly; Wallpaper Engine uploads every file in the project directory.
4. Confirm the acceptance checklist below, then select Workshop > Share Wallpaper on Workshop. Start with Private visibility if desired. Publication and final visibility are manual, not part of the CLI.

## Suggested Steam listing

**AION — The Living Singularity | Living Worlds**

A fictional artificial singularity, JO–001, suspended in deep space. A living accretion disk, subtle cinematic drift, gravitational cursor interaction, optional audio-reactive plasma, rare cosmic phenomena, and an optional observatory bring the scene to life in real time.

- Four color palettes and customizable intensity, exposure, scale and composition.
- Native audio response to system sound; enable Audio response and native Audio recording.
- Adjustable cursor field, rare tidal streams, bipolar outflows and lensing echoes.
- Eco, Balanced, Adaptive and Native rendering profiles; choose the one that fits your hardware.
- Designed for 16:9, 21:9 and 32:9 displays, including 4K. Uses a WebGL 2 renderer.

A Living Worlds experience by Jhonatan Oliveira. Fictional telemetry and artistic astronomical visualizations; no scientific accuracy claims. No bundled music, microphone access or external network dependencies.

## Final acceptance checklist

- [ ] Fresh installation and existing-project sync with 22 properties and preview
- [ ] Default composition unchanged; four palettes and brightness controls
- [ ] Native audio response on/off, silence recovery, cursor field on/off
- [ ] Rare phenomena and optional observatory; zero intensity/off restores baseline
- [ ] Fullscreen game pause/resume and multi-monitor focus/minimize test
- [ ] GPU usage and actual Native 4K/ultrawide vs Balanced/Adaptive at selected FPS
- [ ] Workshop preview and clean project contents; review title/description and license

References: [Wallpaper Engine web import and publish](https://docs.wallpaperengine.io/en/web/first/gettingstarted.html), [native audio API](https://docs.wallpaperengine.io/en/web/audio/visualizer.html).

No automatic merge, Steam upload, GitHub release/tag or visibility change.

## Local RC validation

Strict TypeScript, 25/25 automated tests and production build passed. Chromium/SwiftShader rendered the original four display targets; measured actual canvas changes from all three event peaks and reversion to the quiescent baseline; checked observatory data in the DOM, native audio injection, cursor field, host pause/resize/resume, and simulated focus/stall timing. The clean candidate opened offline with no console errors. The headless software browser's system fonts did not paint during visual inspection; the HUD text/state was verified in the DOM, but native Windows typography and overall presentation still require visual acceptance.

## Workshop submission — December 29, 2026

The creator approved the desktop release candidate and manually submitted [AION — The Living Singularity | Living Worlds](https://steamcommunity.com/sharedfiles/filedetails/?id=3865845453) to Steam Workshop (item 3865845453). The owner's screenshots show the Web, Audio responsive, Customizable, Sci-Fi, Everyone and Dynamic resolution metadata. Steam is holding the item for automatic content verification and moderation. Its public listing and subscription installation have not yet been independently verified.

Before marking a public stable release, wait for approval, verify the link from a non-owner session, install via Subscribe, and confirm the 22 properties, audio response, rendering and preview. The code PR remains open; no automatic merge/tag or Workshop updates.
