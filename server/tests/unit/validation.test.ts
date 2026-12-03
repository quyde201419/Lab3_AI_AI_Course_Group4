import { describe, expect, it } from "vitest";
import { validateEventInput, validateSignUp } from "../../src/validation.js";

describe("validateEventInput (US-01 AC2)", () => {
  it("lists every problem at once when the body is empty", () => {
    const result = validateEventInput({});

    expect(result).toEqual({
      ok: false,
      errors: ["title is required", "location is required", "startsAt must be a valid date"],
    });
  });

  it("returns trimmed values and a Date for valid input", () => {
    const result = validateEventInput({ title: " Hackathon ", location: " B1 ", startsAt: "2026-12-24T08:00:00Z" });

    expect(result).toEqual({
      ok: true,
      value: { title: "Hackathon", location: "B1", description: "", startsAt: new Date("2026-12-24T08:00:00Z") },
    });
  });

  it("rejects a non-string startsAt even if Date could parse it", () => {
    const result = validateEventInput({ title: "Hackathon", location: "B1", startsAt: 1767225600000 });

    expect(result).toEqual({ ok: false, errors: ["startsAt must be a valid date"] });
  });
});

describe("validateSignUp (US-03 AC2)", () => {
  it.each(["lan@example.com", "  minh.tran@uni.edu.vn  ", "a+b@x.io"])("accepts %j", (email) => {
    expect(validateSignUp({ name: "Lan", email }).ok).toBe(true);
  });

  it.each(["", "lan@", "@example.com", "lan@example", "lan example@x.com", "lan.example.com"])("rejects %j", (email) => {
    expect(validateSignUp({ name: "Lan", email })).toEqual({ ok: false, errors: ["email must be a valid email address"] });
  });

  it("lower-cases and trims the email so duplicates can be detected (AC3)", () => {
    expect(validateSignUp({ name: " Hoa ", email: " Hoa@Example.COM " })).toEqual({
      ok: true,
      value: { name: "Hoa", email: "hoa@example.com" },
    });
  });
});
