# Changes

## 0.3.3 · 2026-12-26

- Club scans follow the player list to the end even when EA shows too few players, too many players, zero or no count. A mismatch alone no longer starts a second full sweep or blocks saving and solving.
- The scanner waits for late page controls, skips unreadable rows on otherwise readable pages and keeps only cards seen during the current scan. It still checks overlapping pages and protects active, loan, Evolution and incomplete cards.
- The panel shows both counts and displays scan errors beside the scan button. An interrupted scan preserves the previous list. Identified players from unconfirmed SBC submissions stay on hold across rescans.
- Added offline tests for pagination, saving, squad selection and repeat submissions after a count mismatch. No live submissions were made to test this version.

## 0.3.2 · 2026-12-26

- The panel starts in English on every new installation, including on Korean browsers. Explicit language preferences are preserved. The panel is shown only after localization.

## 0.3.1 · 2026-12-26

- Added a Korean / English selector to the panel and saved the choice independently of inventory and login settings. English is the fallback for non-Korean browser locales.
- Localized controls, status updates, card protection messages, warnings and confirmation prompts. EA’s own Web App still needs English.
- Added localization and permission checks, public source documentation and the GPL-3.0-only license. No new extension permissions.
- Verified with 20 local tests under Node.js 24. Language state and form updates were simulated. Live EA submissions and visual verification of the installed 0.3.1 panel are still untested.

## 0.3.0 · 2026-12-26

- Added fixed-count and inventory-limited repeat submissions, plus opt-in Daily Bronze and Silver Upgrades.
- One live Windows Chrome test of Winter Wildcards Crafting Upgrade ran four times and stopped. Four unopened rewards appeared. The refreshed EA inventory and local inventory both fell by 28 cards.
- During that run the initial scan recovered 10 missing cards. EA still showed the earlier total immediately after submission and refreshed it after a reload. Other devices, daily resets and unlimited runs were not covered by that test.
