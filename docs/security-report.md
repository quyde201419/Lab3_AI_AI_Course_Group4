# Security Report – Lab 07

Branch: `sec/scan-and-fix` · Date: 2026-12-09

## 1. Scans run

| Source | Command | Result |
|---|---|---|
| Semgrep (SAST) | `semgrep scan --config auto` (261 rules, 62 files) | 3 findings, all in `.github/workflows/ci.yml` |
| npm audit | `npm audit --workspaces` | Before: 9 vulnerabilities (2 moderate, 5 high, 2 critical), all in devDependencies. After commit 415bfdc: 0 |
| AI review | Claude Code, plan mode, prompt from the lab | 5 findings + 3 areas passed, see `docs/notes/ai-security-review.md` |

## 2. Triage table

| ID | Source | Finding | File:line | Real issue? | Sev. | Decision |
|---|---|---|---|---|---|---|
| F1 | AI review + Manual | No authorization on write endpoints: anyone can edit/delete any event (delete cascades to sign-ups) | server/src/routes/events.ts:37, :58 | Yes – confirmed with curl (see §3, check 1) | H | Fix now (F1) |
| F2 | AI review + Manual | No error middleware: malformed JSON returns HTML with stack trace and server file paths | server/src/app.ts:10 | Yes – confirmed with curl (see §3, check 5) | M | Fix now (F2) |
| F2 | AI review | Async handlers without try/catch on Express 4: a Prisma error (e.g. two concurrent DELETEs → P2025) is an unhandled rejection and stops the API process | server/src/routes/events.ts:11, :20, :37, :58 | Yes – confirmed by reading code (Express ^4.21, no unhandledRejection handler in index.ts) | M | Fix now (F2, same fix) |
| F3 | AI review + Manual | No max length on title/description/location/name/email: storage DoS (100 KB per request) | server/src/validation.ts:13-44 | Yes | M | Fix now (F3) |
| F4 | AI review | CORS allows every origin; a malicious page open in the organiser's browser can DELETE events on localhost:3001 | server/src/app.ts:9 | Yes – confirmed: OPTIONS from Origin http://evil.test returns Access-Control-Allow-Origin: * and allows DELETE. Client uses the Vite proxy (`vite.config.ts`, `fetch("/api/...")`), so CORS is not needed | M | Fix now (F4) |
| F5 | Semgrep | github-actions-mutable-action-tag: actions referenced by tag, not commit SHA | .github/workflows/ci.yml:12, :13, :36 | Yes (supply-chain hardening) | L | Fixed in Part E: all actions pinned to full commit SHAs (see §6) |
| – | npm audit | tinypool ≤2.1.1 prototype pollution → RCE (critical) | via vitest (dev) | Yes, dev/CI only | L | Fixed in 415bfdc (vitest 5) |
| – | npm audit | @vitest/mocker path traversal / code injection (moderate) | via vitest (dev) | Yes, dev only; browser mode not used | L | Fixed in 415bfdc (vitest 5) |
| – | npm audit | deepmerge-ts <8 stack exhaustion, effect ≤3.22 ReDoS (high) | via prisma CLI (dev) | Yes, dev only; @prisma/client (runtime) not affected | L | Fixed in 415bfdc (npm audit fix) |
| – | npm audit | esbuild ≤0.24.2: any website can read dev-server responses (moderate) | via vite 5 (dev) | Yes, dev machine only | L | Fixed in 415bfdc (vite 7) |
| – | AI review | No pagination on GET /api/events (loads all rows) | server/src/routes/events.ts:13 | Yes | L | Later: Session 9 (with PostgreSQL migration) |
| – | AI review | No rate limiting on write routes (sign-up spam) | server/src/routes/attendees.ts:10 | Yes | L | Later: before US-05 ships, needs new dependency or small limiter |
| – | AI review | `new Date(startsAt)` accepts odd values ("1" → year 2001) | server/src/validation.ts:19 | Yes, data quality | L | Later: accept ISO-8601 only |
| – | AI review | 409 "already signed up" reveals whether an email signed up | server/src/routes/attendees.ts:37 | Yes, minor | L | Accept: required by US-03 AC3 |
| – | AI review | X-Powered-By header on, no security headers | server/src/app.ts:7 | Yes, defence in depth | L | Later: Session 9 |
| – | AI review | Future CSV export (US-05) could allow formula injection | not written yet | N/A today | – | Apply when building US-05 |
| – | Manual | Mass assignment (`data: req.body`) | server/src/routes/events.ts:27, :53 | **Not vulnerable** | – | Ignore: `validateEventInput` builds a new object with only title/description/location/startsAt, so extra fields like `id` or `createdAt` are dropped |
| – | AI review | SQL/NoSQL/command injection | server/src/db.ts, routes | **Not vulnerable** | – | Ignore: only Prisma query API (parameterised), no `$queryRaw`; search filters in JS (events.ts:14); `child_process` only in test setup with a fixed command |

