import express from "express";
import cors from "cors";
import { eventsRouter } from "./routes/events.js";
import { attendeesRouter } from "./routes/attendees.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/events", eventsRouter);
app.use("/api/events/:id/attendees", attendeesRouter);

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
