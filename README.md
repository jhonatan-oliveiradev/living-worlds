<div align="center">

<img src="assets/brand/living-worlds-cover.webp" alt="Living Worlds — Beyond the static. Five worlds: AION, The Last Observer, Midnight Protocol, Elysia and Project ZERO." width="100%">

<sub>Original collection concept artwork · visual development, not final wallpaper renders.</sub>

**A collection of immersive, cinematic, and interactive desktop worlds.**

Not just wallpapers. Places that breathe, react, and carry stories of their own.

[![Status](https://img.shields.io/badge/status-in%20development-9B86D7?style=flat-square)](#development-status)
[![Wallpaper Engine](https://img.shields.io/badge/target-Wallpaper%20Engine-252535?style=flat-square)](https://www.wallpaperengine.io/)
[![Experiences](https://img.shields.io/badge/worlds-05-252535?style=flat-square)](#the-worlds)
[![Resolution](https://img.shields.io/badge/display-4K%20%2F%20Ultrawide-252535?style=flat-square)](#technical-direction)

**[Explore the worlds](#the-worlds) · [Our vision](#the-vision) · [Technology](#technical-direction) · [Roadmap](#roadmap)**

</div>

---

## The vision

A desktop shouldn't have to feel like a still frame.

**Living Worlds** explores what happens when generative visuals, real-time rendering, environmental storytelling, and subtle interaction come together. Each experience is designed to be worth looking at, but never demand your attention: a quiet companion to work, creation, and play.

Built around three principles:

- **Atmosphere first.** Strong art direction, thoughtful motion, and a distinctive visual language for every universe.
- **Alive, not distracting.** Ambient behaviors, meaningful interactions, and optional cinematic moments.
- **Beautiful at any scale.** Composition-aware layouts, performance controls, and responsive presentation across standard and ultrawide displays.

## The worlds

<table>
<tr>
<td width="20%" align="center"><strong>001</strong></td>
<td><h3>AION — The Living Singularity</h3>
<strong>Cosmic / Cinematic / Procedural</strong><br/><br/>
A gravitational anomaly suspended in an ever-changing universe. Accretion, gravitational lensing, distant starlight, and a minimal observatory interface converge around <strong>AION — JO 001</strong>.<br/><br/>
<a href="https://steamcommunity.com/sharedfiles/filedetails/?id=3865845453">View on Steam Workshop</a> · <em>Submitted on December 29, 2026; awaiting moderation.</em></td>
</tr>
<tr>
<td align="center"><strong>002</strong></td>
<td><h3>IONE — The Last Observer</h3>
<strong>Anime / Sci-fi / Contemplative</strong><br/><br/>
At the edge of the known universe, an astronomer keeps watch. The observatory lives through subtle character animation, changing light, instruments, and discoveries. A narrative companion to AION, starring Ione Vesper.<br/><br/><em>Creator-approved · Workshop publication pending.</em></td>
</tr>
<tr>
<td align="center"><strong>003</strong></td>
<td><h3>Midnight Protocol</h3>
<strong>Anime / Cyberpunk / Nocturnal</strong><br/><br/>
A lone hacker and a city that never sleeps. Rain-soaked windows, responsive displays, neon reflections, and intimate animations transform a late-night workspace into a living scene.</td>
</tr>
<tr>
<td align="center"><strong>004</strong></td>
<td><h3>Elysia — Between Worlds</h3>
<strong>Anime / Fantasy / Ethereal</strong><br/><br/>
An enigmatic guardian inhabits a forgotten realm of ancient ruins, luminous flora, and impossible light. A world of quiet magic, shifting weather, and environmental storytelling.</td>
</tr>
<tr>
<td align="center"><strong>005</strong></td>
<td><h3>Project ZERO</h3>
<strong>Anime / Dystopian Sci-fi / Existential</strong><br/><br/>
An android awakens in an abandoned laboratory. Failing systems, emergency lights, and carefully staged character behaviors tell a story without dialogue.</td>
</tr>
</table>

> Every world is original. The characters, environments, motion languages, and narrative details are being developed for this collection.

## The Living Engine

The ambition is bigger than five standalone projects. We are designing a reusable foundation for expressive, efficient real-time desktop experiences.

| System | Intended role |
| --- | --- |
| **Rendering** | GPU-powered scenes, custom shaders, animation, and effects |
| **Interaction** | Cursor response, parallax, contextual actions, and hidden discoveries |
| **Audio** | Optional music-reactive behavior and frequency analysis |
| **Cinematic Direction** | Atmospheric transitions, camera choreography, and rare events |
| **Environment** | Time-sensitive ambience, particles, lighting, and weather where appropriate |
| **Performance** | Adaptive detail, quality presets, frame-rate limits, and pause behavior |
| **Wallpaper Bridge** | Wallpaper Engine properties and runtime integration |

These are **planned capabilities**, not claims of completed implementation. Each world will use the systems that fit its artistic direction rather than implementing features for their own sake.

## Technical direction

Our initial exploration prioritizes **Wallpaper Engine web wallpapers**, with **TypeScript, Three.js, GLSL, and Vite** as candidates for the AION rendering stack. Scene wallpapers and character-specific animation approaches will be evaluated where they offer better quality or efficiency.

**Display targets**

- 3840 × 2160 — 4K UHD, 16:9
- 3440 × 1440 — Ultrawide, 21:9 class
- 5120 × 2160 — 5K2K Ultrawide
- 5120 × 1440 — Super Ultrawide, 32:9
- Scalable framing for additional sizes and multi-monitor arrangements

**Engineering goals**

- Offline-first runtime, without mandatory accounts or external services.
- Consistent visual composition across aspect ratios, not stretched backgrounds.
- User-adjustable intensity, motion, effects, and optional interface layers.
- Conservative resource usage while other applications or games are active.
- Accessibility-minded controls for reduced motion and brightness.
- Shaders and animation tested on realistic hardware budgets.

Specific FPS, hardware requirements, and platform support will be documented after profiling.

## Proposed repository structure

The structure below is a **target architecture**. Directories will be introduced incrementally as the first working slice is built.

```text
living-worlds/
├── apps/
│   ├── aion/
│   ├── ione/
│   ├── midnight-protocol/
│   ├── elysia/
│   └── project-zero/
├── packages/
│   ├── core/
│   ├── rendering/
│   ├── interaction/
│   ├── audio/
│   ├── cinematic/
│   ├── performance/
│   └── wallpaper-bridge/
├── assets/
├── docs/
└── tooling/
```

## Roadmap

| Phase | Milestone | State |
| --- | --- | --- |
| 00 | Creative direction, repository foundation, and technical discovery | Initial implementation |
| 01 | AION singularity renderer and visual composition | Initial implementation |
| 02 | Procedural environment and ambient simulation | Initial implementation |
| 03 | Interaction, audio response, and user preferences | Initial implementation |
| 04 | Cinematic direction and performance tuning | Initial implementation |
| 05 | Wallpaper Engine integration and display testing | Audio and desktop baseline validated |
| 06 | AION preview, packaging, and release preparation | Workshop submission awaiting moderation |
| 07 | IONE and original character production | Creator-approved; Workshop publication pending |

### Development status

**AION 0.1.0-rc.1 — Creator-approved, submitted to Steam Workshop.** The first Living Worlds wallpaper was uploaded on December 29, 2026. Steam moderation and automatic content verification are pending; public availability and subscription installation are not yet confirmed. [View the Workshop item](https://steamcommunity.com/sharedfiles/filedetails/?id=3865845453). Four palettes, cinematic drift, optional native audio and cosmic phenomena, gravitational cursor interaction, fictional observatory telemetry, 22 configurable properties and clean offline packaging are implemented.

See [engineering notes](docs/aion-foundation.md), [cinematic slice](docs/aion-cinematic.md), [desktop sync guide](docs/aion-desktop-acceptance.md), [reactive slice](docs/aion-reactive.md) and [release candidate / Workshop checklist](docs/aion-release.md).

## Develop AION locally

```sh
npm ci
npm run dev
npm run check
npm run preview
npm run wallpaper:package
```

Node 22.12+ required. Import `apps/aion/dist/index.html` after `npm run build`. Use `?preview` on the production preview URL to show controls. The creator accepted the release candidate on the desktop and submitted it to Steam Workshop. Public subscription installation and physical display/GPU benchmarking remain to be verified. The package command creates a clean, ignored release directory; it does not upload anything.

## Develop IONE locally

```sh
npm ci
npm run dev:ione
npm run check:ione
npm run build:ione
npm run preview:ione
```

Generate a clean release with `npm run wallpaper:package:ione` and import the release folder's `index.html` as a **separate** Web wallpaper. Use `npm run wallpaper:sync:ione -- "<editor project>" "<release folder>"` and `npm run wallpaper:verify:ione -- "<editor project>" "<release folder>"` for the imported copy; do not use AION sync on IONE. Add `?preview` in the browser to show controls. The current renderer includes the character rig with cervical-anchored head and gaze motion, localized breathing, secondary hair motion, occasional companion attention and reflected light, reading, page turns and celestial attention, a sleeping companion with ear and tail gestures, independently timed environment, rare cosmic events (meteor showers, auroras, constellations and AION), cursor starlight, native stereo audio input with six independently adjustable audio controls, shared breeze and adjustable cinematic source-colour lighting with floor bounce. Quality presets (Eco, Balanced, Adaptive, Native), 4K-density procedural rendering and an illustrated, animated west wing fill 21:9 and 32:9 displays in Auto without blurred sidebars or cutting off the cat. IONE 0.1.0 is creator-approved (December 30, 2026), with the accepted RC.3 runtime unchanged. Workshop publication and independent GPU benchmarking remain pending. The original painted artwork is not native 4K.

See [IONE development and desktop guide](docs/ione-integration.md) and [Workshop launch guide](docs/ione-workshop.md).

## Art & quality principles

1. **Originality over imitation.** Every character and environment should have an identifiable silhouette, personality, and visual identity.
2. **Motion with intention.** Movement should deepen the atmosphere, not create visual noise.
3. **No fake physics claims.** Scientific aesthetics and visual simulations must be distinguished from physically accurate models.
4. **Craft in every frame.** Prioritize clean compositing, credible lighting, seamless loops, and purposeful detail.
5. **Respect the user's machine.** Performance and configurability are part of the visual experience.

## Credits

**Created and directed by [Jhonatan Oliveira](https://github.com/jhonatan-oliveiradev).**

Living Worlds is an independent creative project built for desktop personalization. Wallpaper Engine is a product of its respective developers; this project is not affiliated with or endorsed by them.

Artwork, sound, third-party libraries, and asset licenses will be credited alongside each release.

## License

**All rights reserved for now.** No license is granted for reuse, redistribution, or modification of the project source or original artwork unless one is added explicitly. Third-party dependencies retain their own licenses.

<div align="center">

---

### FIVE WORLDS. INFINITE MOMENTS.

*Beyond the static.*

</div>

