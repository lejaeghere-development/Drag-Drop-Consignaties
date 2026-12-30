# Drankplanner – bug & refactor roadmap

Status: draft, 2026-12-28. Based on a read-only code review (frontend, game core, PHP backend)
and exploratory testing of guest mode on the local dev server (desktop 1600×900 and mobile 390×844).
No production systems were contacted.

## Legend

- **Status**
  - `fixed`: fixed in the working tree and re-tested in the browser (not deployed).
  - `verified-browser`: reproduced locally in the browser.
  - `verified-code`: confirmed by reading the code or data.
  - `reported`: found in code review, not independently re-checked yet.
- **Size**
  - `S`: under half a day.
  - `M`: 1–2 days.
  - `L`: more than 2 days.
- File references are `path:line` at the time of writing.

## Suggested order

| Phase | Theme | Why first |
|---|---|---|
| 0 | Security & secrets (backend) | Anyone on the internet can take over accounts, delete data and send mail today |
| 1 | Order correctness | Bugs that silently change or duplicate what the customer orders |
| 2 | Visible UI bugs | Broken visuals and flows that make the planner look unreliable |
| 3 | Catalog data | Wrong names, sizes and crates in the data |
| 4 | Refactors & tooling | Makes phases 1–3 safer and cheaper; can partly run in parallel |

Phase 0 needs coordination with hosting (credential rotation, removing files on the server)
and should be planned with the owner before any change is deployed.

---

## Phase 0 – Security & secrets

| ID | Issue | Where | Status | Size |
|---|---|---|---|---|
| S1 | **Account takeover / admin escalation without login (mass assignment).** The guest path updates the user row found by the posted e-mail, using every posted key as a column (`password`, `admin`, `tempCode`, …). | `api/data.php:46-50`, `api/libs/functions.php:276-279` | verified-code | M |
| S2 | **Password reset bypass.** `tempCode` goes straight into `where()`: `null` becomes `IS NULL`, an array becomes `IN (…)`. One request resets the password of a matching user. | `api/recover_password.php:10-14`, `api/FluentPDO/CommonQuery.php:51-55` | verified-code | S |
| S3 | **Unauthenticated address deletion.** If `addressID` is empty, `delete()` drops the WHERE, so the whole address table is deleted. The only check is "some row with this e-mail exists". | `api/update_address.php:64-72`, `api/FluentPDO/FluentPDO.php:90-97` | verified-code | S |
| S4 | **SQL injection via column names.** Keys from client JSON become unquoted identifiers in UPDATE/INSERT. | `api/data.php`, FluentPDO `UpdateQuery`/`InsertQuery` | reported | M |
| S5 | **Open mail relay + HTML injection.** The guest branch of `sendEmail.php` mails any recipient, with unescaped user fields in the HTML. The same applies to `sendEmail_backup.php`. | `api/sendEmail.php`, `api/sendEmail_backup.php` | reported | M |
| S6 | Known earlier issues. Status: verified-code (in an earlier session), except `update_hint_status.php` (reported). | see list below | verified-code | M |
| S7 | **Secrets in git.** SMTP password in 4 files (including the stale copy `src/mail/sendEmail.php`), DB credentials in `api/FluentPDO/FluentConfig.php`, DB dump with real user rows in `api/DB/deliveryves_count.sql`. Rotate all of them and move config outside the webroot. Purging git history is the owner's decision. | see text | verified-code (SMTP), reported (DB) | M |
| S8 | **Account claiming.** Registration without e-mail verification lets anyone claim guest rows. The `NEW_EMAIL` operation creates users without auth. The reset token is `rand(10000,99999)` with no expiry. Address IDOR exists in `data.php`, `UPDATE_RACKS` and `getAddresBasedCombination.php`. | `api/register_check.php`, `api/forgot_password.php`, `api/update_address.php` | reported | M |
| S9 | **Debug/backup scripts possibly deployed.** `test.php` dumps all users, `create.php` inserts rows, `sendEmail_backup.php` is a second relay, plus `functions2.php` and `.DS_Store`. Add `.htaccess` deny rules for `libs/`, `FluentPDO/`, `mailer/` and `DB/`. | `api/` | reported (deployment unknown) | S |
| S10 | **Session hygiene.** No `session_regenerate_id` after login. Cookie flags are not set. `logout.php` is called by the frontend but doesn't exist. User enumeration through error codes. No rate limiting on login, reset or mail. | `api/login_check.php`, `src/objects/api.js` | reported | M |
| S11 | **Unpinned third-party script loaded at startup** (`raw.githubusercontent.com/.../master`). The plugin is unused. | `src/scenes/Loader.js:68-72` | reported | S |
| S12 | **Self-XSS.** Free-text coffee items are rendered with `innerHTML`. | `src/objects/Rack.js:639-641` | reported | S |

