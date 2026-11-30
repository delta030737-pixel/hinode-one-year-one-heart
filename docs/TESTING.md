# Testing report

All results below come from runs in this build environment (Node 22, headless Google Chrome via Playwright). Nothing is claimed as working unless a test exercised it.

## 1. Automated logic suite — `node tests/run-tests.mjs`

**47 passed, 0 failed.** Plus `tests/check-assets.mjs`: 522 expression, 43 sprite and 8 illustration references all resolve to real files. Game logic is DOM-free, so the suite drives the same `Game` API the UI uses, including headless bots that play complete years.

| Area | Tests |
|---|---|
| Calendar | 366-day year · Apr 1 2027 is a Thursday · Mar 31 2028 end · leap-year rules (2028 yes, 2100 no, 2000 yes) · Feb 29 exists · month lengths sum to 366 · weekends, holidays and breaks aren't school days · seasons |
| Seeds | same seed → identical world · seeds vary · weather and schedule deterministic for all 366 days · **a full random playthrough reproduces exactly** (ending, affection, stats, memories) · daily opportunities deterministic and varied |
| Core loop | 3 slots per day, day rollover · a diary entry every day (≥360), mostly unique and referencing what happened |
| Stats & resources | gains · soft cap and hard cap at 100 · repetition penalty · energy gating and rest · job income · can't overspend · stat and item requirements |
| Mood | mood is separate from affection · tone scores depend on mood · ≥4 different "best tones" across moods (no single right answer) · mood drifts naturally · bad vibes decay (no permanent punishment) |
| Affection | mood multiplier · stages need milestone events · ring and flags required for Engaged · affection slows near a gate until the milestone happens |
| Memory | de-duplication · memory-conditioned dialogue · broken promise recorded, trust penalty, callback dialogue exists · gifting a known favourite creates a "You remembered" memory |
| Dialogue | **every talk and event script runs to completion 3× with random choices** (342 runs) · content volume (64 talks, 50 events) |
| Schedule & fairness | Hinode unavailable for >150 slots a year, ≥8 distinct places · in class on school mornings · away during her exam trip · umbrella milestone forces rain if the weather never cooperates |
| Endings | all six reachable and each has a full scene |
| Balance (full-year bots) | thoughtful 12/12 Marriage · decent (65% right) 4/4 Engaged or Marriage · random → First Love or Dating, never Marriage · always-wrong → Good Friends · neglect → Missed Connection · can't max more than one stat |
| NG+ | run recorded, stars awarded, unlocks apply to the next run · meta data separate from run data |
| Saves | mid-run round trip · invalid JSON, missing fields, checksum mismatch and kind-less malformed saves all rejected |

### Balance calibration (8 seeds each)

| Player model | Endings | Avg affection | Avg trust |
|---|---|---|---|
| Thoughtful (always reads her mood) | Marriage 7 · Engaged 1 | 1000 | 100 |
| Decent (right ~65%) | Marriage 5 · Engaged 3 | 1000 | 100 |
| Random | First Love 6 · Good Friends 1 · Dating 1 | ~600 | ~77 |
| Always wrong | Good Friends 8 | ~360 | ~53 |
| Never seeks her | Missed Connection | — | — |

Thoughtful pacing: Crush about day 10 · confession about day 100 (summer) · Engaged mid-December (after the dream-arc event) · Marriage vow in early March. Stats typically end in the 60s, so one year isn't enough to max everything.

## 2. Browser tests (headless Chrome, Playwright)

| Scenario | Result |
|---|---|
| Title → new game → prologue → choices → gameplay | ✓ no console errors |
| Map travel, activities, shop modal, Hinode hangouts over 4 in-game days (12 meetings, 6 memories) | ✓ |
| **Soak test: 45 in-game days / 132 slots of semi-random play through the UI** | ✓ 0 errors · Crush reached · 2 seeded chains progressed · 19 memories · 45 diary entries |
| Save to slot → play on → load slot | ✓ state restored exactly |
| Export JSON (file download) → change state → import | ✓ restored |
| Import of a malformed file | ✓ rejected with a friendly message |
| Reload mid-prologue → Continue | ✓ interrupted scene replays |
| Corrupted autosave → Continue | ✓ "recovered from backup" |
| Rhythm minigame (keyboard) and café orders minigame | ✓ both resolve and feed results into rewards |
| Forced final day at stage 5 → Marriage ending scene → ending screen | ✓ final stats, run summary, stars awarded |
| Spend Memory Stars → New Game+ screen shows active unlock | ✓ |
| Service worker active → browser offline → reload → start a new game | ✓ title, game and all images load offline |
| School open Mon–Sat: club room open on Apr 1 (spring break), self-study instead of lessons on Saturdays, new rooms render, no errors | ✓ |
| Expanded sheet: new portraits, CG at Apr 8 lunch and festival, yukata sprite at the festival, winter coat on Dec 15, album photos, bottom-bar icons | ✓ |
| Background gallery: 22 scenes × time, season and weather variants | ✓ visually reviewed |

### Responsive layouts (mobile emulation, touch)
| Viewport | Result |
|---|---|
| 1366×800 desktop | ✓ stage, side panel, action panel |
| 820×1180 tablet | ✓ side panel becomes a drawer |
| 390×844 phone portrait | ✓ dialogue moves below the art, choices readable, drawer works |
| 844×390 phone landscape | ✓ art on the left, dialogue on the right |

### Bugs found by testing and fixed
1. Choice reactions written as `default` branches never played, so the ring scene couldn't advance the stage. *(Engine fix.)*
2. Milestone events were marked done even when the player backed out, which could lock a player out of a stage. *(Made repeatable, gated by stage.)*
3. Stats and money grew far too fast (random play maxed every stat). *(New growth curve and pay rates.)*
4. Random or always-wrong play reached Dating or First Love. *(Added the Understanding gate.)*
5. The UI unlocked before the end-of-day transition finished, so a fast click could start a second flow. *(UI now stays locked through the transition.)*
6. On phones, the empty choice layer blocked taps on the dialogue box, so players couldn't advance text. *(Fixed with pointer-events.)*
7. Choices overflowed the stage on phones. *(Phone dialogue layout.)*
8. Malformed saves without a `kind` field skipped validation. *(Validation is now always applied.)*
9. Reloading mid-scene skipped that scene permanently. *(Resume logic.)*
10. Shrine steps hidden by the ground layer; library duplicated the bookstore; sun showing while it snowed. *(Art fixes.)*

## 3. Not tested / limitations
- Safari, Firefox and real iOS/Android hardware weren't available (Chromium mobile emulation only).
- Audio was tested to initialise without errors. Listening to the output isn't possible in headless mode.
- GitHub Pages deployment wasn't performed. Compatibility was checked locally (relative paths, SW scope, `.nojekyll`, offline reload).
- A complete 366-day playthrough was run by the logic bots (dozens of times), not by hand through the UI. The UI soak covered 45 days.
