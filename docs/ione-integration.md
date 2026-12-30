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

## Slice 05 — Living Observatory, expanded motion
Creator feedback: the room needs more visible motion, the galactic belt and dress should feel luminous, the skirt was visibly cut by the table, and a sleeping cat should share the scene.

- The foliage (left hanging vines, right vine, and lilies) now uses spatially and chromatically gated flexible deformation in response to the shared wind; movement tapers near roots.
- The suspended armillary gently swings around its top attachment; warm metal color limits displacement. The remote ringed world drifts, tilts, and pulses locally. The baked moon remains stationary. These are controlled inverse texture warps on a painted plate; **not** independently extracted objects, so subtle local background movement is still possible.
- Galactic belt: two animated illumination scales, a diagonal spatial mask and sparse twinkling stars. Architecture remains outside the bright sky mask.
- Dress: two independently flowing nebular fields, violet color gate, broader fabric regions, and accent star shimmer, with optional audio modulation. Dress nebula radiance and Galactic belt radiance are independent controls (default 85).
- Corrected tabletop depth: align occlusion to the painted rear edge and let the near cloth panel drape in front of its corner, preserving the skirt silhouette. The tradeoff is a locally authored depth approximation, not a reconstructed 3D table.
- New original sleeping kitten sprite (512×256 alpha WebP), anchored beside the boots with contact shadow and gentle respiratory deformation; optional Sleeping companion property, static fallback when WebGL is unavailable. The actual master remains separate from runtime art.
- Preview thumbnail is now rendered from the current shader rather than the original composition.

Verification: 35 Node tests, typecheck, production build, and native software GLES3 ten-frame draw. Verified independent pixel changes for both plant areas, armillary, planet, cat breathing, sky, orb, lantern; verified radiance/companion toggles against the same clock values and unchanged regions, plus off-state invariance. Visual inspection of native GLES3 stills confirmed the cat and continuous skirt edge. Target Windows host and real GPU cost still require creator validation.

## Slice 06 — Ione's attention and reading
- Added an original reading-pose texture, registered only to the head/neck area. The approved book, hands, body, skirt radiance, foreground layering, companion, and environment stay intact.
- Local landmark interpolation brings the head cels toward a shared midpoint. A blink-timed cel change avoids a long crossfade of double facial outlines; the neck is anchored at the collar. This is a 2D keyframe approximation, not a skeletal or per-eye gaze rig.
- The deterministic character clock alternates sky observation and reading (37-second cycle with a nine-second reading hold). A shooting star temporarily interrupts reading and lifts her head, with smooth timing envelopes. Host pause freezes the shared simulation clock.
- Optional **Character attention** property and preview **Test reading pose** button. A shooting star can be triggered with the existing preview button; use it during a reading hold to check the interruption. Zero character movement disables attention. The existing nebula, galactic belt, and companion controls are unchanged.
- An independent fully closed reading eyelid cel, individually animated hands/page turning, and fully separated layers remain later work. The keyframe swap can still show a small contour change; actual desktop motion and GPU cost require acceptance on Windows.

Verification: 37 Node tests, TypeScript and Vite production build; native software GLES3 13-frame smoke test (including reading, transition, celestial states), with unchanged book and skirt regions and the previous environment/radiance/companion regression checks. Not a native Wallpaper Engine or hardware performance validation.

## Slice 07 — The reading ritual

- Motion brief: tranquil, organic, intentional. One small story beat per reading hold, never a continuous book animation. The book covers and spine stay planted while a single warm-paper leaf rolls from right to left behind the front edges.
- The shared character clock schedules a 2.7-second gesture: 450 ms grip anticipation, 1.65 s leaf turn, 600 ms settle. A meteor already active at the gesture onset suppresses it; a meteor arriving during the gesture allows the page to settle. There is no new requestAnimationFrame, timer, dependency, or texture.
- The projected procedural leaf is clipped to its page silhouette and the painted cover edge; the subtle warm paper shading follows its curl. Tiny skin-gated grip displacement is restricted to the two hand regions, not the book cover or the rest of the character. This is an illustrated page-turn illusion, not a 3D book mesh or independently articulated fingers. A fully reaching hand cel would require a dedicated registered asset.
- **Page turns** is an independent native Wallpaper Engine property. In the browser preview, **Test reading & page turn** starts a full reading cycle; the gesture begins about four simulation seconds later. Character attention off, character movement zero, page turns off, or paused simulation prevent/stop the gesture. The original static composition remains the fallback.

