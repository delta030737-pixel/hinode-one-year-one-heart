# Hinode — character sheet 4

Source: `tools/source/hinode_sheet4.png` (not committed; gitignored like the other source sheets).

1. `runup.py` cuts every sprite out of the sheet (boxes found by connected components) and upscales it ×4 with
   Real-ESRGAN (anime 6B model, `esr.py`; weights from the Real-ESRGAN GitHub releases). This removes the sheet's
   pixel noise and gives clean line art.
2. `align.py` lines the 20 grid faces up on one frame (they were drawn from the same pose).
3. `gen.py` builds the animation frames for 16 expressions with `patch.py`: the closed eyes of one face and the
   open mouth of another are transplanted into each expression (locally re-aligned, colour-matched, feathered).
   `_b2` = eyes closed (blink), `_t` = mouth moved (talking).
4. `ink.py` + `export_ink.py` give the art clean brush-like line work: colour areas are flattened (cel look,
   harder on the hair), thin dark strokes are re-drawn crisp from a black-hat line map, specks are removed, and the
   silhouette gets a clean even outline instead of a soft grey halo. This replaces the blurry look of the raw upscale.
5. Export (in the session log): faces 448×482 WebP, chibis at ×2, emotes 96px PNG → `assets/characters/hinode/h4/`.

The game shows the frames with `src/faceanim.js`: a blink every 2–6 s (sometimes a double blink) on every image
of her face, and lip-flap while her line types out, paced by the line's emotion.
