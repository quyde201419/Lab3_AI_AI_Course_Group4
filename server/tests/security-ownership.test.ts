import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

// Lab 07 – F1: only the person who created an event (holder of its edit token) can edit or delete it.

const body = { title: "Club meeting", location: "Hall", startsAt: "2027-01-10T18:00:00Z", description: "" };

async function createViaApi(title = "Club meeting") {
  const res = await request(app).post("/api/events").send({ ...body, title });
  expect(res.status).toBe(201);
  return res.body as { id: number; editToken: string };
}

describe("F1 – edit token on create", () => {
  it("returns a random edit token once, and stores only its hash", async () => {
    const a = await createViaApi("A");
    const b = await createViaApi("B");

    expect(typeof a.editToken).toBe("string");
    expect(a.editToken.length).toBeGreaterThanOrEqual(32);
    expect(a.editToken).not.toBe(b.editToken);
    expect(a).not.toHaveProperty("editTokenHash");

    const saved = await prisma.event.findUniqueOrThrow({ where: { id: a.id } });
    const hash = (saved as Record<string, unknown>).editTokenHash;
    expect(typeof hash).toBe("string");
    expect(hash).not.toBe(a.editToken);
  });

  it("never exposes the token or its hash in the event list", async () => {
    await createViaApi();

    const res = await request(app).get("/api/events");

    expect(res.status).toBe(200);
    expect(res.body[0]).not.toHaveProperty("editToken");
    expect(res.body[0]).not.toHaveProperty("editTokenHash");
  });
});

describe("F1 – DELETE /api/events/:id requires the edit token", () => {
  it("returns 403 without a token and keeps the event", async () => {
    const ev = await createViaApi();

    const res = await request(app).delete(`/api/events/${ev.id}`);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ errors: ["forbidden"] });
    expect(await prisma.event.findUnique({ where: { id: ev.id } })).not.toBeNull();
  });

  it("returns 403 with another event's token (user B cannot delete user A's event)", async () => {
    const eventOfA = await createViaApi("A");
    const eventOfB = await createViaApi("B");

    const res = await request(app).delete(`/api/events/${eventOfA.id}`).set("X-Edit-Token", eventOfB.editToken);

    expect(res.status).toBe(403);
    expect(await prisma.event.findUnique({ where: { id: eventOfA.id } })).not.toBeNull();
  });

  it("deletes the event with the right token", async () => {
    const ev = await createViaApi();

    const res = await request(app).delete(`/api/events/${ev.id}`).set("X-Edit-Token", ev.editToken);

    expect(res.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: ev.id } })).toBeNull();
  });
});

describe("F1 – PUT /api/events/:id requires the edit token", () => {
  it("returns 403 with a wrong token and leaves the event unchanged", async () => {
    const ev = await createViaApi("Original");

    const res = await request(app)
      .put(`/api/events/${ev.id}`)
      .set("X-Edit-Token", "guessed-token")
      .send({ ...body, title: "Hacked" });

    expect(res.status).toBe(403);
    const saved = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(saved.title).toBe("Original");
  });

  it("updates the event with the right token, without leaking the hash", async () => {
    const ev = await createViaApi("Original");

    const res = await request(app)
      .put(`/api/events/${ev.id}`)
      .set("X-Edit-Token", ev.editToken)
      .send({ ...body, title: "Renamed" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Renamed");
    expect(res.body).not.toHaveProperty("editTokenHash");
  });
});
