# Mobile UI performance and accessibility audit

> **Historical snapshot.** Counts and measurements reflect the audit run date. See `docs/implementation-status.md` for current state.

**Run date:** 2026-12-16  
**Scope:** Mobile home view, editor bottom sheet, and More menu  
**Application:** Local static copy at `http://127.0.0.1:8000/`

## Summary

The startup layout shift and two axe-core accessibility violations have been fixed. Repeated post-fix Lighthouse runs scored 94–96 for Performance and 100 for Accessibility. CLS fell from 0.313 to 0.023 in all three final runs. The 27-check Playwright suite passes.

LCP remains variable and did not improve against the single 2.3 s baseline run. Post-fix runs measured 2.7–3.1 s, with a 2.7 s median. Physical Android testing and production-hosted measurements remain outstanding.

## Method

Lighthouse 13.8.0 ran in mobile form factor at 412 × 823 CSS pixels with simulated throttling in Chromium 156.0.8078.129. Axe-core 4.14.1 ran in an iPhone 13 Playwright context on the initial view, with the editor sheet open, and with the More menu open. The baseline table shows the original audit run; three post-fix Lighthouse runs were recorded. A later script-preload experiment worsened LCP and was reverted; its results are not included in the post-fix table.

These are emulated browser results from a local server. They do not replace testing on George’s Android phone or a production-hosted build.

## Lighthouse results

| Category or metric | Baseline | Post-fix results |
|---|---:|---:|
| Performance | 82/100 | 94, 96, 96 (median 96) |
| Accessibility | 100/100 | 100 in all three runs |
| First Contentful Paint | 1.4 s | 1.4 s in all three runs |
| Largest Contentful Paint | 2.3 s | 3.1, 2.7, 2.7 s (median 2.7 s) |
| Total Blocking Time | 50 ms | 40–60 ms (median 50 ms) |
| Cumulative Layout Shift | 0.313 | 0.023 in all three runs |

The baseline run recorded two layout shifts. Lighthouse attributed about 0.307 CLS to `#editor-sheet` opening and then closing during mobile startup. The web-font shifts contributed about 0.005. After the fix, the initial mobile render no longer displays the editor before startup closes it. Desktop editor behavior remains unchanged.

The card DOM remains the LCP element and is rendered by JavaScript. Post-fix LCP varied from 2.7 to 3.1 seconds. The single baseline measurement was 2.3 seconds, so the LCP result is not an improvement. Low-priority script preloads were tested and removed after they raised LCP to 3.0–3.1 seconds in two runs.

Lighthouse still estimates 610–690 ms of render-blocking savings, about 32 KiB of unused CSS, and about 81 KiB of unused JavaScript. These estimates point to future CSS and script splitting. The large classic scripts share globals, so a splitting change needs its own regression work. The current static/offline behavior was left intact.

## Accessibility fixes and results

The pre-fix axe run reported the same two issues in all three UI states:

- **Serious — accessible-name mismatch:** the phone’s Previous button displayed “Prev” but exposed `aria-label="Previous card"`. The accessible name now includes the visible label.
- **Moderate — content outside a landmark:** the page-level `<h1>` was outside a landmark. It now sits in a page header landmark.

Axe-core now reports **zero violations** in the initial, editor-open, and More-menu states. The test suite also checks that the mobile theme-menu button meets a 4.5:1 computed contrast ratio in the default, cyber, ocean, and gunmetal workspace themes.

Axe still marks contrast on layered card text and artwork for manual review because backgrounds can be textured or overlap. This is an incomplete automated check, not a confirmed violation. Dynamic card text and focus indicators need visual review on the target phone.

## Other fixes and regression coverage

The rarity-frame overlay now has explicit intrinsic dimensions and positioned 63:88 geometry. This prevents the browser from treating the overlay as an unsized image. No rarity-frame artwork or card data was changed.

The Playwright suite contains 27 checks. It covers startup CLS, axe-core in three interface states, frame bounds, editor and keyboard behavior, gestures, theme persistence and contrast, editing and storage, PNG export, offline startup, phone overflow, and desktop layout. The GitHub Actions workflow installs the locked dependencies and runs the same suite.

The exact SHA-256 of `js/set1-data.js` remains `fc52025234b309a6dfb416e1b893b10e7bf15b69937e666a56248e08e1f4f7f2`, matching the recorded baseline. All 50 cards remain unchanged.

## Remaining validation

Run the site from its intended production host and measure LCP there. Test gestures, editor behavior, keyboard interaction, contrast, and card text on George’s Android phone. Address remaining LCP opportunities separately from this safe UI-remediation package so that changes to script loading can be tested without risking offline support or existing tools.
