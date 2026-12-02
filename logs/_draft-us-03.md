# AI Engineering Log – TODO: your name

<!-- DRAFT for pair 2 (US-03). Each member copies this to logs/<ten-ban>.md, fills the TODOs in their own words,
     and deletes this draft file before opening the PR. The facts below are what actually happened on the branch. -->

## 2026-12-02 – US-03 Sign up for an event (pair: TODO + TODO)

**Plan from the agent:** 3 steps – (1) `Attendee` model + migration `add_attendees`, (2) `POST /api/events/:id/attendees` in a new `attendees.ts` + `attendeeCount` on the list, (3) `SignUpForm` in each event card. Saved in `docs/notes/us-03.md`.

**What we changed in the plan:** put the route in a new file to avoid conflicts with US-02; uniqueness enforced by `@@unique([eventId, email])` in the DB; capacity limit and cancel left out of scope. TODO: anything your pair changed or questioned.

**What the agent got wrong:**
- Step 2's first draft did `throw err` inside an `async` Express handler. Express 4 does not catch that, so one unexpected DB error would crash the server. Changed to `next(err)`.
- When merging with US-02, the agent's code called `onChanged={load}` but US-02 had renamed `load` to `reload` – git did not flag it, `tsc` did.
- TODO: anything else you noticed while reading the diffs.

**Prompt that worked well:** TODO

**What I learned:** TODO (your own words)

**Rule added to CLAUDE.md:** "Express 4 does not catch errors thrown in async route handlers … call next(err)." (PR `docs/claude-md-lab03`)