Known earlier issues covered by S6:
- master password in `login_check.php:14`
- no auth on `fetchAllUsers.php`, `save_custom_info.php` and `update_info_status.php` / `update_hint_status.php`
- path traversal in `saveImage.php`
- unsalted MD5 passwords
- CORS `*`

## Phase 1 – Order correctness

| ID | Issue | Where | Status | Size |
|---|---|---|---|---|
| O1 | **Crates vanish after any delete.** `Global.canDispose` is set to true by the delete button and only reset by `Bin`, which is never created. After one delete, selecting and deselecting any crate deletes it from the rack and from `crateData`. Repro: place 3 crates, delete one with ×, then click another crate twice. Fix: reset the flag right after the removal. | `src/objects/Rack.js` (`checkIfCanRemoveForMobile`, `deleteSecondRack`) | fixed | S |
| O2 | **Duplicate orders.** "Verstuur" has no in-flight guard. Three clicks sent three `sendEmail.php` requests. | `src/objects/Register.js:214-264` | verified-browser | S |
| O3 | **Send failures are silent.** Network errors and 5xx responses are re-thrown and the user sees nothing. Only HTTP 400 shows "Er is iets misgegaan". | `src/objects/Register.js:265-281` | verified-browser | S |
| O4 | A crate that is selected when the user presses skip/"Klaar" is missing from the order, because selecting already empties its slot. | `src/objects/Rack.js:2152-2243`, `src/objects/Header.js:922-940` | reported | S |
| O5 | Clicking during the 150/350 ms tweens can leave a crate "selected" while its old slot stays `taken`. Moving it then duplicates its bottles in the order. | `src/objects/Rack.js:2161,2728` | reported (likely) | M |
| O6 | **Old saved layouts can load the wrong product.** 12 `bottle_key_old` values map to more than one product (for example `JUPILER` → 25cl and 33cl, `PEPSI_MAX` → 20cl and 1L, `Bottle-ORDAL-MINERAAL-PLAT` → 100cl and 20cl). `resolveBottleKey` takes the first match. | `src/objects/bottle-group.js` (`resolveBottleKey`), `bottle-data/bottles.json` | verified-code | M |
| O7 | **Drinks disabled by the admin still appear** in category and sub-category lists, because `triggerSearch` skips the `customData` filter that `curateDrinks` applies. | `src/objects/SearchBox.js:190-208` vs `:27-36` | verified-code | S |
| O8 | Sending mutates live state: `sendEmail` replaces custom keys in `Global.crateData` with display names. | `src/objects/api.js:276-291` | verified-code | S |
| O9 | The "previous stock" snapshot is taken 700 ms after creation by timer and can run before the saved layout is prefilled, which empties the "vorige drankvoorraad" in the mail. | `src/objects/Crate.js:67-69`, `src/scenes/Game.js:548-550`, `src/objects/Rack.js:1354-1358` | reported (suspicion) | M |
| O10 | Prefill drops saved crates on shelf 4 of every rack when rack1 is hidden. The check is meant only for the Leeggoed slot. | `src/objects/Rack.js:1371-1372,1441-1443` | reported | S |
| O11 | Deselecting the half-width Leeggoed crate marks both shelf halves `taken`. | `src/objects/Rack.js:1684-1690` | reported | S |
| O12 | **Switching to a mixed crate while a bottle flies breaks the crate.** The auto-drop timer for a picked bottle wasn't cancelled when the bottle was removed (`bottle:remove`, e.g. picking "Mixed krat" within 1.5 s). It then threw `TypeError … reading 'indexOf'` in `Crate.checkOnDrag`. The timer also set `Global.crateCanBeDragged = true` for every bottle, so a half-filled mixed crate could be dropped on the rack. Likely cause of the "crate in crate" that isn't counted or labelled, and of mixed sets with the wrong bottles (seen in production on 2026-12-28). Fix: cancel the timer in `removeBottle`, ignore a removed bottle, and leave `crateCanBeDragged` to `Crate.enableCrateToDrag`. | `src/objects/Bottles.js:40-48,88-104` | fixed | S |
| O13 | All 33 drinks with 12 per crate get a 24-crate visual (`crate_category: 24`). A plan is ready, waiting for a decision. | `src/objects/SearchBox.js`, `bottle-group.js`, `Crate.js`, `Rack.js` | verified-browser | M |
| O14 | The order form and forgot-password page reject valid e-mail addresses with a TLD longer than 3 letters (`.info`, `.brussels`) and phone numbers with spaces. | `src/objects/Register.js:165,179`, `src/forgotPassword.js:61` | reported | S |
| O15 | `calculateScore` has no error handling around the screenshot, so a failure leaves the final loader on screen. | `src/scenes/Game.js:653-668` | verified-code | S |

