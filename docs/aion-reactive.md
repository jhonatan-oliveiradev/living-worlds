# AION — Slice 02: Reactive Universe

## Desktop baseline

On 2026-12-29, Jhonatan confirmed the Slice 01 desktop follow-up worked after syncing the existing Wallpaper Engine project. Earlier he reported acceptable ultrawide framing and approximately 22% GPU usage. That is a single user observation, not a standardized benchmark. The new options deliberately preserve the installed visual baseline.

## Reactive rendering

- **Audio response** (off by default): Wallpaper Engine's native audio callback is registered once when available. The 128-bin stereo spectrum is reduced to three broad RMS bands (not calibrated Hz), clamped and gently amplified with a square-root curve. A 140 ms attack and 650 ms release smooth the response; absent packets for 350 ms decay to silence. Bass raises disk energy and accretion, mids influence light, highs influence existing sparks. Intensity is bounded, with no hard flashes, no microphone request, no audio playback and no network calls.
- **Audio strength** (0–100, default 65): scales all three envelopes. Browser preview without the native API remains silent; diagnostics identify the missing host.
- **Exposure** (50–150, default 100): bounded highlight compression/expansion, identity at 100. This is an artistic exposure control, not a physically calibrated HDR implementation.
- **Gravitational cursor field** (0–100, default 0): local aspect-correct displacement of far stars and nebula around the smoothed cursor. Existing cursor influence scales it (0 disables both). The black-hole shadow and original ray lookup are not modified by this new field, and the OS pointer never moves.
- All effects reuse the single fullscreen shader pass; no new textures, postprocessing passes or dependencies.

## Adaptive quality

Opt-in quality profile starts at Balanced's 2.1 million-pixel budget; tiers are 2.10M, 1.575M, 1.05M, 0.756M. The viewport remains aspect-correct and capped by device dimensions/texture limits. After two seconds of warm-up, three seconds of sustained slow rendered-frame cadence reduces budget by one tier; twelve seconds of stable cadence permits one recovery step. Long discontinuities, pause, resize and settings changes reset sampling. The controller is based on frame time relative to the host FPS cap (up to 60), not measured GPU utilization; a refresh-rate mismatch or CPU bottleneck can also affect it. Native, Balanced and Eco remain unchanged.

## Update the existing desktop project

Exit Wallpaper Engine from the system tray before syncing. From the existing checkout:

```bash
git switch feat/aion-slice-00
git pull --ff-only
npm run build
read -r WINPATH
# Paste the Windows AION project folder when prompted, then Enter.
npm run wallpaper:sync -- "$(wslpath -u "$WINPATH")"
```

Reopen Wallpaper Engine and reapply AION. The sync installs 20 properties while preserving compatible existing settings and creating a project.json backup.

### Acceptance in Wallpaper Engine

- Start with the previous existing settings. Verify composition, cursor parallax and host pause remain correct.
- Enable Audio response, play audio on the system and enable Runtime diagnostics. Verify packet count and three band readings change; stop audio and check that the visual returns to baseline. If packets remain zero check Wallpaper Engine's recording device and audio settings. If readings are weak, adjust Audio strength or the host recording volume.
- Increase Exposure to 125 and decrease to 75; reset to 100.
- Set Gravitational cursor field to 70 and move slowly over stars; set Cursor influence to 0 and confirm the field disappears.
- Select Adaptive and monitor render dimensions and tier in diagnostics; compare with Balanced for a sustained period at the same FPS cap. Record GPU utilization separately using Task Manager. Test fullscreen pause/resume with audio enabled.
- For native 4K and ultrawide quality/performance, test on physical hardware. Chromium software rendering does not benchmark GPU usage or prove Wallpaper Engine host delivery.

