import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

function makeEvent(title = "Club meeting") {
  return prisma.event.create({ data: { title, location: "Hall", startsAt: new Date("2026-12-20T18:00:00Z") } });
}

function signUp(eventId: number | string, body: object) {
  return request(app).post(`/api/events/${eventId}/attendees`).send(body);
}

describe("US-03 POST /api/events/:id/attendees", () => {
  it("AC1: saves the sign-up, returns 201 and the event's attendeeCount goes up by 1", async () => {
    const ev = await makeEvent();

    const res = await signUp(ev.id, { name: " Lan ", email: "Lan@Example.com" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: expect.any(Number), eventId: ev.id, name: "Lan", email: "lan@example.com" });
    expect(await prisma.attendee.count({ where: { eventId: ev.id } })).toBe(1);

    const list = await request(app).get("/api/events");
    expect(list.body[0]).toMatchObject({ id: ev.id, attendeeCount: 1 });
  });

  it("AC1: counts sign-ups per event", async () => {
    const a = await makeEvent("Event A");
    await makeEvent("Event B");
    await signUp(a.id, { name: "Minh", email: "minh@example.com" });
    await signUp(a.id, { name: "Hoa", email: "hoa@example.com" });

    const list = await request(app).get("/api/events");

    const counts = Object.fromEntries(list.body.map((e: { title: string; attendeeCount: number }) => [e.title, e.attendeeCount]));
    expect(counts).toEqual({ "Event A": 2, "Event B": 0 });
  });

  it.each([
    ["empty name", { name: "", email: "lan@example.com" }, /name/i],
    ["blank name", { name: "   ", email: "lan@example.com" }, /name/i],
    ["email without domain", { name: "Lan", email: "lan@" }, /email/i],
    ["email without @", { name: "Lan", email: "lan.example.com" }, /email/i],
  ])("AC2: returns 400 and saves nothing for %s", async (_label, body, message) => {
    const ev = await makeEvent();

    const res = await signUp(ev.id, body);

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([expect.stringMatching(message)]);
    expect(await prisma.attendee.count()).toBe(0);
  });

  it("AC3: returns 409 'You are already signed up' for the same email in another case", async () => {
    const ev = await makeEvent();
    const first = await signUp(ev.id, { name: "Lan", email: "lan@example.com" });
    expect(first.status).toBe(201);

    const again = await signUp(ev.id, { name: "Lan again", email: "LAN@example.com" });

    expect(again.status).toBe(409);
    expect(again.body.errors).toEqual(["You are already signed up"]);
    expect(await prisma.attendee.count({ where: { eventId: ev.id } })).toBe(1);
  });

  it("AC3 boundary: the same email can sign up for a different event", async () => {
    const a = await makeEvent("Event A");
    const b = await makeEvent("Event B");
    await signUp(a.id, { name: "Lan", email: "lan@example.com" });

    const res = await signUp(b.id, { name: "Lan", email: "lan@example.com" });

    expect(res.status).toBe(201);
    expect(await prisma.attendee.count()).toBe(2);
  });

  it("returns 404 and saves nothing when the event does not exist", async () => {
    const res = await signUp(999999, { name: "Lan", email: "lan@example.com" });

    expect(res.status).toBe(404);
    expect(await prisma.attendee.count()).toBe(0);
  });

  it("returns 400 when the event id is not a number", async () => {
    const res = await signUp("abc", { name: "Lan", email: "lan@example.com" });

    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([expect.stringMatching(/event id/i)]);
  });
});
