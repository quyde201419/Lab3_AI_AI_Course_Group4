import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

// Minimal RFC 4180 parser so the tests check real CSV structure, not string snippets.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function makeEvent(title: string) {
  return prisma.event.create({ data: { title, location: "Hall", startsAt: new Date("2026-12-20T18:00:00Z") } });
}

function addAttendee(eventId: number, name: string, email: string, createdAt: string) {
  return prisma.attendee.create({ data: { eventId, name, email, createdAt: new Date(createdAt) } });
}

function getCsv(eventId: number | string) {
  return request(app).get(`/api/events/${eventId}/attendees.csv`);
}

describe("US-05 GET /api/events/:id/attendees.csv", () => {
  it("AC1: returns a CSV download with a header and one row per sign-up, oldest first", async () => {
    const ev = await makeEvent("Robotics night");
    await addAttendee(ev.id, "Minh", "minh@example.com", "2026-12-02T10:00:00Z");
    await addAttendee(ev.id, "Lan", "lan@example.com", "2026-12-01T09:30:00Z");

    const res = await getCsv(ev.id);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/^text\/csv/);
    expect(res.headers["content-disposition"]).toBe(`attachment; filename="event-${ev.id}-attendees.csv"`);
    expect(parseCsv(res.text)).toEqual([
      ["name", "email", "signedUpAt"],
      ["Lan", "lan@example.com", "2026-12-01T09:30:00.000Z"],
      ["Minh", "minh@example.com", "2026-12-02T10:00:00.000Z"],
    ]);
  });

  it("AC1: only includes the sign-ups of the requested event", async () => {
    const yoga = await makeEvent("Yoga");
    const chess = await makeEvent("Chess");
    await addAttendee(yoga.id, "Hoa", "hoa@example.com", "2026-12-03T08:00:00Z");
    await addAttendee(chess.id, "Tuan", "tuan@example.com", "2026-12-03T08:05:00Z");

    const res = await getCsv(chess.id);

    expect(parseCsv(res.text)).toEqual([
      ["name", "email", "signedUpAt"],
      ["Tuan", "tuan@example.com", "2026-12-03T08:05:00.000Z"],
    ]);
  });

  it("AC2: an event without sign-ups gives only the header line", async () => {
    const ev = await makeEvent("Empty talk");

    const res = await getCsv(ev.id);

    expect(res.status).toBe(200);
    expect(parseCsv(res.text)).toEqual([["name", "email", "signedUpAt"]]);
  });

  it("AC3: names with a comma, a double quote or a line break stay in one column", async () => {
    const ev = await makeEvent("Quotes");
    await addAttendee(ev.id, "Tran, Van A", "a@example.com", "2026-12-01T01:00:00Z");
    await addAttendee(ev.id, 'Le "Bee" Thi', "b@example.com", "2026-12-01T02:00:00Z");
    await addAttendee(ev.id, "Two\nLines", "c@example.com", "2026-12-01T03:00:00Z");

    const rows = parseCsv((await getCsv(ev.id)).text);

    expect(rows).toHaveLength(4);
    for (const row of rows) expect(row).toHaveLength(3);
    expect(rows.slice(1).map((r) => r[0])).toEqual(["Tran, Van A", 'Le "Bee" Thi', "Two\nLines"]);
  });

  it.each(["=SUM(A1:A9)", "+1+1", "-2+3", "@cmd"])(
    "AC4: prefixes a name starting with a formula character (%j) with ' (CSV injection)",
    async (name) => {
      const ev = await makeEvent("Injection check");
      await addAttendee(ev.id, name, "x@example.com", "2026-12-01T01:00:00Z");

      const rows = parseCsv((await getCsv(ev.id)).text);

      expect(rows[1][0]).toBe(`'${name}`);
    },
  );

  it("AC4: leaves normal names untouched", async () => {
    const ev = await makeEvent("Normal names");
    await addAttendee(ev.id, "Nguyen Van B", "b@example.com", "2026-12-01T01:00:00Z");

    const rows = parseCsv((await getCsv(ev.id)).text);

    expect(rows[1][0]).toBe("Nguyen Van B");
  });

  it("AC5: returns 404 'event not found' for an unknown event", async () => {
    const res = await getCsv(424242);

    expect(res.status).toBe(404);
    expect(res.body.errors).toEqual(["event not found"]);
  });

  it("AC5: returns 400 when the id is not a number", async () => {
    const res = await getCsv("abc");

    expect(res.status).toBe(400);
  });
});
