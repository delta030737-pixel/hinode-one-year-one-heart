# Translations

English is the source text. Each language is a dictionary keyed by the English string (`src/lang/th.js`).
`src/i18n.js` translates dialogue where it is shown (`fmt()` in dialogue.js), dates in calendar.js, and the
rest of the interface with a DOM pass after each render, so game code keeps writing English.

- `th.txt` — one line per string: `index|Thai`. The index points into `src_order.json` (English + source file).
  `=` means "leave as is".
- `extra.json` — hand-added keys: composed labels and patterns. `{0}`, `{1}`… are placeholders; their captured
  text is translated too.
- `node tools/i18n/build.mjs` writes `src/lang/th.js`.
- `node tools/i18n/extract.mjs` lists the game's English strings in `new_strings.json`, to find new text.
  Add new keys to `extra.json` (the index map in `src_order.json` must not be reordered).
- Dev aid: open the game with `?i18n-record` and read `window.__i18nMiss` for text that has no translation.
- Tests (`tests/run-tests.mjs`) fail if any story line, activity, item or place is missing a Thai line,
  or a placeholder was lost.

Thai text uses Chakra Petch (SIL OFL, `assets/fonts/OFL-ChakraPetch.txt`) for Thai letters, next to the
DotGothic16 pixel font for Latin letters and numbers. Art with English lettering has `_th` twins
(choice header, Hinode's nameplate, the Relationship and Stats banners).
