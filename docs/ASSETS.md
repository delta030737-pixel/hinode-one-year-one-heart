## Hinode — character sheet 5 (current)

7 outfits × 8 expressions of full-body pixel art, cut into full-body, bust and portrait images with blink and talk frames in `assets/characters/hinode/h5/`. See `tools/sheet5/README.md`. Sheet 4 now only supplies the emote icons (`h4/e_*`).

## Hinode — character sheet 4 (previous)

Faces, stage busts, chibi poses, outfits and emotes now come from sheet 4, cut, cleaned and upscaled ×4 with Real-ESRGAN (anime model), stored as WebP in `assets/characters/hinode/h4/`. 16 expressions, each with a blink frame (`_b2`) and a talking frame (`_t`) where the expression allows. See `tools/sheet4/README.md`. Older folders (v3, sprites, outfits) stay for back views and old saves.

# Asset inspection & extraction report (Phase 0)

## Supplied references

| Ref | File | Size | Notes |
|---|---|---|---|
| A — original character | `assets/characters/hinode/reference_original.png` | 600×600 RGBA, transparent | Source of truth for her design: long charcoal-black hair, white streaks, large white ribbon/headband, one visible eye with a star highlight, grin and finger-to-chin pose. Shown as her profile portrait in Status → Hinode. |
| B — pixel sprite sheet | (source, not shipped) | 1536×1024 RGBA, transparent | Combined sheet: 2 busts, 16 chibi full-body poses, 8 framed expressions, a dialogue-box mock-up, a mini portrait, 15 emote icons and decorations. |

