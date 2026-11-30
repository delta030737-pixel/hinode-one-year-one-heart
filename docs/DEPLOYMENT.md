# Deployment & production test report

**Live game:** https://delta030737-pixel.github.io/hinode-one-year-one-heart/
**Repository:** https://github.com/delta030737-pixel/hinode-one-year-one-heart
**Platform:** GitHub Pages, published by the GitHub Actions workflow `.github/workflows/pages.yml`
**Deployed:** 30 November 2026, commit `0f5805b` (workflow run #2, succeeded)

## Production build

There is no bundler: the game is plain HTML, CSS and JavaScript ES modules, served as-is.
The workflow, on every push to `main`:

1. regenerates `service-worker.js` (`node tools/build-sw.mjs`), which lists all 317 game files and gives the offline cache a new version name,
2. runs the 47 logic tests and the asset-reference check, and stops if any fail,
3. publishes `index.html`, `manifest.json`, `service-worker.js`, `.nojekyll`, `assets/`, `src/` and `styles/`.

Development-only folders (`tests/`, `tools/`, `docs/`) are not published. All paths are relative,
so the game works under the `/hinode-one-year-one-heart/` sub-path.

## Tests run on the live URL

Run in a Chromium-based browser (the Claude desktop app's browser pane) against the public URL.

| Test | Result |
|---|---|
| 1. Public website | Page loads over HTTPS with title "Hinode: One Year, One Heart"; no sign-in. |
| 2. Assets | 0 failed network requests, 0 broken images, 0 console errors. Font (DotGothic16) loaded. Hinode faces (`v3_smile`, `v3_calm`) and busts (`bust_main`, `bust_cheek`) changed during a conversation; painted backgrounds and UI sprites displayed. Music and sounds are generated in the browser (Web Audio), so there are no audio files to load. |
| 3. Gameplay | Started a new year and played 14 time slots across 5 days: travelled to Hinode, talked to her, made dialogue choices, did activities. Her mood changed (tired → playful → teasing → happy …), affection points rose 12 → 74, memories grew 1 → 6 ("The photo club's hanami…", favourite food and drink), stats and money changed. |
| 4. Save system | Saved to slot 1 → advanced the game → reloaded the page → Continue was offered → loaded slot 1 and got back exactly day 6, slot, affection and seed. Exported the save as JSON and imported it back. Importing a broken file showed "Import failed…" and left the current game untouched. |
| 5. Responsive layout | Phone portrait 375×812, phone landscape 844×390, iPad Air portrait 820×1180 and desktop 1280×720: no sideways scrolling, scene, top bar and bottom navigation all on screen, every button at least 32 px tall, Map/Calendar/Status tabs render. |
| 6. Offline | Live site: the service worker took control and cached all 318 files (including all 53 backgrounds). The actual offline launch was tested on a local copy served under a sub-path (network switched off → game opened), not on the live URL, because the browser pane cannot be switched offline. |
| 7. Production errors | No JavaScript errors, missing files, failed requests or service-worker errors seen. |

Relationship progression to the later stages and endings is covered by the automated test bots
(`tests/bot.mjs`, `tests/run-tests.mjs`), which play full years with different strategies
(thoughtful/decent players reach Marriage). It was not played through to the end on the live site.

## Updating the game

1. Change files locally.
2. `node tools/build-sw.mjs` (optional — the workflow does it too) and `node tests/run-tests.mjs`.
3. Commit and push to `main`. About a minute later the new version is live.
4. Players who already have the game open get the toast "An update is ready — reload to play the new version." Their saves are kept.

New backgrounds: drop PNGs named `<place> t<0|1|2> <season> <weather>.png` into a folder and run
`python3 -I tools/import_backgrounds.py <folder>` (see `docs/ASSETS.md`).

## Saves: export and import (for players)

Saves live only in the player's own browser (localStorage); nothing is uploaded and the website contains no save files.

- **Move to another device:** System ▸ **Export JSON** downloads `hinode-save-….json` (the text is also shown to copy).
  On the other device open the same URL, then System ▸ **Import JSON** (or Load on the title screen ▸ Import), choose the file or paste the text, press Import.
- Clearing browser data for the site deletes its saves, so export first.
- There is no automatic cross-device sync.

## Known limitations

- Tested in Chromium only. Firefox, Safari, and real iPhone/iPad/Android hardware were not tested; device sizes were emulated.
- Offline launch was verified on a local copy under the same sub-path, not on the live URL.
- The café, arcade and observatory use the closest painted background (wagashi shop, shopping street, rooftop at night) until their own paintings are added.
- Summer sunny days show the spring paintings because there are no summer-sunny pictures yet.
- Private/incognito windows may discard saves when closed (browser behaviour).