References: [native audio API](https://docs.wallpaperengine.io/en/web/audio/visualizer.html), [editor and automatic audio-responsive tags](https://docs.wallpaperengine.io/en/web/first/gettingstarted.html).

No Steam Workshop publication or merge is performed by this slice.

## Validation recorded

- `npm run check`: strict TypeScript, 18/18 unit tests, successful Vite production build (approximately 489 kB JS, 126 kB gzip).
- Chromium/SwiftShader: offline shader render and 4K, 3440×1440, 5120×2160 and 5120×1440 framing; palette changes; native callback simulation, actual canvas changes from spectrum/exposure/cursor field, audio-off reset, adaptive selection, legacy mouse input, host pause, deferred resizing and resume. All passed.
- Adaptive pressure/recovery and budget ceilings covered by deterministic unit tests. Dynamic GPU performance and native audio capture require physical Windows acceptance.

## Desktop audio capture follow-up

The first desktop retest reported zero audio packets across Spotify, YouTube and PING despite the custom Audio response switch being on. The manual sync had not declared the native project capability. Wallpaper Engine requires `general.supportsaudioprocessing: true` in the installed project.json before it delivers desktop audio callbacks. The sync now writes this flag without altering saved visual preferences; it is independent of the custom Audio response setting.

After updating the branch, exit Wallpaper Engine, run the existing sync command (the previously built Slice 02 bundle is sufficient), reopen and reapply. Make sure Wallpaper Engine's own Audio recording checkbox is enabled, as well as AION's Audio response. If packet count is still zero, check the host recording device and global Audio recording setting. See [official audio troubleshooting](https://docs.wallpaperengine.io/en/web/audio/visualizer.html#Audio-Visualizer-Problem-Solving) and [audio detection help](https://help.wallpaperengine.io/en/audio/audiodetection.html). Native Windows retest remains necessary.

## Desktop frame-pacing follow-up

The creator observed a small animation hitch when clicking between monitors or minimizing Steam, rather than a black flash. The renderer had been measuring each FPS interval from the last actual draw; at refresh rates not divisible by the cap this can repeatedly skip too many refresh slots. A phase-based deadline now keeps the average cap on simulated 60–240 Hz displays without bursts. A long scheduling gap advances the shader by one nominal frame rather than catching up to elapsed wall time; normal intervals maintain continuous time. Actual pause/visibility transitions reset the frame clock without resetting the accumulated scene time, and duplicate host pause signals no longer reset the runtime. GPU retention flags and render budgets remain unchanged.

Runtime diagnostics now report frame interval, peak interval, delayed frame count, focus event count and visibility event count. These help distinguish an internal timing discontinuity from Windows/CEF presentation jitter. The change cannot remove OS/compositor stalls themselves; native multi-monitor testing is required.

## Desktop reactive calibration follow-up

The native capture retest showed 1,619 audio packets and 2,322 mouse events, with output band readings around 12/7/12%. The original reactive gains mostly changed already-saturated highlights, and the cursor field mainly affected faint background texture.

- A shared audio reference (0.035 minimum, fast peak acquisition, six-second decay) normalizes low-level stereo RMS input. A 0.0015 noise floor, bounded power curve, 75 ms attack and 280 ms release keep quiet/noisy input from creating arbitrary flashes. A bounded bass onset envelope separates short peaks from sustained sound. Silence or stale packets decay to the original composition.
- Bass now makes the disk breathe (at most 8% apparent radius change at full strength including the transient), modulates accretion and the outer rim. Midrange produces traveling material waves, treble increases existing spark luminosity. The effect operates on shape and texture, not just saturated brightness.
- An aspect-correct cursor field now produces stronger local sky displacement and changes the plasma's material coordinates and emissive response; the geodesic lookup, shadow mask and OS cursor remain untouched. Its effective strength is still the product of Cursor influence and Gravitational cursor field. At zero either control disables the new field.
- Diagnostics distinguish raw RMS (scaled by 1,000 for readability), normalized bands, bass pulse and effective cursor field. New controls are not required; existing saved preferences are retained.
- The renderer still uses one fullscreen pass and no new textures or dependencies. Physical GPU cost and the subjective desktop result are not established by software Chromium validation.

Recommended desktop retest: audio on, strength 65–100, disk intensity/exposure 100 initially, cursor influence 75 and gravitational field 80–100. Pause audio to compare the baseline, then move over the bright disk. At cursor field 0 the extra local effect disappears.
