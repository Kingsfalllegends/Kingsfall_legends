# Kingsfall Legends — The Sovereign Road

A standalone, offline-capable browser card game. No account, external assets, or database required. Open index.html using a static server. The first release contains 32 individually defined original cards, four schools, a 24-card deck editor, five lanes per side and a 100-stage AI campaign. Local progress and deck are stored in the browser.

## Combat
24 life, five starting cards, maximum 10 energy. Energy increases and refills per turn. Draw one per turn (except the first). One creature per lane. At end turn ready creatures attack left-to-right; opposite creatures simultaneously retaliate; otherwise the enemy leader takes damage. Persistent damage, wards, haste, freeze, buffs, healing, draw, weakening, fatigue, and destruction. Empty deck draws cause increasing damage. No AI resource bonuses. The AI uses decreasing random-error probability and increasing beam depth/width; at high levels it estimates a counterattack. Difficulty is configured progressively, not a guarantee of monotonically increasing observed win rates. Boss encounters are named milestones, not separate rule sets.

## Test
`node test.js` validates all stages and simulates battles. `npm install --no-save playwright && npx playwright install chromium webkit && node browser-test.js` runs UI flows with desktop Chromium, Android-sized Chromium, iPhone-sized WebKit and tablet. Real devices still need checking.

## Art
Original geometric heraldic vector emblems; no third-party art or copied Magic cards. No network services required. Existing repository history is retained; the current source tree was rebuilt from scratch.

## Play offline
Run `node bundle.js` to generate `dist/Kingsfall-Legends.html`, a standalone playable file. The GitHub Actions run publishes it as an artifact without making the private repository public.

## Three ranks update
Each side has 5 frontline, 5 midline and 3 rear support slots. Melee attacks before ranged attacks. Ranged damage is attack minus one without retaliation. Rear support boosts the covered lanes and never attacks. Any spell with a target can reach all rows. All 100 stages use the new legal moves and AI evaluation.

## Six factions
Nexus (robotics and AI) and Astral (extraterrestrial life) bring the total to 48 cards. Nexus specializes in linked attackers, repair and overclocking; Astral specializes in direct damage, gravity and Ward-piercing rifts. Both appear in the deck editor and 100-stage campaign. The previous four factions and existing saved decks remain valid.

## Card design archive
Open `catalog.html` to browse the 600 proposed cards, growth and fusion outcomes. The live combat engine is unchanged (48 active cards). The expansion is a design preview, not yet playable.
