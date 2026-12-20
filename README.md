# A Parliament of Treasures — A House of Curiosities v0.6.1

## New in v0.6.1

- Five Violet Parlour and three Library stations with visible unlock requirements. Side table free; mantel at 3 treasures; curio nook at 10 clears; display shelf with Violet Heirlooms; occasional table at 8 treasures. Existing Library rights remain grandfathered.
- 13 permanently collectible furniture pieces using 9 illustrated designs. Furniture may be placed at any unlocked location, swapped between rooms, or stored; if the furniture leaves an empty location the treasure returns safely to the cabinet. One piece or treasure per location, never consumed.
- Six additional original layouts; unlock at 1, 3, 5, 8, 12, and 20 total clears. Existing layouts, archive seeds, original boards and ranked schedules are unchanged.
- Saturday Curiosity Market rotates every week using the device's local date: three featured finds, a rotating 20% discount, two furniture offers, and a persistent wish list; all items remain available and use only earned Bookmarks.
- Almanac shows existing lifetime progress, nine milestones, and layout clears since this update. Bramble has more match dialogue and short streak reactions.
- Schema 7 extends room placements, furniture, wishlist, layout stats. A schema-6 save fixture proves existing active boards and display placements survive migration.
- Run `node tests.mjs`, `node upgrade-test.mjs`, `node league-test.mjs`, `node daily-room-test.mjs`, `node antiquarian-test.mjs`, and `node house-test.mjs`. Nine layouts × 250 seeds are verified. New art is cached offline.

## Previous release: v0.5.1

- Original illustrated Classic Ivory, Violet Porcelain and Gilded Library motifs; Owl Cabinet unlocked by the Owl Mantel Clock. All four sets share the same matching groups and saved boards.
- Four new curios and a collection bonus. The Library side table opens with Collected Poems, the shelf after six completed puzzles (normal, daily or ranked), and the writing desk with Twilight Lamp. Existing unlocked Library slots are grandfathered permanently.
- Settings → Check for updates → Apply downloaded update when available. Progress remains in IndexedDB. Installation is still subject to iPadOS browser caching.
- Caretaker mode: open Settings and hold the footer version for four seconds. Export a backup, verify it in Files, check the confirmation, and type RESET PARLIAMENT for the destructive reset, then confirm. Restore backup is also in Caretaker mode. This is an accidental-reset safeguard, not authentication or protection from OS-level site-data deletion. Never reset a live save to test the feature.
- New test: `node antiquarian-test.mjs` checks schema-5 migration, all active boards, slot gates, all four tile sets, new collectibles and offline asset paths.



See **RELEASE-NOTES.md** for the current revision. Run `node tests.mjs && node upgrade-test.mjs && node league-test.mjs && node daily-room-test.mjs` to verify the engine and migration. The original feasibility information below is retained as historical context; some feature descriptions and counts below are superseded by the release notes.

This is a deliberately small **working-candidate technical prototype**, not the finished game. It is designed to prove the iPad installation, rendering, Mahjong rules, reward transaction, local save and offline architecture before substantial art production.

## What is included
- Two layered layouts: The Little Nook (48 tiles) and Grand Cabinet (144 tiles). Grand uses a full standard set of 136 ordinary tiles plus four flowers and four seasons; flower/season pairs match within their respective groups. The small layout uses 24 distinct groups in pairs.
- Deterministic board generator that assigns matching groups along a sequence of legally available tile removals, then verifies the complete sequence by replay. A board begins solvable; a player's legal choices can still create deadlocks.
- Tap-to-match, legal-pair counter, free-tile emphasis, hint, undo, verified reshuffle, restart, and new puzzles.
- Classic mode and an experimental treasure hunt revealing one object beneath tiles. Completion grants 5 or 15 Bookmarks; the first hunt grants an Amethyst Owl once. One room placement is available. These are **prototype-only mechanics and balance**, not a finished reward economy.
- Bramble (a lightweight original illustrated owl), basic art and CSS room scene; temporary art to test composition and performance, not approved final production artwork.
- Adaptive portrait/landscape board placement, standalone app manifest and icons, controlled offline service-worker cache.
- IndexedDB save, exported JSON backup, validated import, a sample schema migration, storage persistence request, reduced-motion preference.