## Slice 08 — The sleeping companion (first behavior pass)

- The companion's existing respiration is joined by a pair of intermittent ear flicks and a slower curled tail-tip gesture, with independent cycle timings (17 and 29 world-clock seconds). The localized inverse warps are constrained away from the face and paws. No whole-cat translation.
- The existing companion visibility toggle and Environment motion setting govern the gestures. World clock pause/zero environment motion freezes/stops the behavior; no artificial sound or microphone use.
- A full wake-up, stretch, yawn, or alternate sleeping pose would need registered animation cels; these are deliberately not attempted with a large deformation of the sleeping artwork.

Verification for slices 07–08: 40 Node tests, TypeScript and Vite production build; native software GLES3 21-frame smoke (five phases of the turning leaf, paired ear/tail gestures, exact page settled pose, stationary paws, unchanged skirt/book/head outside the new local motion, prior environment/radiance regression checks). Actual Windows host animation and GPU profiling remain pending.

## Slice 09 — Curved paper and the living cosmos

- Replaced the rigid silhouette with a 16-strip projected rectangular surface. Each section integrates its local bend angle, preserving width before projection. The spine is anchored; the free edge lags and curls back through the midpoint. The front cover occludes the bottom of the leaf, a contact shadow bridges it to the painted stack, and shading and fine markings follow the paper UVs instead of the screen. Rest pose is pixel-identical. No generated hand reach is included: the original grip is still a small localized deformation, not a full articulated hand. Review the animation on the real desktop before accepting it; a convincing grasp/release cel would require new registered art.
- A deterministic 600-second **world-clock** calendar schedules four non-overlapping signature events, with eased entrance/exit: meteor shower (48 s, 11 s), aurora (145 s, 25 s), constellation (260 s, 18 s), AION manifestation (420 s, 16 s). Times are simulation seconds; the host environment motion setting controls their real-world pace. The existing single meteor, orbit drift, and flowing galactic belt remain.
- The shower has seven offset trajectories, the aurora has folded translucent curtains with a muted floor reflection, the constellation reveals six stars and their connecting paths, and AION brightens the existing distant ringed object in its red-violet signature. The effects remain behind the character and dome using the existing art-space sky mask. No new asset, postprocessing pass, or dependency.
- New **Rare cosmic events** host toggle (also depends on Celestial events and Environment motion). Browser preview has a selector and **Test cosmic event** button. It uses the shared clock, honors pause and disables events when the setting is off. A manual event takes precedence while active.
- The 42 Node tests, typecheck, production build, and 26-frame headless GLES3 render smoke cover page curl phases, resting pose, cat gestures, four independent cosmic events, zero-opacity invariance, and preservation of opaque face, skirt and previous localized motion. Windows / Wallpaper Engine and real GPU acceptance remain pending.

## Slice 10 — Character motion polish

- The prior head transition warped two independently illustrated head cels and switched abruptly at 50%; a full alpha crossfade would double the hair/jewelry silhouette. The new head motion instead keeps the original observation illustration as a single continuous head group, pitches it through approximately 29 degrees with a measured translation, and attenuates the transform at the neck and long ponytail. The approved seated body, page curl, dress, cat and sky are unchanged.
- A 49-landmark / 88-triangle piecewise registration maps the observation eye area to the reading artwork. Only the eye expression is borrowed from that artwork; its different hair, head contour and ornament are not blended into the scene. The original closed-eye cel follows the same head transform, so normal blinks also work while reading. At the midpoint of either direction, the gaze change is masked by a short eyelid closure, including when a celestial event changes attention. Alpha interpolation is premultiplied.
- The head transition now takes 1.55 s (was 1.2 s) and uses quintic easing with near-stationary endpoints. The total reading interval remains 11.4 s. Celestial attention uses eased one-second acquisition and 1.4-second return. Existing page timing stays inside the stable reading hold.
- The hands no longer use the same undifferentiated grip throughout the page turn: the right fingers anticipate, the left fingers receive and settle. This remains a small local skin-gated displacement, not an arm reach or fully articulated finger rig; a dedicated authored reach asset would still be necessary for physical contact with the visible page edge.
- Tests: mesh triangle winding across 101 interpolation samples, smooth pose endpoints and blink, all earlier Node tests and production build; the GLES3 smoke includes 11 additional head frames, reading blink, continuity across 49.9%/50.1%, and book/skirt/cat invariance. Actual Wallpaper Engine motion and GPU acceptance remain pending.

