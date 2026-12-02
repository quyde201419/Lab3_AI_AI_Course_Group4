# AI Engineering Log – TODO: your name

<!-- DRAFT for pair 1 (US-02). Each member copies this to logs/<ten-ban>.md, fills the TODOs in their own words,
     and deletes this draft file before opening the PR. The facts below are what actually happened on the branch. -->

## 2026-12-02 – US-02 Search events (pair: TODO + TODO)

**Plan from the agent:** 3 steps – (1) `?q=` on `GET /api/events`, (2) `fetchEvents(q)` in the client, (3) debounced `SearchBox` + "No events found". Saved in `docs/notes/us-02.md`.

**What we changed in the plan:** kept it to US-02 only – no refactor of `api.ts`, no new dependency (no lodash; debounce is a `setTimeout`). TODO: anything your pair changed or questioned.

**What the agent got wrong:**
- Step 1 first used Prisma `title: { contains: q }`. Testing showed `q=%` and `q=_` returned **every** event (SQLite `LIKE` wildcards), and `đ` did not match `Đ`. Replaced with a JS `toLocaleLowerCase().includes()` filter.
- TODO: anything else you noticed while reading the diffs.

**Prompt that worked well:** "Implement only step N of the plan in docs/notes/us-02.md. Stop after it and tell me how to verify it."

**What I learned:** TODO (your own words)

**Rule added to CLAUDE.md:** "Do not use Prisma `contains` for user-typed search on SQLite …" (PR `docs/claude-md-lab03`)
