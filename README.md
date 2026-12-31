# SBC Studio 0.4.4

[한국어 안내](README.ko.md) · [Changes](CHANGELOG.md) · [GPL-3.0-only](LICENSE)

An unofficial Chrome extension for building Ultimate Team squads from your club in the **English EA SPORTS FC Web App**. The extension panel supports English and Korean. No build, remote installer or separate account is required.

> **Read before installing.** [EA's rules](https://help.ea.com/en/articles/ea-sports-fc/fc-rules/) prohibit automation. Using this extension can lead to restrictions or bans. Submitting an SBC permanently consumes players. Quick selling removes an item for its discard value. The extension cannot reverse a submission, quick sell or pack opening. This project is independent of EA and has no approval or assurance against sanctions.

## Remembered settings

The same extension in the same Chrome profile remembers the OVR cap, use of tradeable cards and TOTW, active squad, Icon, Hero and individual player protection, repeat mode and count, market lookup, recommendations, platform, estimated prices and extra candidates. A blank or invalid numeric edit leaves the last valid setting in place.

Promo protection and pack settings are scoped to the club display name. A returning promo keeps your last choice. New promos start protected and protection never expires on a timer. Pack type, quantity, all-packs selection and routing are saved when edited. A missing pack type never falls back to all types. Restoring preferences does not confirm a pack run or a repeat submission.

## Daily check-in and the open SBC

- Find squad, repeat and daily check-in share the same OVR cap. Use the arrows or enter a whole number from 45 to 99. The last valid value carries over to your next session, including a previously saved 83. The cap starts at **78** only if no valid value is saved.
- When you manually submit players from **SBC Storage only** to a points SBC, the club list stays unchanged. The panel checks the confirmed total after the selection clears. A preview alone never confirms a submission. Mixed sources or an unclear club selection may still require review.
- Select **Run now** near the top to complete up to three remaining attempts each for Daily Bronze Upgrade and Daily Silver Upgrade. Automatic check-in on login is off by default. It requires the Home screen and does not trigger on a timer.
- Open a challenge in the English Web App. Check the detected SBC, set the maximum OVR and choose **Find squad**. If two clubs share a name, confirm the team and league first. Ratings and chemistry are estimates. A failed search can miss a valid squad.
- **Fill empty slots** places the proposed cards after confirmation. You submit the squad yourself. For a repeatable single challenge, start with an empty squad and choose a count or repeat until no squad is found. **Repeat & submit** and daily check-in submit automatically. They use regular cards only and keep five eligible common cards per tier.
- During placement, a compact list over the formation shows positions, ratings, player names and progress. Fold it to see more of the pitch. **Stop** stays available. It cannot undo a request already sent to EA.

## Club scans and player protection

1. **Rescan club** if an older inventory is flagged or incomplete. An automatic full scan starts only when there are no saved players. The extension reads special-card rarity from Player Bio when available. A **new** promo is one first seen in this club. Its EA release date may be earlier.
2. Full scans search OVR **99–84, 83–80, 79–75 and 74–45** separately. If a full page appears to be the last because Next is missing, the scan can retry that range in smaller parts. This reduces the chance of missing players. If you stop, the previous list stays saved. Resume in the same tab on that club’s player list or restart the scan.
3. In **Automation settings**, review tradeability and protection for the active squad, Icons, Heroes and individual promos. Unidentified specials stay excluded. An eligible special needs explicit permission, confirmed rarity and a manual SBC with no chemistry requirement. TOTW also requires a challenge that specifically asks for it.
4. Under **Tools**, you can refresh the nation, league and club database from the English filters. The bundled list works on first launch.

## SBC scores and the Transfer List

**Excl. active squad** shows the count and score remaining after removing cards marked as active in the last full scan. Other protected cards still count. Cards with matching attributes may be protected together, lowering the estimate. If you changed squads or never scanned the active squad, enable active squad protection and rescan your club. Previously verified scores are reused for matching cards.

1. Scan your club. Open an unfinished point SBC on the first **Club** page with no filters or selections. Choose **SBC scores → Read club scores**. The extension reads the pages, then returns to the first. **Last SBC list** shows the cards seen in that challenge. Eligibility and filters can change this number.
2. **My club** shows the saved roster including protected cards, excluding loans and holds. It may exceed what a specific SBC accepts. Expand **Special card breakdown** for promo subtotals already included in Special. An incomplete total shows verified cards over total cards and a + after the points.
3. **Check missing scores** opens My Club to read missing Player Bios. Use **Stop score scan** to interrupt. Scores, including Evolutions, come from visible EA values. These scans never submit, list or sell cards.
4. On **Transfer List**, use **Read scores on Transfer List** for a separate snapshot. Each available, unsold or listed player item counts, including duplicate copies. Sold items are excluded. Refresh after trading.
5. Select a player on the Transfer List to see a **FUTBIN** link. It opens a new tab showing all cards with the same rating, including higher-priced outliers. Only the OVR goes into the URL. Check the actual version and platform before deciding on a price.

For manual point submissions that reach or exceed the target, the extension also checks the named completion screen. It holds uncertain selections for review.

## Open packs and sort items

1. In the English Web App, open **Store → Packs → My Packs** or **Store → Unassigned Items**. Start with one pack to check your rules. Select a pack type or all eligible types and choose 1–999 packs or all available packs (up to 999 per run). The extension skips purchases, previews and player picks. It finishes the current items before opening the next pack.
2. For tradeable players, choose an OVR threshold from 45 to 99 and a separate action for each side. The default is **84** with **Club** on both sides. Club sends duplicates to the Transfer List. You can also choose Transfer List, Quick Sell or ask each time. Moving a card to the Transfer List leaves it unlisted.
3. For example, set **84 and above → Transfer List** and **below 84 → Quick Sell**. This includes 84 in the upper group. Automatic quick selling requires fresh consent for each run and a verified positive coin value. An OVR rule does not check market value. A low-rated card may be worth more than its quick sell price.

### Duplicates and full lists

- **Untradeable players** go to the club first, then SBC Storage. They are never quick sold. If a third copy cannot be stored, the run pauses. You can choose a point SBC to consume the matching **SBC Storage** copy. After confirmation and a verified result, the extension returns to Unassigned and tries to store the new copy. The club copy stays in place.
- **Tradeable players** pause for a decision when the Transfer List is full. Eligible options include a one-card quick sell or a point SBC. For a duplicate, a point submission uses the matching **Club** copy and then tries to keep the new copy. For a new player, the card goes to the club before submission. Check which card will be consumed.
- **Point SBCs** require you to choose a specific challenge and confirm one eligible card, its source and its points. If a matching card cannot be verified, the extension stops. It does not substitute another player. Protected players, loans, Evolutions, special cards and incomplete player records are excluded from automatic quick selling and point submissions. Recognized non-player items can only go to the club.
- **If the result is unclear**, check the actual pack, item destination or SBC score in the Web App before clearing a pending action. Stop prevents future steps. It cannot reverse actions already sent to EA. If a screen, card or action is unsupported, handle it manually.

## Inspect the code before installing

The files in this repository are the extension source. The versioned GitHub source archive can be loaded directly after extraction. Review the tag and changes before updating.

- [manifest.json](manifest.json) requests the storage permission and injects scripts on `https://www.ea.com/ea-sports-fc/ultimate-team/web-app/*` only. The extension can **read and operate that signed-in Web App**.
- [web.js](web.js) reads the page, navigates and performs actions. For irreversible actions, inspect `submitButton30`, `exchange30`, `confirm30` and `finish30`.
- [pack-panel.js](pack-panel.js) collects settings and confirmations. [pack-run.js](pack-run.js) applies the routing rules. [pack-web.js](pack-web.js) opens owned packs and handles individual items. [pack-points.js](pack-points.js) checks and submits one confirmed card to the selected point SBC.
- [repeat.js](repeat.js) controls limits. [ui.js](ui.js) handles confirmation, inventory and login settings. [solver.js](solver.js) ranks squads. [market.js](market.js) handles suggestions. [compact.js](compact.js) shows placement progress. [protection.js](protection.js) identifies special cards and checks protection settings.
- [toggle.js](toggle.js) handles the toolbar, the bundled [catalog.csv](catalog.csv) and local database. [language.js](language.js) and [runtime-en.js](runtime-en.js) translate panel text locally.
- [reference.js](reference.js) contains the 2026-12-26 English filter snapshot. [directory.js](directory.js) maps names to IDs. [ID-AUDIT.csv](ID-AUDIT.csv) compares the filters with the built-in 0.3.4 lookup, excluding optional local scans. The team picker includes national sides.

### Data and privacy

SBC Studio does not ask for credentials, read passwords or cookies, send telemetry, or download remote code. It has no developer-operated backend. Web App actions **do communicate with EA** through your normal session.

Chrome extension storage holds club display names, player lists, protections, settings, recent SBCs, pending changes, recent card activity and scan reports. The extension's IndexedDB stores the player catalog and prices. These stores are local to your browser profile. The language choice is independent of club data. Login automation uses the displayed club name. Avoid enabling it on shared profiles or if accounts share that name.

Clearing the club list leaves settings and the separate candidate database intact. Clear candidates separately in the price panel. Remove the extension to clear extension-owned storage. Never include credentials, session information, identifying screenshots or full inventory exports in a public issue.

Score observations are stored by club display name. Clearing the saved roster removes that club's per-card scores. Transfer List aggregates are stored separately.

## Install or update

1. Download **Source code (zip)** for the tag you reviewed. Extract the archive.
2. Open Chrome’s Extensions page, enable Developer mode, select **Load unpacked** and choose the folder containing `manifest.json`.
3. Open or refresh the English Web App. Use the language menu beside **SBC Studio**. The panel starts in English on every new installation. Your language selection is remembered across sessions.
4. Review max OVR and Automation settings. Check the proposed squad before submitting.

For an update, back up your current folder, keep any custom CSV separately, replace files in the original folder, reload the extension and refresh the Web App. Avoid loading two copies. Recheck settings after updates.

## Limits and recovery

- Search saved regular cards by player name, OVR, English nation, league or club. A shared club name may need a team selection for that requirement. Changing the team clears the plan. Recheck after reloading the tab.
- If placement by name fails for a regular player, the extension tries the exact OVR. If EA requires a gap, it accepts a one-point range such as 72–73 for a 73-rated player. It still checks the exact card before placement. If needed, it falls back to the quality filter.
- Optional market searches never bid, buy or list items. Send purchases to the club. **Sync recent arrivals** adds verified players from the first page sorted by Most Recent and keeps the rest of the list. Reopen the SBC afterwards. Rescan for older arrivals, missed cards or changes made elsewhere.
- The Web App count can lag. Completed scans use the cards found during that scan, even if the count differs. Check warnings if the club or protections cannot be verified. If a submission is uncertain, check the outcome in EA before resolving the hold.

## Test and report

With Node.js 24, run `node --test test.cjs "*.test.cjs"` in this folder. The tests simulate EA screens and card changes without connecting to your account. No npm install is needed.

For a bug report, include the extension version, Chrome version, UI language, SBC name, expected and actual results, and a redacted error message. If a submission is uncertain, do not repeat it just to reproduce a bug.

## License

Copyright © 2026 RRB. Licensed under the [GNU General Public License version 3 only](LICENSE). Distributed without warranty. EA and its product names belong to their respective owners.

### Verify a source archive

For archives containing [SHA256SUMS](SHA256SUMS), compare it with the file at the tag on GitHub. From the extracted directory run `sha256sum -c SHA256SUMS` in Git Bash or Linux, or `shasum -a 256 -c SHA256SUMS` on macOS. Verify before editing any files. Checksums detect differences. They cannot certify the safety or origin of the code.
