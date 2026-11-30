# Development checklist

## Phase 0 — Inspection & assets ✅
- [x] Inspect both references (size, alpha, grid, alignment) — see ASSETS.md
- [x] Extract 46 sprites and record crop boxes in a manifest
- [x] Framed grin/wink fallbacks cut from her busts
- [x] Architecture & folder structure

## Phase 1 — Core architecture & loop ✅
- [x] Real calendar (366 days, leap year, holidays, terms)
- [x] 3 slots per day, day rollover, overnight recovery
- [x] Plain-JSON run state, logic separate from rendering

## Phase 2 — Stats, activities, resources ✅
- [x] 5 stats, soft caps, repetition penalty, mood scaling
- [x] Energy / money / mood / reputation
- [x] 48 activities across 19 locations with requirements and trade-offs
- [x] Shops, items, outfits, consumables
- [x] Minigames: rhythm, café orders

## Phase 3 — Mood, affection, memory ✅
- [x] 12 moods with weights from weather, season, fatigue, stage, recent interactions, story pressure
- [x] Tone × mood evaluation (7 tones), flirt gated by stage
- [x] Affection, trust, Understanding; mood multiplier; gate slowdown
- [x] 5 stages with configurable requirements + milestone events
- [x] Memories (12 categories), promises (keep/break), preference learning, recall hook

## Phase 4 — Narrative ✅
- [x] Data-driven scene engine (conditions, effects, branches, hooks)
- [x] 64 talks, 50 events, 7 encounters, interludes, small-talk fallback
- [x] Her dream arc (camera → shop → dream → portfolio → argument → family → exam → results → graduation)
- [x] VN presenter: typewriter, log, skip, fast, auto, portraits, emotes, transitions

## Phase 5 — World & seasons ✅
- [x] Seeded schedule with day-type routines, rain, fatigue, wagashi hours
- [x] Seasonal events: hanami, school start, Golden Week, Tanabata, summer festival, beach, sports day, cultural festival, Christmas, New Year/birthday, Valentine's, results (Feb 29), graduation, White Day
- [x] Calendar UI with upcoming events, promises, birthday

## Phase 6 — Roguelite ✅
- [x] Seeds (displayed, reproducible), traits, background draft, temperaments
- [x] Daily opportunities, item finds, 6 chains + unlockable observatory, hidden events
- [x] Fairness fallbacks (forced rain, argument window, repeatable milestones)
- [x] 6 endings, Memory Stars, 8 NG+ unlocks, run comparison, cross-run album

## Phase 7 — Pixel UI & presentation ✅
- [x] 22 procedural backgrounds × time/season/weather; particles
- [x] Pixel UI: top/side/bottom bars, panels, modals, toasts
- [x] Responsive: desktop, tablet, phone portrait, phone landscape
- [x] Chiptune music, ambience, SFX with settings

## Phase 8 — Persistence & PWA ✅
- [x] Autosave per slot + on hide/close, rolling backup
- [x] 5 slots, export/import, versioned format, checksum, validation, migration, recovery
- [x] Manifest, generated service worker, offline verified

## Phase 9 — Testing & polish ✅
- [x] 44 automated tests incl. full-year simulations and balance calibration
- [x] Browser tests incl. 45-day UI soak, saves, minigames, ending, NG+, offline, 4 viewports
- [x] 10 bugs found and fixed (TESTING.md)
- [x] README, ASSETS, TESTING docs

## Future ideas (not required)
- Hand-drawn backgrounds and outfit sprites (yukata, winter coat, wedding kimono)
- Localisation (Japanese)
- More conversation variety for long-term replay