No account, server, payments, analytics, remote APIs, third-party runtime framework, proprietary game assets or private family media are required. All game assets are bundled. Original illustration placeholders can be replaced later without changing the engine.

## Local review (not iPad proof)
Run a local static server from the directory containing index.html:
    python -m http.server 8080
Open http://localhost:8080 in a browser. Do not use file:// to test PWA installation or service workers.

## Deploy for iPad testing, with GitHub Pages
1. In GitHub, create an empty public repository named, for example, parliament-of-treasures. Public is intentional: do not add private information. You may instead choose a dedicated existing public repository, but avoid overwriting unrelated projects.
2. Upload the **contents** of the prototype folder at the repository root. In particular, index.html, style.css, app.mjs, engine.mjs, manifest.webmanifest, sw.js, .nojekyll, and assets/ must be in their indicated paths. If uploading through a graphical interface, verify the assets folder was uploaded as a folder rather than flattened. Tests and README are optional production-site files.
3. In repository Settings > Pages, select the appropriate branch (e.g. main) and root folder as publishing source, if supported by your account's current GitHub Pages configuration.
4. Wait for GitHub to show the published HTTPS URL. Open that exact URL in iPad Safari. Verify that the website loads. No custom domain or paid service is needed.
5. Test the Home Screen installation via Safari's Share > Add to Home Screen. On systems offering Open as Web App, enable it. Open from the new icon.
6. In Settings, wait for “Offline cache ready for this version.” Test actual offline launch using airplane mode.
7. Follow DEVICE-TESTS.md. Do not proceed with the full game before the essential device gate passes.

The deployable files use relative paths so a GitHub Pages project subdirectory is supported by design; actual path behavior must still be tested.

## Automated tests
Run:
    node tests.mjs
The test suite was executed and passed: 500 initial configurations (250 per layout), deterministic generation and legal replay, partial top obstruction/side blockers, match and undo, solvable reshuffle, exactly-once reward, display state, save round-trip, sample schema migration, and rejection of malformed fixture imports.

JavaScript syntax checks passed. A browser smoke-test script is included for a future environment with Playwright and an installed Chromium binary. The available workspace did not have a functioning Chromium executable, so the browser script could not be launched successfully; **browser and physical iPad testing remain pending**. No browser screenshots, offline test results, or actual-device performance are claimed.

To run that script if Playwright and Chromium are available, start a local server on port 8841, then run:
    node browser-test.cjs
Optionally set CHROME_PATH to a valid Chromium executable. The development test creates a local backup and screenshots in /tmp. It is not needed at runtime.

## Persistence caveats
The game requires successful local storage writes for progress-changing actions. Local browser-managed storage can be cleared, even when persistence is requested; a backup file is therefore important. No automatic iCloud or remote synchronization exists. Import replaces the existing save only after validation and confirmation. The initial schema migration example tests a v1 preference field moving to v2, not a real released-version upgrade.

The prototype has one save slot and one collectible. Do not gift this or depend on it for lengthy collection progress yet; later revisions may need migration work. Test with disposable progress.

## Update strategy
The service worker precaches all baseline resources in a versioned cache; install failure should not activate a partial cache. A waiting update may be applied from Settings. Every accepted update to player state is written immediately via an IndexedDB transaction. Each real release needs a new cache identifier (and corresponding app readiness check), explicit save compatibility and a deployment/rollback test. The prototype has not yet passed an actual two-release update test.

## Next development gate
After the real iPad verifies: install, offline launch, rotation, comfortable tile readability, precise selection, save/reopen, export/restore and upgrade behavior, tune the core Mahjong UX and proceed to the treasure discovery, progression and polished art vertical slice. Confirm the exact iPad model/OS, preferred orientation, and this experimental treasure-reveal direction with the project owner.
