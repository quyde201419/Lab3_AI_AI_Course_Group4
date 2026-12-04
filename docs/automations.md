# Automations (Lab 05)

All tools live in the repo (project scope) so everyone who clones it gets them:
`.claude/commands/test-and-fix.md`, `.claude/agents/code-reviewer.md`, `.mcp.json`.

## How we chose them (Part A)

Repeated work from Lab 03–04 (`docs/notes/`, PR descriptions, commit history):

| Repeated task | Times (Lab 03–04) | Manual time each | Tool |
|---|---|---|---|
| Run tests, read the failure, fix the source, run again | every step of US-02/03/04 | ~8 min (estimate) | `/test-and-fix` (slash command) |
| Review the branch diff before opening a PR (AC coverage, validation, leftover `console.log`) | 5 PRs | ~10 min (estimate) | `code-reviewer` (subagent, read-only) |
| Open the browser and click through the main flow after a UI change | after every UI step | ~3 min (estimate) | Playwright MCP |

Manual times are our estimates from Lab 03–04 (not stopwatch-measured); tool times below are measured from Claude Code's own timer.
| Write the PR description from the diff | 5 PRs | – | not automated this time |

---

## 1. `/test-and-fix` (slash command)

**Goal** – Replaces the loop "run tests → read the failure → find the file → fix → run again" that we did after almost every step in Lab 03–04.

**Design**
- Type: slash command, `.claude/commands/test-and-fix.md`
- Input: optional test file or pattern (`$ARGUMENTS`)
- Output: one line per failure, a table *failing tests → cause → fix*, the files changed, what could not be fixed
- Tools allowed: `Bash(npm test *)`, `Bash(npx vitest run *)`, `Read`, `Grep`, `Glob`, `Edit` – only what the loop needs
- Why a command (not a subagent): fixes happen in the main session, so we see every edit in the diff right away.

**How to run it**
```
/test-and-fix                         # whole suite (server + client)
/test-and-fix tests/events.test.ts    # one server test file
```
Requirements: `npm install` done; Claude Code started in the repo root (restart it once after pulling this branch).

**Before vs. after** (trial on 2026-12-04)

Planted bug: in `POST /api/events` changed `res.status(400)` to `res.status(200)` → 5 US-01 AC2 tests red.

| | Manual | With `/test-and-fix` |
|---|---|---|
| Time to green | ~8 min (estimate) | **22 s** ("Baked for 22s") |
| Result | – | found all 5 failures, named the cause, changed 1 line back to 400, 50 server + 8 client tests green |
| Test files touched | – | none (`git diff -- server/tests e2e` empty) |

A first run on a clean tree reported "All tests passed … Nothing needed fixing" in 16 s and changed nothing.

**Safety**
- Must NOT edit `server/tests/`, `e2e/` or `*.test.ts(x)` → stated in the prompt; we check with `git diff -- server/tests e2e` after each run.
- At most 3 fix/re-run rounds → no endless loop.
- Only `npm test` / `npx vitest run` are pre-approved by `allowed-tools`.
- **Known gaps:**
  - "Do not edit tests" is a prompt rule, not a hard block (the command has `Edit`).
  - Our trial ran in Claude Code **auto mode**, so other commands were approved by Claude Code's classifier, not by a person. Stricter: switch to default mode (Shift+Tab) to approve each command.
  - `npm test` writes to `server/prisma/test.db` (never `dev.db` – a guard test stops the run otherwise).

---

## 2. `code-reviewer` (subagent)

**Goal** – Replaces our manual pre-PR checklist (read every line, check each AC has a test, look for missing validation and leftover `console.log`).

**Design**
- Type: subagent, `.claude/agents/code-reviewer.md`, own context window (does not fill the main chat)
- Input: the current branch (`git diff main...HEAD`), `docs/PRD.md`, `CLAUDE.md`
- Output: `[HIGH/MED/LOW] file:line - problem - suggested fix`, ending with `Ready for PR: yes/no`
- Tools: `Read, Grep, Glob, Bash` – **no `Edit`, no `Write`**
- Why a subagent: a reviewer role with its own small tool set; only the findings come back.

**How to run it**
```
@agent-code-reviewer review my branch before I open the PR
```
(or "Use the code-reviewer subagent on my branch."). Restart Claude Code once after pulling, so `.claude/agents/` is loaded.

