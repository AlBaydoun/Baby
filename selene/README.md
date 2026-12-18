# Marina

**Open it:** https://albaydoun.github.io/Baby/ — on iPhone or iPad, open that link in Safari, tap
Share → *Add to Home Screen*, and it installs as a full-screen app with its own icon that also works
offline.

The interface is in **Russian**. (Code, comments and this README stay in English. The source
directory and package names are still `selene`, the project's working name; nothing user-facing
uses it.)

A menstrual cycle tracker that learns **when your symptoms happen** and predicts your next
period from them — not just from a calendar average.

Three parts, one engine:

| Package | What it is |
| --- | --- |
| `packages/core` | The prediction engine. Pure TypeScript, zero dependencies, 32 tests. |
| `apps/web` | Web app — React 19, WebGL, builds to a single self-contained HTML file. |
| `apps/mobile` | iOS + Android app — Expo / React Native, same engine, same shader. |

Completely separate from anything else in this repository: its own workspace, its own
dependencies, its own build. It can be lifted into a standalone repo by moving the `selene/`
directory and nothing else.

---

## Why it predicts better than a calendar

Most trackers average your last few cycles and add that to your last period. That is a
reasonable baseline and it is what `predict()` falls back to when it has nothing else. The
engine adds three things on top.

### 1. The next period date is a posterior, not a number

`predict()` builds a probability distribution over **the length of the cycle you are currently
in**, in four stages:

