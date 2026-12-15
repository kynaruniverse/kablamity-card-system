# kablamity card system

A fan-made GTA 6 trading card design tool: full-bleed art, chamfered frames, hex stat badges, glass ability panels, six type skins, five rarity finishes, 14 visual effects, tilt-driven lighting, a deck gallery and PNG / ZIP / project export.

Static HTML, CSS and JavaScript. No build step, no package manager.

## Structure

```text
index.html           page markup
css/styles.css       card layout, type skins, rarity frames
css/effects.css      the 14 visual effects (data-fx layers)
css/editor.css       editor tabs, toolbar, card back, accessibility
css/studio.css       Studio tools, gallery, themes, mobile layout
js/app.js            card data, renderer, base export
js/editor.js         editor tabs, undo history, light loop, PNG asset inlining
js/studio.js         gallery, textures, crop, ZIP/project/print export
assets/              fonts, art, textures/, frames/, backs/, print/
```

Load order matters: `app.js`, then `editor.js`, then `studio.js`. Each layer wraps `renderCard`, `buildEditor` and `save` from the one before.

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Opening `index.html` as a file can block PNG export. GitHub Pages works as is (`.nojekyll` included).

## Editor tabs

Artwork, Frame & effects, Identity, Stats (crew cards only), Ability, Advanced. Cards save to browser localStorage (`kbl_v4`). Undo/redo keeps the last 40 states.

## Effects

Rarity default, Prism foil, Geometric holo, Fractured glass, Ember drift, Cyber scanlines, Liquid chrome, X-ray lens, 2.5D breakout, BUSTED strobe, Neon haze, Signal glitch, Warning flash, Dust particles. Strength is set per card; looks can be saved as presets.

## Studio tools

Deck gallery (search, filter, sort, select, bulk duplicate/delete/texture, drag to reorder), set readiness, texture library, crop & focus (position and zoom), capture mode, studio light, effect comparison, export center (current PNG, set ZIP, `.kblset.json` project file, print sheet), four workspace themes.

## Not in this bundle

The Playwright tests, `package.json` and GitHub Actions workflow mentioned in older notes are not part of this zip. There is no game runtime; the game rules are separate from this tool.

Fan-made, not affiliated with Rockstar Games.
