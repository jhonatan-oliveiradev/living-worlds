# IONE — The Last Observer | World 002
Status: first repository integration, December 29, 2026.

## Creative direction
Ione Vesper is an adult original astronomer in a celestial observatory: silver-lilac layered hair, low braided ponytail, violet/amber eyes, golden armillary ornament, indigo layered circle dress with nebula hem, fine star tights, and ankle boots. The observatory has its own independent rhythms: moving sky light, armillary highlight and rotating bead, rotating galaxy inside the glass orb, flickering lantern, interior dust, rare shooting stars. Its design is deliberately calm for desktop use.

## Runtime
- Independent Vite workspace `apps/ione`, using the shared FrameClock and Wallpaper Engine bridge from AION. No runtime networking or audio playback.
- WebGL2 composites the environment, seated illustration, registered eyelid patch, local cloth/hair deformation, masked nebula/glints; Canvas2D adds sparse atmospheric motes and cursor starlight.
- The independent environment clock freezes with host pause; character and scenery have separate motion settings. A common low-frequency breeze influences hair/cloth and interior motes.
- Cursor starlight is bounded in art-space, fades after inactivity, and is disableable. Pointer painting stays within the art, including letterboxed ultrawide layouts. Native audio uses the host spectrum; browser preview has an artificial level slider.
- Runtime WebP derivatives retain the supplied dimensions and alpha, reduce repository/download size. PNG art masters and design studies are not checked in; keep them as source artwork separately.
- Art coordinates 1817×866; final 4K native art is pending. On very wide screens we preserve the composition using a blurred surround; no native 32:9 composition yet.

## Run and import
From the repository root:
```sh
npm ci
npm run dev:ione
npm run check:ione
npm run build:ione
npm run preview:ione
```
The development server shows controls. Production browser preview: append `?preview`. To test Wallpaper Engine, build, create a **new Web wallpaper**, import `apps/ione/dist/index.html` and keep all sibling assets, preview image and metadata. Check the generated `project.json` properties in the imported project; Wallpaper Engine may create its own metadata, so do not overwrite an existing project blindly. Do not use `wallpaper:sync` (AION-only) or publish this development version. Browser file:// WebGL texture loading may be restricted by browser security; use the Vite server for browser testing.

## Acceptance
1. Confirm composition, alpha edges, eye blink, cloth and hair animation.
2. Set Environment motion 100%, Character movement 0%; trigger the shooting star in browser preview. Globe, armillary bead/highlight, sky illumination, lantern and dust should move independently. At zero environment intensity, those effects and cursor particles should stop.
3. Move cursor over scene and outside letterboxed art. Cursor starlight should follow and fade without permanent trails; at zero control it should not appear.
4. Play system audio; verify native packets and visible response. Verify fullscreen game pause/resume, 30 FPS default, GPU utilization and 16:9/21:9/32:9 framing.
5. With the experimental rig disabled or context lost, the original composition remains visible. Shader-only effects are unavailable in fallback.

## Verification and limitations
34 Node tests, TypeScript, both Vite builds, native GLES3 software compilation and seven-frame render passed. This is not native Wallpaper Engine acceptance or an actual GPU benchmark. Current rig uses regional texture deformation and color/geometric masks, not fully separated body and environment layers. No true armillary ring articulation, registered gaze changes, page turn, or 4K art yet. Preserve AION source unchanged.

Next: registered head/gaze and hands/page-turn, separated foreground/sky/armillary/plant layers and physical parallax, final-resolution production art and desktop acceptance.
