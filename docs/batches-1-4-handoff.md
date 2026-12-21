# Kablamity Card Studio: Batch 1–4 handoff

Updated: December 21, 2026

This project contains the Kablamity Card Studio source and test suite after the planned mobile-only audit batches 1 through 4. The project remains a plain JavaScript application with no build step.

## Verification completed

The smoke suite was run before Batch 4 edits and passed 35/35. It was run again after the final Batch 4 edits and passed 35/35.

Run the suite from the project root with:

```bash
npm ci
npx playwright install chromium
npm test
```

The automated suite covers loading, storage behavior, card selection, mobile navigation, editor controls, artwork import, PNG export, print setup, backup/import, accessibility checks, Android emulation, keyboard-aware sheet behavior, popups, comparison flows, and browser-error checks.

The suite does not replace testing on a physical phone. The real-device checklist below remains open.

## Completed audit fixes

### Batch 1: data safety and card selection

- **FIX-01:** Project import now confirms replacement, warns when artwork would decrease, and exports a backup before replacing the set.
- **FIX-02:** Mobile routing treats the selected card as authoritative and repairs the Design hash after card changes.
- **FIX-06:** Damaged saved metadata is preserved in a recovery key, saving is blocked, and the user is directed to import a backup or reset.
- **FIX-07:** A stale browser tab cannot silently overwrite newer saved work.
- **FIX-11:** Duplicated cards repair their active artwork variant reference.
- **FIX-14:** The application requests persistent browser storage when the browser supports that API.

### Batch 2: export, print, history, and artwork quality

- **FIX-03:** PNG output has no transparent padding and uses the fixed card aspect ratio.
- **FIX-04:** Print output uses fixed 63 mm by 88 mm card dimensions and supports the mobile print layout without the invalid four-column option.
- **FIX-05:** Editor history deduplicates image strings, persistence is debounced, lifecycle events flush pending saves, and reset cancels pending persistence.
- **FIX-13:** Image imports support a 1600 px long edge and preserve PNG/WebP output where possible.

### Batch 3: mobile usability

- **FIX-08:** The mobile Design sheet exposes the More section and its advanced controls.
- **FIX-09:** Selected rarity controls have a visible mobile accent color.
- **FIX-10:** The editor sheet leaves more room for the card when the keyboard is open and hides the section row while text entry is active.
- **FIX-15:** Mobile controls use larger tap targets, including filters, review controls, and the Tools button.
- **FIX-16:** Design preview spacing prevents the focus and crop buttons from covering the card.
- **FIX-21:** Opening the Tools menu does not focus an input or open the keyboard.
- **FIX-22:** Small mobile labels and review text were raised to a readable minimum in the mobile override layer.

### Batch 4: polish and cleanup

- **FIX-12:** Long ability text is fitted in the shared card DOM renderer. Preview and PNG export therefore use the same fitted rendering. A warning appears if the text still exceeds the safe panel height.
- **FIX-17:** Style and Effects use the shared legacy Look panel but are separated by a mobile section marker and targeted CSS filtering.
- **FIX-18:** The active Design section scrolls into view so all seven mobile sections remain discoverable.
- **FIX-19:** Review rows include lazy artwork thumbnails or placeholders. Compare renders finished cards through the shared PNG renderer, restores the original selected card, and revokes temporary object URLs when closed.
- **FIX-20:** Cards, Design, Review, and Export preserve independent scroll positions across navigation and hash/Android Back handling.

FIX-23 was not applied. The legacy `buildEditor()` function in `app.js` is replaced by the active implementation in `editor.js`, but removing it is optional cleanup and is not needed for the mobile behavior. It should only be removed in a separate cleanup change after another caller audit.

## Files changed during the audit

The main source changes are in:

- `js/app.js`
- `js/mobile-workspace.js`
- `js/storage.js`
- `js/image-import.js`
- `js/editor.js`
- `js/studio.js`
- `css/styles.css`
- `css/studio.css`
- `css/mobile-merge.css`
- `tests/smoke.cjs`

The ZIP also contains all unchanged source files, assets, package files, tests, and existing documentation.

## Real-world mobile checks still recommended

Perform these checks on a real Android phone at approximately 360–430 px wide. Use both Chrome and the installed/PWA version if the app is installed.

1. **Import safety:** Export a project backup. Import a JSON file without artwork. Confirm the warning and cancel. Reload and confirm existing artwork is intact. Repeat and accept the import, confirm the backup download exists, then re-import the backup and confirm artwork returns.
2. **Artwork workflow:** Upload a large PNG, a large WebP, and a JPEG. Confirm the preview remains responsive, the image is not unexpectedly cropped, and the saved project reloads correctly.
3. **Long ability text:** Paste approximately 260 characters into the ability description. Confirm the card remains readable, the warning appears only when needed, and the exported PNG matches the preview.
4. **Design sections:** Open Artwork, Style, Effects, Name, Stats, Ability, and More. Confirm Style shows rarity/frame controls and Effects shows effects/strength/saved looks. Confirm the selected tab is visible after switching.
5. **Keyboard behavior:** Edit the name, ability, and flavour fields with the Android keyboard open. Confirm the card remains large enough to inspect, the field stays visible, and the section tabs return after the keyboard closes.
6. **Review:** Confirm rows show thumbnails or No art placeholders. Select two cards and compare them. Confirm both are finished card renders, the comparison can be closed, and the original selected card remains selected.
7. **Scroll restoration:** Scroll the Cards list to a lower card, open another view, return with the Cards button, then repeat using Android Back. Confirm the Cards list returns to its prior position.
8. **Storage pressure:** In browser settings or a test profile, verify the app still presents a clear message if storage is unavailable or full. Keep a downloaded project backup before testing destructive storage scenarios.
9. **Print and export:** Export a current-card PNG, a project backup, a ZIP, and a print sheet. Confirm the downloads open and that a printed/PDF card measures 63 mm by 88 mm at 100% scale.
10. **Offline/PWA behavior:** Load the app once online, enable airplane mode, close and reopen it, and confirm the shell and existing project remain usable.
11. **Accessibility and touch:** Check that every visible button, checkbox, select, and navigation item can be reached with a finger at 360 px width. Confirm no horizontal page scrolling appears.
12. **Browser history:** Open a card, change cards with next/previous, open a popup, close it with Android Back, and reload. Confirm the selected card and Design route remain correct.

## Known limits and decisions

- The supported scope remains personal mobile use at 360–430 px widths.
- Desktop behavior outside the existing smoke coverage was not expanded.
- Keyboard shortcuts, authentication, SEO, analytics, compliance hardening, and production deployment work remain out of scope.
- Browser storage persistence can be refused by the browser. Continue making project backups.
- Existing artwork is not improved retroactively by the 1600 px import change. Re-upload old artwork to use the newer import path.
- The print Bleed option is a guide overlay. It does not create real print bleed.
- The project does not include `node_modules`; install dependencies with `npm ci` before testing.
