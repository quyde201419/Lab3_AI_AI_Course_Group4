import express from "express";
import cors from "cors";
import { eventsRouter } from "./routes/events.js";
import { attendeesRouter } from "./routes/attendees.js";
import { errorHandler } from "./errors.js";

// The Express app without listen(), so tests can import it (Supertest).
export const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/events", eventsRouter);
app.use("/api/events/:id/attendees", attendeesRouter);

// Must be the last middleware (Lab 07 – F2).
app.use(errorHandler);