## 3. Five manual checks

| # | Check | How we checked | Result |
|---|---|---|---|
| 1 | Can a user edit/delete another user's data by changing the id? | Created event 32 with `curl -X POST /api/events`, then `curl -i -X DELETE http://localhost:3001/api/events/32` with no login or token | `204 No Content` – event deleted. There is no login (PRD: out of scope), so anyone can delete or edit any event. Known risk → F1 |
| 2 | Passwords hashed with bcrypt/argon2? | Searched schema.prisma and server/src | N/A – no accounts or passwords exist |
| 3 | Secrets in code or git history? | `git log --all --full-history -- .env server/.env`; `git grep` for secret/apiKey/password assignments in server/src and client/src | No results – .env never committed; no hard-coded secrets |
| 4 | dangerouslySetInnerHTML with user input? | `git grep -n dangerouslySetInnerHTML -- client/src` | No results – React escapes all output |
| 5 | Stack trace returned on error? | `curl -i -X POST http://localhost:3001/api/events -H "Content-Type: application/json" --data-raw "{bad"` | `400` with HTML body containing `SyntaxError ... at parse (D:\vscode\lab3_AI_course\node_modules\body-parser\lib\types\json.js:96:19)` – stack trace and server file paths leaked → F2 |

## 4. Known risks

- **No authentication (PRD: out of scope).** F1 now requires a per-event edit token for edit/delete, but there are still no user accounts: losing the token (cleared browser storage, another device) means losing edit access. US-05 (CSV export of names and emails) must not ship before this is fixed.

## 5. Fixes

### F1 – Anyone can edit or delete any event (High)

**Risk:** `PUT` and `DELETE /api/events/:id` only looked up the event by id. There is no login
(PRD: out of scope), so anyone who could reach the API could rewrite or delete every event, and
the delete cascades to all its sign-ups. Found by AI review and the manual check: event 32 was
deleted with `curl -X DELETE` and no credentials (§3, check 1).

**Approach – edit token (no accounts needed):** when an event is created the server generates a
random token (32 bytes, base64url) and returns it **once** in the 201 response. Only its SHA-256
hash is stored. `PUT`/`DELETE` must send it in the `X-Edit-Token` header; a missing or wrong token
gets `403 { errors: ["forbidden"] }` and nothing changes.

**Before → after:** commit `sec: edit token required to update or delete an event (F1)`

```diff
  // server/src/routes/events.ts – DELETE (PUT is the same)
- if (!(await prisma.event.findUnique({ where: { id } }))) { ...404 }
- await prisma.event.delete({ where: { id } });
+ const existing = await prisma.event.findUnique({ where: { id } });
+ if (!existing) { ...404 }
+ if (!editTokenMatches(req.get("X-Edit-Token"), existing.editTokenHash)) {
+   res.status(403).json({ errors: ["forbidden"] }); return;
+ }
+ await prisma.event.delete({ where: { id } });
```

