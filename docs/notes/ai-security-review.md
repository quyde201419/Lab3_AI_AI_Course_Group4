Do a security review of this repository. Focus on: injection (SQL/NoSQL/command),
broken access control (can user A change user B's data?), authentication and password storage,
XSS, secrets in code or git history, CORS, missing input validation, verbose error messages.
For each finding give: file:line, severity, how an attacker would exploit it, and a fix.
Do not change any code yet.

---

## Findings

Reviewed: `server/src/{app,index,db,validation}.ts`, `server/src/routes/{events,attendees}.ts`,
`server/prisma/schema.prisma`, `client/src/**`, `.gitignore`, `server/.env.example`, `server/.env.test`,
`docs/PRD.md`, and git history (`git log --all -p`, checked for secrets and tracked env/db files).

Findings are listed most severe first.

### 1. HIGH: No authentication or authorization on write endpoints (broken access control)
- **Where:** `server/src/routes/events.ts:20` (POST), `:37` (PUT), `:58` (DELETE); `server/src/app.ts:16-17`
- **Exploit:** anyone who can reach the API can edit or delete any event, e.g. `curl -X DELETE http://host:3001/api/events/1`.
  The delete cascades (`server/prisma/schema.prisma:23`), so all of that event's sign-ups are destroyed too.
  There are no users, so "user A changes user B's data" is the default behavior.
- **Note:** the PRD lists "Login / accounts" as out of scope, so this is a known design gap. It is still the biggest
  risk, and US-05 (CSV export of names and emails) must not ship without fixing it.
- **Fix:** add organizer auth. Minimal option: when an event is created, return a random edit token, store only its
  hash, and require it on PUT and DELETE (403 otherwise). Full option: an Organizer model with passwords hashed with
  argon2id or bcrypt (new dependency, so ask first), session or JWT auth, and an `ownerId` check on every write.
- **Password storage:** not applicable today, because there are no passwords. Apply the hashing above once accounts exist.

### 2. MEDIUM: Unhandled async errors crash the server; the default handler leaks stack traces
- **Where:** `server/src/routes/events.ts:11,20,37,58` (async handlers with no try/catch);
  `server/src/routes/attendees.ts:41` (`next(err)`); `server/src/app.ts:10` (`express.json()`); no error middleware.
- **Exploit (DoS):** Express 4 does not catch rejected promises, so they become unhandled rejections and Node exits.
  Send two `DELETE /api/events/1` requests at the same time: both pass the `findUnique` check (`events.ts:64`), the
  second `prisma.event.delete` (`:69`) throws P2025, and the API process dies. A PUT that races a DELETE does the
  same (`:48` → `:53`).
- **Exploit (information leak):** `NODE_ENV` is never set to `production`, so Express's default error handler returns
  the full stack trace and server file paths. Sending `{bad json` to any POST shows them. Deleting an event between
  the existence check and `attendee.create` (P2003) leaks Prisma internals through `attendees.ts:41`.
- **Fix:** wrap every handler in try/catch → `next(err)` (or a small `asyncHandler`). Add a final error middleware in
  `app.ts` that maps `entity.parse.failed` to `400 { errors: ["invalid JSON"] }`, Prisma P2025 to 404, and anything
  else to `500 { errors: ["internal server error"] }`, with no stack in the response. Replace check-then-act with a
  single update or delete call and catch P2025.

### 3. MEDIUM: CORS allows every origin
- **Where:** `server/src/app.ts:9`: `app.use(cors())` sends `Access-Control-Allow-Origin: *` and allows preflights for every method.
- **Exploit:** any website the organizer visits can run `fetch("http://localhost:3001/api/events/1", { method: "DELETE" })`,
  or loop over the ids. The preflight succeeds, so the page can wipe or rewrite events, or read the whole list,
  through the victim's browser. No auth (#1) makes this worse.
- **Fix:** the UI goes through the Vite proxy (same origin), so CORS is not needed in dev. Remove `cors()`, or restrict it
  with `cors({ origin: process.env.CORS_ORIGIN })` and document the setting in `server/.env.example`.

### 4. MEDIUM/LOW: Missing input limits (storage or CPU DoS, spam)
- **Where:** `server/src/validation.ts:13-44` has no maximum length on title, description, location, name or email
  (the only cap is express.json's 100 KB body limit), and there is no rate limiting anywhere.
  `server/src/routes/events.ts:13-14`: GET loads every event (with counts) into memory and filters in JS, with no pagination.
- **Exploit:** a script that POSTs thousands of ~100 KB events fills the SQLite file. Every `GET /api/events`, which runs
  on each search keystroke, then loads all of them, so latency and memory grow without bound. Sign-ups can be spammed
  with made-up emails.
- **Also (low):** `validation.ts:19`: `new Date(startsAt)` accepts odd input (e.g. `"1"` becomes the year 2001, and
  extreme years are allowed).
- **Fix:** length limits (e.g. title/location 200, description 2000, name 100, email 254) that return `400 { errors }`.
  Add pagination or a `limit` to GET. Rate-limit write routes (express-rate-limit is a new dependency, so ask, or use a
  small in-memory limiter). Accept only ISO-8601 dates in a sensible year range.

### 5. LOW: Information disclosure details
- `server/src/routes/attendees.ts:37`: the 409 "You are already signed up" response lets anyone check whether a given
  email signed up for a given event. AC3 requires this response, but it is worth knowing.
- `server/src/app.ts:7`: `X-Powered-By: Express` is sent, and there are no security headers (CSP,
  `X-Content-Type-Options`, `frame-ancestors`). **Fix:** `app.disable("x-powered-by")` and set the headers by hand, or
  use helmet (new dependency, so ask).
- Future US-05 CSV export: escape cells that start with `= + - @` (CSV/formula injection in Excel), and require auth (#1).

### 6. PASS: Injection (SQL / NoSQL / command)
- All database access goes through the Prisma query API (`server/src/db.ts`), which is parameterized. There is no
  `$queryRaw` or `$executeRaw`. Search runs in JS (`events.ts:14`), so there are no LIKE wildcards. `child_process`
  appears only in `server/tests/global-setup.ts` (test tooling, fixed command). The `typeof` checks in
  `validation.ts` reject object or operator payloads such as `{ "title": { ... } }`.

### 7. PASS: XSS
- The client renders everything through React JSX escaping (`client/src/components/EventList.tsx:24,37,39`). There is
  no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or user-controlled `href`. `window.confirm` (`EventList.tsx:12`)
  shows plain text. The API returns JSON only.

### 8. PASS: Secrets in code or git history
- `server/.env` is git-ignored and was never tracked. The tracked `server/.env.example` and `server/.env.test` contain
  only SQLite file paths and the port. `*.db` is ignored. `git log --all -p` shows no keys, tokens or passwords.