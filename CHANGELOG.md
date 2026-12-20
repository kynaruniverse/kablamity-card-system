# Changelog

## Unreleased — installable offline app

- **Mobile editor rebuilt.** Design is now a full-height card stage with a draggable editor sheet (peek, half, full). Focusing a field expands the sheet and shrinks the card to a small live preview; the bottom bar is a flush 56 px bar that slides away at full height. The top bar is one slim row (back to Cards, name, previous and next card, menu) and the two rows of tabs became one scrolling chip row: Artwork, Style, Effects, Name, Stats, Ability. Effects now jumps straight to the effect carousel.
- **Effects.** Geometric holo uses a generated facet map that shifts colour with tilt, replacing the radiating hairlines. Neon haze is a colour grade with drifting light leaks and film grain. 2.5D breakout is now layered: optional subject cutout (transparent PNG or WebP, validated to match the artwork) floats in front of the art with its own parallax and shadow; without a cutout it falls back to a gentle whole-image parallax. Cutouts are stored with the artwork, survive reload, backup and import, and are carried by saved art variants.

- **Assets overhaul.** Removed `img1.jpg` and `img2.jpg` from the shipped app (unused at runtime, 280 KB, and cached offline); the tests now upload `tests/fixtures/test-art.jpg`. Fonts moved to `assets/fonts/` as WOFF2 (174 KB to 69 KB) with `font-display: swap` and their OFL licences added. `holo-texture.jpg` became `holo-texture.webp` (92 KB to 51 KB).
- Redrew the five rarity frames with cut corners that follow the card shape, rarity-specific ornaments, and rims kept clear of card text. Card backs now use outlined text instead of device fonts; the "Dark test" back is now "Midnight" with no test wording (its saved key is unchanged).
- Icons: separate `any` and `maskable` entries in the manifest, a new full-bleed maskable icon, a 180 px Apple icon, an SVG favicon, and two install-prompt screenshots. Added `assets/README.md`. Service worker cache is now `kbl-shell-v6`.

- Refined the specialized Studio tools for phone use, including gallery comparison, texture/crop dialogs, art variants, effect comparison, studio lighting, capture mode, and print setup, while preserving their existing operations.
- Added accessible dialog labels, larger touch controls, keyboard-accessible lighting, front/back capture controls, and corrected texture swatch asset paths.
- Fixed the mobile inline editor being clipped by legacy fixed-sheet rules so artwork variant controls remain reachable by scrolling.
- Expanded Playwright coverage to 28 checks, including axe-core checks for specialized dialogs and regression tests for capture, print, variants, and project backup/import.
- Bumped the offline shell cache to `kbl-shell-v4` so installed copies refresh the updated Studio assets.
- Fixed the mobile editor's first-paint layout shift, corrected its accessible name, and moved the page heading into the banner landmark.
- Added intrinsic dimensions and overlay positioning for rarity-frame images without changing any frame artwork.
- Added axe-core and CLS regression checks for the initial phone view, editor sheet, and More menu.
- Added GitHub Actions CI for the Playwright suite and documented Node.js 20 as the supported test runtime.
- Added a 10-minute CI job timeout and bounded Playwright browser shutdown to prevent a completed test suite from hanging during teardown.
- Bounded service-worker readiness in CI and added registration-state diagnostics when activation stalls.
- Added a web app manifest, app icons and a service worker so the studio can be installed on a phone and opened offline.
- Added a Playwright smoke-test suite (`npm test`) and a package.json.
- Restored the missing 192px and 512px install icons referenced by the manifest and service-worker shell cache.
- Extracted font, texture, and image inlining for PNG renders into `js/export-assets.js`, loaded as an explicit export dependency.
- Added regression checks that artwork stays in IndexedDB and the renderer produces a decoded PNG blob at the expected scale.
- Versioned the service-worker cache and updated test/setup documentation.
- Added swipe card navigation and a dismissible phone editor sheet while retaining card-field tap-to-edit and artwork drag behavior.
- Added downward swipe and Escape dismissal for the editor sheet, keyboard-aware positioning for the sheet and phone action dock, and focus restoration after Escape.
- Fixed artwork drag cleanup so pointer-up retains its target; added a regression check for crop movement and swipe exclusions.
- Added persisted workspace accent colors and exposed theme/accent choices in the phone More menu.
- Expanded the Playwright suite to 24 checks covering mobile gestures and keyboard positioning, desktop layout, storage, PNG rendering, and offline-shell activation.

## 2026-12-18 — mobile-first workspace redesign

- Replaced the primary phone editor-sheet workflow with four clear destinations: Cards, Design, Review, and Export.
- Added a searchable, filterable card library; stable `#/design/<card-id>` routes; and a focused preview with Artwork, Style, Details, and Effects sections.
- Added mobile review status/decision controls, progress counts, two-card comparison, and distinct PNG, ZIP, backup/import, and print actions.
- Preserved the existing renderer, editor, persistence, and export pipelines; desktop continues to use the original editor layout.
- Bumped the offline shell cache to `kbl-shell-v3` and added the workspace module to its precache.
- Replaced obsolete phone-sheet smoke tests with 20 checks covering all four destinations, axe accessibility, editing, review, artwork persistence, exports, offline startup, Android emulation, and desktop layout.

## 2026-12-16 — review workflow and import hardening

- Added per-card art status (**Pending art**, **Draft**, **Approved**) and set decision (**Keep**, **Maybe**, **Cut**) fields with gallery filters.
- Added side-by-side comparison for two selected cards and saved artwork variants on one card.
- Added independent frame selection, four selectable card backs, and print-sheet bleed, crop-mark, and safe-area overlays.
- Routed editor and gallery uploads through the shared image validator and resizer.
- Validated imported card fields and artwork data before adding a project to the active set.
- Moved the effects research note and its comparison image into `docs/` and corrected the image link.
- Updated the README and removed obsolete release-bundle and test-suite claims.

## 2026-12-16 — artwork storage and save safeguards

- Moved uploaded artwork and art-variant images to IndexedDB while keeping compact card metadata in local storage.
- Connected save feedback to storage success or failure and added a last-backup timestamp.
- Added backup-before-reset handling and confirmation before gallery deletes.
- Removed the obsolete base-renderer image import routine. The editor uses the shared importer.

## Set data

The seed roster was not changed during these passes. Design observations about default effects, rarity assignments, Legendary limits, and Special timing are documented in the README; no balance tuning was applied.

## Project scope

Kablamity Card Studio is a static card-art and design review app. It is not a game runtime. Older replacement-bundle notes and references to `card-lab.js`, old effect counts, Playwright tests, and CI workflows no longer describe the current repository.
