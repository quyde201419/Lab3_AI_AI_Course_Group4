import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

function makeEvent(title: string, startsAt: string) {
  return prisma.event.create({ data: { title, location: "Room A1", startsAt: new Date(startsAt) } });
}

describe("US-01 POST /api/events", () => {
  it("AC1: creates the event, returns 201 and saves it", async () => {
    const res = await request(app)
      .post("/api/events")
      .send({ title: "  Robotics night  ", location: "Lab 2", startsAt: "2026-12-20T18:00:00Z", description: "Bring a laptop" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      title: "Robotics night",
      location: "Lab 2",
      description: "Bring a laptop",
      startsAt: "2026-12-20T18:00:00.000Z",
    });
    const saved = await prisma.event.findUnique({ where: { id: res.body.id } });
    expect(saved?.title).toBe("Robotics night");
    expect(await prisma.event.count()).toBe(1);
  });

  it.each([
    ["empty", ""],
    ["whitespace only", "   "],
    ["missing", undefined],
  ])("AC2: returns 400 and saves nothing when the title is %s", async (_label, title) => {
    const res = await request(app).post("/api/events").send({ title, location: "Lab 2", startsAt: "2026-12-20T18:00:00Z" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.arrayContaining([expect.stringMatching(/title/i)]));
    expect(await prisma.event.count()).toBe(0);
  });

  it("AC2: returns 400 when the location is missing", async () => {
    const res = await request(app).post("/api/events").send({ title: "Chess club", startsAt: "2026-12-20T18:00:00Z" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([expect.stringMatching(/location/i)]);
    expect(await prisma.event.count()).toBe(0);
  });

  it("AC2: returns 400 when startsAt is not a date", async () => {
    const res = await request(app).post("/api/events").send({ title: "Chess club", location: "Lab 2", startsAt: "not-a-date" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([expect.stringMatching(/startsAt/)]);
    expect(await prisma.event.count()).toBe(0);
  });
});

describe("US-01 GET /api/events", () => {
  it("AC3: lists events soonest first", async () => {
    await makeEvent("Later", "2027-03-01T10:00:00Z");
    await makeEvent("Soonest", "2026-12-15T10:00:00Z");
    await makeEvent("Middle", "2027-01-10T10:00:00Z");

    const res = await request(app).get("/api/events");

    expect(res.status).toBe(200);
    expect(res.body.map((e: { title: string }) => e.title)).toEqual(["Soonest", "Middle", "Later"]);
  });
});

describe("US-02 GET /api/events?q=", () => {
  async function seed() {
    await makeEvent("Intro to AI", "2026-12-10T09:00:00Z");
    await makeEvent("Fair play in sport", "2026-12-11T09:00:00Z");
    await makeEvent("Web Basics", "2026-12-12T09:00:00Z");
    await makeEvent("Đêm nhạc", "2026-12-13T09:00:00Z");
  }

  const titles = (body: { title: string }[]) => body.map((e) => e.title);

  it("AC1: returns only titles containing the text, ignoring case", async () => {
    await seed();

    const lower = await request(app).get("/api/events").query({ q: "ai" });
    const upper = await request(app).get("/api/events").query({ q: "AI" });

    expect(titles(lower.body)).toEqual(["Intro to AI", "Fair play in sport"]);
    expect(titles(upper.body)).toEqual(titles(lower.body));
  });

  it("AC1: works with a different search term", async () => {
    await seed();

    const res = await request(app).get("/api/events").query({ q: "basics" });

    expect(titles(res.body)).toEqual(["Web Basics"]);
  });

  it("AC2: returns an empty list when nothing matches", async () => {
    await seed();

    const res = await request(app).get("/api/events").query({ q: "zzz" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it.each([[""], ["   "]])("AC3: returns every event when q is %j", async (q) => {
    await seed();

    const res = await request(app).get("/api/events").query({ q });

    expect(res.body).toHaveLength(4);
  });

  it.each([["%"], ["_"]])("treats %j as a normal character, not a wildcard (Lab 03 bug)", async (q) => {
    await seed();

    const res = await request(app).get("/api/events").query({ q });

    expect(res.body).toEqual([]);
  });

  it("matches Vietnamese letters regardless of case: đ finds Đêm nhạc (Lab 03 bug)", async () => {
    await seed();

    const res = await request(app).get("/api/events").query({ q: "đ" });

    expect(titles(res.body)).toEqual(["Đêm nhạc"]);
  });
});
