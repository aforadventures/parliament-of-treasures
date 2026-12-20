# A Parliament of Treasures — v0.6.1

## A House of Curiosities

- v0.6.1: landscape room sizing and more compact layout previews.

- A redesigned Violet Parlour and Library with separately rendered collectible furniture and treasures.
- Five visible Parlour locations and 3 Library locations; 13 pieces of furniture, including two market purchases; moving, swapping and storing furniture never removes ownership.
- The Watchful Owl (64 tiles), Pyramid (66), Hourglass (74), Butterfly (80), Diamond (108), Amethyst Crown (120), with progressive unlocks.
- Saturday Curiosity Market offers all items every week, with featured rotation, a rotating 20% discount and a saved wish list.
- The Almanac records lifetime stats, nine achievements and new layout clears. Expanded Bramble dialogue and responsive streak gestures.
- Schema 7 migration preserves all previous progress, original normal/daily/ranked boards, legacy slot access and item placements. All artwork is local; zero runtime cost.

# A Parliament of Treasures — v0.5.1

## The Antiquarian Update

- v0.5.1: prevent Classic Ivory character labels from wrapping and enlarge the tile cabinet previews.
- Reimagined three tile sets with original detailed porcelain, enamel, botanical and gilded illustrations, prominent matching indices and distinct palettes.
- Owl Cabinet tile set, earned by discovering the Owl Mantel Clock.
- Four new treasures: Amethyst Brooch, Owl Teacup (35 Bookmarks), Antiquarian’s Globe (65 Bookmarks) and Moonlit Inkwell. Antiquarian’s Curios collection pays 50 Bookmarks once.
- Progressive Library display surfaces: Collected Poems unlocks the room and side table; six total puzzle clears unlock the shelf; Twilight Lamp unlocks the writing desk. Previous Library owners retain all display rights.
- Bramble reacts to race leads, close contests, falling behind and rival finishes, and flourishes after decorating.
- Manual update checking and download status in Settings.
- Four-second version hold in Settings opens Caretaker mode; require exported backup, checked acknowledgement, exact typed phrase and final confirmation to start fresh. Backup restoration also moved there. No automatic reset.
- Schema 6 migration tested against active ordinary, daily and League boards, room displays and settings from schema 5.
- All new image assets packaged for offline play; no new runtime service or cost.

# A Parliament of Treasures — v0.4.0
## Bramble comes to life, the Daily Puzzle, and the Library
- Bramble has a new six-frame original illustrated sprite atlas, preserving his barn owl appearance and violet scarf. On-screen actions trigger different portraits/wing positions and timed motions: idle blinks and curious looks, gestures, wing raises, hops, hint pointing, celebrations and a subdued loss bow. Tapping Bramble on a puzzle triggers a greeting. He also blinks/looks around in rooms, the daily lobby and League lobby. The reduced-motion system preference and existing Animate Bramble toggle both stop animated reactions. This is key-pose sprite animation, not skeletal/rigged video.
- Daily puzzles are deterministic by the device's local calendar date, with 48/72/144-tile arrangements rotating on a weekly pattern and seeded tile assignments. Browse a two-week archive ending on a chosen date; dates from 2020 through today are playable. No timer or streak pressure; the first completion of a date earns 15 Bookmarks plus a 10-Bookmark bonus for every seven unique dates. Seven completed dates unlock the Pressed Violet Journal. One unfinished daily board is retained independently of normal Mahjong and a ranked battle; the archive stores compact records of each completed day. Starting another date explicitly confirms replacement of the unfinished daily board.
- The illustrated Library unlocks with Collected Poems. Its side table, shelf and writing desk are independent furnishing positions; the original Parlour table is preserved. Select a slot or select a treasure from the Cabinet to move or remove it. Each unique treasure displays in at most one place.
- New collectibles: Owl Mantel Clock and Owl Bookend (Treasure Hunts); Pressed Violet Journal (seven daily clears); Antiquarian's Lens (55 earned Bookmarks in the Curiosity Market).
- Collections: Violet Heirlooms rewards 20 Bookmarks, Booklover's Cabinet awards 35, each once. Existing ownership counts toward progress.
- Schema 5 migration preserves the existing normal puzzle, ranked match, owned items, placed Parlour treasure, tile set and preferences; new rooms, daily archive and collection claims initialize cleanly.
- All new assets and code are bundled and cached for offline installation; no external APIs, real money or accounts. Existing auto-save and backup/restore continue.
- 750 generated boards verified; schema 1–4 migration coverage, daily deterministic seed and once-only reward tests, seven-day milestone, independent boards, multi-slot decoration, collection claims, malformed import rejection.
- Physical iPad upgrade, offline launch and continued play balance should be verified by the owner. Daily reward thresholds, prices, collection payouts and room unlock are initial design values.
