# Implementation status

## Changes delivered in this pass

- Extracted the CSS, font, texture, and artwork inlining used by PNG rendering into `js/export-assets.js`. The storage bootstrap loads it as an explicit dependency before Studio tools.
- Added the missing 192px and 512px app icons referenced by the web manifest and service-worker precache. Linked the 192px image as the page favicon and bumped the offline cache version.
- Added phone swipe navigation with a horizontal-distance threshold. It ignores card fields and artwork so tap-to-edit and crop-position dragging keep their existing behavior.
- Converted the existing card editor panel into a dismissible, scrollable bottom sheet on phone widths. Card-part taps still open the sheet, choose the matching editor tab, and focus the associated field.
- Added downward swipe and Escape dismissal for the mobile editor sheet, with focus returned to the Edit action after Escape. The phone dock and editor sheet now move above a detected virtual keyboard and size to the visible viewport.
- Fixed the artwork-drag pointer-up cleanup to retain the original art element. Regression coverage confirms art dragging still changes crop focus without navigating.
- Added workspace theme and custom accent controls to the mobile More menu. Preferences persist locally.
- Removed the mobile editor sheet from the first-paint render tree until startup closes it, eliminating the audited sheet-open layout shift.
- Fixed the mobile Previous button's accessible name, placed the page title inside the banner landmark, and gave the rarity-frame overlay explicit 630 × 880 dimensions.
- Added axe-core checks for three mobile UI states and a CLS regression test; added GitHub Actions CI and documented Node.js 20.
- Expanded the Playwright suite to check keyboard-aware layout, Escape and downward dismissal, swipe thresholds and exclusions, crop dragging, artwork persistence in IndexedDB, PNG output, offline startup, and desktop layout.
- Updated setup documentation and generated a package lock file. The 50-card seed data was not changed.
- Rebuilt the mobile shell around a dark card stage, compact top bar, five intent destinations, contextual editor sheets, direct artwork manipulation, searchable card picking, collapsed gallery filters, and one-tap review/status actions.
- Added regression coverage for the mobile redesign, gallery review persistence, accessibility, picker search, and Android Pixel 7 emulation. Physical Android testing remains device-dependent.
- Completed the remaining mobile audit polish: grouped and searchable Tools, mobile access to All cards and Design guide, full-width opaque mobile sheets with bottom Done actions, a swipeable Look presentation, a direct Add artwork empty state, and left/right gallery review swipes.
- Completed redesign Phases 0 and 1: modal surfaces now layer above mobile chrome and scroll internally; the mobile shell now uses a three-control card/menu top bar, a five-destination Cards/Edit/Style/Review/Share navigation bar, theme tokens, a full-width live editor sheet, and a versioned offline cache for the new mobile stylesheet.
- Completed redesign Phase 2: added `js/sheets.js` with reusable live/page/action surfaces, sticky headers and Done controls, internal scrolling, focus restoration, viewport-aware sizing, drag-down dismissal, Escape handling, Android Back/history handling, and a versioned offline cache entry. Existing legacy `#md` tools remain compatible until Phase 3 migrates them to the controller.
- Completed redesign Phase 3: migrated the card picker, gallery, comparisons, export center and preview, print sheet, crop/focus tool, texture library, readiness dashboard, light joystick, and effect comparison to `KBLSheets` surfaces. Existing tool markup, IDs, renderer updates, storage, export behavior, and desktop layout remain intact; the retained `#md` fallback is only used when the controller is unavailable.

The suite passes on the iPhone 13 viewport, Android Pixel 7 emulation, and a separate desktop viewport using `/usr/bin/chromium` in this environment. Physical Android testing has not been done.

## Work already present in the repository

The app is a static site with a manifest and service worker. It already had card metadata in local storage, large artwork in IndexedDB, upload validation/resizing, editor tabs, card-field tap-to-edit, art variants, crop/focus controls, a responsive phone toolbar, tilt/pointer lighting, foil/holo effects, optional particle and parallax-style effects, four workspace themes, frame selection, four supplied card backs, a gallery/review workflow, set readiness counts, project backup/import, PNG and ZIP exports, and print-sheet previews with bleed/crop/safe-area overlays.

These tools are useful foundations, but some do not meet the new decisions yet. Selecting one of four supplied backs is not a card-back designer. The print sheet delegates PDF output to the browser print dialog and does not offer a print-production profile with an explicit 300-DPI output target. Existing rarity frames remain unchanged; no new frame mockups were added.

## Work that remains

| Area | Remaining work |
|---|---|
| Code foundation | `js/app.js`, `js/editor.js`, and `js/studio.js` are still large, tightly coupled classic scripts. They share global state and wrap functions. The export helper is now isolated, but the renderer/editor/Studio boundaries still need incremental extraction and explicit APIs. Storage tests cover the normal artwork path; failure handling, concurrent saves, migration, cleanup, and backup/import round trips need dedicated cases. |
| Mobile | Test on George’s Android phone. Confirm browser chrome and virtual keyboards do not cover editor controls, verify inspect/tap-to-edit behavior, and tune thresholds using real touch input. The automated suite covers an emulated phone, not physical devices. Phases 0–3 are implemented. |
| New effects | Neon Edge Sweep is research only. Afterburn Aura has CSS and an editor control, but is not connected to card rendering. Existing tilt lighting and effect layers should be preserved while these are wired and tested. |
| Animated artwork/export | Upload processing draws images to a canvas and encodes JPEG, so an animated GIF upload loses its motion. Preserve original animated sources or store a frame sequence before adding WebM/GIF/MP4 export. Choose a browser-compatible encoder/fallback strategy and test duration, dimensions, transparency, and reduced-motion behavior. |
| Card design | Add a back designer and full-art/borderless templates without changing the established card layout or data. Present three rarity-frame directions for approval before modifying rarity frames. |
| Set analysis | Add stat budgets and outlier flags, glossary-backed ability-text checks, and deck/curve/rarity charts. These need documented game rules before they can make reliable recommendations. |
| Print output | Turn the current print-sheet preview into a controlled PDF workflow. Confirm physical card size, bleed depth, crop-mark convention, paper sizes, and how 300 DPI should map to final output. |

## Recommended next sequence

1. Continue the foundation refactor one boundary at a time. Keep `set1-data.js` as immutable seed content. Extract state/storage, rendering, editing, exports, and Studio commands behind small APIs. Preserve the current load order until a boundary has regression coverage.
2. Expand storage/export tests for save-queue ordering, missing IndexedDB, quota errors, legacy image migration, artwork deletion, backup/import round trips, PNG decode/signature, and ZIP contents.
3. Test the phone sheet, swipe threshold, inspect modal, keyboard behavior, and reduced-motion setting on the actual Android device. Fix tap-to-edit conflicts found there before broadening the UI.
4. Add the two named effects as isolated changes. Wire Afterburn through the renderer first, then implement Neon Edge Sweep as a separate, opt-in edge treatment. Keep motion respectful of reduced-motion and saver modes.
5. Confirm the balance model, valid keywords, deck size/copy/rareness rules, and print-production dimensions. Then build the analyzer, text checks, deck builder, and charts as separate tools.
6. Add animated image/export support, back design, and new templates after choosing storage and output-format details. Keep rarity-frame work gated on approval of the three mockup directions.

## Decisions needed for rule-based tools

The repository does not define a stat-budget formula, per-cost thresholds, deck size, copy limits, or authoritative keyword glossary. Those inputs affect whether a card is flagged and what a text checker accepts. The project owner should supply or approve them before those tools label content as invalid or unbalanced.