## Slice 11 — Living Character / cervical correction

- **Motion direction:** quiet, deliberate and attentive. The user's desktop review identified an unnaturally elongated/twisted neck in the reading pose. The skull now flexes around the upper cervical joint (art-space crop 177,192), not its geometric center. Maximum reading pitch is approximately 23 degrees (previously 29), with only a 2 px forward and 4 px downward adjustment. No head-scale change. The transform eases to zero at the lower cervical contour and ponytail attachment, keeping the collar and shoulder fixed. Eye registration and blink-masked gaze change remain intact.
- Respiration is a slow, slightly asymmetric oscillator confined to the upper garment beneath the neck. Separate delayed waves affect the long ponytail and free lock, leaving the eye, braid roots and fixed neck out of the hair deformation. Existing Character movement controls their amplitude, and motion zero disables eyelid closures.
- An occasional longer, eased blink gives her a restful expression; on alternate tail-twitch cycles she briefly inclines her head toward the companion when not attending to her book or a celestial event. This is a staged head/gaze approximation, not independent eye tracking or a physical interaction between the two characters; the book remains in her hands. Existing companion and attention toggles control the glance.
- Subtle violet bounce light on painted highlights follows the environment and cosmic event envelope, using the existing Starlight control; it does not flash with music or change the book/skirt. No new render pass, asset or dependency. Existing pause and fallback handling remains.
- QA: 45 Node tests, TypeScript and Vite production build. GLES3 smoke renders 41 frames including neck pose continuity, fixed cervical base, isolated breathing, companion attention and reflected light, plus the previous page, cat, sky and dress checks. Review real-time motion and GPU on Windows before publication. A fully articulated hand reach or a separate neck mesh would require new registered art; no such rig is claimed.

## Slice 12 — Cinematic polish

- Direction of photography: serene, stellar, intimate. Ione and the illuminated dress remain the primary subjects; the architecture and distant sky support them. No camera shake, exposure flashing, heavy blur, or new artwork.
- A single new **Cinematic lighting** slider (0–100, default 65) controls the additional light treatment in the host and preview. At zero, the existing shader render is pixel-identical and the original canvas overlay returns to its prior behavior. At zero Environment motion, static lighting remains but animated cues are frozen/disabled. No additional RAF, shader passes, textures, or dependencies.
- The scene uses a gentle perimeter falloff, a broad diagonal atmospheric field behind the character, source-specific bronze/amber highlights, and elliptical reflected light pools on the polished floor. The skirt's violet emission softly affects the rug and sleeping companion. These are authored 2D masks, not physically simulated volumetrics or real 3D reflections.
- The existing cosmic event envelope drives a palette: blue-white for showers, mint for auroras, lavender for constellations and crimson for AION. The same cue tints local subject highlights and floor bounce, rather than tinting the entire frame. Lantern emission and its bounce share one slower bounded oscillator; the former flicker remains at zero cinematic intensity. Highlight headroom and an ink-value gate preserve the illustrated outlines and keep colour changes restrained.
- The existing foreground particle canvas adds eight small lamp-lit dust motes (cinematic strength, environment and starlight gated). The prior broad glow overlays are attenuated as the shader takes on more of their role. No generated soundtrack or audio playback.
- Verification: 46 passing Node tests, TypeScript, Vite production build, and 48 software GLES3 rendered frames. Tested cinematic-zero identity, event colour separation on the floor and face, changed illumination on dress/rug and cat, and bounded average channel changes even at maximum intensity, as well as earlier neck/reading/cat/sky regressions. Visually inspected normal, aurora and AION frames. Added optional `python tooling/smoke-ione-browser.py` for production preview/host control/resize/fallback smoke; this environment lacked the Chromium binary so the browser test could not run. Windows / Wallpaper Engine acceptance and hardware profiling remain pending.

