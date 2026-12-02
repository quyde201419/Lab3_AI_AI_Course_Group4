import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";

// Mounted at /api/events/:id/attendees
export const attendeesRouter = Router({ mergeParams: true });

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// US-03: sign up for an event
attendeesRouter.post("/", async (req, res, next) => {
  const eventId = Number((req.params as { id: string }).id);
  const { name, email } = req.body ?? {};

  const errors: string[] = [];
  if (!Number.isInteger(eventId) || eventId <= 0) errors.push("event id must be a positive integer");
  if (typeof name !== "string" || name.trim() === "") errors.push("name is required");
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) errors.push("email must be a valid email address");

  if (errors.length > 0) {
    res.status(400).json({ errors });
    return;
  }

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    res.status(404).json({ errors: ["event not found"] });
    return;
  }

  try {
    const attendee = await prisma.attendee.create({
      data: { eventId, name: name.trim(), email: email.trim().toLowerCase() },
    });
    res.status(201).json(attendee);
  } catch (err) {
    // P2002 = unique constraint failed on (eventId, email)
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      res.status(409).json({ errors: ["You are already signed up"] });
      return;
    }
    // Express 4 does not catch errors thrown in async handlers; pass it on instead of crashing.
    next(err);
  }
});
