# CLAUDE.md – rules for AI agents working in this repo

## Project
- Event Hub: `server/` (Express + Prisma + SQLite, TypeScript) and `client/` (React + Vite, TypeScript).
- Requirements live in `docs/PRD.md`. Notes per story live in `docs/notes/us-XX.md`.
- Run everything with `npm install` then `npm run dev` from the repo root.
  - API: http://localhost:3001 · UI: http://localhost:5173 (proxies `/api` to the API).
- The Express app is built in `server/src/app.ts` (no `listen`); `server/src/index.ts` only starts it.

## Commands
- Test (unit + API):  `npm test`
- Test one file:      `npx vitest run tests/events.test.ts` (inside `server/`)
- E2E:                `npm run test:e2e`
- E2E with UI:        `npx playwright test --ui`

## Testing rules
- Never change or delete tests to make them pass without asking. If a test looks wrong, stop and explain.
- Never hard-code values from test data in application code, and never branch on `NODE_ENV === "test"`.
- Tests use `server/.env.test` (`test.db`), never the dev database.
- Name tests after the acceptance criterion they protect, e.g. `"AC2: returns 400 when ..."`.
- After POST/PUT/DELETE, assert on the database too, not only on the response.

## Workflow
- One story = one branch = one PR. Branch names: `feat/us-XX-short-name`, `fix/...`, `docs/...`, `chore/...`.
- Never commit directly to `main`.
- Commit messages start with the story id, e.g. `US-02: add q param to GET /api/events`.

## Code rules
- Keep changes as small as the story needs. Do not refactor or rename unrelated code.
- Validate request input on the server and return `400 { errors: string[] }`.
- All API routes live under `server/src/routes/`. Database access only through `server/src/db.ts`.
- Do not add a new npm dependency without asking first.
- Database changes go through `npx prisma migrate dev --name <name>` inside `server/`. Never edit an applied migration.
- No secrets in code. Config comes from `server/.env` (see `server/.env.example`).
- No leftover `console.log` debugging in committed code (the startup log in `server/src/index.ts` is fine).
