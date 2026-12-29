# GLYPH CHRONOGRAPH — the living BLUEPRINT

A tiny, dependency-free 2D platform game built with HTML, CSS, JavaScript, and Canvas. Play as the Draftsman, a sketchbook explorer in an oversized coat with a satchel and mechanical pencil.

## Run it

Open `index.html` in a modern browser. No build step or external assets are required.

## Play

- Choose **Start Game** or open **Level Selection** from the sketchbook menu.
- Press **Escape** during a run to pause; choose **Continue** to resume.
- **A / D** or **← / →** — move
- **Space / W / ↑** — jump
- **Hold R** — rewind your recent movement
- Collect all three glyphs, then reach the chronogate.
- **☰** — open the menu; **↻** — restart the sector.

The settings menu includes a reduced-motion option. The gameplay HUD tracks the
current objective, collected glyphs, jump, and rewind charge. The camera eases
along the wider level while keeping the blueprint grid and HUD in place.
The city sketch includes climbable stair platforms, road markings, animated
glyphs, walking dust, and drafting particles when objects are collected.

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
