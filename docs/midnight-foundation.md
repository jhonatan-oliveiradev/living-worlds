# World 003 — Midnight Protocol: production foundation

Approved visual direction: Kairo Vale on the left, open city skyline on the right.
Nox Meridian, nocturnal cyberpunk; crisp 2D anime outlines and two-to-three-tone
cel shading. Amber interior lighting, cyan technology, midnight blue city,
restrained magenta. No globally generated motion or scene-wide displacement.

## Asset contract

- Master concept is immutable; preserve source art under `apps/midnight/art-source/`.
- Clean plate and cat pose sheet are generated production candidates, not registered
  runtime layers until checked in-engine. Do not substitute a re-generated
  character or room for the approved concept.
- Runtime assets must eventually live in `apps/midnight/public/art/`; use WebP
  for opaque plates, lossless alpha for sprites/masks. Keep source and runtime separate.
- Author coordinates in the approved master image's pixel space, with top-left
  origin and positive Y down. Sprite pivots: feline paws/table contact; train
  car center on rail; aircraft center; hair root; plant stem base. Declare
  each sprite's crop, pivot and scale in an explicit manifest after registration.
- The approved cat has black charcoal fur, amber eyes, a cyan collar and tag.
  It alternates observing, settling, sleeping, waking and stretching. Sleep
  lasts 2–5 minutes; observation lasts 35–95 seconds. Transition poses must be
  illustrated and reviewed; do not dissolve unrelated silhouettes as final motion.

## Rendering plan

Back to front: distant skyline and haze → rear air traffic → buildings,
billboard surfaces and window lights → rail/individual cars with occluders →
front air traffic → exterior rainfall → window reflections and glass rivulets →
room architecture and desk → character and cat with contact shadows → light,
localized motion and steam. Screen content uses perspective-projected
quadrilaterals, never global image warp. Separate fixed props and animated
parts; avoid rain over the interior. Respect depth and window masks.

Design cloth, face and hand rig around a fixed seated silhouette. Establish
the model sheet and contact points before changing pose. Train rails need a
registered, smoothed path; sample each car independently by arc length.
Aircraft have explicit routes and depth, with timed entries and exits.
Rain uses moving particles with depth, direction and exposure variation;
glass beads and rivulets follow gravity independently. Billboards cycle
original graphic content inside fixed panels. No strobing.

Auto framing: protect Kairo and cat on 16:9; use real scene extension for
21:9 and 32:9 rather than blur, stretch or crop protected silhouettes.
Use the common FrameClock; pause animation when host paused and cap resumed dt.
Audio/quality integration belongs to later slices, not the art production gate.

## Slice 00 scope

Approved reference and production asset candidates; deterministic feline state
cycle, bounded frame advance and distance-based transit path helpers. This
is not yet a functional Wallpaper Engine wallpaper. No art registration,
renderer, motion interpolation, frame-rate or Windows acceptance claim.
Next: register clean plate against reference, isolate and validate poses,
derive masks and track coordinates; assemble a renderer and validate at
desktop scale before expanding the asset set.

### Asset review

- `master-concept.webp` (1914 × 822): approved scene, reference-only conversion.
- `room-transit-clean-candidate.webp` (1913 × 822): removes visible cat,
  train and aircraft; retains painted rain, so not an accepted dry plate.
  Registration and localized cleanup are needed before rendering; no blanket
  deformation or replacement of fixed foreground objects.
- `cat-pose-sheet-candidate.webp` (2172 × 724, alpha): four key poses
  (observe, loaf, sleep, stretch), with visible collar and matching lighting.
  Requires individual crops, contact-pivot normalization, edge inspection and
  additional transition artwork (including wake) before runtime use.
