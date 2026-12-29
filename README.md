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
<em>First production focus.</em></td>
</tr>
<tr>
<td align="center"><strong>002</strong></td>
<td><h3>The Last Observer</h3>
<strong>Anime / Sci-fi / Contemplative</strong><br/><br/>
At the edge of the known universe, an astronomer keeps watch. The observatory lives through subtle character animation, changing light, instruments, and discoveries. A narrative companion to AION.</td>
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
│   ├── the-last-observer/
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
| 05 | Wallpaper Engine integration and display testing | Desktop baseline validated |
| 06 | AION preview, packaging, and release preparation | Planned |
| 07 | Original character production and remaining worlds | Planned |

### Development status

**Slice 02 — Reactive Universe development preview.** Native audio response, adjustable exposure, local gravitational cursor field and opt-in adaptive render quality join the cinematic renderer, four palettes and ambient events. The previous desktop baseline is user-validated; the new controls require Windows acceptance. No Workshop release yet. See [engineering notes](docs/aion-foundation.md), [cinematic slice](docs/aion-cinematic.md), [desktop sync guide](docs/aion-desktop-acceptance.md) and [reactive slice](docs/aion-reactive.md).

## Develop AION locally

```sh
npm ci
npm run dev
npm run check
npm run preview
```

Node 22.12+ required. Import `apps/aion/dist/index.html` after `npm run build`. Use `?preview` on the production preview URL to show controls. The desktop baseline has been accepted by the creator; Slice 02 native audio, adaptive quality and GPU profiling still require Windows validation.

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

