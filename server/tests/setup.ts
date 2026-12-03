import { afterAll, beforeEach } from "vitest";
import { prisma } from "../src/db.js";

// Every test starts from an empty database.
beforeEach(async () => {
  await prisma.attendee.deleteMany();
  await prisma.event.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
