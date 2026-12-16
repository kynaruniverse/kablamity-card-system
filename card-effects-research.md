# Digital TCG card effects: research and Kablamity direction

Digital TCG effects work best when they support the card art, keep text readable, and use restrained motion or a separate finish. The official design notes below point toward localized foil, light, and parallax instead of full-card interference patterns. For Kablamity, I recommend prototyping the Neon Edge Sweep and Afterburn Aura first.

## What other digital card games do

| Game | Officially described treatment | Useful design lesson |
|---|---|---|
| Hearthstone | Golden cards use masks to animate selected parts of the illustration. Blizzard says motion should complement the art instead of becoming the focal point; overly fast or excessive motion can distract or imply the wrong gameplay state. [1] | Localize motion to the art. Avoid rapid flashes and effects that obscure card meaning. |
| MTG Arena | Card styles can combine parallax with extended artwork, and players choose whether to apply them. [2] | Let depth effects reveal the illustration and keep cosmetic treatments optional. |
| Marvel Snap | Its upgrade guide treats card finishes and flares as separate choices that can be combined. [3] | Keep foil, particles, frames, and motion distinct so players can mix them. |
| Pokémon TCG Pocket | Pokémon describes digital-only parallax and immersive cards that add depth or let viewers explore the illustration. It also presents card flair separately from collection presentation and sleeves. [4] [5] | Use digital motion to reveal the artwork rather than cover it with a pattern. |
| Shadowverse: Worlds Beyond | Cygames distinguishes premium from fully animated cards, with the latter using more elaborate motion, ornate frames, and play effects. [6] | Set a clear intensity tier and reserve the busiest presentation for special cards. |

![Same Rare vehicle card shown with each of Kablamity’s ten remaining effects](/home/ubuntu/work/kablamity/effects-review-clean.png)

## Replacement concepts for Kablamity

These concepts are proposals, not active options yet. They avoid scanlines, hazard stripes, jitter, and crack patterns.

1. **Neon Edge Sweep:** a slow cyan-and-magenta highlight travels around the beveled frame. It stays off the art and text.
2. **Afterburn Aura:** a soft amber or red glow breathes near the lower frame or power area. It avoids strobing and warning-strip patterns.
3. **Midnight Reflections:** low-opacity colored reflections drift within the artwork window and respond gently to pointer movement. There is no RGB splitting or digital interference.
4. **Prismatic Corner Glints:** small reflective facets sit at the card corners without drawing cracks across the illustration.

Neon Edge Sweep is the clearest replacement direction for scanlines, and Afterburn Aura is the closest replacement for Warning Flash. Midnight Reflections and Prismatic Corner Glints overlap with existing Haze, Prism, and Geometric effects, so they are lower-priority prototypes.

## Changes made to the working project

Cyber Scanlines, Warning Flash, Signal Glitch, and Fractured Glass are no longer active card effects. The scanline texture choice and the built-in Neon Dusk scanline overlay are also removed. The old scanline SVG remains in the assets folder, but the app no longer offers or renders it.

Saved cards using a retired effect now fall back to the rarity-based **Auto** look. Saved presets with unsupported effects are discarded. Imported projects receive the same effect fallback, and saved scanline texture choices are cleared. A browser smoke test confirmed the migration and a clean page load.

## References

[1]: https://hearthstone.blizzard.com/en-us/blog/18053404/hearthside-chat-golden-cards-with-jon-briggs-3-5-2015 "Hearthstone Hearthside Chat: Golden Cards with Jon Briggs"
[2]: https://magic.wizards.com/en/news/mtg-arena/mtg-arena-state-beta-march-2019-03-20 "MTG Arena State of the Beta March 2019"
[3]: https://marvelsnap.com/fntyspltlglpg/ "Marvel Snap card upgrades and Infinity splits"
[4]: https://press.pokemon.com/en/Pokemon-Trading-Card-Game-Pocket-Launches-Today-Offering-a-Fresh-Take- "Pokémon TCG Pocket launch announcement"
[5]: https://tcgpocket.pokemon.com/en-us/ "Pokémon TCG Pocket official website"
[6]: https://shadowverse-wb.com/en/cards/pack/infinity-evolved/ "Shadowverse Worlds Beyond Infinity Evolved"
