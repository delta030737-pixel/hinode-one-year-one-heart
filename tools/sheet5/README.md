# Hinode — character sheet 5 (current)

Source: the "Hinode — 7 outfits / 56 sprites" handoff (1024×1536 pixel-art PNGs, one per outfit × expression;
`manifest.json` here is its manifest). The handoff itself is not committed.

`python3 tools/sheet5/build.py <unzipped-handoff-folder>` writes `assets/characters/hinode/h5/<outfit>/`:

- `<expr>_full.webp` — the whole figure (stage sprite when she's at your location, title screen, endings)
- `<expr>_bust.webp` — head to hips, 420×560 (the large figure while she speaks)
- `<expr>_face.webp` — head, 240×258 (dialogue portrait, status card, album)
- `_b2` = eyes closed (blink), `_t` = mouth moved (talking): made by copying the closed eye of "happy" and the
  mouth of a contrasting expression into each face. The canvases of one outfit are pixel-aligned, so this is exact.

The game picks the outfit in `Game.outfitId()` (school → summer/winter uniform by season; schoolyard or gym → sport
uniform; New Year and festivals → kimono; winter days off → winter coat; after school → hoodie over the uniform;
days off → photo-walk outfit) and maps the story's 16 expression keys to the 8 drawn ones (`H5_OF` in vn.js).
