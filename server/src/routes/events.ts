import { Router } from "express";
import { prisma } from "../db.js";

export const eventsRouter = Router();

// US-01: list all events, soonest first
// US-02: optional ?q= filters by title (case-insensitive); empty q means no filter.
// Filtered in JS, not with Prisma `contains`: on SQLite that becomes LIKE, which treats
// "%" and "_" as wildcards and only ignores case for ASCII letters (not "Đ"/"đ").
eventsRouter.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLocaleLowerCase() : "";
  const events = await prisma.event.findMany({ orderBy: { startsAt: "asc" }, include: { _count: { select: { attendees: true } } } });
  const matching = q ? events.filter((ev) => ev.title.toLocaleLowerCase().includes(q)) : events;
  // US-03: expose the number of sign-ups as attendeeCount
  res.json(matching.map(({ _count, ...ev }) => ({ ...ev, attendeeCount: _count.attendees })));
});

// US-01: create an event
eventsRouter.post("/", async (req, res) => {
  const { title, description, location, startsAt } = req.body ?? {};

  const errors: string[] = [];
  if (typeof title !== "string" || title.trim() === "") errors.push("title is required");
  if (typeof location !== "string" || location.trim() === "") errors.push("location is required");
  const date = new Date(startsAt);
  if (typeof startsAt !== "string" || Number.isNaN(date.getTime())) errors.push("startsAt must be a valid date");

  if (errors.length > 0) {
    res.status(400).json({ errors });
    return;
  }

  const event = await prisma.event.create({
    data: {
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
      location: location.trim(),
      startsAt: date,
    },
  });
  res.status(201).json(event);
});
