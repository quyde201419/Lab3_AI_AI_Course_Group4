# Test plan (Lab 04)

How to run: `npm test` (unit + API) · `npm run test:e2e` (Playwright). Server tests use `server/.env.test` → `prisma/test.db`.

## Candidate cases → kept / dropped

| # | Case | Protects | Decision |
|---|------|----------|----------|
| 1 | POST /api/events valid → 201, body has id/title, row saved, title trimmed | US-01 AC1 | Keep |
| 2 | POST with empty / whitespace title → 400 mentions "title", nothing saved | US-01 AC2 | Keep |
| 3 | POST without location → 400 mentions "location" | US-01 AC2 (validation) | Keep |
| 4 | POST with `startsAt: "not-a-date"` → 400 | US-01 AC2 (validation) | Keep |
| 5 | GET lists soonest first (rows inserted in reverse) | US-01 AC3 | Keep |
| 6 | `?q=ai` is case-insensitive and returns only matching titles | US-02 AC1 | Keep |
| 7 | `?q=zzz` → `[]` | US-02 AC2 | Keep |
| 8 | empty / blank `q` → all events | US-02 AC3 | Keep |
| 9 | `?q=%` and `?q=_` match nothing | real bug found in Lab 03 | Keep (regression) |
| 10 | `?q=đ` finds "Đêm nhạc" | real bug found in Lab 03 | Keep (regression) |
| 11 | sign-up valid → 201, row saved, `attendeeCount` = 1 | US-03 AC1 | Keep |
| 12 | sign-up empty name / bad email → 400, nothing saved | US-03 AC2 | Keep |
| 13 | same email (other case) again → 409, still 1 row | US-03 AC3 | Keep |
| 14 | sign-up for unknown event → 404 | US-03 (not-found) | Keep |
| 15 | same email may sign up for a *different* event | US-03 AC3 boundary | Keep |
| 16 | unit: `validateEventInput` lists every missing field | US-01 AC2 | Keep |
| 17 | unit: email pattern accepts/rejects a table of addresses | US-03 AC2 | Keep |
| 18 | client: EventList shows "No events found" only while searching | US-02 AC2 | Keep |
| 19 | client: SearchBox calls onSearch once, after the debounce, trimmed | US-02 | Keep |
| 20 | client: SignUpForm shows the server's error message | US-03 AC3 | Keep |
| 21 | E2E: create → search → sign up | US-01..03 main flow | Keep |
| – | title 80 vs 81 chars | no such AC in docs/PRD.md | Drop – would invent a rule |
| – | "express.json parses JSON" / "Prisma saves a row" | library behavior | Drop |
| – | GET /api/health returns 200 | already in setup-guard test | Drop (duplicate) |
| – | description longer than N chars | no AC | Drop |

| 22 | client: EventForm clears after success, shows server error | US-01 AC1/AC2 | Added after the weak-test hunt |

## Setup pitfalls found while running

- **E2E started before the API was up.** `webServer` only waited for the UI on :5173, so the first request went through the
  Vite proxy to a dead API → "Request failed (500)". Fixed: Playwright now waits for `http://localhost:3001/api/health` too.
- **`prisma generate` from the repo root** creates a client that does not load `server/.env`
  ("Environment variable not found: DATABASE_URL" in dev). `npm install` runs it from `server/` (postinstall), which is correct.
  CI is not affected because it passes `DATABASE_URL` explicitly. If it happens locally: `cd server; npx prisma generate`.

## Weak-test hunt

**1. Search** – `grep -rnE "toBeDefined\(|toBeTruthy\(|it\.skip|test\.skip|xit\(|vi\.mock"` over `server/tests`, `client/src`, `e2e`: no hits.
Client tests fake only `fetch` (the network), never the component or `api.ts` under test.

**2. Weak assertion found while writing** – the first draft of `attendees.test.ts > "AC1: counts sign-ups per event"` ended with
`expect(b.id).not.toBe(a.id)`.
- Why weak: two rows created by Prisma always get different ids, so it passes whatever the app does – it protects nothing.
- Fix: removed it; the real check is `counts` equal to `{ "Event A": 2, "Event B": 0 }`.

**3. Mutation check (break one line, run tests, restore)** – 13 deliberate bugs:

| Deliberate bug | Before | After fix |
|---|---|---|
| title not trimmed / no `orderBy` / `q` ignored / 404 check removed / email not lower-cased / `attendeeCount` = 0 / location check removed / description dropped | caught | caught |
| "No events found" message swapped / search text not trimmed / sign-up form not cleared | caught | caught |
| **EventForm not cleared after create** | **survived** | caught |
| **EventForm does not show the server's error** | **survived** | caught |

- Why weak: `EventForm` had no test of its own, and the E2E only checks that the new event appears in the list.
- Fix: `client/src/components/EventForm.test.tsx` (success clears the form; a 400 shows `title is required` and keeps the input).
- Proof: re-ran both mutations → each now turns 1 test red.