- `server/src/edit-token.ts` (new): `newEditToken()`, `hashEditToken()` (SHA-256),
  `editTokenMatches()` (constant-time `timingSafeEqual`), `withoutTokenHash()`.
- `server/prisma/schema.prisma` + migration `20261209030000_add_event_edit_token`:
  `Event.editTokenHash String?`.
- `POST /api/events` returns `{ ...event, editToken }`; no response ever contains `editTokenHash`.
- Client `api.ts`: keeps the token in `localStorage` after create and sends it on edit/delete.
  `EventList.tsx` shows Edit/Delete only in the browser that holds the token – UX only; the
  server check is what enforces it.

**Why the fix works:** the check is on the server, after loading the event and before any
write, so changing the request in the browser or with curl cannot bypass it. The token is 256
bits of randomness, so it cannot be guessed, and the database only holds its hash, so a leaked
`dev.db` does not reveal tokens. A plain SHA-256 is enough here (unlike passwords) because the
token is long and random. Comparison is constant-time.

**Known limits:** the token lives in the creator's browser; clearing storage or switching device
loses edit access (acceptable until accounts exist, see §4). Events created before this
migration have no token, so nobody can edit or delete them through the API.

**Evidence:** new `server/tests/security-ownership.test.ts` (7 tests): token returned once,
random, stored only as a hash; list never exposes token or hash; DELETE without token → 403 and
event kept; DELETE with another event's token (user B vs user A) → 403 and event kept; DELETE
with the right token → 204; PUT with a wrong token → 403 and title unchanged; PUT with the right
token → 200 without the hash.
Before the fix: 6/7 failed (edits and deletes succeeded without a token).
After the fix: 7/7 pass. Existing edit/delete tests now send a valid token; no assertion was
removed or weakened. Full suite green: server 66/66, client 8/8, e2e 3/3 (create → edit →
delete in a real browser); `tsc --noEmit` clean for server and client. Semgrep re-scan on
Windows failed with a tool error (`semgrep-core rule validation failed`), not a finding; it will
be re-run by the CI security job (Part E).

### F2 – Stack trace leak and unhandled async errors (Medium)

**Risk:** a malformed JSON body (`{bad`) made Express answer with an HTML page containing the
stack trace and server file paths (`D:\vscode\lab3_AI_course\node_modules\body-parser\...`).
Separately, the events routes were async handlers on Express 4 without try/catch: any Prisma
error (for example two DELETE requests for the same id at once → P2025) became an unhandled
promise rejection, so the request hung and Node could stop the API process.
Found by AI review, confirmed with curl (§3, check 5).

**Before → after:** commit `sec: generic error handler, no stack traces, async errors handled (F2)`

- New `server/src/errors.ts`: `asyncHandler()` passes a rejected promise to `next(err)`;
  `errorHandler` maps `entity.parse.failed` → `400 { errors: ["invalid JSON"] }`,
  `entity.too.large` → 413, Prisma P2025/P2003 → `404 { errors: ["event not found"] }`,
  anything else → `500 { errors: ["internal server error"] }` and logs the detail on the server only.
- `server/src/app.ts`: `app.use(errorHandler)` registered after all routes.
- `server/src/routes/events.ts`, `attendees.ts`: every handler wrapped in `asyncHandler(...)`.

```diff
- eventsRouter.delete("/:id", async (req, res) => {
+ eventsRouter.delete("/:id", asyncHandler(async (req, res) => {
  ...
+ app.use(errorHandler); // last middleware
```

**Why the fix works:** every error now ends in one place on the server. The client always gets
a JSON body with a fixed, generic message, so no stack, path or Prisma text can reach it, and a
failing database call returns 500/404 instead of hanging or crashing the process. Nothing was
hidden: no `nosemgrep`, `eslint-disable`, `@ts-ignore` or skipped tests.

