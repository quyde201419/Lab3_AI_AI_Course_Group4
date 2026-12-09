import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";
import { hashEditToken } from "../src/edit-token.js";

// F1: PUT/DELETE need the event's edit token; events made here carry the hash of TOKEN.
const TOKEN = "test-edit-token";

function makeEvent(title: string, location = "Hall", startsAt = "2026-12-20T18:00:00Z") {
  return prisma.event.create({ data: { title, location, startsAt: new Date(startsAt), description: "old", editTokenHash: hashEditToken(TOKEN) } });
}

describe("US-04 PUT /api/events/:id", () => {
  it("AC1: updates every field, returns 200 and saves it", async () => {
    const ev = await makeEvent("Club meeting");

    const res = await request(app).put(`/api/events/${ev.id}`).set("X-Edit-Token", TOKEN).send({
      title: " Club meeting (moved) ",
      location: "Room 204",
      startsAt: "2027-01-05T09:30:00Z",
      description: "New room",
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: ev.id,
      title: "Club meeting (moved)",
      location: "Room 204",
      startsAt: "2027-01-05T09:30:00.000Z",
      description: "New room",
    });
    const saved = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(saved).toMatchObject({ title: "Club meeting (moved)", location: "Room 204", description: "New room" });
    expect(saved.startsAt.toISOString()).toBe("2027-01-05T09:30:00.000Z");
  });

  it("AC1: only changes the event that was edited", async () => {
    const target = await makeEvent("Photo walk", "Park");
    const other = await makeEvent("Board games", "Cafe");

    const res = await request(app)
      .put(`/api/events/${target.id}`).set("X-Edit-Token", TOKEN)
      .send({ title: "Photo walk 2", location: "Lake", startsAt: "2027-02-01T08:00:00Z", description: "" });

    // Without these two lines the test passed even when PUT did not exist (nothing changed at all).
    expect(res.status).toBe(200);
    expect(await prisma.event.findUniqueOrThrow({ where: { id: target.id } })).toMatchObject({ title: "Photo walk 2", location: "Lake" });
    const untouched = await prisma.event.findUniqueOrThrow({ where: { id: other.id } });
    expect(untouched).toMatchObject({ title: "Board games", location: "Cafe", description: "old" });
  });

  it.each([
    ["empty title", { title: "", location: "Lab", startsAt: "2027-01-05T09:30:00Z" }, /title/i],
    ["blank location", { title: "New", location: "  ", startsAt: "2027-01-05T09:30:00Z" }, /location/i],
    ["invalid date", { title: "New", location: "Lab", startsAt: "tomorrow-ish" }, /startsAt/],
  ])("AC2: returns 400 for %s and leaves the event unchanged", async (_label, body, message) => {
    const ev = await makeEvent("Original title", "Original place");

    const res = await request(app).put(`/api/events/${ev.id}`).set("X-Edit-Token", TOKEN).send(body);

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(expect.arrayContaining([expect.stringMatching(message)]));
    const saved = await prisma.event.findUniqueOrThrow({ where: { id: ev.id } });
    expect(saved).toMatchObject({ title: "Original title", location: "Original place" });
  });

  it("AC4: returns 404 'event not found' for an unknown id", async () => {
    const res = await request(app)
      .put("/api/events/424242").set("X-Edit-Token", TOKEN)
      .send({ title: "Ghost", location: "Nowhere", startsAt: "2027-01-05T09:30:00Z" });

    expect(res.status).toBe(404);
    expect(res.body.errors).toEqual(["event not found"]);
    expect(await prisma.event.count()).toBe(0);
  });

  it("returns 400 when the id is not a number", async () => {
    const res = await request(app).put("/api/events/abc").set("X-Edit-Token", TOKEN).send({ title: "X", location: "Y", startsAt: "2027-01-05T09:30:00Z" });

    expect(res.status).toBe(400);
  });
});

describe("US-04 DELETE /api/events/:id", () => {
  it("AC3: deletes the event and its sign-ups, returns 204, and it is gone from the list", async () => {
    const ev = await makeEvent("Yoga");
    const keep = await makeEvent("Pottery");
    await prisma.attendee.createMany({
      data: [
        { eventId: ev.id, name: "Lan", email: "lan@example.com" },
        { eventId: ev.id, name: "Minh", email: "minh@example.com" },
        { eventId: keep.id, name: "Hoa", email: "hoa@example.com" },
      ],
    });

    const res = await request(app).delete(`/api/events/${ev.id}`).set("X-Edit-Token", TOKEN);

    expect(res.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: ev.id } })).toBeNull();
    expect(await prisma.attendee.count({ where: { eventId: ev.id } })).toBe(0);
    expect(await prisma.attendee.count({ where: { eventId: keep.id } })).toBe(1);

    const list = await request(app).get("/api/events");
    expect(list.body.map((e: { title: string }) => e.title)).toEqual(["Pottery"]);
  });

  it("AC4: returns 404 for an unknown id and deletes nothing", async () => {
    await makeEvent("Still here");

    const res = await request(app).delete("/api/events/424242").set("X-Edit-Token", TOKEN);

    expect(res.status).toBe(404);
    expect(res.body.errors).toEqual(["event not found"]);
    expect(await prisma.event.count()).toBe(1);
  });
});
