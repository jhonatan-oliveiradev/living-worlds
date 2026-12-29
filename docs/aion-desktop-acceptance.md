# AION — Desktop compatibility follow-up

## First Windows pass (user report, December 29, 2026)

- Applied Web wallpaper renders on the desktop; ultrawide framing acceptable.
- Approximately 22% GPU utilization observed. Not a controlled benchmark; no hardware, frame rate, or measured process attribution available.
- Cursor motion worked in the editor but was not perceptible on the desktop.
- Opening a game did not pause the wallpaper as expected.

## Changes

- Accept both legacy mousemove and pointermove via capture listeners on window. Coordinates normalize against CSS viewport size, not render buffer. No dependency on focus or pointer leave; out-of-bounds input is ignored.
- Add damped viewport-relative parallax with a 0–100 cursor influence control (75 default); shader cursor response is scaled by the same control. Default displacement is limited to 4.875% of viewport height horizontally and 3.375% vertically. The actual OS cursor is never modified.
- Cancel queued RAF immediately when host calls setPaused(true); defer resize and render buffer allocation while paused/hidden; resume safely with reset frame timing.
- Optional runtime diagnostics (off by default) report mouse/pointer delivery counts, host pause signal count and local/host playback state. No persistent tracking or network access.

## Retest on Windows

1. In the repository: git switch feat/aion-slice-00; git pull --ff-only; npm run build.
2. Wallpaper Engine copies source files when importing. To retest the new build, create a new local test project from apps/aion/dist/index.html and apply it. Alternatively back up the existing editor project (Edit > Open in Explorer), copy the rebuilt dist contents into it, preserving project.json and user configuration, then reload/reapply.
3. Move the mouse across empty areas of the desktop; the singularity should shift slightly while tilt and nebula respond. In the editor you may optionally create the cursor slider (0–100, default 75) and diagnostics checkbox (false by default) in project settings. The bundled wallpaper-properties.json is the property reference, not an automatically applied manifest. If diagnosing delivery, set diagnostics true and compare event counts on desktop vs editor.
4. In Wallpaper Engine global Settings > Performance > Playback, choose Pause for Other application fullscreen and (if desired) Other application maximized. Test a game in actual fullscreen and check GPU activity without alt-tabbing (which can resume wallpaper). For problematic game detection, create an Application Rule for its executable with condition Is running and action Pause, or Stop (free memory). Scope the policy to the desired monitors. Host pause cannot be forced from a web wallpaper; do not infer gameplay from blur, since desktop wallpapers are never focused normally.
5. If symptoms persist, capture the performance settings and the diagnostics counters after moving the mouse; test another interactive web wallpaper to separate host/overlay forwarding from renderer behavior.

Official references: [web mouse delivery](https://docs.wallpaperengine.io/en/web/first/environment.html), [host callbacks](https://docs.wallpaperengine.io/en/web/api/propertylistener.html), [pause and FPS](https://docs.wallpaperengine.io/en/web/performance/fps.html), [game performance](https://help.wallpaperengine.io/en/performance/game.html), [import copies](https://docs.wallpaperengine.io/en/web/first/gettingstarted.html).

## Existing local project: install properties and preview

The editor creates its own project.json when importing, so a blank thumbnail and generic scheme-color controls alone are expected until the AION property map is merged. The sync command installs the built files, merges AION user properties into general.properties (retaining valid existing values and unrelated metadata), sets a real renderer-generated preview image, and backs up project.json. It refuses non-AION or non-Web projects.

1. Open the existing AION project in the Wallpaper Editor and choose Edit > Open in Explorer. Copy the folder path.
2. Exit Wallpaper Engine completely from its tray icon to avoid an editor save overwriting the manifest.
3. After git pull and npm run build, run from the repo:

```powershell
npm run wallpaper:sync -- "C:\path\to\your\AION-project"
```

4. Reopen Wallpaper Engine, select AION and apply it. Its property panel should now include all 16 AION settings, including Cursor influence and Runtime diagnostics. Actual editor compatibility requires Windows confirmation. The sync command makes a timestamped manifest backup; it does not publish.

Validation: 12/12 unit tests, TypeScript and production build passed. Chromium SwiftShader rendered the legacy mouse-only event, canceled GL draws on simulated host pause, deferred resize and resumed. Local sync fixture verified 16 properties + existing scheme color, thumbnail and manifest backup. This does not confirm native game detection or actual CEF event delivery.

## Follow-up

The creator confirmed the desktop build worked after the WSL path conversion and sync on 2026-12-29. For the next version, see [Slice 02](aion-reactive.md) for 20 current properties and updated WSL instructions.