## Slice 13 — Display and GPU quality

- The original scene is authored in **1817 × 866 art-space coordinates**. The WebGL drawing buffer now has its own `uRenderSize`; fragment coordinates are projected back into that unchanged art space. This preserves all hand-registered masks, head/neck, paper curl, lighting, cat, and effects at every resolution. The existing background and character textures are still the original artwork (clean plate 1816 × 866, seated sprite 1208 × 1302); Native improves procedural detail and sampling density, **not** the actual source art resolution. No AI upscaling or unregistered replacement assets are included.
- **Quality**: Eco caps WebGL at 756,000 pixels; Balanced (default) at 2,100,000; Adaptive reuses AION's four hysteretic levels (2,100,000 → 1,575,000 → 1,050,000 → 756,000), sampling actual frame intervals only when the rig is running. Native follows effective display density up to 10.5 MP and available GL limits, sufficient for the full authored plane on typical 3840 × 2160 at DPR 1. 4K 16:9 auto frame uses 4622 × 2203 including the cropped margins. 5120 × 2160 fit is approximately 4531 × 2160, 5120 × 1440 fit approximately 3021 × 1440. Browser DPR is capped at 2; all tiers avoid unnecessary upsampling on small windows. Native is a higher-cost option, not a guarantee of 60 FPS.
- Canvas foreground dust/glows share the appropriate capped size but remain at most Balanced even in Native; the transform keeps their coordinates identical. Framebuffers reallocate only when a size or quality changes, in the same draw that replaces the old frame. GLSL material noise skips transparent pixels and inactive violet hem regions, and cat sampling is constrained to its padded sprite/shadow rectangle. No dependency or new pass.
- **Framing**: Auto on 16:9 slightly favors the occupied right side and uses movement-safe overscan, preserving Ione and boots. Wider-than-art (including 21:9 and 32:9) or portrait displays fit the entire illustration, extending the existing blurred, dimmed backdrop with a short 2% edge blend. Full artwork forces fit; Fill display forces cover and can intentionally crop the top/bottom on ultrawide. No stretch, generated side artwork, or hidden crop in Auto wide mode. Cursor starlight stays in art space; whole-scene drift is restricted to safe margins and disabled in fit.
- **Runtime diagnostics** (host opt-in, preview always reports resolution): current render dimensions, quality/Adaptive level, observed frame cadence versus host FPS cap, framing and audio packet count. FPS is estimated from actual frame intervals, not a GPU utilization metric. Pause, visibility and context restoration reset the adaptive warmup; desktop/game pause remains controlled by Wallpaper Engine.
- Verification: 52 passing Node tests, TypeScript and Vite production build. Software GLES3 48-frame regression and six-size render test (1817 × 866, 1259 × 600, 2099 × 1000, 4622 × 2203, 4531 × 2160, 3021 × 1440); normalized mean RGB delta across sizes < 0.75/255. Prior same-resolution frames compared exactly. The optional Chromium smoke now includes quality, framing and diagnostics; browser executable remains unavailable in this environment. Test actual Windows GPU utilization and pause/resume before release; software rendering timings are not a desktop performance benchmark.

## Slice 14 — Release candidate and editor acceptance

The first IONE release candidate is **0.1.0-rc.1**. It uses the existing approved observatory preview; the preview is a landscape JPEG, not a newly commissioned square Workshop cover. The clean release includes only the compiled entry, referenced bundle, six art textures, thumbnail and project metadata (10 files, about 2.35 MB). No source tree, node_modules, backup files or previous bundles are included. All 17 IONE properties are installed and native audio processing is enabled; nothing is published automatically.

### Windows / WSL import

Run from the repository on the IONE feature branch:

```bash
git pull --ff-only
npm run wallpaper:package:ione
RELEASE="$(node --input-type=module -e 'import {packageIone} from "./tooling/ione-release.mjs"; console.log(await packageIone())')"
wslpath -w "$RELEASE/index.html"
```