## Phase 2 – Visible UI bugs

| ID | Issue | Where | Status | Size |
|---|---|---|---|---|
| U1 | **"Bak in bak": crate stuck small.** `onDragStart` stored the current (mid-tween) scale as the rest scale, and `killAllTweens` only killed the tweens of the main object. Fix: use the fixed rest scale (`scaleFact * 0.7`), kill the tweens of every crate part, and ignore clicks on a crate while it animates. | `src/objects/Rack.js` (`onDragStart`, `killAllTweens`, `onRackCrateClick`) | fixed | S |
| U1b | **Crate keeps growing with fast clicks** (often the big 24-crate, sometimes a crate other than the clicked one). The select tween wasn't stopped on deselect, so the crate stayed at ×1.2 and that became the next "rest" scale. All crates also shared one `this.scaleObj`. Fix: each crate has its own scale object, and all of its tweens are killed before a new one starts. | `src/objects/Rack.js` (`getCrateScaleObj`, `resetCrateOnRack`, `rearrageOnShelf`) | fixed | S |
| U1c | **Crate becomes invisible after quick clicks on several crates.** The mask was placed at the shared `this.highlight`, which another crate's deselect had moved meanwhile, so the crate was clipped away while still in `crateData`. Fix: position the mask from the crate itself, as `onResize` already did. | `src/objects/Rack.js` (`addCrateMask`) | fixed | S |
| U2 | The address field stays red after it is filled: the code checks `comments.length` instead of `address.length`. | `src/objects/Register.js:200-205` | verified-browser | S |
| U3 | The shared `this.scaleObj` across crates can leave the previous crate enlarged by ×1.2. Fixed together with U1b. The shared `this.shrinkFact` (bottle spacing during tweens) is still shared. | `src/objects/Rack.js` | fixed (scale), open (`shrinkFact`) | S |
| U4 | `rack:bring_top` (hint) sets every rack child to depth 1200 and never restores it, so bottles draw over crate fronts and labels. | `src/objects/Rack.js:52,820-824,968` | reported | S |
| U5 | Rack labels overlap, and the label of a right-half crate on rack2 runs off the right edge (e.g. "SPA REINE 1.5L (6)"). A clicked crate drops below its shelf. | `src/objects/Rack.js` (`showTag`) | verified-browser | M |
| U6 | `onResize`: the 6-crate bottle offset is missing (bottles jump up). Each crate is processed twice and creates new mask graphics on every resize, which leaks. | `src/objects/Rack.js:3119-3199` | reported | M |
| U7 | The hint overlay isn't resized. Typo `hintTwn` vs `hintTwn1` leaves an endless tween running. | `src/objects/Hint.js:132` | reported | S |
| U8 | `crate:remove` is handled twice. The delayed `clear()` can remove a crate created within 150 ms. | `src/objects/Crate.js:26,39` | reported | S |
| U9 | `snapshotArea` receives an absolute y as height, so the stored order screenshot is cropped wrongly. | `src/scenes/Game.js:342-346` | reported | S |
| U10 | English UI text: "Drink doesnt exist" / "ADD" (search) and "Click on empty slots to place the crate." (hint). | `src/objects/SearchBox.js`, hint text | verified-browser | S |
| U11 | Coffee items show "NAME - - 20/crate" (empty volume). | `bottle-data/bottles.json`, `src/objects/SearchBox.js` | verified-browser | S |
| U12 | After placing a mixed crate, the full suggestion list opens over the rack. | `src/objects/SearchBox.js` | verified-browser | S |
| U13 | After a fast double-click on an empty slot, the shelf counter lagged behind (0/7 with one crate) until the next placement. | `src/objects/Rack.js`, `src/objects/Header.js` | verified-browser (once) | S |
| U14 | Mobile (390×844): the selected crate ends up partly below the visible area. | `src/objects/Crate.js` (positioning) | verified-browser | S |
| U15 | Typing ignores the chosen sub-category. Some sub-category buttons match nothing ("Lactosevrij"), and "Lager" (Asahi) has no button. | `src/objects/SearchBox.js:52-92`, `index.html` | reported | S |
| U16 | Admin "Custom crate" page: images point to `singles/` instead of `singles/v2/` (almost all broken), and 6-crate drinks can't be toggled. | `src/customCrate.js:16,25` | verified-code (path) | S |
| U17 | Address book: `innerHTML +=` drops click listeners. Delete and save ignore server failures. The rack count is hardcoded to 2. | `src/addressBook.js:130,194,338-402` | reported | M |
| U18 | Login, register and password pages lock up after a network error (no try/catch, the busy flag stays set). The "Register Now" links are dead. | `src/login.js`, `src/register.js`, `src/forgotPassword.js`, `src/recoverPassword.js`, `src/changePassword.js` | reported | S |
| U19 | The loader hangs forever if `bottles.json` fails to load. | `src/scenes/Loader.js:94-96` | reported | S |
| U20 | A single dragged bottle uses the uncropped image. | `src/objects/Crate.js` / `Bottles.js` | verified-browser | S |
| U21 | **Sub-category buttons are cut off.** `.sub_categories` is limited to `35vw` and scrolls sideways with a hidden scrollbar. With "bier" selected, only 6 of 12 sub-categories are fully visible: "Alcoholvrij" (17 drinks) is cut, and Streekbier, Trappist, Andere, Fruitbier and IPA are invisible. Frisdrank (10) and fruitsap (8) are probably affected too. **Todo (postponed):** replace the button row with a native `<select>` styled as a yellow pill, first option "Alle soorten", for all categories. Fill it from the existing `.sub` elements in `index.html`. On change, set `subType` and call `triggerSearch()`; reset it in `hideSearch`. | `src/style.scss:1043-1064`, `index.html:240-370`, `src/objects/SearchBox.js:101-168,236-248` | verified-browser | S |
| U22 | **Waiting crate can't be placed after deleting a crate.** Select a drink (a filled crate waits to be placed), then select a crate on the rack and delete it with ×. `checkIfCanRemoveForMobile` hid every clickable slot, including the empty slots for the waiting crate, so it could no longer be placed. Fix: call `showSlotsForWaitingCrate()` after the removal, as deselect and move already do (`ec01e9d`). Reported by the owner on 2026-12-30. | `src/objects/Rack.js` (`checkIfCanRemoveForMobile`) | fixed (code; not re-tested in the browser) | S |
| U23 | **"Racks are full" message after select/deselect on a loaded full layout.** While a saved layout loads, `rackFullInfoShown` is true; 1 s later it was reset to false regardless of the layout. Selecting a crate empties its slot, deselecting fills it again, and `updateSkipFrame` then showed the "Proficiat" message. Fix: after loading, arm the message only if empty slots remain (`!Global.isEmptyRemains`). Reported by the owner on 2026-12-30. | `src/scenes/Game.js` (`resetRackDefaultVal`), `src/objects/Rack.js` (`updateSkipFrame`) | fixed (code; not re-tested in the browser) | S |

