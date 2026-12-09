import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";
import { asyncHandler } from "../errors.js";
import { validateSignUp } from "../validation.js";

// Mounted at /api/events/:id/attendees
export const attendeesRouter = Router({ mergeParams: true });

// US-03: sign up for an event
attendeesRouter.post("/", asyncHandler(async (req, res, next) => {
  const eventId = Number((req.params as { id: string }).id);
  const input = validateSignUp(req.body);

  const errors: string[] = [];
  if (!Number.isInteger(eventId) || eventId <= 0) errors.push("event id must be a positive integer");
  if (!input.ok) errors.push(...input.errors);

  if (!input.ok || errors.length > 0) {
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
      data: { eventId, ...input.value },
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
}));
