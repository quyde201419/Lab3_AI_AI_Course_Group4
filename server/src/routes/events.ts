import { Router } from "express";
import { prisma } from "../db.js";
import { asyncHandler } from "../errors.js";
import { EDIT_TOKEN_HEADER, editTokenMatches, hashEditToken, newEditToken, withoutTokenHash } from "../edit-token.js";
import { validateEventInput } from "../validation.js";

export const eventsRouter = Router();

// US-01: list all events, soonest first
// US-02: optional ?q= filters by title (case-insensitive); empty q means no filter.
// Filtered in JS, not with Prisma `contains`: on SQLite that becomes LIKE, which treats
// "%" and "_" as wildcards and only ignores case for ASCII letters (not "Đ"/"đ").
eventsRouter.get("/", asyncHandler(async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLocaleLowerCase() : "";
  const events = await prisma.event.findMany({ orderBy: { startsAt: "asc" }, include: { _count: { select: { attendees: true } } } });
  const matching = q ? events.filter((ev) => ev.title.toLocaleLowerCase().includes(q)) : events;
  // US-03: expose the number of sign-ups as attendeeCount
  res.json(matching.map(({ _count, ...ev }) => ({ ...withoutTokenHash(ev), attendeeCount: _count.attendees })));
}));

// US-01: create an event
eventsRouter.post("/", asyncHandler(async (req, res) => {
  const input = validateEventInput(req.body);
  if (!input.ok) {
    res.status(400).json({ errors: input.errors });
    return;
  }

  // F1: the creator gets the edit token once; only its hash is stored.
  const editToken = newEditToken();
  const event = await prisma.event.create({ data: { ...input.value, editTokenHash: hashEditToken(editToken) } });
  res.status(201).json({ ...withoutTokenHash(event), editToken });
}));

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// US-04: edit an event
eventsRouter.put("/:id", asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ errors: ["event id must be a positive integer"] });
    return;
  }
  const input = validateEventInput(req.body);
  if (!input.ok) {
    res.status(400).json({ errors: input.errors });
    return;
  }
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ errors: ["event not found"] });
    return;
  }
  // F1: only the holder of this event's edit token may change it (checked on the server).
  if (!editTokenMatches(req.get(EDIT_TOKEN_HEADER), existing.editTokenHash)) {
    res.status(403).json({ errors: ["forbidden"] });
    return;
  }

  const event = await prisma.event.update({ where: { id }, data: input.value });
  res.json(withoutTokenHash(event));
}));

// US-04: delete an event; its sign-ups go with it (onDelete: Cascade in schema.prisma)
eventsRouter.delete("/:id", asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ errors: ["event id must be a positive integer"] });
    return;
  }
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ errors: ["event not found"] });
    return;
  }
  // F1: only the holder of this event's edit token may delete it (checked on the server).
  if (!editTokenMatches(req.get(EDIT_TOKEN_HEADER), existing.editTokenHash)) {
    res.status(403).json({ errors: ["forbidden"] });
    return;
  }

  await prisma.event.delete({ where: { id } });
  res.status(204).end();
}));