## Phase 3 – Catalog data

| ID | Issue | Status | Size |
|---|---|---|---|
| D1 | `bottle-data/bottles.json` differs from `final-drinks-catalog-latest.xlsx` on 97 attributes; "INEX HALFVOL 100CL" is missing from the JSON. A script that generates the JSON from the spreadsheet would prevent drift. | verified-code | M |
| D2 | 15 duplicate Tonissteiner keys (with and without `-a`). | verified-code | S |
| D3 | Mixed volume formats (`27,5CL` vs `27.5CL`, `100CL` vs `1L`, e.g. "LOOZA APPEL 100CL"). | verified-code | S |
| D4 | 2 uppercase keys. | verified-code | S |
| D5 | Empty coffee `volume`/`sub_type`. | verified-code | S |
| D6 | Spa Fruit Strawberry: the data says glass 25CL, but the image is PET. | verified-code | S |
| D7 | 20 orphan images in `assets/bottles/singles/v2`. | reported | S |
| D8 | `Final-JSON/bottles.json` is stale and invalid; remove it. | verified-code | S |
| D9 | Custom ("ADD") drink objects get fixed, inconsistent values (`crate_category: 6`, `total_bottles: 24`, `type: 'water'`). | reported | S |

## Phase 4 – Refactors & tooling