1. **Prior** — an ensemble of three views of your history:
   - a Bayesian Student-t predictive (heavy-tailed; shrunk toward a population prior when you
     have little data, using within-person vs. between-person variance rather than a flat
     `n/(n+k)` rule);
   - a recency-weighted Gaussian KDE over your observed lengths (captures a personal pattern
     that isn't a neat bell curve);
   - a Kalman local-trend filter (tracks genuine drift — cycles lengthening with age, stress,
     training load — instead of averaging it away).
2. **Censoring** — today happened and you didn't bleed, so every candidate length shorter than
   the days elapsed is impossible. Renormalising on that is *why* a late period pushes the
   estimate forward, with no special-case "you're late" branch anywhere in the code.
3. **Symptom likelihood** — see below.
4. **Ovulation evidence** — if BBT, an LH test or cervical mucus pinned ovulation *this* cycle,
   the luteal phase is the stable part of the cycle, so that observation constrains the answer
   more tightly than any amount of history.

Everything else — fertile window, per-day conception odds, the symptom forecast — is derived by
marginalising over that one posterior, so uncertainty stays consistent across the app instead
of each screen inventing its own confidence.

### 2. It learns which symptoms track the *end* of your cycle

For every symptom you log, the engine builds two aligned histograms:

- **forward**, indexed by cycle day — fits cramps on day 1, ovulation twinges mid-cycle;
- **backward**, indexed by *days until the next period* — fits premenstrual symptoms, which
  track the end of the cycle and therefore look like they wander when you only plot them
  against cycle day.

Whichever alignment concentrates the symptom more tightly wins. That choice is what lets the
inference run in reverse: if your breasts have been sore for two days and that usually starts
four days before bleeding, the period is probably two days out — regardless of what the
calendar average says.

Formally, for candidate cycle length `L`, each logged day `d` implies the period is `L - d` days
away; the learned backward profile gives P(symptom | that distance), and those Bernoulli terms
are multiplied across days and symptoms. Two guards keep it honest: only premenstrual-anchored,
well-observed symptoms contribute (a symptom that only depends on cycle day carries no
information about `L`), and the log-likelihood is tempered by an exponent < 1 because symptoms
are heavily correlated and naive-Bayes multiplication would otherwise produce absurdly sharp
posteriors.

Absence is only counted on days you actually logged. A day with no entry is missing data, not a
symptom-free day.

### 3. It is robust to the way people actually log

- A missed period log turns two cycles into one 60-day monster. Location estimates use a Tukey
  biweight M-estimator seeded from a weighted median, so a single wild outlier moves the
  estimate by under a day and a half — where a plain mean would be dragged 4+ days.
- Cycles under 15 or over 90 days are flagged `suspect`, excluded from the statistics, and drawn
  hollow in the history chart rather than silently hidden.
- One dry day inside a period doesn't split the cycle; isolated mid-cycle spotting doesn't start
  a new one.

### How much does this actually help?

Measured by walk-forward backtest on synthetic histories (12 cycles each, 40 simulated people,
240 predictions per cell), scoring mean absolute error in days against the real next period:

**Someone who logs periods and symptoms, but doesn't take their temperature:**

| Lead time | Calendar average | Engine, symptoms off | Engine, symptoms on |
| --- | --- | --- | --- |
| 14 days out | 2.00 / 3.87 | 2.05 / 3.90 | **1.27 / 1.93** |
| 6 days out | 2.00 / 3.87 | 2.05 / 3.55 | **1.08 / 1.41** |
| 2 days out | 2.00 / 3.87 | 1.48 / 2.57 | **0.55 / 0.53** |

*(each cell is regular cohort / irregular cohort, σ = 2.3 and 4.5 days)*

The symptom channel roughly halves the error, and the gap widens the more irregular the person
is — which is exactly the population a calendar average serves worst. With BBT or LH tracking
added, error drops to about 0.6–0.9 days at every lead time, because ovulation gets pinned
directly.

**Read these numbers as a sanity check on the algorithm, not as a clinical claim.** They come
from synthetic data generated by a model whose symptom timing is more stable than real bodies
are. Real-world gains will be smaller. The honest claim is the direction and the mechanism: the
symptom channel carries real information about cycle length, and the engine extracts it.

---

## Running it

```bash
cd selene
npm install

npm test         # 32 tests over the engine
npm run typecheck
npm run dev      # web app at http://localhost:5173
npm run build    # -> apps/web/dist/index.html, one self-contained file
```

### iPhone and iPad

`apps/mobile` is a native app for iPhone and iPad, built with Expo. On iPad it splits into two
panes: the cycle ring and orb are pinned on the left, and the active tab scrolls on the right.
It supports every orientation plus Split View and Slide Over. On iPhone it is a single column.

There are three ways to get it onto a device, from quickest to most permanent.

**1. Try it in Expo Go. No Apple account or Mac needed.**
Install *Expo Go* from the App Store on the iPhone or iPad. Then, on any computer with Node 20+:

```bash
cd selene/apps/mobile
npm install
npm start            # or: npm start -- --tunnel  (if the phone is on a different network)
```

Scan the QR code with the iPhone camera. The app opens inside Expo Go.

**2. Install it as a real app through TestFlight or the App Store.**
You need an [Apple Developer Program](https://developer.apple.com/programs/) membership
($99/year) and a free [Expo](https://expo.dev) account. No Mac is required: EAS builds in the cloud.

```bash
npm install -g eas-cli
cd selene/apps/mobile
eas login
eas build --platform ios --profile production   # cloud build, signs with your Apple account
eas submit --platform ios                       # uploads to App Store Connect
```

Then add yourself as a tester in TestFlight and install it on the iPhone and iPad. The bundle ID is
`app.selene.cycle`. Change it in `app.json` if it is already taken.

**3. Add the web version to the Home Screen.**
It is hosted at https://albaydoun.github.io/Baby/. Open it in Safari, then tap Share → *Add to Home
Screen*. It opens full screen with its own icon and works offline. To redeploy after changes, run
`scripts/deploy-pages.sh`, which builds the web app and publishes it to the `gh-pages` branch.

What has been verified here: the app typechecks, `expo-doctor` passes all 18 checks, and
`expo export --platform ios` produces the full Hermes bundle (878 modules). The same component
tree has been rendered at iPhone 15 Pro and iPad Pro 11 sizes through React Native Web
(`scripts/shoot-mobile.mjs`). It has **not** run on physical hardware or an iOS Simulator,
since that needs a Mac or an EAS build. Treat the first device run as the real test.

### The single-file web build

`npm run build` produces two files in `apps/web/dist/`:

- `index.html` — a complete, self-contained page. No CDN, no network calls, no backend. Open it
  from disk or drop it on any static host.
- `artifact.html` — the same page as a fragment, for embedding in a host that supplies its own
  document shell.

`scripts/shoot.mjs` drives the built app through Chromium and screenshots every tab; `scripts/desk.mjs`
does the desktop layout with WebGL disabled, which also exercises the no-WebGL fallback.

---

## The interface

Dark, calibrated, one luminous body at the centre — an observatory instrument rather than the
soft pink this category usually reaches for. Colour is load-bearing: five phase colours
(menstrual rose, follicular teal, fertile violet, ovulation gold, luteal indigo) mean the same
thing in the orb, the ring, the calendar and every chart.

- **The orb** is a raymarched signed-distance field in a single fragment shader, and every
  uniform is model output. The surface gets choppier as the period approaches, the light dims
  when the prediction is uncertain, and the colour is the current phase. It degrades to a static
  gradient with `prefers-reduced-motion`, and to a CSS fallback with no WebGL at all.
- **The forecast board** shows genuine marginal probabilities, so the bands blur exactly as much
  as the underlying uncertainty demands. A predictable cycle gives crisp stripes; an erratic one
  gives smears — and the smear is the honest picture.
- **The prediction chart** shows the whole posterior rather than a single date, because a single
  date is a lie of omission.

Five tabs: Today, Cycle (a tilted orbital projection you can spin, plus a month calendar), Log,
Ahead, Data. Wide screens get a two-pane layout with the hero in a sticky rail.

---

## Privacy

Everything stays on the device. `localStorage` on web, `AsyncStorage` on mobile. No account, no
server, no analytics, no network requests of any kind — the built page has nothing to call home
to. Export and import as JSON or CSV from Settings.

That also means clearing site data deletes your history, so export if it matters to you.

Reproductive health data is worth guarding. This app can't leak it because it never has it.

---

## What this is not

Selene estimates from your own history. It is **not a medical device, not a diagnosis, and not a
contraceptive method** — a predicted fertile window cannot rule out pregnancy, and the model is
explicit about its own uncertainty precisely so it isn't mistaken for certainty.

Where a pattern is one clinicians ask about — cycles consistently under 21 or over 35 days, a
luteal phase under 10 days, bleeding beyond 7 days, a period a week or more late, sharply
increased variability — the app says so plainly and suggests raising it, without attempting to
diagnose. If your cycle changes sharply or something feels wrong, talk to a clinician rather
than an app.

## Licence

Unlicensed / all rights reserved by the repository owner.
