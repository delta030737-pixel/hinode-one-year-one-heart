# Hinode: One Year, One Heart

A 1990s-style pixel-art **dating sim × life sim × roguelite**, built as a static HTML5 app (no backend, no accounts). Runs offline as a PWA and is GitHub Pages-ready.

> April 1st to March 31st. Three moments a day. One senpai with a camera, a secret dream, and a habit of teasing you.

---

## Play locally

The game uses ES modules and a service worker, so it must be served over HTTP (opening `index.html` from disk won't work).

```bash
cd hinode
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works (`npx serve`, nginx, etc.).

## Play online

**https://delta030737-pixel.github.io/hinode-one-year-one-heart/** (test report: `docs/DEPLOYMENT.md`) — works on PC, Mac, phones and tablets; no sign-up. Saves stay in your own browser.

## Deploy to GitHub Pages

**Automatic (recommended):** push this folder to the `main` branch of a GitHub repository, then in
**Settings → Pages → Build and deployment** choose **Source: GitHub Actions**. The included workflow
(`.github/workflows/pages.yml`) rebuilds the offline cache list, runs every test, and publishes the game to
`https://<user>.github.io/<repo>/`. A failing test stops the deploy.

**Manual:** in **Settings → Pages** choose *Deploy from a branch*, `main`, `/ (root)`. Run `node tools/build-sw.mjs`
yourself after changing any game file.

Every path is relative, the service worker is scoped to `./`, and `.nojekyll` is included, so the game works
under a repository subpath. Saves live in the browser's localStorage per site, so refreshing or updating never
erases progress.

## How to play

| | |
|---|---|
| **Time** | 366 days (2027 to 2028, a leap year), 3 slots a day: Morning, Afternoon, After School (called Evening on days off). Moving around on the Map is free; actions use the slot. |
| **School** | Asahigaoka High is open **Monday–Saturday** (closed Sundays, national holidays and Dec 29–Jan 3). Term weekdays have lessons in the morning and afternoon, and skipping costs Reputation. Saturdays and school breaks are free for clubs, self-study and supplementary lessons. |
| **Stats** | Intelligence, Charm, Fitness, Creativity, Confidence. Growth slows near the cap and when you repeat an activity, so you can't max everything. |
| **Resources** | Energy (restored overnight), Money (jobs, ¥2,000 weekly allowance), Mood (scales your gains), Reputation. |
| **Hinode** | She keeps her own schedule. ♥ on the Map marks places you've seen her before at this time. From the Dating stage she texts you where she is. |
| **Mood ≠ Affection** | Affection is how close she feels to you. Mood is how she feels right now. A tease that delights her when she's playful will annoy her when she's tired. |
| **Understanding** | A rolling score of how well your recent words fit her mood. Every relationship stage requires it. |
| **Stages** | Acquaintances → Crush → Dating → Engaged → Married. Each stage needs Affection, Trust, Understanding, sometimes stats or items, and a story milestone that can't be skipped. |
| **Rival** | **Zo** — Hinode's quiet classmate, with his own schedule, moods, memories and 20 story events. An independent Hinode↔Zo relationship (her feelings, his, trust, compatibility) and a You↔Zo relationship (friends ↔ rivals). She chooses in the end, based on everything that happened. See `docs/ZO.md`. |
| **Endings** | 12: Someone Else's Sunrise (Zo) · Two Paths, One Sunrise (Mutual Understanding) · Marriage ×5 (epilogue follows your highest stat: Intelligence, Charm, Fitness, Creativity, Confidence) · Engaged · Dating · First Love · Good Friends · Missed Connection. Once Married you can "Skip to the Ending" from the Actions panel. |

**Controls:** click or tap. Space/Enter advances text, keys 1–9 pick a choice, hold Ctrl to fast-forward, Esc closes windows. The rhythm minigame uses D F J K (or tapping). Both minigames have an Auto button.

## Feature overview

- **Relationship system:** mood (12 states), affection, trust, Understanding, 5 stages with milestone events, mood-dependent choice evaluation (7 tones), mood recovery over time.
- **Character memory:** gifts, places, promises (kept and broken), conversations, discovered preferences, arguments, birthday and milestones. Memories unlock callbacks; she brings up meaningful moments herself.
- **Narrative:** 64 conversations and 50 scripted events (prologue, her dream arc, seasonal events, event chains, hidden events), 7 unprompted encounters, mood-specific interludes, and a procedural small-talk fallback so she never runs out of things to say.
- **Visual novel:** typewriter text, nameplate, framed portraits (9 expressions), large dialogue busts, seasonal outfits (yukata, winter coat, New Year kimono), 6 full-stage event illustrations, emote icons, backlog, Skip, Fast, Auto, background transitions.
- **World:** 24 locations, including 10 school spots (classroom, entrance & shoe lockers, cafeteria, library, rooftop, track, gym, music room, nurse's office, photo club room), each with its own activities, opening hours and encounters. 68 activities, two minigames, shops, items, outfits.
- **Calendar:** real dates, month lengths, leap day (her exam results arrive on Feb 29), Japanese holidays, school breaks, upcoming events, promises, and her birthday once you learn it.
- **Roguelite:** seeded runs (shown in-game; same seed means same year), 9 year traits, 8 starting backgrounds (3 offered per seed), 4 temperament patterns, schedule variations, daily opportunities, item finds, 6 seeded event chains (2 per run) plus an unlockable 7th, hidden events, fairness fallbacks, New Game+ with 8 permanent unlocks, Memory Stars, run comparison table, cross-run album.
- **Diary & album:** a diary entry written each night from what actually happened that day, and a photo album of key moments.
- **Saves:** automatic saving at every slot plus on tab hide or close, a rolling backup, 5 manual slots, JSON export/import, versioned format with migration, checksums, validation and corrupted-save recovery.
- **Presentation:** 53 hand-painted 1280×720 backgrounds (`assets/backgrounds/`, picked by location, time of day, season and weather, with evening/night/rain tinting); the café, arcade and observatory borrow the closest painting, particle weather (rain, snow, sakura, leaves, fireflies), original WebAudio chiptune soundtrack (10 tracks), ambience and UI sounds with volume and mute.
- **Living portraits:** Hinode is drawn as full-body pixel art in 7 outfits (summer and winter uniform, hoodie, photo-walk outfit, sport uniform, New Year kimono, winter coat) × 8 expressions; she dresses for the day, the season and the place. Her face blinks on its own (now and then twice) and her lips move while her line types out, paced by her emotion; her stage figure breathes softly.
- **Languages:** English and Thai (ภาษาไทย). Pick on the title screen or in Settings; switching is instant and keeps your progress. Every line of the story, the menus, the diary and the endings are translated. Thai uses Chakra Petch, a squared Thai typeface that sits well beside the pixel font, with Thai versions of the lettered UI art and word-aware line breaking. See `tools/i18n/README.md`.
- **90s dating-sim screen (PC):** a Tokimeki Memorial–style frame in sakura colours: a scrolling checkered wallpaper, bevelled rosewood frames, a stat board of 3-digit numbers that count up and flash when they change, a desk-calendar date tile, a column of command tiles, and a text window under the scene. Between scenes the text window shows your own thoughts (「Haru」 What should I do today?), reacting to the time, season, Hinode, Zo, your energy and your promises; after an activity it shows what you got. Each morning a calendar page is torn off (can be turned off in Settings). Hinode's card has a heartbeat that gets faster as you grow closer.
- **Responsive:** desktop, tablet, phone portrait (side panel becomes a drawer; dialogue moves below the art) and phone landscape.

## Project structure

```
index.html              App shell
manifest.json           PWA manifest
service-worker.js       Generated offline cache (tools/build-sw.mjs)
styles/main.css         Layout + responsive rules
styles/ui-skin.css      Skin from the custom UI sprite sheet (9-slice frames, light-pink theme)
src/
  config.js             ALL balance values: stages, moods, tone table, gains, unlock costs
  main.js               Entry point, service-worker registration
  game.js               Game controller (slot/day loop, actions, Hinode interactions, events)
  state.js              Run state factory
  calendar.js           Real calendar, holidays, terms, leap years
  rng.js                Seeded RNG (mulberry32) and per-day/slot streams
  stats.js              Stat growth, soft caps, repetition fatigue
  affection.js          Affection, trust, Understanding, stage checks
  mood.js               Mood weights, natural drift, reactions, recovery
  memory.js             Memories, promises, preference learning
  dialogue.js           Data-driven scene engine (conditions, effects, choices)
  schedule.js           Hinode's schedule with seeded variation
  weather.js            Seeded weather per day
  roguelite.js          World generation, traits, chains, opportunities, meta/NG+
  diary.js              Nightly diary composer
  save.js               Versioned/validated saves, slots, export/import
  ui.js / vn.js         DOM UI and visual-novel presenter
  backgrounds.js        Background picker for the painted set + procedural fallback + particles
  audio.js              WebAudio chiptune, ambience, SFX
  minigames.js          Rhythm game and café orders
  data/                 Activities, locations, items
  content/              Talks, events, endings (all dialogue lives here, not in rendering code)
assets/
  characters/hinode/    Extracted sprites (see docs/ASSETS.md)
  fonts/                DotGothic16 (SIL OFL)
  ui/                   Custom UI sprite sheet pieces (dialogue, choices, menus, hud, icons)
  icons/                PWA icons
tests/                  Automated logic tests and simulation bots
tools/                  Sprite extraction, service-worker builder, background gallery
docs/                   ASSETS.md, TESTING.md, CHECKLIST.md
```

## Tests

```bash
node tests/run-tests.mjs      # 47 tests, including full-year simulations (~1 min)
node tests/check-assets.mjs   # every face/sprite/CG referenced by the story exists
```

See `docs/TESTING.md` for the full report, including browser and mobile testing.

## Known limitations

- **Character art:** Hinode's look comes from the definitive transparent sprite sheet: 9 expressions, full-body and chibi poses, dialogue busts, and uniform, yukata, winter and kimono outfits. The six event illustrations come from the expanded sheet. She has no casual clothes or back view in the new sheet. See `docs/ASSETS.md`.
- **Backgrounds and music are generated in code** (original work). Swapping in hand-drawn PNGs is a one-line change in `drawBackground`.
- **Sprite-sheet quality:** the supplied sheet is a soft, AI-style pixel image rather than a strict pixel grid, so upscaled sprites aren't perfectly crisp. Nearest-neighbour scaling is used throughout.
- English only. The pixel font has no macron "ō", so names are romanised without it ("Kurosaki-do").
- Tested in Chromium (desktop and mobile emulation). Safari and Firefox weren't available to test, though only standard web APIs are used (the layout relies on CSS container query units).

## Credits & licences

- Hinode character art: from the reference image and sprite sheet supplied by the project owner.
- Font: DotGothic16 © The DotGothic16 Project Authors, SIL Open Font License 1.1 (`assets/fonts/OFL-DotGothic16.txt`).
- Thai font: Chakra Petch © The Chakra Petch Project Authors, SIL Open Font License 1.1 (`assets/fonts/OFL-ChakraPetch.txt`).
- All code, backgrounds, music and sound effects: original, generated for this project.
