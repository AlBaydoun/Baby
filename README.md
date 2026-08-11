# Animal Friends 🐮🐑🦁

A first game for babies and toddlers, roughly **1½ to 3 years old**.

Fifteen animals wander around by themselves. Tap one and it calls out with its
own sound, says its name, and does a little dance — the horse rears up, the
frog leaps, the lion roars, the elephant stomps, the parrot flaps into the air.

Everything is drawn and synthesised in the browser: no images, no audio files,
no libraries, no network. Open the page and it works, including offline.

## Play it

Open `index.html` in any modern browser, tap **Play**, and hand the device over.

On a phone or tablet it is nicer full screen: tap the **⛶** button, or add the
page to the home screen first (Share → *Add to Home Screen*).

To serve it over the network instead — for example to a tablet on the same
Wi-Fi — any static file server works:

```sh
python3 -m http.server 8000     # then open http://localhost:8000
```

The folder can also be dropped straight into GitHub Pages, Netlify, or any
static host; there is no build step.

### One file to share

`dist/index.html` is the whole game — markup, styles, artwork and sounds — in
a single self-contained file with no external requests at all. Email it, drop
it on any host, or open it straight from disk. Rebuild it after changing the
source with:

```sh
node tools/bundle.js
```

## How it plays

- **Tap an animal** → its sound, its name in a bubble and spoken aloud, a
  celebration wiggle, and a burst of stars.
- **Tap the grass or sky** → a soft pop and a few sparkles, so no tap ever
  feels like a mistake.
- **🚜 Farm / 🌴 Jungle** → swap between the two scenes.
- **🔊** → mute everything, for quiet rooms.
- **⛶** → full screen.

### The animals

| Farm 🚜 | Jungle 🌴 |
|---|---|
| Cow, Sheep, Pig, Horse, Dog, Cat, Duck, Hen | Lion, Elephant, Monkey, Frog, Snake, Parrot, Owl |

Each one has its own way of moving: cows plod, pigs trot, horses gallop, ducks
waddle, hens peck, sheep and monkeys bounce, cats and lions prowl, elephants
stomp, frogs hop in arcs, snakes slither in a wave, parrots and owls fly.

## Built for small hands

- Huge tap targets — the whole animal is the button.
- No menus to get lost in, no scores, no timers, no failure states, no ads,
  nothing to buy, no way to leave the page by accident.
- Pinch-zoom, double-tap-zoom, text selection, long-press menus and
  pull-to-refresh are all switched off.
- Animals turn away from each other instead of piling up, and always stay
  fully on screen.
- Sound levels are evened out so nothing is startling; speech is optional and
  degrades silently where a device has no voices installed.
- Layout adapts from a phone in portrait (six depth lanes) to a tablet or
  desktop in landscape (four), and re-flows on rotation.

## What is in the box

```
index.html        the page
dist/index.html   the same game bundled into one self-contained file
tools/bundle.js   builds that bundle
styles.css        layout, scenery, walk cycles, tap celebrations
js/audio.js       Web Audio synthesis — every animal call, built from
                  oscillators, filters and envelopes
js/animals.js     the cast: each animal drawn as inline SVG with movable
                  legs, ears, tails and wings
js/scenery.js     the farm and jungle backgrounds
js/game.js        wandering, tapping, sparkles, scene switching
```

### Adding an animal

1. Draw it in `js/animals.js` as a function in `ART` on the 220 × 180 stage,
   facing right, feet at `y = 168`. Give its legs `class="leg leg-a"` /
   `leg-b`, and use `head`, `tail`, `ear`, `wing` for the parts that should
   animate.
2. Give it a voice in `js/audio.js` — a function in `voices` that returns how
   long the sound lasts.
3. Add it to a scene's `cast` in `js/animals.js` with a `gait` (`walk`, `trot`,
   `gallop`, `waddle`, `peck`, `bounce`, `prowl`, `stomp`, `hop`, `fly`,
   `slither`) and a `cel` celebration (`jump`, `hop`, `spin`, `wiggle`, `rear`,
   `stretch`, `flap`, `roar`, `stomp`, `flyup`).

Runs in any current browser. Sound needs one tap first — that is the **Play**
button — because browsers only allow audio after a real gesture.