Copy the printed Windows entrypoint. Open Wallpaper Engine → Wallpaper Editor → Create Wallpaper (or File → New) and select that `index.html`, not the repository or the dev-server URL. Name the project **IONE — The Last Observer | Living Worlds**. The editor imports the files into its own project folder and may generate its own `project.json`. Use Edit → Open in Explorer to find the copied folder inside `wallpaper_engine/projects/myprojects`. Close the editor before synchronizing.

In the same WSL terminal (keep the RELEASE variable):

```bash
read -r WINPATH
# paste the Windows path of the imported IONE project directory and press Enter
PROJECT="$(wslpath -u "$WINPATH")"
npm run wallpaper:sync:ione -- "$PROJECT" "$RELEASE"
npm run wallpaper:verify:ione -- "$PROJECT" "$RELEASE"
```

These commands intentionally reject the AION project and the release/dist source. Synchronization installs the verified release payload, preserves existing Workshop ID, editor metadata, compatible custom property values and unrelated files, and stores a backup of managed files in `release/.ione-editor-backups/` (outside the upload folder). An older hashed bundle referenced by the prior editor entrypoint is removed only after backup. Verification compares all required non-metadata files byte-for-byte and checks the installed metadata schema, retaining valid host values. Additional editor files are reported for review; they are not blindly deleted. If using PowerShell instead, pass actual Windows paths to the same npm scripts without wslpath.

### Desktop release gate (manual)

- Open the imported IONE project again and apply it to the desktop. Confirm the preview thumbnail and 17 IONE properties; **Balanced / Auto** recommended initially.
- Enable Runtime diagnostics, inspect render dimensions and observed FPS. Measure GPU in Windows Task Manager in Balanced, Eco, Adaptive, Native (only if stable), and after opening a game. Wallpaper Engine global performance rules should pause the wallpaper for fullscreen applications/games as desired.
- Verify real native audio packets with system audio, cursor starlight on desktop, head/neck and page animation, sleeping companion, dress radiance, cosmic lighting, and focus/pause transitions. Test your ultrawide in Auto and Fill (Fill deliberately crops). Do not publish if the fallback art is active instead of WebGL or if focus transitions cause visible glitches.
- Verify package again after editor adjustments; review any extra files. For the publishing form use the provided title and description, existing thumbnail (or capture a new in-editor preview if desired), appropriate genre/age rating, and the intended visibility. Actual rating, visibility and publishing remain author decisions. Consider Private/Friends-only first for desktop acceptance; change Public only after approval.
- Web wallpaper is a desktop experience; the current Wallpaper Engine documentation says Web wallpapers cannot be sent to Android. Native 4K source artwork is not claimed.

Validation: 55 passing Node tests, TypeScript and Vite build. Actual RC generated and the sync/verify flow exercised against a simulated editor copy with editor-generated metadata; tests also cover deterministic packaging, tamper rejection, preserved custom values, stale referenced asset backup and rejection of AION/source folders/symlinks. Windows host/import and Workshop moderation remain pending. Official import reference: https://docs.wallpaperengine.io/en/web/first/gettingstarted.html

## Slice 15 — Native ultrawide composition (RC.2)

The creator confirmed that RC.1 Auto had blurred sidebars and Fill cropped the cat,
boots and lower dress on the ultrawide desktop. RC.2 adds a separately illustrated
western observatory wing (1350 × 866 WebP, including a 70 px registered overlap
at the existing bronze column). No replacement of the approved character, cat,
or original clean plate; the new asset was generated against the original scene
and registered to its railing and floor. Some floor inlay and lighting differences
at the illustrated join are inherent to the two separate plates.

- Auto and Full artwork reveal up to 1280 additional art-space pixels on the
  **left**, leaving Ione and the entire original illustration at full height.
  Covers 3440 × 1440, 5120 × 2160, 5120 × 1440 and 7680 × 2160 without blur or
  crop. 16:9 retains the existing classic composition. Explicit Fill is still a
  zoom/crop; portrait and wider-than-supported displays retain the old safe fit.
