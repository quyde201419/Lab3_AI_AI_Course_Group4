import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

// Lab 07 – F1. There are no accounts (PRD: out of scope), so ownership is proven with an
// edit token: 32 random bytes returned once when the event is created. Only its SHA-256 is
// stored. A plain hash is enough here (unlike passwords) because the token is random and
// long, so it cannot be guessed or brute-forced from the hash.

export const EDIT_TOKEN_HEADER = "X-Edit-Token";

export function newEditToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashEditToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Constant-time comparison, so response timing does not reveal how much of a guess matched.
export function editTokenMatches(given: unknown, storedHash: string | null): boolean {
  if (typeof given !== "string" || given === "" || !storedHash) return false;
  const a = Buffer.from(hashEditToken(given), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Never send the hash to a client.
export function withoutTokenHash<T extends { editTokenHash?: string | null }>(event: T): Omit<T, "editTokenHash"> {
  const { editTokenHash: _hash, ...rest } = event;
  return rest;
}
