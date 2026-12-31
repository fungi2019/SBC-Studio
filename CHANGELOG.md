# Changes

## 0.4.4 · 2026-12-31

- SBC scores shows the remaining player count and points below the club total after excluding cards marked as active in the last club scan. It tracks missing scores among the remaining cards separately.
- Save repeat, TOTW, price and pack choices when edited. Keep explicit promo protection choices per club across refreshes and returning cards.
- SBC 점수에서 클럽 총점 아래에 활성 스쿼드 제외 장수와 점수를 표시합니다. 마지막 전체 수집의 활성 표시를 사용하며, 남은 카드의 점수 확인 여부를 별도로 집계합니다.
- 반복 방식·횟수, 이주의 팀 허용, 시세 및 팩 설정을 바꾸면 즉시 저장합니다. 프로모별 보호 선택은 클럽별로 보관하고 해당 카드가 다시 들어오면 적용합니다.

## 0.4.3 · 2026-12-31

- The last valid maximum OVR survives restarts. Manual point submissions can also be reconciled on the matching reward screen. A resolved card movement no longer leaves a separate warning behind.
- SBC scores shows club tiers, promo breakdowns, the last challenge list and a separate Transfer List snapshot. The selected transfer player links to the corresponding FUTBIN rating filter. Nested tool menus are indented.

- 마지막으로 설정한 최대 OVR을 유지합니다. 점수형 SBC의 마지막 제출을 같은 챌린지의 완료 화면에서도 확인합니다. 이미 처리한 카드 이동의 경고가 남는 문제를 수정했습니다.
- 클럽 등급별·프로모별 점수와 현재 SBC 목록, 이적 명단 점수를 구분합니다. 이적 명단에서 선택한 선수의 OVR에 맞춰 FUTBIN 시세 링크를 표시합니다. 보조 기능의 하위 메뉴를 들여쓰기와 세로선으로 구분합니다.

## 0.4.2 · 2026-12-31

- Changing the max OVR in settings leaves the message above the input in place. The settings shortcut shows the start of the section even with a long promo list.
- A completed scan shows one summary. A missing Web App total alone no longer triggers an unverified-card warning. A partial recovery can trigger a narrower search for the remaining gap.

- 자동화 설정에서 최대 OVR을 바꿀 때 입력칸 위의 안내 문구를 유지합니다. 프로모 목록이 길어도 사용 기준 버튼을 누르면 설정 첫 부분이 보입니다.
- 수집 결과를 한 곳에 표시합니다. 웹앱 총수량을 읽지 못했다는 이유만으로 미확인 카드 경고를 띄우지 않습니다. 중복으로 생긴 수량 차이가 일부만 해소되면 좁은 구간으로 다시 검색합니다.

## 0.4.1 · 2026-12-31

- The default OVR cap is 78. Numeric adjustments keep the panel anchored and save preferences separately from the club. Manual repeat results stay outside the daily check-in panel.
- Manual storage-only point exchanges keep the club inventory intact. A fresh matching score or a named reward can confirm progress. Mixed sources remain subject to review.
- Simple upgrades can return a validated minimum-cost squad before random search. Rare checks respect the required count and tier. Duplicate screen polling has been reduced.
- Recent arrivals and scan retries can recover confirmed promo data. Changing language preserves the selected pack and quantity in the same club.

- 최대 OVR 기본값을 78로 낮췄습니다. 숫자를 바꿀 때 패널 위치를 고정하고 설정을 명단과 분리해 저장합니다. 일반 반복 결과를 출석란과 분리했습니다.
- 스토리지 선수만 직접 제출한 점수형 SBC는 클럽 명단을 유지하고 누적 점수 또는 해당 보상 화면을 확인합니다. 출처를 구분할 수 없는 혼합 제출은 확인을 요청할 수 있습니다.
- 단순 업그레이드는 비용이 가장 낮은 후보가 모든 조건을 충족하면 즉시 반환합니다. 필요한 등급과 수량에 맞춰 레어 카드를 확인하고 중복 화면 판독을 줄였습니다.
- 최근 입고 및 재수집에서 확인한 프로모 정보를 반영하고, 같은 클럽에서 언어를 바꿔도 팩 종류와 수량을 유지합니다.

## 0.4.0 · 2026-12-31

- Full club scans use four OVR ranges (99–84, 83–80, 79–75, 74–45). A full page with no Next button can trigger a retry in smaller ranges. Stop and resume remain available.
- Daily check-in and the detected SBC appear near the top, with max OVR, repeat controls and Find squad. Placement uses a folding progress list over the pitch. Stop remains visible. Tools now contains the optional filter database refresh.
- Automation settings group protection for active squad players, Icons, Heroes and individual promos. Rescan once after upgrading to read Player Bio. “New” means first seen in this club. Unknown specials stay excluded. Only explicitly permitted specials with confirmed rarity may enter manual squads without chemistry requirements. Automatic runs use regular cards only.
- Removed the challenge lookup, practice mode and manual rarity buttons.

### 한국어

- 클럽 전체 수집을 OVR 99~84, 83~80, 79~75, 74~45로 나눕니다. 꽉 찬 페이지에서 다음 버튼이 사라지면 구간을 더 나눠 다시 검색할 수 있습니다. 수집 중지와 이어서 수집도 유지합니다.
- 출석, 자동 인식한 SBC, 최대 OVR, 반복 설정과 조합 찾기를 상단에 배치했습니다. 선수 배치 중에는 포메이션 위에 진행 목록이 뜨며 접어도 중지 버튼이 남습니다. 국적·리그·구단 DB 갱신은 보조 도구로 옮겼습니다.
- 자동화 설정에서 활성 스쿼드, 아이콘, 히어로와 개별 프로모를 보호할 수 있습니다. 업데이트 후 한 번 전체 갱신을 하면 선수 상세에서 희귀도를 확인합니다. 새 프로모는 해당 클럽에서 처음 확인한 프로모입니다. 미확인 특수 카드는 제외합니다. 사용을 허용하고 희귀도가 확인된 특수 카드는 조직력 조건이 없는 수동 조합에만 쓸 수 있습니다. 자동 진행은 일반 카드만 사용합니다.
- 챌린지 조회, 연습 모드와 수동 희귀도 반영 버튼을 없앴습니다.

## 0.3.8 · 2026-12-31

- Pack actions now use the same mouse press and release sequence as the squad editor. This covers Open, item selection and storage, returning to My Packs and the point SBC controls.
- If My Packs still shows the same packs after the timeout, the panel tells you to check the pack list and Unassigned. It keeps the hold and never repeats the request on its own.
- To resume after a hold, first check the actual pack count and unassigned items. Clear the hold only after checking the result. Sort any unassigned items before opening a new pack.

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
