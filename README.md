# Kablamity Card Studio

Kablamity Card Studio is a browser-based artwork and card-design review tool for **Set 1: The Leonida Collection (KBL 001–050)**. It presents the supplied 50-card roster with its intended names, types, stats, abilities, and flavour text. Use it to assess artwork, frames, effects, textures, and crops. This repository is not a game runtime.

The phone interface has been redesigned around four destinations—**Cards**, **Design**, **Review**, and **Export**—while desktop widths retain the original editor layout. The app is static HTML, CSS, and JavaScript with no build step. Node/npm are used for the Playwright test suite.

## Project structure

```text
index.html              page markup
manifest.webmanifest    installable-app manifest
sw.js                   service worker (offline support)
tests/smoke.cjs         Playwright regression tests
css/styles.css          card layout, type skins, and rarity treatment
css/effects.css         card effect layers
css/editor.css          editor controls, toolbar, and accessibility
css/studio.css          gallery, themes, print preview, and responsive workspace
js/storage.js           startup, IndexedDB artwork storage, and module loader
js/image-import.js      shared image validation and resizing
js/export-assets.js     inlining fonts, textures, and images for card exports
js/set1-data.js         the 50-card seed roster
js/app.js               card state, rendering, and base export
js/editor.js            editing, review fields, undo, and export controls
js/studio.js            gallery, comparison, project, ZIP, and print tools
js/mobile-workspace.js  mobile Cards/Design/Review/Export workspace
assets/                 icons, fonts, effects, textures, frames, backs, and print guides
docs/                   research, audit, implementation, and comparison files
```

`index.html` loads `js/storage.js`. The storage module restores saved artwork, then loads the shared image importer, card data, renderer, editor, export asset inliner, Studio modules, and the mobile workspace in order.

## Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. Opening `index.html` directly can block PNG export. GitHub Pages works as-is; `.nojekyll` is included.

## Tests

Use Node.js 20 or newer. Run `npm ci`, then `npx playwright install chromium`, then `npm test`. The 28-check Playwright suite covers mobile navigation and layout, axe-core accessibility across primary and specialized dialogs, search and filters, design editing and deep links, review status and comparison, artwork persistence and variants, texture and crop tools, studio lighting, capture mode, print setup, project backup/import, PNG output, offline startup, and desktop layout. It emulates an iPhone 13 and Pixel 7; physical Android device testing has not been done. If Chromium is already installed system-wide, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` (for example `/usr/bin/chromium`) when running `npm test`. GitHub Actions runs the same suite on pushes and pull requests to `main`.

## Mobile workflow

- **Cards** is the searchable card library with quick filters for all cards, missing artwork, drafts, and approved art. Selecting a card opens its Design route using a stable card ID.
- **Design** keeps the existing card renderer and editor controls, with a dedicated preview and clear **Artwork**, **Style**, **Details**, and **Effects** sections. Card names, rarity, effects, and artwork continue to use the existing save/render pipeline.
- **Review** shows art-status and Keep/Maybe/Cut decisions, filterable review cards, progress counts, and side-by-side comparison of two selected cards.
- **Export** distinguishes current-card PNG, complete-set ZIP, project backup/import, and print-sheet actions, and notes that project data is stored on the current device.

The four destinations are available through a fixed mobile navigation bar. Hash routes support direct links and reloads. Specialized Studio tools—including gallery selection/comparison, texture and crop controls, art variants, lighting, capture, and print setup—retain their existing operations with responsive phone layouts and accessible dialog labels. Capture mode provides dedicated front/back and capture controls; lighting also supports keyboard operation. These refinements preserve the existing editor, renderer, storage, and export pipelines rather than replacing them.

## Storage and backups

Card metadata stays in local storage under `kbl_v5`. Artwork and saved art variants are stored in IndexedDB. This avoids placing large base64 images in the small local-storage quota. The Studio reports save errors and does not mark a failed save as complete.

Use the **Project backup** action or Studio tools to download a portable `.kblset.json` project file. The Studio shows the last successful backup time. Reset asks before removing the project and exports a backup first when the backup tool is available.

## Editor and artwork review

The underlying editor tabs are **Art**, **Look**, **Info**, **Stats**, **Text**, and **More**. The mobile Design section selector presents the most common work as Artwork, Style, Details, and Effects. Uploads use a shared validator and image resizer. Saved art variants keep their own crop settings and can be previewed side by side.

Each card has an art status: **Pending art**, **Draft**, or **Approved**. It also has a set decision: **Keep**, **Maybe**, or **Cut**. Review filters and two-card comparison use these fields.

Frame choice is independent of rarity. Select automatic rarity framing, a specific supplied frame, or no frame overlay in the Style controls. The back preview can use the built-in Studio back or any of the four supplied back SVGs. The print-sheet preview offers A4 or US Letter, 2/3/4 columns, and optional bleed, crop-mark, or safe-area guides.

## Studio tools

The Studio's advanced gallery supports semantic type and rarity filters, artwork and review filters, sorting, selection, bulk duplicate/delete/texture actions, and drag-to-reorder. Other tools include set readiness, a texture library, crop and focus controls, capture mode, studio lighting, effect comparison, PNG and ZIP exports, portable project files, and print sheets.

The semantic card types are Character, Vehicle, Weapons & Gear, Contact, Location, and Event. Older project keys `npc` and `weapon` are normalized on import.

## Set data notes

The supplied seed data remains unchanged for balance. All 50 cards use the automatic rarity effect. The six Events are Common. Legendary limits are six, matching Commons. Special timing uses the two supplied choices, **When played** and **Ongoing**. These are recorded observations, not balance recommendations.

## Related research

The sourced effects review and comparison image are in [`docs/card-effects-research.md`](docs/card-effects-research.md).

## Scope

This repository includes the Playwright tests and `package.json`; it has no game runtime or gameplay implementation. Fan-made and not affiliated with Rockstar Games.
