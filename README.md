# GLYPH CHRONOGRAPH — the living BLUEPRINT

A tiny, dependency-free 2D platform game built with HTML, CSS, JavaScript, and Canvas. Play as the Draftsman, a sketchbook explorer in an oversized coat with a satchel and mechanical pencil.

## Run it

Open `index.html` in a modern browser. No build step or external assets are required.

## Play

- Choose **Start Game** or open **Level Selection** from the sketchbook menu.
- Chapters unlock in order when the previous chapter's chronogate is reached; unlocks and completions are saved in this browser. **Start Game** continues at the first unlocked, unfinished chapter.
- **Continue** resumes the most recent saved run, including its world sheet, player position, checkpoint, puzzle state, and collected glyphs/archives. Run state autosaves during play and when the page is left.
- The sound setting controls procedural ambient music, footsteps, pencil strokes, paper folds, and eraser sounds. Sound, volume, reduced motion, and the current ability-unlock record are saved locally.
- Chapter completion shows the recovered glyphs and puzzle-study total, with next chapter, replay, and chapter index options.
- Press **Escape** during a run to pause; choose **Continue** to resume.
- Open the interactive sketchbook from the menu or HUD, or press **I**. Review chapter glyphs, architectural plates, puzzle documents, and the active clue; press **I** or **Return to Fieldwork** to resume a paused run.
- The sketchbook's **Map** and **Journal** pages chart discovered landmarks, filed puzzle studies, and story fragments. These records persist in the same browser profile as chapter unlocks.
- **A / D** or **← / →** — move
- **Space / W / ↑** — jump
- **Hold R** — rewind your recent movement
- **Q**, then click/touch-drag — draw a horizontal platform (54–260 units); draw several at different heights to make stairs
- **F** near a marked fold seam — fold a distant section closer and uncover a hidden folio
- **T** near the marked building — rotate its room to rearrange ledges and open an alternate route
- **E**, then click/tap a platform — erase it from the selected world sheet
- **1 / 2 / 3** — switch Foreground, Construction, and Hidden sheets
- On Level 1, restore both bridge spans by drawing across their dashed guides in Redraw mode.
- Touch a checkpoint flag to save your respawn point; hazards and falls return you to the latest flag.
- Level 1: restore two bridge spans, collect five glyphs, then reach its chronogate.
- Level 2: restore three paper streets, fold all three creases, turn the apartments, collect five glyphs, then reach its chronogate.
- Level 3: redraw four spans, fold three creases, turn the archive, erase two seals, recover five glyphs and three hidden archive glyphs, then reach its chronogate.
- **☰** — open the menu; **↻** — restart the sector.

The settings menu includes a reduced-motion option. The gameplay HUD tracks the
current objective, a contextual puzzle clue, collected glyphs, jump, and rewind charge. The camera eases
along the wider level while keeping the blueprint grid and HUD in place.
Level 1, **The Unfinished City**, includes incomplete scaffolded buildings,
broken bridge studies, two checkpoints, climbable stair platforms, road
markings, five animated glyphs, walking dust, and drafting particles when
objects are collected. Redraw supports up to six custom platforms per run.
Level 2, **The Folder District**, adds three paper-street spans, three folding
creases that compress the route and reveal folios, and rotating apartments
whose ledges are traversable on the Construction sheet.
Its chronogate opens only after all glyphs are found and each redraw, fold, and
rotation study is complete. Platforms on inactive sheets appear as faint guides
and are not solid until their sheet is selected; erased structures return on
restart.
Level 3, **The Last Blueprint**, combines all five special abilities: redraw,
fold, rotate, erase, and switch layers to recover three hidden archive glyphs.
Its marked archive seals and every hidden archive are required to open the final gate.

## Project structure

```text
glyph-chronograph/
├── index.html
├── README.md
├── css/
│   └── style.css
└── js/
    └── game.js
```
