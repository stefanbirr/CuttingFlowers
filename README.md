# Bloom & Blade

A mobile browser game about **cutting flowers properly**. Stems sprout from the
soil, grow, bloom and wither on a clock. You harvest them with a swipe — but
every species wants a different cut, and the game measures all of it: the angle
of the blade against the stem, where on the stem it lands, how fast you moved,
the shape of the stroke, and whether the bloom was actually ready. At the end of
each round the harvest is bound into a bouquet and scored on composition.

It is a PWA: one static folder, no build step, no network calls, installable to
a home screen and fully playable offline.

---

## Playing

Stems sprout from the ground and run through a life cycle — sprout, grow, bud,
**bloom**, wilt, spent. Cut a flower while it is wide open.

**The guide stroke** crossing the stem is the technique, drawn literally: it is
angled at the angle you must swipe, it sits at the height you must cut, it is
*shaped* like the stroke you must make, and its weight tells you the speed — a
heavy line with broad arrowheads is a slow draw, a thin line with keen ones is
a whip. It brightens as the bloom reaches its best. Trace it and you score.

**The ring** around each bloom is its clock, with a pale band marking the
window where the flower is at its best. It belongs to practice mode: in a live
round the bloom itself is the cue, and a ring around every head is clutter.

**Each round that adds a species opens on a short intro** — a centered card
naming the newcomer and its technique, then *Practise cutting now* drops you
onto one pre-bloomed stem of it, guide and ring showing, clock held. Rehearse
the cut (graded, with the full breakdown, but scoring nothing), then hit the
*Start round* button when ready. Shown once ever per species.

| | Technique |
|---|---|
| **Tulip** | Slow, straight across the middle of a soft hollow stem |
| **Ox-eye Daisy** | Any angle, but fast and high — a wiry snap |
| **Fern Frond** | A fast square snip right down at the base |
| **Garden Rose** | A slow 45° slant low on the woody cane |
| **Eucalyptus** | A slow curved sweep through the bendy sprig |
| **Sunflower** | One fast square chop through the thick stalk |
| **Lavender** | A long shallow 30° slant, fast |
| **Pampas Grass** | Saw it slowly — a zigzag stroke through the fibres |
| **Orchid Spray** | Slow and curving, or the fragile cane shatters |
| **Hydrangea** | A slow slice, then split it with a second crossing stroke |
| **Nettle / Bramble** | Weeds. Cut three and the round ends. |

A cut is graded on five things, and the two that hurt most are the ones players
overlook: **timing gates everything** (a flawless cut through a closed bud is
still a ruined flower), and **the weakest criterion drags the rest down** — three
things right does not excuse the fourth.

Between rounds the stems you cut are bound into a bouquet and scored again on
composition: cut craft, fullness, how much foliage you mixed in, variety, how
evenly the stem lengths match, and freshness. Clear the round's goal to carry on;
each round is faster, adds species, and raises the bar.

---

## Running it

Choose **Practice a flower → Tulip** for the portrait garden. The WebGL2
renderer uses the locally bundled Three.js r169 (see vendor/three.LICENSE).
It projects the Flower path in CSS pixels, with the original 2D canvas
handling input, guides and feedback. The garden backdrop is generated on
resize. Devices without WebGL2 use the 2D renderer. Timed rounds still
use the landscape field.

Any static server will do. No package install or build step is required:

```sh
npx http-server -p 8123 -c-1
# then open http://localhost:8123
```

A service worker caches the whole shell on first load, so after one visit it runs
with the network off. For install-to-home-screen and the service worker to work,
serve it over HTTPS (or `localhost`).

Regenerating the icon set (they are committed, so this is only needed if you
change the mark):

```sh
node tools/make-icons.mjs
```

---

## How it is put together

No framework, no bundler. The main ES modules are:

| File | What lives there |
|---|---|
| `js/garden.js`, `js/backdrop.js` | Tulip practice meshes, lighting and garden |
| `js/game.js` | State machine: spawning, slicing, rounds, bouquets |
| `js/species.js` | Every plant — looks, life span, and the technique it demands |
| `js/flower.js` | One plant: life cycle, stem geometry, guide overlay, the cut piece |
| `js/gesture.js` | Blade input, stroke capture, and gesture-shape analysis |
| `js/scoring.js` | Turning a measured swipe into a grade |
| `js/bouquet.js` | Composition scoring and the animated arrangement |
| `js/draw.js` | Procedural stem and flower-head rendering |
| `js/scene.js` | The garden background, baked once per resize |
| `js/particles.js`, `js/audio.js`, `js/ui.js`, `js/scene.js` | Feedback and chrome |
| `js/config.js` | Every tuning number worth arguing about |

**Slicing.** Each blade segment is intersected against a sampled quadratic-bezier
stem. On contact the plant is severed immediately — the head flies off and drifts
to the basket — while the *grade* is settled a moment later, once the stroke has
finished and its shape can be analysed. Direction and speed are sampled at the
instant of contact; stroke shape needs the whole gesture.

**Gesture shapes.** A stroke is resampled to even spacing and reduced to total
turning, net turning and the number of real direction reversals, which separates
a straight slice from a curve from a saw. A sawing stroke has no meaningful
instantaneous angle, so for zigzag species the blade angle is measured from where
the whole stroke travelled instead.

**Guide overlays are honest.** Every guide shape passes through its own origin, so
a player tracing it lands the blade on the marked point at the marked angle — the
picture is the specification, not a decoration.

**Art is code.** Flowers, background and app icons are all drawn procedurally;
the repo carries no binary art beyond the generated PNG icons.

## Licence

MIT — see `LICENSE`.