### Findings
- **Transparency:** both images have real alpha (the sheet's corner pixels are alpha 0), so no background removal was needed.
- **Grid:** the sheet is **not** on a consistent grid. Sprite widths range from 132 to 168 px, rows are offset, and some elements touch (the bottom bust and its flowers, the top bust and its "!!" marks). Connected-component analysis (`tools/extract.py`) found the bounds, then every crop box was set by hand and checked visually on a contact sheet.
- **Alignment:** chibi poses are bottom-aligned within each row but not centred. Each sprite is trimmed to its alpha bounds and positioned by CSS (`bottom` + centred), so they line up without being stretched.
- **Style:** soft, AI-style pixel art (not a strict pixel grid). Scaled with nearest-neighbour (`image-rendering: pixelated`) throughout.
- The dialogue-box mock-up contains the text 黒崎 ("Kurosaki"), which became her surname. Instead of reusing the image (it has baked-in text), its look was rebuilt in CSS: dark plum box, pink double border, angled pink nameplate, portrait frame and a ▼ indicator.

## Extracted files (`assets/characters/hinode/`)

`manifest.json` records every crop box. Usage:

| File | Used for |
|---|---|
| `portraits/bust_grin.png` | Title screen; source for `faces/grin.png` |
| `portraits/bust_wink.png` | Source for `faces/wink.png` |
| `faces/neutral.png` | Default / playful dialogue portrait |
| `faces/wink_heart.png` | Happy, excited |
| `faces/surprised.png` | Curious, surprised |
| `faces/blush.png` | Shy, embarrassed |
| `faces/annoyed.png` | Annoyed, jealous |
| `faces/sad.png` | Sad |
| `faces/sleepy.png` | Tired |
| `faces/love.png` | Romantic |
| `faces/grin.png` *(fallback)* | Teasing. Cut from the grinning bust and framed to match the sheet |
| `faces/wink.png` *(fallback)* | Spare wink expression, cut from the bottom bust |
| `sprites/stand_front.png`, `stand_front2.png` | Curious / serious scenes |
| `sprites/stand_smile.png` | Playful, romantic, festival |
| `sprites/stand_happy.png` | Happy, interludes |
| `sprites/walk_1..3.png` | Spare walk cycle |
| `sprites/back.png` | Missed Connection ending (walking away) |
| `sprites/back_side.png` | Annoyed / jealous (turned away) |
| `sprites/shy.png` | Shy; First Love ending |
| `sprites/cheer.png` | Excited; festival; Marriage ending |
| `sprites/laugh.png` | Embarrassed |
| `sprites/pose.png` | Teasing (hand on hip) |
| `sprites/sit_tired.png` | Tired; riverside night scene |
| `sprites/chibi_head_shock.png` | Golden Week panic |
| `sprites/chibi_lie.png` | Spare |
| `sprites/sleep_pillow.png` | Hidden "cat nap" event |
| `ui/mini_head.png` | PWA icons |
| `ui/dialog_portrait.png`, `ui/dialog_box.png` | Reference only (rebuilt in CSS) |
| `icons/*.png` (15) | Emotes above her sprite: heart, heart2, heart_broken, question, exclaim, note, note2, swirl, anger, cloud, zz, drops, heart_small, flower, excite_marks |

## Fallbacks for missing art
- **Teasing grin as a framed portrait:** cut from the bust (`faces/grin.png`).
- **Jealous:** annoyed face plus the cloud emote, turned-away sprite.
- **Outfits** (yukata, winter clothes, wedding kimono): not in the references. Described in text over her uniform sprite rather than inventing a new design.
- **Backgrounds:** none supplied. All 22 scenes are drawn procedurally in `src/backgrounds.js`, with time-of-day, season and weather variants.
- **Audio:** none supplied. The chiptune music, ambience and SFX are synthesised at runtime (`src/audio.js`).

## Other assets
- `assets/fonts/dotgothic16-latin-400-normal.woff2` — DotGothic16, SIL OFL 1.1.
- `assets/icons/` — PWA icons made from `ui/mini_head.png`.


---

# Expanded character sheet (sheet 2) — integration report

| | |
|---|---|
| File | 1536×1024 RGBA, **no real transparency** (opaque pink panels; alpha 33–253) |
| Extractor | `tools/extract2.py` (crop boxes in the script; output list in `assets/characters/hinode/manifest_v2.json`) |
| Background removal | Flood fill from each crop's edges over light-pink pixels, plus a one-pixel cleanup of light edge pixels. Framed faces and illustrations are cut as rectangles, so they need no keying. |

### What was added and where it's used
| Folder | Files | Use |
|---|---|---|
| `faces/x_*.png` (15) | smile, wink, open, flustered, angry, teary, sleepy, love, tease, gloom, shy, sulk, cry, doze, heart | **Replace all dialogue/side-panel portraits.** Re-framed to the standard 187×201 frame. Old script keys (`neutral`, `blush`, `grin`…) are remapped in `vn.js`; new keys `cry`, `gloom`, `doze`, `sulk`, `shy`, `tease`, `heart` are used in key scenes. Jealous, teasing and crying now have dedicated faces. |
| `outfits/` (11) | uniform ×3, yukata ×3 (front/side/back), winter ×2, coat ×3 | **Outfit system** (`Game.outfit()` / `Game.dress()`): yukata on festival nights, Tanabata and Jan 1–3; winter coat + scarf on school days Dec 1–Mar 10; coat variant on days off. Any scene's standing pose is swapped for the matching outfit view automatically (back poses → back view). |
| `cg/` (6) | classroom_smile, hands_clasped, desk_nap, festival_night, kimono, kiss | **Event illustrations** shown full-stage with a camera-shutter sound, and used as album photos: lunch at the window desk (Apr 8), the confession, a new after-school "desk nap" scene, festival fireworks, New Year's sunrise / her birthday, and the Marriage epilogue. The First Love and Marriage ending screens also use them. |
| `chibi/` (5) | stand, happy, walk, sit_happy, sleep | Extracted for future use (not yet placed). |
| `icons2/` (12) | heart, heart_broken, heart_soft, question, exclaim, notes, drops, drop, sparkle, drops_blue, anger, cloud | Replace the older emote icons where an equivalent exists. |
| `ui2/` (7) | heart, gift, letter, book, calendar, house, speech | Bottom-bar navigation icons. |

### Notes / limitations
- The panel labelled **"Wedding Kimono" actually shows a winter coat with a red scarf**, not a kimono. It's used as the off-day winter outfit. For the wedding epilogue the game uses the "Special" floral-kimono illustration instead.
- The large bust (top-left) wasn't used: its skin tone is too close to the pink background to separate cleanly. The title screen keeps the bust from sheet 1.
- The kiss illustration appears only in the Marriage epilogue, which is set five years after the school year.
- Very pale details (the light-blue droplets emote, the cloud's fill) partly disappear with the background; the originals remain available if a hand-cleaned version is wanted.


---

# Definitive sprite sheet (sheet 3) — the character's primary look

| | |
|---|---|
| File | 1536×1024 RGBA with **real transparency** (no keying needed). Source copy: `tools/source/hinode_sheet3.png` |
| Extractor | `tools/extract3.py`. Sprites are found by alpha. Where hair overlaps between neighbours (heads, busts), the cut goes through the thinnest column and only each sprite's own connected shape is kept. |
| Output | `assets/characters/hinode/v3/` (61 files) + `faces/v3_*.png` (9 framed portraits); list in `manifest_v3.json` |

### How the game uses it
| Asset | Use |
|---|---|
| `v3/head_*` → `faces/v3_*` (neutral, wink, smile, open, angry, calm, teary*, gloom, heart) | **All portraits** (dialogue box, side panel, album). Every older expression key maps onto these 9 (`FACE_ALIAS` in `vn.js`). *`head_sleepy` is actually a teary face and is used for sad/crying. |
| `v3/bust_main`, `bust_cheek`, `bust_cover` | **Large dialogue busts** in uniform: grinning by default, cheek-in-hand for tender or romantic lines, hiding her face when flustered (Crush stage and up). |
| `v3/bust_yukata`, `bust_winter`, `bust_kimono` | Dialogue busts for each outfit. |
| `v3/body_u_*` (front, walk, side, step, wave) | Her sprite on the map in uniform. |
| `v3/body_yukata`, `body_winter`, `body_kimono` | Map sprites by outfit: **yukata** on festival nights & Tanabata, **kimono** on Jan 1–3 (and the Marriage ending screen), **winter coat** Dec 1–Mar 10. |
| `v3/chibi_*` (11) | Expressive mood poses on the map: cheering (excited), love (romantic), hands-held (shy), giggling (embarrassed), sitting (tired), dozing. |
| `v3/emote_*`, `v3/ui_*`, `v3/mini_*` | Emotes above her head, bottom-bar icons, the "Hinode is here" tag. |
| Title screen | `v3/bust_main` |

Sheets 1 and 2 remain in the repo for reference. From sheet 2 the game still uses the six **event illustrations** (`cg/`) and the uniform back view (Missed Connection ending), because sheet 3 has no back view.


---

# UI sprite sheet — `assets/ui/`

Source: `tools/source/ui_sheet.png` (1536×1024, real transparency). Extractor: `tools/extract_ui.py` (all crop boxes in the script; sizes in `assets/ui/manifest.json`). Baked-in sample text (the Japanese choice lines, "セーブしました！", the date, stat bars) was erased by filling with the panel's own colour, so the game can write live text there.

| File | Used for |
|---|---|
| `dialogue/dialogue_normal.png` | Default dialogue box (9-slice). The left edge is the sheet's own sakura edge; the baked ▼ is removed and replaced by the game's animated arrow. |
| `dialogue/dialogue_romantic.png` | Gingham-and-hearts box for Hinode's tender lines (heart face, or romantic mood from the Crush stage). The left edge is mirrored from the right because the original is attached to a portrait. |
| `dialogue/dialogue_night.png` | Night-scene box for evening slots, festivals and the observatory. Light text. |
| `dialogue/nameplate_hinode.png` | Hinode's nameplate (baked "Hinode"). |
| `dialogue/nameplate.png` | Blank nameplate (from the "You" tag) for every other speaker: the player's name, NPCs. |
| `dialogue/nameplate_narrator.png`, `nameplate_system.png` | Available; narration currently has no nameplate. |
| `choices/choice_normal.png`, `choice_selected.png` | Choice rows (9-slice). Hover/focus/keyboard selection switches to the pink selected row with ▷. |
| `choices/choice_header.png` | "Choice" banner above every choice list. |
| `menus/menu_button.png` | Every button, action card, map location, list row and tab (9-slice). |
| `menus/system_menu.png` | Source of `panels/panel_plain.png`, the clean frame used for all large panels and windows. |
| `menus/notification.png` | Every pop-up notification (save, purchases, warnings…). |
| `hud/relationship.png`, `hud/stats_panel.png` | Side-panel HUDs. Drawn at an exact 1.13–1.16× of native size so the baked headers never distort. |
| `hud/date_panel.png` | Date / season / weather plate in the top bar. |
| `buttons/btn_log/auto/skip.png`, `btn_blank_arrow.png` | Dialogue controls (Fast uses the blank arrow button with live text). `btn_menu.png` is available. |
| `icons/*` | Bottom bar (star, house, calendar, heart, gift, book), stage hearts (heart), stat icons (book, heart, shoe, palette, crown → INT/CHA/FIT/CRE/CON), System Menu icons (save, load, settings, quit), sun weather icon. |
| `panels/panel_pink/blue/peach/night.png` | Small sakura panels, available for future use. |

Theme: the whole UI was switched to the sheet's light-pink palette (`styles/ui-skin.css`, loaded after `main.css`).

## Hand-made backgrounds (`assets/backgrounds/`)

53 pictures at 1280×720, converted from the PNGs in `OutPuT/01_MAIN_54` plus the evening-lit versions in
`OutPuT/07_OPTIONAL_LIGHTING_VARIANTS` (re-run `python3 -I tools/import_backgrounds.py <OutPuT folder>`).
File names are kept exactly as delivered (`park t1 spring sunny.webp`), and the name tells the game when the picture fits:

| Part | Meaning |
|---|---|
| `park` | location / background id used by the game |
| `t0` `t1` `t2` | morning, daytime, evening |
| `spring` … `winter` | season |
| `sunny` `cloudy` `rain` `snow` | weather |
| `- LIGHTING EVENING` | dimmer version, used only for evening |

`src/data/bgfiles.js` (generated) lists them; `pickBgFile()` in `src/backgrounds.js` chooses the closest match
(season first, then weather, then time) and tints it for a time or weather it was not painted for (evening, night, rain).
`shrine_alt` rotates with the main shrine view day by day; `library_alt` is used for the after-school library.
To add a variant, drop a PNG named in the same pattern into the folder and re-run the import script.
Places without their own painting borrow the closest one: `cafe` → wagashi shop, `arcade` → shotengai, `observatory` → rooftop at night. The old procedural art is only drawn if a picture file is missing; while a picture loads, the previous picture stays on screen. All paintings are preloaded after the title screen appears.
The V2A/V2B comparison images were left out to keep one consistent painting style.


## Zo (`assets/characters/zo/`)

Cut from Zo's sheet (1536×1024, black background) by `tools/extract_zo.py`. The background is removed by
flood-filling only near-pure black connected to the edges, so his dark-navy hair is untouched; pixels stay 1:1.

| Folder | Contents |
|---|---|
| `busts/` | 21 expressions, 216×228, bottom-aligned (neutral, serious, surprised, worried, shocked, smile, irritated, calm, flustered, annoyed, stern, nervous, gentle, awkward, glance, sulk, lookaway, turn, thinking, hurt, content) |
| `faces/` | the same 21 as 180×194 dialogue portraits |
| `chibi/` | 13 small poses (idle, pocket, cross, think, shy, ponder, glance, step, sulk, hum, dizzy…) |
| `body/` | full body: front, front2, side, back, gloom, walk1–6 |
| `icons/` | 6 emote tiles (neutral, angry, flustered, exclaim, question, love) |