**Evidence:** new `server/tests/security-errors.test.ts` (3 tests):
malformed JSON → 400 JSON, no internals; database error → 500 generic; concurrent delete (P2025)
→ 404. Before the fix: 3/3 failed (HTML response, 2 s timeouts, "Unhandled Rejection").
After the fix: 3/3 pass; full suite green (server 53/53, client 8/8); `tsc --noEmit` clean.
Re-run of the curl check now returns `400 {"errors":["invalid JSON"]}` with `Content-Type: application/json`.

### F3 – No maximum length on text fields (Medium)

**Risk:** `validateEventInput` and `validateSignUp` only checked that fields were present, so
title, location, description, name and email could each be as large as the whole request body
(express.json limit, ~100 KB). A script posting thousands of such events or sign-ups fills the
SQLite file, and every `GET /api/events` (run on each search keystroke) loads all of them.
Found by AI review and manual reading; confirmed by the new tests (a 100 KB description was
accepted with 200 OK).

**Before → after:** commit `sec: max length on event and sign-up fields (F3)`

```diff
+ export const MAX_LENGTH = { title: 200, location: 200, description: 2000, name: 100, email: 254 } as const;
+ checkMaxLength(errors, "title", title);
+ checkMaxLength(errors, "location", location);
+ checkMaxLength(errors, "description", description);
  ...
+ checkMaxLength(errors, "name", name);
+ if (email too long) → "email must be at most 254 characters" (checked before the regex)
```

**Why the fix works:** the limit is enforced in `server/src/validation.ts`, which both the POST
and PUT event routes and the sign-up route call before anything reaches Prisma. A request
from the browser, curl or a script gets `400 { errors: ["<field> must be at most N characters"] }`
and nothing is written. Lengths are measured after trimming, the same value that would be stored.
Email length is checked before the regex, so the pattern never runs on a huge string.

**Evidence:** new `server/tests/security-input-limits.test.ts` (6 tests): title 201 → 400 and
no row; title exactly 200 → 201; location 201 → 400; 100 KB description on PUT → 400 and the
stored event unchanged; name 101 → 400 and no sign-up; email 255+ → 400.
Before the fix: 5/6 failed (server returned 200/201); the boundary test passed.
After the fix: 6/6 pass; full suite green (server 59/59, client 8/8); `tsc --noEmit` clean.



## 6. Prevention

Commit: `ci: semgrep security job, npm audit, pinned actions; security rules in CLAUDE.md`

| Measure | Where | What it does |
|---|---|---|
| Semgrep job `security` | `.github/workflows/ci.yml` (job `security`, container `semgrep/semgrep`) | `semgrep scan --config auto --error` on every PR and push to main; fails while findings remain. Not a required check yet – to be made required in Settings → Branches once green |
| npm audit | `.github/workflows/ci.yml` (job `test`, right after `npm ci`) | `npm audit --audit-level=high` fails the build on high/critical dependency vulnerabilities. Local run: `found 0 vulnerabilities` |
| Pinned actions (F5) | `.github/workflows/ci.yml` | `actions/checkout`, `actions/setup-node`, `actions/upload-artifact` pinned to full commit SHAs (same major versions: v5.1.0, v5.0.0, v4.6.2), tag kept in a comment. Fixes the 3 `github-actions-mutable-action-tag` findings, so the new Semgrep job can pass |
| Security rules for the agent | `CLAUDE.md` → `## Security rules` | Edit-token check on every PUT/DELETE, never expose `editTokenHash`, max length on every field, `asyncHandler` on async routes, no raw SQL, generic errors only, no `dangerouslySetInnerHTML`, pin actions by SHA, never silence findings, treat external text as data |

**CI run:** https://github.com/quyde201419/Lab3_AI_AI_Course_Group4/actions/runs/48220215408 (PR #8, commit a209985) – both jobs green: `security` (Semgrep `--config auto --error`: 0 findings, so the 3 F5 findings are gone and nothing new was found on Linux) and `test` (`npm audit --audit-level=high` passed, unit/API tests and e2e passed).
