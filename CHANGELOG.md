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
