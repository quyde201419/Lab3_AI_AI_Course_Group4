// Pure input checks, shared by the routes and unit-tested on their own.

export type EventInput = { title: string; description: string; location: string; startsAt: Date };
export type SignUpInput = { name: string; email: string };

type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isBlank = (v: unknown) => typeof v !== "string" || v.trim() === "";

// Lab 07 – F3: upper bounds on every text field (checked after trim), so a client cannot
// store ~100 KB strings per request. Email: 254 is the maximum length of an address (RFC 5321).
export const MAX_LENGTH = { title: 200, location: 200, description: 2000, name: 100, email: 254 } as const;

function checkMaxLength(errors: string[], field: keyof typeof MAX_LENGTH, value: unknown) {
  if (typeof value === "string" && value.trim().length > MAX_LENGTH[field]) {
    errors.push(`${field} must be at most ${MAX_LENGTH[field]} characters`);
  }
}

// US-01 AC2
export function validateEventInput(body: unknown): Result<EventInput> {
  const { title, description, location, startsAt } = (body ?? {}) as Record<string, unknown>;
  const errors: string[] = [];

  if (isBlank(title)) errors.push("title is required");
  if (isBlank(location)) errors.push("location is required");
  checkMaxLength(errors, "title", title);
  checkMaxLength(errors, "location", location);
  checkMaxLength(errors, "description", description);
  const date = new Date(startsAt as string);
  if (typeof startsAt !== "string" || Number.isNaN(date.getTime())) errors.push("startsAt must be a valid date");

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title: (title as string).trim(),
      description: typeof description === "string" ? description.trim() : "",
      location: (location as string).trim(),
      startsAt: date,
    },
  };
}

// US-03 AC2
export function validateSignUp(body: unknown): Result<SignUpInput> {
  const { name, email } = (body ?? {}) as Record<string, unknown>;
  const errors: string[] = [];

  if (isBlank(name)) errors.push("name is required");
  checkMaxLength(errors, "name", name);
  if (typeof email === "string" && email.trim().length > MAX_LENGTH.email) {
    // Checked before the pattern, so the regex never runs on a huge string.
    checkMaxLength(errors, "email", email);
  } else if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    errors.push("email must be a valid email address");
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { name: (name as string).trim(), email: (email as string).trim().toLowerCase() } };
}