| ID | Refactor | Why | Size |
|---|---|---|---|
| R1 | **Build hygiene.** Stop tracking `dist/` (868 files) and add it to `.gitignore`. Fix the `build:prod` typo (`-p--mode`). Add `--openssl-legacy-provider` to the build scripts (or upgrade). `-p` always selects the live API, and `GitRevisionPlugin` is never instantiated (output goes to a literal `dist/[git-revision-hash]/`). | Builds are broken or misleading today | S |
| R2 | Upgrade the toolchain (webpack 5 or Vite) and remove EOL/unused dependencies: jquery (imported, unused), webfontloader, uuidv4 (→ `crypto.randomUUID`), the Phaser 2 `expose-loader` rules. Move axios to `dependencies`. | Security advisories, Node 17+ compatibility | M |
| R3 | One `post(endpoint, payload)` helper in `api.js` with uniform error handling. | Fixes O3, U17, U18 at the root; replaces about 20 copies | M |
| R4 | **`Rack.js` cleanup.** `setSlot`/`clearSlot` helpers for `Global.crateData` (more than 15 copies), one `layoutCrate()` for bottle positions (about 6 drifted copies), per-crate tween state, splitting the ~340-line `checkToPlace` into place/restore/dispose/prefill, removing the dead drag code and the `(Global.isMobile \|\| true)` constructs, named constants instead of magic numbers. | Most game bugs come from this file | L |
| R5 | One shared search/filter function in `SearchBox.js` (duplicated 4×). | Fixes O7, U15 | S |
| R6 | Shared form validators (3 e-mail regexes today). Use `createElement`/`textContent` instead of `innerHTML`. | Fixes O14, S12, U17 | M |
| R7 | **Backend foundation.** Config outside the webroot (env), a `bootstrap.php` (DB, session cookie flags, `display_errors=0`, CORS for own origin), `require_login()`/`require_admin()`, plain PDO prepared statements with column allow-lists (replace the modified FluentPDO), a single escaped `send_mail()` helper, upgraded PHPMailer. | Prerequisite for fixing S1–S10 properly | L |
| R8 | Delete dead code and files: `src/objects/api2_old.js`, `src/mail/`, `Final-JSON/`, `.DS_Store`, code after `return false` in `src/game.js`, large commented-out blocks. | Less confusion | S |
| R9 | Tests. Extend the Node tests (crate quantities, search filter, `resolveBottleKey`, `crateData` helpers). Later, a small browser smoke test of place/move/delete/send against the local dev server. | Safety net for R4 | M |

