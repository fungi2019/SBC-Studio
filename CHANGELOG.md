# Changes

## 0.3.7 · 2026-12-28

- If the Web App cannot find a regular player by name, placement now tries the exact OVR or a one-point range before scanning by quality. It still checks the intended card.
- Added owned pack opening and Unassigned item sorting. Tradeable players can follow separate rules above and below a user-defined threshold. The threshold itself belongs to the upper group. Both groups default to Club. Automatic quick selling requires consent for each run and a positive coin value. Sending a card to the Transfer List does not list it for sale.
- Untradeable duplicates go to SBC Storage. For a third copy or a full Transfer List, review the available options. You can choose a specific point SBC and confirm one eligible card. Unclear results stop the run for review.
- In the Web App, a manual search with no position filter and both OVR limits set to 73 returned six cards, all rated 73. Live checks also involved opening two reward packs manually and sorting tradeable items from a gold pack. Automated flows were tested with simulated screens. No live quick sell or SBC submission was performed in these tests.

## 0.3.6 · 2026-12-26

- Added a team selector to the English and Korean panels when a club name maps to multiple IDs. The selector displays the side where known, league and club ID. The selected club and other clubs in the same requirement show their card counts.
- Separate choices can resolve multiple clubs within one OR condition. A matching badge or explicit league takes priority. Changing a choice clears the previous plan. No new extension permissions or permanent preferences are required.
- Checked the club IDs for Manchester City, Newcastle Utd, SL Benfica and Sporting CP in the live transfer market, SBC and club pickers. The two Marquee Matchups displayed text without badges. Tested the new build locally with both sets of requirements and simulated the selector and protection checks. No live placement, purchase or submission was used for this test.

## 0.3.5 · 2026-12-26

- Added the 166 nationalities, 68 leagues and 839 team entries (including 69 national sides) visible in the English FC 27 Web App filters. Existing inventories can use the new rules immediately. Fixed the missing Scotland rule and the reversed IDs for Borussia Dortmund and RB Leipzig.
- Check [ID-AUDIT.csv](ID-AUDIT.csv) for the comparison with 0.3.4's built-in lookup. An optional local directory could previously supply more club names. The 71 pairs of teams with identical names need additional context. Unsupported or ambiguous requirements stop the solver.
- Player search accepts English nations, leagues and teams. Optional directory updates read the nation list and can continue past Liga Chile when EA shows its empty club picker twice.
- Recognizes confirmed individual sends to the club from market results and transfer targets. Select **Sync recent arrivals** for missed purchases or pack players. It checks the first page sorted by Most Recent and keeps earlier records and unresolved outgoing transfers.
- Verified the menu data and a Scottish goalkeeper in the live Web App. Tested the updated code with local simulations. No live purchase or submission was used to test this version.

## 0.3.4 · 2026-12-26

- Full scans now start automatically only when the saved club inventory is empty. Removed automatic scans after 20 changes, after 24 hours and before every search. Manual scan and resume remain available.
- Confirmed submissions and arrivals still update the saved inventory. Unverified pack arrivals stay out of the solver. An interrupted manual refresh preserves the previous list.
- The TOTW permission alone never starts a scan. When a challenge requires TOTW, the solver reuses verified cards and checks the filtered list only if unclassified special cards could help. The panel identifies these checks separately.
- Club identity, active squad protection and pending submissions are still checked before automated submissions. Tested with simulated Web App screens and inventory changes.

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
