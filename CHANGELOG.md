# Changelog

## Unreleased — installable offline app

- Added a web app manifest, app icons and a service worker so the studio can be installed on a phone and opened offline.
- Added a Playwright smoke-test suite (`npm test`) and a package.json.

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