### Plan for splitting `Rack.js`

`Rack.js` is about 3,000 lines in one class:
- 93 direct `Global.crateData[...]` mutations, 22 event listeners and 12 `setTimeout`s.
- Very large functions: `checkToPlace` (~340 lines), `addCrateOnShelf` (~300), `init` (~370) and `onResize` (~340).

Most instability comes from shared mutable state across crates and from treating the current
sprite state as the truth. Split it step by step, with a working app and a separate commit after each step:

1. **Stabilise select/deselect.** Done: O1, U1, U1b, U1c.
2. **Safety net.** A repeatable browser smoke test (place, move, swap, delete, mixed crate, save, fast clicking). Either Playwright (needs an approved `npm install`) or a fixed manual checklist.
3. **Remove the dead drag code** (`checkOnDrag`, `checkForRackPlacement`, `onBottleDrag`, the crate branches of `onDragEnd`, about 400 lines), with no behaviour change.
4. **`rack/slots.js`.** Pure `getSlot`/`setSlot`/`clearSlot`/`isShelfFree`/`countFilled` with Node tests. Route all `crateData` mutations through it.
5. **`rack/layout.js`.** Named constants and a single `layoutCrate()` for bottle positions (fixes U6/U20 drift).
6. **`rack/RackCrate.js`.** One object per crate (back, front, channels, bottles, mask) with its own tween state and `place`/`select`/`deselect`/`moveTo`/`dispose`/`relayout` methods. This removes `this.crate`, `this.crateFront`, `this.highlight` and `this.shrinkFact` as shared state.
7. **Split out** `rack/selection.js` (click/swap/move/delete state machine with an input lock), `rack/labels.js`, `rack/koffie.js`, `rack/navigation.js` and `rack/prefill.js`. `Rack.js` becomes a thin orchestrator.

Steps 6–7 touch logged-in flows (prefill, multiple racks, `rack1Visible`). These need a local PHP/MySQL
backend and anonymised examples of saved `combination` data before they're changed.

## Open questions for the owner

1. 12-per-crate drinks: should a 12-crate take a half shelf or a full shelf? The code currently treats it as a full shelf (O13).
2. Mixed 24 crate currently accepts 50cl bottles (e.g. Fanta Lemon 50CL). Is that intended?
3. Which files are actually deployed on the server (`test.php`, `create.php`, `sendEmail_backup.php`, `api/DB/`)? Which production `*.php` pages exist (`login.php`, `index.php`, `logout.php`)? They aren't in the repo.
4. Should git history be purged of the committed secrets and the user dump, or is rotating the credentials enough?
5. Should existing saved racks be migrated when keys or crates change (O6, O13), or left as they are?

## Not covered

- Login, address book and registration flows were not run (no local PHP/MySQL). They were reviewed from code only.
- Production configuration (php.ini, deployed files, DB schema of `deliveryves_address` / `deliveryves_custom_crate`) is unknown.
- Dependency CVE audit (`npm audit`) was not run, because it needs network access.
