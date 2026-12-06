# WORLDS FUNKIN' — Glubbb Week

A Friday Night Funkin'-style rhythm mod for [WORLDS](https://alejack77.github.io/worlds-game/), made for Alejandro Jack.
Runs in any browser (keyboard or iPad/phone touch). All music, charts and code are original; inspired by the feel of the
"Sonic Jam" FNF mod but none of its assets, music or code are used.

**Play:** open `index.html` through a web server (or GitHub Pages).

- Keys: arrows or D F J K to hit notes · Space = taunt on the beat · Enter/Esc = pause · B = botplay · Tab (Freeplay) = switch character
- Touch: four big lane zones at the bottom · TAUNT button in the middle · II button at the top to pause

Glubbb Week: Glubbb Glubbb → Nose to Nose → Almond Water → Glubbb Nation (BF + Glubbb vs NIGHTMARE).
Art can be swapped without code changes — see `art/README.md`.

## New in build 4
- **Forest stage** (code-drawn, layered parallax, fireflies, moon, speakers on a log) replaces the city. See `forest.js`.
- **NIGHTMARE difficulty** (4th, after Hard, like FNF) for *Glubbb Glubbb* only: the darker minor-key night remix (soft drums, spooky pads, echo) on a deep-blue night forest, with the hardest chart (dense 16ths, jacks, and chords). Other songs play HARD if NIGHTMARE is picked. There is no separate song entry.
- **Official Boyfriend**: real BOYFRIEND sprite sheet, animations and health icon.

## Credits
- **Boyfriend by the Funkin' Crew** (Friday Night Funkin'). This is an unofficial fan mod, not affiliated with the Funkin' Crew.
- The Boyfriend art is *not* stored in this repo: its licence (FunkinCrew/funkin.assets, all rights reserved) does not allow re-hosting. The browser loads it at start-up from `raw.githubusercontent.com/FunkinCrew/funkin.assets`. If that fails the game falls back to the hand-coded Boyfriend in `art/bf_*.png`.
- Glubbb: Alejandro's own drawing (`art/glubbb_idle.png`), polished by code only. Music: original, generated live.
