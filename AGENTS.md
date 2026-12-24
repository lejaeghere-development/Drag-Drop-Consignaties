# Drag-Drop-Consignaties (Deliveryves drankplanner) — working agreement for AI agents

Project: the Deliveryves "krattenrek" drink planner. Frontend: Phaser 3 + plain JS/SCSS built with
webpack 4 (`src/`, HTML pages in the repo root). Backend: plain PHP + MySQL (`api/`, FluentPDO,
PHPMailer). Drink catalog: `bottle-data/bottles.json` (source spreadsheet:
`final-drinks-catalog-latest.xlsx`), bottle images in `assets/bottles/`.
Production runs at `https://drankplanner.deliveryves.be/krattenrek/`.
Talk to me in Dutch. Code, commit messages and technical docs stay in English.

## Hard rules (these override everything else)

1. **Never commit, push or otherwise change Git state.** No `git add/commit/push/pull/merge/rebase/
   reset/revert/stash/cherry-pick`, no branch or tag changes. I review and commit everything myself.
   Always end an implementation with a proposed commit message (subject line + short body).
2. **Investigating is not implementing.** If I ask to investigate, analyse, explain, review or
   "look into" something: change no code and no files. Report findings and propose changes
   (what, why, which files, rough diff). Implement only after I explicitly say so.
3. **Change only what was asked.** No refactors, renames, extra configurability, cleanup or
   "while I'm here" fixes. Mention other problems separately; don't fix them.
4. **Never change production, hosting, databases or my machine yourself.** Give me the exact command,
   explain why, and wait for the output. This includes everything under "Dangerous commands".
   You may ask whether you may run it yourself; do so only after my explicit yes for that command.
5. **An instruction like "do it yourself" applies only to the specific action I named,** in that
   moment. It is not a general permission for later steps.
6. **Never modify tracked files temporarily** (for experiments, A/B checks or to reproduce old
   behaviour). Use a copy in a scratch directory outside the repo.

## Allowed without asking
- Read-only inspection: reading files, `git status/diff/log/show`, grep, listing directories.
- Local builds and tests that only produce disposable artifacts (`npm test`, `npm start` dev server).
- Writing scratch files outside the repo.
- After an explicit go-ahead for an implementation: editing source files within the agreed scope.

## Dangerous commands (give me the command; you may ask permission to run it yourself)
- Production: any request to `https://drankplanner.deliveryves.be/` that writes or sends something.
  `sendEmail.php` sends real e-mails, `saveImage.php` writes files on the server, `register_check.php`,
  `update_*.php`, `save_custom_info.php` and the password endpoints change live data.
  Local development must use the local API (`/api/`, see `webpack.config.js`), never the live URL.
- Hosting: uploading or deploying builds (`dist/`), FTP/SSH sessions, file changes on the server.
- Database: any SQL that writes, creates users or changes schema; importing or restoring dumps.
- Machine: `npm install`/`npm ci`, `winget`, installing PHP/MySQL/Docker, editing tool configs.

## Secrets
- Never hardcode, print, log, copy or commit secrets: passwords, tokens, keys, connection strings,
  `.env` files, SMTP or database credentials.
- Use the project's existing configuration mechanism. No silent fallback values for required
  settings; fail clearly instead.
- Known issue: SMTP credentials are currently hardcoded in `api/sendEmail.php`,
  `api/forgot_password.php` and `api/sendEmail_backup.php`. Do not copy or repeat them.

## Production data (read-only)
There is no agreed read-only access route to production data. Do not read production data
(database, uploaded files, mail logs) unless I set one up and agree for that session.

## How to work
- Verify before claiming: APIs, config keys, file contents and behaviour come from the code,
  docs or read-only commands, not from memory. If you couldn't verify something, say so.
- Simplest solution that solves the actual request; follow existing patterns in the repo.
- If a request is ambiguous or a choice affects correctness, cost, security or production: ask first,
  with a recommendation.
- Before larger work (more than a few files, new classes, research runs): give a short plan and wait.
- Commands for me: single-line and copy-ready where possible; say which shell (PowerShell or WSL Bash)
  and never mix their syntax.
- Be concise and direct: report changes, validation, blockers and actions for me; separate verified
  facts from assumptions; no long explanations of obvious decisions.

## Local development
- `npm start` runs the webpack dev server on http://localhost:8080 (needs the
  `--openssl-legacy-provider` flag on Node 17+, already in the script). Guest mode works without PHP.
- API calls go to `/api/`, proxied to `API_PROXY_TARGET` (default `http://localhost:8000`).
- `npm test` runs the Node tests in `tests/`.

## When you finish
Summarise: what changed, which files, what you validated (and how), what you could not validate,
which commands I should run myself, and a proposed commit message. Never deploy, publish or release.
