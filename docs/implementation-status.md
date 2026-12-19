# Implementation status

## Delivered: mobile-first workspace

| Area | Implemented |
|---|---|
| Workspace and routing | Added `js/mobile-workspace.js`, loaded after Studio initialization. Mobile has Cards, Design, Review, and Export destinations, with hash routes and stable card IDs. The existing card model, renderer, editor, IndexedDB storage, and export code remain authoritative. |
| Cards | Searchable roster, quick artwork/review filters, status badges, and direct entry to the selected card's Design screen. |
| Design | Focused preview with Artwork, Style, Details, and Effects controls. Section changes restore the correct underlying editor tab, including after leaving and returning to Design. |
| Review | Art-status and decision controls, progress counts, filters, and side-by-side comparison of exactly two selected cards. |
| Export | Distinct actions for card PNG, set ZIP, project backup/import, and print-sheet workflows, plus a note that project data is stored locally. |
| Specialized Studio tools | Responsive gallery comparison, texture and crop dialogs, artwork variants, effect comparison, studio lighting, capture mode, and print setup. Touch controls, accessible dialog names, keyboard lighting, front/back capture, and texture asset paths were refined without replacing existing operations. |
| Responsive behavior | Mobile-first styling moves the existing preview/editor nodes into Design at phone widths. Desktop restores those nodes to the original layout. |
| Offline support | Service worker cache is now `kbl-shell-v4` and precaches the mobile workspace and updated Studio assets. |
| Regression suite | 28 checks cover routes, navigation, search/filter, editor sections, persistence, review, comparison, artwork variants, specialized tools, PNG rendering, offline startup, accessibility, device emulation, and desktop restoration. |

## Verification

Validated in Chromium using `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm test`: **28/28 checks passed**. JavaScript syntax checks passed for the modified runtime and test files. axe-core reported no violations in Cards, Design, Review, Export, or the tested specialized dialogs. Automated viewport checks passed in iPhone 13 and Pixel 7 emulation, and the original desktop editor layout remained available. Physical Android-device testing has not been performed.

## Known caveats and remaining work

| Area | Status |
|---|---|
| Specialized mobile tools | The requested mobile refinements are implemented and regression-tested. Existing tool operations remain backed by the original editor, renderer, storage, and export code. |
| Code foundation | The app remains static, with shared global state across classic scripts. `js/app.js`, `js/editor.js`, and `js/studio.js` still have tightly coupled responsibilities; further extraction behind explicit APIs is separate work. |
| Physical device validation | Test on a real Android device. Confirm browser chrome and virtual keyboards do not cover controls, and validate thumb reach and touch behavior beyond emulation. |
| Storage robustness | Add dedicated tests for storage failure, quota errors, concurrent saves, legacy migrations, cleanup, and full backup/import round trips. |
| Animated artwork | The current upload pipeline rasterizes animated images. Animated GIF/WebM/MP4 preservation and export are not implemented. |
| New effects | Afterburn Aura has editor/CSS remnants but is not connected to card rendering; Neon Edge Sweep remains research only. |
| Card design | Supplied card backs can be selected, but there is no back designer or full-art/borderless template. Existing rarity frames were not changed. |
| Print production | Print sheets use the browser print workflow; there is no controlled PDF profile with a defined 300-DPI output target. Confirm physical size, bleed, and crop-mark conventions before production work. |
| Rule-based analysis | Stat budgets, rule-backed text checks, and deck/curve/rarity analysis need authoritative game rules and a glossary before they can make reliable judgments. |
