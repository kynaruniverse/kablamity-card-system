# Fix pass

- PNG and set ZIP export now inline `editor.css` and `studio.css`, so textures and the card back render in exports.
- Crop & focus zoom (and wheel zoom) now scales the artwork on the card.
- Gallery bulk texture has a texture picker instead of always applying Holo rainbow.
- Removed unused Card Lab CSS from `styles.css` (old effect layers, quick hub, lab toolbar, tabs, back, compare, fullscreen).
- README rewritten to match the current files, tabs and 14 effects.

# Final merged update

This is the single cohesive replacement set for the current live repository.

It includes the malformed card-wrapper fix that restores rarity frames and effect selectors, the complete Quick Action Hub, all existing editor fields including Cards in set, per-card effect persistence, the ten visual effects, readable source files, and the existing assets.

Replace the repository contents with this bundle as one update. Do not apply the earlier intermediate bundle first.

## Card Lab all-features release

- Added `js/card-lab.js` as a readable enhancement module.
- Added Quick Actions, Identity, Stats, Ability, Artwork, and Advanced editor tabs.
- Added effect preview cards, intensity per card, saved presets, rarity batch preview/confirm/undo, before/after comparison, card-back preview, fullscreen preview, undo/redo history, quality modes, reduced motion, high contrast, readiness checks, and mobile-responsive controls.
- Preserved the original rarity frames, card data fields including Cards in set, local storage, upload/remove art, inspection, JSON export, and PNG export.

## Visual effect visibility pass

- Reworked BUSTED Strobe with a visible red/blue split overlay, moving scan bands, animated red/blue frame pulse, and stronger outer glow.
- Increased readability of Geometric Holo, Fractured Glass, Cyber Scanlines, and X-ray Lens while keeping the effects beneath card text where appropriate.
- Verified all ten effect options render distinct classes and effect-layer styles in the browser.

## Card Creator Studio foundation

- Added `js/studio.js` and `css/studio.css` as a separate orchestration and styling layer over the existing deck builder.
- Added card identity/status header, workspace themes, deck gallery shell, search and filters, readiness dashboard, mobile action bar, capture mode, keyboard shortcuts, and batch ZIP export wiring.
- Added direct artwork drag and wheel zoom, clickable card-field focus, multi-image drop assignment, studio-light joystick, effect comparison modal, and print-bleed preview state.
- Added working gallery duplicate, delete, and reorder controls with selection-safe persistence.
- Fixed the in-browser ZIP writer’s central-directory headers; verified a downloaded set archive opens and contains the set JSON plus rendered card PNGs.
- Added an original local SVG texture library with Holo rainbow, Geometric shards, Cyber scanlines, Liquid chrome, Carbon fiber, Neon grid, and Ember specks. Texture choices persist per card and remain separate from uploaded artwork.
- Simplified the mobile workspace: larger centered card, reduced toolbar density, compact identity/status, essential Prev/Next/Save actions, and a single secondary Studio tools drawer.
- Added Organize gallery sorting, multi-selection, bulk actions, and drag-to-reorder; added Export Center presets, portable `.kblset.json` project files, print-sheet preview/print output, and Crop & focus controls.
- Added Neon haze, Signal glitch, Warning flash, and Dust particles effect presets plus frame, print-guide, and card-back production assets.
- Verified mobile navigation, gallery bulk workflows, export-center entry points, new effects, crop guardrails, and complete 17-card print-sheet rendering in live Chromium QA.
- Added `tests/gallery.spec.js`, `playwright.config.js`, `package.json`, and `package-lock.json` for repeatable browser regression coverage of gallery workflows, persistence, and project downloads.
- Added `.github/workflows/qa.yml` to run JavaScript syntax checks, production-asset checks, and the Playwright suite on pushes and pull requests.
- Hardened gallery drag-over detection for array-like `DataTransfer.types` implementations used by some browsers.
- Added regression cases for corrupt artwork uploads, 80-card bulk texture operations, and 3MB+ portable project files containing card artwork payloads.
- Kept the repository scoped to card design, effect testing, deck building, and image capture. No game runtime or gameplay implementation was added.