- The same shader pass maps the wider framebuffer back to the invariant original
  coordinates. A bounded, sky-colour-gated west wing branch adds nebula glow,
  twinkling stars and cinematic floor illumination. Cursor particles also span
  the new wing. No additional WebGL passes or increase in quality pixel caps.
- Static fallback uses the same west wing and local seam blend. Existing
  17 properties are unchanged; the release now includes seven art textures.
  The installed editor's compatible properties are preserved on sync: if the
  previous test used Fill, explicitly switch Framing back to Auto after updating.
- The original source artwork is not native 4K. The scene is composed natively
  for the wider aspect ratios, while framebuffer resolution remains quality-capped.
- Validation: TypeScript/build, Node tests, native GLES3 full regression and
  panoramic render checks. The original registered region beyond the 70 px
  join is pixel-identical in the tested art-space renders. Browser test could
  not launch because the environment lacks Chromium's executable. Windows
  acceptance still required; inspect the join near the left column, cat/boots,
  native audio, pointer behavior, and GPU usage on the real desktop.

## Slice 16 — Frequency-driven audiovisual response (RC.3)

The creator reported that the original single RMS signal was too subtle and
lacked audio-strength controls. IONE now reads the native 128-bin stereo
spectrum (64 bins per channel), divides it into broad bass (0–7), mid (8–31)
and treble (32–63) artistic bands, and uses an adaptive slow reference, noise
floor, sensitivity gain and frame-rate-independent attack/release envelopes.
A bass onset envelope brings out impacts without strobing. No microphone
capture, playback, soundtrack or additional rendering pass is introduced.

Six new properties (23 total):
- Audio sensitivity (70): gain for faint native signals.
- Audio strength (85): master visual response.
- Dress audio response (100): local soft radiance and bass pulse; mid frequencies
  shift and widen the light filaments, treble twinkles on the existing fabric.
- Sky audio response (65): masked galactic radiance and high-frequency shimmer,
  including the west gallery.
- Star audio response (85): treble-driven gold glints on the tights.
- Ambient audio response (55): local sphere and lantern luminosity.

All audio controls are bounded; zero master or audio off restores the silent
visuals, and each zone can be independently disabled. The shape of the dress,
eyes, face and cat rig are not driven by audio. Selected source-light masks
still govern the sky, fabric, stars and ambient lights, and existing radiance,
starlight and environment controls continue to influence those effects.
Static fallback has only limited particle/glow effects; the intended experience
uses the WebGL rig.

Runtime diagnostics report the native/test/off/waiting/unavailable source,
valid packet count, raw and smoothed B/M/T levels, pulse and master strength.
A silent stream can still deliver packets. Browser preview includes a test
frequency selector and normalized test intensity, which bypasses native
sensitivity by design; no synthetic input is used in the normal desktop mode.

After syncing the RC.3 package to the existing IONE editor copy, restart
Wallpaper Engine and reapply. Enable Audio response and native audio recording;
select Framing → Auto; play system audio and inspect diagnostics. The newly
added values default safely while the sync preserves existing compatible values.
If raw and normalized bands are zero while music plays, verify capture device
settings rather than compensating with brightness. If raw is nonzero but low,
increase sensitivity, then strength and the relevant zones. Native Windows
acceptance remains necessary.

Validation: 62 Node tests, TypeScript and Vite production build; 48 original
GLES3 regression frames and seven matched audio frames; silence and master-zero
are pixel-identical, with independently isolated dress bass/mid, sky, tights
and ambient changes and protected opaque face/paw samples. Six render-size
checks and two panorama widths passed, including a measurable audio response
in the west wing. Final RC.3 was synchronized and verified against a simulated
editor project (23 properties). Chromium smoke test is updated but the browser
binary is absent in the execution environment; Windows audio capture and
GPU performance still need desktop validation.

## 0.1.0 — Creator-approved launch

The creator approved the RC.3 desktop experience on December 30, 2026.
The final package keeps the accepted runtime and art unchanged, promotes the
release version and replaces the Workshop preview with a square crop of the
actual rendered scene. See [Workshop launch](ione-workshop.md). Submission,
public availability and independent GPU benchmarking remain unverified.
