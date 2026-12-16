# Kablamity Card Studio

An artwork and card-design review tool for **Set 1: The Leonida Collection (KBL 001–050)**. It presents the supplied 50-card roster in context so artwork can be assessed against each card's intended name, type, stats, Special and flavour text. Test crops, rarity treatments, visual effects and textures, then export images for external comparison. This repository is not a game runtime.

Static HTML, CSS and JavaScript. No build step, no package manager.

## Structure

```text
index.html           page markup
css/styles.css       card layout, type skins, rarity frames
css/effects.css      the 10 visual effects (data-fx layers)
css/editor.css       editor tabs, toolbar, card back, accessibility
css/studio.css       Studio tools, gallery, themes, mobile layout
js/app.js            card data, renderer, base export
js/editor.js         editor tabs, undo history, light loop, PNG asset inlining
js/studio.js         gallery, textures, crop, ZIP/project/print export
assets/              fonts, art, textures/, frames/, backs/, print/
```

Load order matters: `set1-data.js`, `app.js`, `editor.js`, then `studio.js`. Each layer wraps `renderCard`, `buildEditor` and `save` from the one before. The canonical seed contains 8 Characters, 10 Vehicles, 10 Weapons & Gear, 8 Contacts, 8 Locations and 6 Events.

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Opening `index.html` as a file can block PNG export. GitHub Pages works as is (`.nojekyll` included).

## Editor tabs

Artwork, Frame & effects, Identity, Stats (stat-bearing cards), Ability, Advanced. Cards save to browser localStorage (`kbl_v5`); first launch starts from the new 50-card Set 1 seed rather than reusing the previous sample set. Undo/redo keeps the last 40 states. Flavour text is shown on the card face, below the Special text, and remains available in the inspection view.

## Effects

Rarity default, Prism foil, Geometric holo, Ember drift, Liquid chrome, X-ray lens, 2.5D breakout, BUSTED strobe, Neon haze, Dust particles. Strength is set per card; looks can be saved as presets. Retired effect choices in saved cards and imported projects fall back to Rarity default; saved presets with retired effects are discarded.

## Studio tools

Set gallery (search, filter by semantic card type and artwork present/missing, sort, select, bulk duplicate/delete/texture, drag to reorder), set readiness based on actual image presence and card content, texture library, crop & focus (position and zoom), capture mode, studio light, effect comparison, export center (current PNG, set ZIP, `.kblset.json` project file, print sheet), four workspace themes. The semantic card types are Character, Vehicle, Weapons & Gear, Contact, Location and Event; older project keys `npc` and `weapon` are normalized on import.

## Not in this bundle

The Playwright tests, `package.json` and GitHub Actions workflow mentioned in older notes are not part of this zip. There is no game runtime; the game rules are separate from this tool.

Fan-made, not affiliated with Rockstar Games.
