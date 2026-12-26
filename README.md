# SBC Studio 0.3.6

[한국어 안내](README.ko.md) · [Changes](CHANGELOG.md) · [GPL-3.0-only](LICENSE)

An unofficial Chrome extension for building Ultimate Team squads from your club in the **English EA SPORTS FC Web App**. The extension panel supports English and Korean. No build, remote installer or separate account is required.

> **Read before installing.** [EA's rules](https://help.ea.com/en/articles/ea-sports-fc/fc-rules/) prohibit automation. Using this extension can lead to restrictions or bans. Automatic submission permanently consumes players. This project is independent of EA and has no approval or assurance against sanctions.

## What each action does

| Action | Effect |
| --- | --- |
| Scan club | Navigates the Web App and reads visible player cards. Active squad protection is on by default. |
| Sync recent arrivals | Opens the club and checks only the first page sorted by Most Recent. Adds verified new players and keeps the rest of the inventory. |
| Update nations, leagues and clubs | Optional refresh from EA's English filters. The bundled list works on first launch. |
| Choose between clubs with the same name | Select the side and league for each ambiguous club. The selected ID applies only to that club requirement. Other squad slots remain open to either side. |
| Find squad | Uses saved players. A full scan starts automatically only when the saved inventory is empty. Purchase suggestions are optional. |
| Fill empty slots | Places players in the editor after confirmation. Final submission stays manual. |
| Repeat and submit | After confirmation, submits eligible squads up to your count or until the solver stops finding squads. |
| Daily upgrades | Optional. Only Daily Bronze Upgrade and Daily Silver Upgrade, up to three remaining runs each. Automatic login runs are off by default. |
| Market price check | Optional Web App searches. The extension does not bid, buy, sell, or open packs. |

## Inspect the code before installing

The files in this repository are the extension source. The versioned GitHub source archive can be loaded directly after extraction. Review the tag and changes before updating.

- [manifest.json](manifest.json) requests the storage permission and injects scripts on `https://www.ea.com/ea-sports-fc/ultimate-team/web-app/*` only. The extension can **read and operate that signed-in Web App**.
- [web.js](web.js) reads the page, navigates and performs actions. For irreversible actions, inspect `submitButton30`, `exchange30`, `confirm30` and `finish30`.
- [repeat.js](repeat.js) controls limits. [ui.js](ui.js) handles confirmation, inventory and login settings. [solver.js](solver.js) ranks squads. [market.js](market.js) handles suggestions. [data.js](data.js) contains preset examples.
- [toggle.js](toggle.js) handles the toolbar, the bundled [catalog.csv](catalog.csv) and local database. [language.js](language.js) and [runtime-en.js](runtime-en.js) translate panel text locally.
- [reference.js](reference.js) contains the 2026-12-26 English filter snapshot. [directory.js](directory.js) maps names to IDs. [ID-AUDIT.csv](ID-AUDIT.csv) compares the filters with the built-in 0.3.4 lookup, excluding optional local scans. The team picker includes national sides.

### Data and privacy

SBC Studio does not ask for credentials, read passwords or cookies, send telemetry, or download remote code. It has no developer-operated backend. Web App actions **do communicate with EA** through your normal session.

Chrome extension storage holds club display names, player lists, protections, settings, recent SBCs, pending changes, recent card activity and scan reports. The extension's IndexedDB stores the player catalog and prices. These stores are local to your browser profile. The language choice is independent of club data. Login automation uses the displayed club name. Avoid enabling it on shared profiles or if accounts share that name.

Clearing the club list leaves settings and the separate candidate database intact. Clear candidates separately in the price panel. Remove the extension to clear extension-owned storage. Never include credentials, session information, identifying screenshots or full inventory exports in a public issue.

## Install or update

1. Download **Source code (zip)** for the tag you reviewed. Extract the archive.
2. Open Chrome’s Extensions page, enable Developer mode, select **Load unpacked** and choose the folder containing `manifest.json`.
3. Open or refresh the English Web App. Use the language menu beside **SBC Studio**. The panel starts in English on every new installation. Your language selection is remembered across sessions.
4. Review max OVR, tradeability, protected names and active squad protection. Check a proposed squad before deciding whether to submit.

For an update, back up your current folder, keep any custom CSV separately, replace files in the original folder, reload the extension and refresh the Web App. Avoid loading two copies. Recheck settings after updates.

## Limits and recovery

- Only English EA labels are recognized. The solver estimates chemistry and ratings. A failed search can miss a valid squad.
- Search saved regular players by name, OVR, English nation, league or club. For example, Scotland identifies the nationality. Other SBC wording may still be unsupported.
- A badge or league qualifier resolves a shared club name directly. Otherwise, check the team selector under the challenge and choose a league before using **Find squad**. For Manchester City, the Premier League team has ID 10 and the Barclays WSL team has ID 116017. For SL Benfica, Liga Portugal has ID 234 and Liga Portugal Feminino has ID 131358.
- You can change a preset choice. Selections apply to the same club account, challenge, formation and requirements in this tab until reload. Changing a team clears the plan. The card counts show how many cards on file pass individual filters. Positions, chemistry and the five-card reserve still apply when building a squad.
- After a purchase, send the player to the club. A listing, bid or purchase alone does not add a player. If a player is missing, select **Sync recent arrivals** and reopen your SBC. Tradeable players still require your permission to be used. A player outside that first page may require a manual rescan.
- Batch runs start with an empty squad and require one repeatable challenge. They keep five eligible common cards per tier and exclude loans, Evolutions, active and special cards. Check the list after club or active squad changes.
- Stop interrupts future steps. A submitted squad cannot be restored. If the receipt is uncertain, the app holds those cards and stops. Verify the actual outcome before resolving the pending entry.
- Full club scans run automatically only with zero saved players. This applies to single searches, repeat runs and daily upgrades. Confirmed arrivals and submissions update the saved list. Use **Rescan club** to pick up missed pack items or changes made on another device. If the club or player protections cannot be verified, review the warning before continuing.
- **Allow TOTW only when required** gives permission to use Team of the Week players in a squad that requires them. When needed, the panel checks the filtered results and remembers which saved cards match. It skips this search if enough eligible TOTW cards are already known. Automatic submission still excludes TOTW challenges.
- The Web App player count can lag. A scan follows the player list to the last page and saves the cards it found even if the count differs. Only verified cards can enter squads. Missing cards are never filled in from the old list.
- If the scan stops early, the previous list stays saved. Resume on the same club’s player list or restart the scan. If a submission is still pending, check the result before confirming or cancelling the hold.
- Daily login runs require the Home screen. They do not run on a timer or start when a reset occurs in an already open tab.

## Test and report

With Node.js 24, run `node --test test.cjs language.test.cjs scan.test.cjs scotland.test.cjs directory.test.cjs directory-scan.test.cjs team-choice.test.cjs` in this folder. The tests simulate EA screens and card changes without connecting to your account. No npm install is needed. See [Changes](CHANGELOG.md) for the scope of live testing.

For a bug report, include the extension version, Chrome version, UI language, SBC name, expected and actual results, and a redacted error message. If a submission is uncertain, do not repeat it just to reproduce a bug.

## License

Copyright © 2026 RRB. Licensed under the [GNU General Public License version 3 only](LICENSE). Distributed without warranty. EA and its product names belong to their respective owners.

### Verify a source archive

The release includes [SHA256SUMS](SHA256SUMS) for the distributed code, manifest, tests, empty catalog, license and guides. Compare it with the file at the tag on GitHub. From the extracted directory run `sha256sum -c SHA256SUMS` in Git Bash or Linux, or `shasum -a 256 -c SHA256SUMS` on macOS. Verify before editing any files. Checksums detect differences. They cannot certify the safety or origin of the code.
