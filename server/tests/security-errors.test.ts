import request from "supertest";
import { Prisma } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";
import { hashEditToken } from "../src/edit-token.js";

// Lab 07 – F2: errors must not leak stack traces or crash the API.

afterEach(() => {
  vi.restoreAllMocks();
});

function expectNoInternals(text: string) {
  expect(text).not.toMatch(/node_modules|at JSON\.parse|\bat \w+ \(|[A-Z]:\\|\/src\//);
}

describe("F2 – error handling", () => {
  it("malformed JSON returns 400 with a generic JSON error, no stack trace", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Content-Type", "application/json")
      .send("{bad");

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body).toEqual({ errors: ["invalid JSON"] });
    expectNoInternals(res.text);
  });

  it("an unexpected database error returns 500 with a generic message instead of hanging or crashing", async () => {
    vi.spyOn(prisma.event, "findMany").mockRejectedValueOnce(new Error("SQLITE_IOERR at C:\\secret\\path\\dev.db"));

    const res = await request(app).get("/api/events").timeout(2000);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ errors: ["internal server error"] });
    expect(res.text).not.toContain("SQLITE_IOERR");
    expectNoInternals(res.text);
  });

  it("an event deleted by a concurrent request (Prisma P2025) returns 404, not a crash", async () => {
    const ev = await prisma.event.create({
      data: { title: "Race", location: "Hall", startsAt: new Date("2027-01-01T10:00:00Z"), editTokenHash: hashEditToken("race-token") },
    });
    vi.spyOn(prisma.event, "delete").mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Record to delete does not exist.", {
        code: "P2025",
        clientVersion: Prisma.prismaVersion.client,
      }),
    );

    const res = await request(app).delete(`/api/events/${ev.id}`).set("X-Edit-Token", "race-token").timeout(2000);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ errors: ["event not found"] });
  });
});
