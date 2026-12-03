import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

describe("test setup", () => {
  it("uses the test database, never dev.db", () => {
    expect(process.env.DATABASE_URL).toBe("file:./test.db");
  });

  it("starts every test with an empty database", async () => {
    expect(await prisma.event.count()).toBe(0);
    expect(await prisma.attendee.count()).toBe(0);
  });

  it("GET /api/health answers without opening a port", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
