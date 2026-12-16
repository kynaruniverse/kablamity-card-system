# Changelog

## Effect cleanup

- Removed Fractured Glass, Cyber Scanlines, Warning Flash and Signal Glitch from the active effect catalog and renderer.
- Removed the scanline texture option and the built-in scanline overlay from the Neon Dusk type skin. The unused SVG remains in the asset folder but is not selectable or rendered.
- Migrates saved cards and imported projects using retired effects to Rarity default, clears saved scanline texture choices, and discards presets that reference retired effects.
- Updated README and added official digital-TCG research plus a comparison sheet for the ten remaining effects.

## Set 1 integration

- Replaced the old sample seed with the supplied 50-card Set 1 roster, titled **The Leonida Collection** (KBL 001–050), and introduced its data module before the renderer.
- Added flavour text to the card face below the Special text; the inspection view remains available as a secondary reading view.
- Standardized the semantic category names to Character, Vehicle, Weapons & Gear, Contact, Location and Event. Weapons & Gear highlights DMG as its Power stat.
- Removed art-stage labels; artwork readiness, gallery filters and counts now use actual attached image presence.
- Updated set metadata, KBL numbering, project/JSON exports, local storage version and documentation for the new roster.
- Updated KBL 028 flavour text as supplied and confirmed the fixed DMG/RNG/AMO triad for all ten Weapons & Gear cards.
- Migrates KBL 028’s flavour text in existing saves only when it still matches the old default; customized text and artwork remain untouched.
- Added a long-copy card-face modifier so KBL 028’s supplied flavour text clears the footer without changing the typography of shorter flavour text.
- Cached the four export stylesheets across each render run, reducing a 50-card PNG/print pass from 200 stylesheet fetches to 4.

- Fixed effect-comparison labels, Capture mode cleanup, and Studio Light renderer wake-up.
- Added print progress, disabled printing until card rendering finishes, and wired A4/US Letter plus 2/3/4-column layouts.
- Added mobile Undo/Redo/current-card PNG actions backed by the existing editor history.
- Added distinct thumbnails for all 14 effects; improved upload validation and bulk-import result counts.
- Stabilized gallery selection with per-card IDs, preserved active-card identity after deletion, and expanded click-to-edit mappings.
- Made crop preview mirror the rendered card, persist edits on close/Escape, and hardened ZIP export recovery/reporting.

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

- Added `js/studio.js` and `css/studio.css` as a separate orchestration and styling layer over the existing card editor.
- Added card identity/status header, workspace themes, card-set gallery shell, search and filters, readiness dashboard, mobile action bar, capture mode, keyboard shortcuts, and batch ZIP export wiring.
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
- Kept the repository scoped to card design, effect testing, card-set organization, and image capture. No game runtime or gameplay implementation was added.
