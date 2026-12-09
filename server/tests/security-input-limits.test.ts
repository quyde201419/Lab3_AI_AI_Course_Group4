import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

// Lab 07 – F3: text fields have a maximum length, so nobody can fill the database
// with ~100 KB strings (the express.json body limit) per request.

const validEvent = { title: "Hackathon", location: "B1", startsAt: "2027-01-10T08:00:00Z", description: "" };
const long = (n: number) => "a".repeat(n);

describe("F3 – input length limits on events", () => {
  it("rejects a title longer than 200 characters and saves nothing", async () => {
    const res = await request(app).post("/api/events").send({ ...validEvent, title: long(201) });

    expect(res.status).toBe(400);
    expect(res.body.errors).toContain("title must be at most 200 characters");
    expect(await prisma.event.count()).toBe(0);
  });

  it("accepts a title of exactly 200 characters", async () => {
    const res = await request(app).post("/api/events").send({ ...validEvent, title: long(200) });

    expect(res.status).toBe(201);
  });

  it("rejects a location longer than 200 characters", async () => {
    const res = await request(app).post("/api/events").send({ ...validEvent, location: long(201) });

    expect(res.status).toBe(400);
    expect(res.body.errors).toContain("location must be at most 200 characters");
  });

  it("rejects a ~100 KB description on edit and keeps the stored event unchanged", async () => {
    const ev = await prisma.event.create({
      data: { title: "Club", location: "Hall", startsAt: new Date("2027-01-01T10:00:00Z"), description: "old" },
    });

    const res = await request(app)
      .put(`/api/events/${ev.id}`)
      .send({ ...validEvent, description: long(100_000) });

    expect(res.status).toBe(400);
    expect(res.body.errors).toContain("description must be at most 2000 characters");
    const saved = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(saved.description).toBe("old");
  });
});

describe("F3 – input length limits on sign-ups", () => {
  async function makeEvent() {
    return prisma.event.create({ data: { title: "Talk", location: "A1", startsAt: new Date("2027-01-01T10:00:00Z") } });
  }

  it("rejects a name longer than 100 characters and saves nothing", async () => {
    const ev = await makeEvent();

    const res = await request(app)
      .post(`/api/events/${ev.id}/attendees`)
      .send({ name: long(101), email: "a@b.co" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toContain("name must be at most 100 characters");
    expect(await prisma.attendee.count()).toBe(0);
  });

  it("rejects an email longer than 254 characters", async () => {
    const ev = await makeEvent();

    const res = await request(app)
      .post(`/api/events/${ev.id}/attendees`)
      .send({ name: "An", email: `${long(250)}@b.co` });

    expect(res.status).toBe(400);
    expect(res.body.errors).toContain("email must be at most 254 characters");
    expect(await prisma.attendee.count()).toBe(0);
  });
});
