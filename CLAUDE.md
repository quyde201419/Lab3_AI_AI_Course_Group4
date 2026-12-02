# CLAUDE.md – rules for AI agents working in this repo

## Project
- Event Hub: `server/` (Express + Prisma + SQLite, TypeScript) and `client/` (React + Vite, TypeScript).
- Requirements live in `docs/PRD.md`. Notes per story live in `docs/notes/us-XX.md`.
- Run everything with `npm install` then `npm run dev` from the repo root.
  - API: http://localhost:3001 · UI: http://localhost:5173 (proxies `/api` to the API).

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

## Lessons from Lab 03
- Implement one plan step at a time from `docs/notes/us-XX.md`; stop after each step and say how to verify it.
- Commit with `git add -A` (not `git commit -am`) so new files such as components and migrations are included.
- Do not use Prisma `contains` / `startsWith` for user-typed search on SQLite: it becomes `LIKE`, so `%` and `_` match everything and case is only ignored for ASCII. Filter with `toLocaleLowerCase().includes()` instead.
- Express 4 does not catch errors thrown in `async` route handlers. Never `throw` inside one; call `next(err)`.
- Empty query parameters mean "no filter", not "match nothing".
