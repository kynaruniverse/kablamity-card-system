# Changelog

## Unreleased — installable offline app

- **Mobile UI redesign.** Phones (<= 720px) now use one app shell: a 3-control top bar (card chip with save dot, undo, menu), the card stage with a pager, and a flush 5-tab bar (Cards, Edit, Style, Review, Share). Added `css/mobile.css`, `js/sheets.js` and `js/mobile.js`.
- One sheet component for every popup: live sheets (Edit, Style, Review) sit above the tab bar so the card stays visible; pages (menu, info, and the legacy `#md` modals such as the gallery, picker and export center) are full screen above all chrome; Share is an action sheet. Android Back closes the top layer.
- Fixed popups opening underneath the bottom bar (`.md` was z-index 50 under bars at 110 and 120) and the Done button scrolling away with the content.
- Removed the stacked legacy phone chrome from `css/studio.css` (84 rules, and every `!important` in the phone layer). Desktop layout is unchanged.
- Press and hold the card to see the artwork without foil or texture layers; card tilt pauses while a sheet is open.
- Added `tests/mobile-layout.py` (71 checks) and ported the phone cases in `tests/smoke.cjs` to the new shell (Back button, keyboard, page layering and Done reachability are covered). Fixed the pager buttons, restored contextual sheet titles ("Edit name", "Adjust artwork"), and updated the offline cache check to `kbl-shell-v3`.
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
