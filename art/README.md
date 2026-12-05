# Art for WORLDS FUNKIN' — swap any picture, no code changes

Drop a file into `art/` with the exact name below (PNG with transparency is best; a JPG/PNG photo or scan of a drawing on
white paper also works — the game removes the paper colour around the drawing automatically and trims it).
If you add a file name that wasn't there before, run `python3 tools/update_art_list.py` (it refreshes `art/manifest.json`).
For cleaner files, `python3 tools/polish_drawing.py my_drawing.jpg art/glubbb_idle.png` removes the paper, turns the lines
dark navy, thickens them slightly and evens out the green — code only, it keeps your lines and shapes.

Draw every pose of one character on the same size paper at the same size (the game scales all poses by the idle pose).
Missing pose files are faked from the idle drawing (tilt / squash / stretch / flip).

| File | What | Recommended size |
|---|---|---|
| glubbb_idle.png | Glubbb standing, facing RIGHT (nose pointing right) | ~500 px tall |
| glubbb_left/down/up/right.png | Glubbb singing each direction (optional) | same scale as idle |
| glubbb_miss.png, glubbb_taunt.png | miss flinch / taunt pose (optional, used when you play as Glubbb) | same |
| bf_idle, bf_left, bf_down, bf_up, bf_right, bf_miss, bf_taunt .png | Boyfriend, facing LEFT | ~500-600 px tall |
| nightmare_idle.png (+ _left/_down/_up/_right optional) | NIGHTMARE (finale villain on the speakers) | ~500 px tall |
| icon_bf.png, icon_glubbb.png, icon_nightmare.png | health-bar heads (optional; auto-made from idle if missing) | 150x150 |
| icon_bf_lose.png etc. | losing faces (optional; auto-tinted if missing) | 150x150 |
| speakers.png | the speaker stack in the middle | ~300x170 |
| bg_song1..bg_song4.png/.jpg | stage background per song (optional; a code-drawn stage is used if missing) | 960x540 |
| logo.png | title logo (optional) | ~840x400 |
| cut_intro_1, cut_intro_2, cut_after1, cut_after2, cut_after3_1, cut_after3_2, cut_end_1, cut_end_2 .png | comic panels between songs (current files are placeholders that say what to draw) | 960x540 |
| crowd_pool/almond/icecream/party.png | background Glubbb cameos (from WORLDS) | 80x80 |

## Notes
- Everything is smooth vector/cartoon art (no pixel art). Boyfriend, NIGHTMARE, the speakers, the health-bar BF heads and the
  background Glubbb cameos are drawn by code: `node tools/export_art.js` (source: `tools/art_gen.html`). Overwrite any PNG with
  your own drawing and it is used instead; re-running the exporter would overwrite your files, so don't run it afterwards.
- All poses of one character should be drawn on the same size canvas with the feet in the same place (like FNF sprite sheets);
  the game crops them together so they line up.
- After changing art or code, run `python3 tools/make_sw.py <new build number>` before publishing so every visitor gets the new build.

## Boyfriend (official)
The game uses the official Boyfriend from the Funkin' Crew, loaded at run time from their public repo (not bundled, licence reasons; see ../README.md). `art/bf_*.png` and `icon_bf*.png` are only the offline fallback.

## Night / forest
The forest background is drawn in code (`forest.js`). To replace a stage with your own painting, drop `bg_song1.png`..`bg_song4.png` (1920x1080) in this folder; the NIGHT difficulty uses stage 5, `bg_song5.png`.
