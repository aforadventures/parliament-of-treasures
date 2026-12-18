# A Parliament of Treasures — v0.2.0

## Art & Tile Cabinet revision
- Original generated, web-optimized Bramble sprite, Amethyst Owl glass figurine and Violet Parlour painted miniature scene.
- The Parlour has a real open display tabletop; the earned figurine is placed on it.
- Reworked plum velvet and antique brass playing surface and ceramic tile presentation throughout the game.
- Classic Ivory tile set and an additional Violet Porcelain visual language, with blooms, leaves and botanical designs. All 42 physical face IDs and matching groups retain their original gameplay identity.
- Tile Cabinet: Violet Porcelain unlocks when the first Amethyst Owl is collected, including for an existing player who already owns it.
- Bramble reacts to matches, hints, victory and no-move states with short bespoke lines and lightweight motion. Reduced-motion preference remains respected. These are authored state reactions, not AI dialogue or separately rigged animation.
- Versioned schema migration v2 → v3 for cosmetic tile set selection; no changes to puzzle generation or score.
- Versioned service worker precaches all required local resources and requests a fresh cache on update.

## Validation
- 500 verified generated initial boards, deterministic seeds, legal match geometry, undo/shuffle and exactly-once reward checks.
- Migration fixture produced using the original v0.1.0 engine; v0.2.0 accepts exact in-progress board, inventory, display, balance and preferences; changing tile set does not affect puzzle state or legal matches.
- Invalid/unearned cosmetic set selection rejected.
- Actual iPad upgrade, visual legibility, offline cache refresh and export/restore on the new build require device confirmation.

## Future design backlog
- Optional **Owl League / Ranked Battles** against clearly labeled simulated owl rivals, with rankings, fair challenge tuning, achievements and exclusive cosmetics.
- Local-only simulation, no account, real multiplayer, cash purchases or online backend.
- Bramble as supportive companion and competitive second with more expressive, context-specific reaction states.
- More tile sets and collection/room content, after the present update is tested.
