import { Router } from "express";
import { prisma } from "../db.js";
import { asyncHandler } from "../errors.js";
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
  res.json(matching.map(({ _count, ...ev }) => ({ ...ev, attendeeCount: _count.attendees })));
}));

// US-01: create an event
eventsRouter.post("/", asyncHandler(async (req, res) => {
  const input = validateEventInput(req.body);
  if (!input.ok) {
    res.status(400).json({ errors: input.errors });
    return;
  }

  const event = await prisma.event.create({ data: input.value });
  res.status(201).json(event);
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
  if (!(await prisma.event.findUnique({ where: { id } }))) {
    res.status(404).json({ errors: ["event not found"] });
    return;
  }

  const event = await prisma.event.update({ where: { id }, data: input.value });
  res.json(event);
}));

// US-04: delete an event; its sign-ups go with it (onDelete: Cascade in schema.prisma)
eventsRouter.delete("/:id", asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    res.status(400).json({ errors: ["event id must be a positive integer"] });
    return;
  }
  if (!(await prisma.event.findUnique({ where: { id } }))) {
    res.status(404).json({ errors: ["event not found"] });
    return;
  }

  await prisma.event.delete({ where: { id } });
  res.status(204).end();
}));