**Before vs. after** (trial on 2026-12-04)

Planted in a temporary commit: a debug `console.log` and an unvalidated `?limit=` query parameter in `GET /api/events`.

| | Manual | With `code-reviewer` |
|---|---|---|
| Time | ~10 min (estimate) | **23 s** |
| Findings | – | **HIGH** `events.ts:15` `?limit` not validated, with 4 concrete cases (`abc` → empty list, `-2` drops the last two, `2.5` → 2, `0` ignored) – all 4 checked and true · **HIGH** no user story for `limit` · **MED** no tests for `limit` · **LOW** `npm test` is not strictly read-only (writes test.db) |
| `console.log` | – | **HIGH** `events.ts:16` – quoted `console.log("events found:", matching.length);`, cited the CLAUDE.md rule, fix: delete it (read from the subagent's transcript) |
| Caveat | – | our temporary commit message said "planted console.log + unvalidated ?limit", and the reviewer reads `git log` – so this trial was easier than real use. Next trial: neutral commit message. |
| Invented lines? | – | none found |
| Files changed by the reviewer | – | none (`git status` clean) |
| Verdict | – | "Ready for PR: no" |

The temporary commit was removed afterwards (`git reset --hard` – it had never been pushed).

**Safety**
- No `Edit`/`Write` in `tools` → cannot change files through those tools.
- Prompt: "Do NOT edit any file. Only run read-only commands."
- **Known gap:** it has `Bash`, and Bash can still write files (`sed -i`, `echo > file`). The trial ran in auto mode, so nobody approved each command by hand. Mitigation: run `git status` after every review; use default mode for stricter control.
- If `tools` were left empty the subagent would inherit every tool, including MCP tools → we always list them (least privilege).

---

## 3. Playwright MCP (existing MCP server)

**Goal** – Replaces opening the browser by hand to click through the main flow after a UI change, and gives a screenshot for the PR.

**Design**
- Type: MCP server, `.mcp.json` (project scope), official `@playwright/mcp`
- Command: `cmd /c npx @playwright/mcp@latest --browser msedge`
- 25 tools (`/mcp` → ✔ connected)
- Why Edge: the default channel is Google Chrome, which is not installed on our machine (`chrome.exe` not found). Edge ships with Windows, so it works on every Windows machine without installing anything.

**How to run it**
1. `npm run dev` (or `npm.cmd run dev` in PowerShell) so the app runs on http://localhost:5173.
2. Start Claude Code in the repo; when asked about the `playwright` server from `.mcp.json`, read the file, then choose **Use this MCP server**.
3. `/mcp` must show `playwright · connected`.
4. Prompt: `Use the Playwright tools to open http://localhost:5173, create a new event called "MCP demo" through the UI, check that it appears in the list, and take a screenshot.`

**Before vs. after** (trial on 2026-12-04)

| | Manual | With Playwright MCP |
|---|---|---|
| Time | ~3 min (estimate) | **22 s** |
| Result | – | filled Title/Location/Starts at/Description, clicked "Create event", confirmed the "MCP demo" card in the list, full-page screenshot in `.playwright-mcp/mcp-demo.png` |
| Extra | – | reported 1 console error on page load → `favicon.ico` 404 (harmless; the app has no favicon) |

First attempt failed in 8 s: Chrome not installed. The agent did **not** install it; it stopped and offered two options. We switched to `--browser msedge`.

**Safety**
- Official server only; the file was read before approving it. We chose "Use this MCP server", **not** "use all future MCP servers in this project".
- No API key in `.mcp.json` (`env` is empty). Any key would go in as `${VAR}`.
- `.playwright-mcp/` (screenshots, page snapshots, console logs) is in `.gitignore`.
- **Known gaps:** the server reads web pages, so page content could contain prompt injection – use it only on our own app (localhost). It writes test data into `dev.db` ("MCP demo" stays until deleted).

---

## Running on another machine

Checked on: TODO – name of the teammate, date, result, time taken (Lab 05 requires a member who did not build the tools to follow this file without help).

Known differences between machines:
- PowerShell may block `npm` (execution policy) → use `npm.cmd`.
- Playwright MCP needs Microsoft Edge (preinstalled on Windows). On macOS/Linux change `--browser msedge` to `--browser chromium` and run `npx playwright install chromium`.
