import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("US-05 AC6: Download CSV gives the attendee list of that event", async ({ page }) => {
  const title = `E2E csv ${Date.now()}`;
  const email = `csv-${Date.now()}@example.com`;
  await page.goto("/");

  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Location", { exact: true }).fill("Room CSV");
  await page.getByLabel("Starts at", { exact: true }).fill("2026-12-20T18:00");
  await page.getByRole("button", { name: "Create event" }).click();

  const card = page.getByRole("listitem").filter({ hasText: title });
  await card.getByLabel("Your name").fill("CSV Tester");
  await card.getByLabel("Email").fill(email);
  await card.getByRole("button", { name: "Sign up" }).click();
  await expect(card).toContainText("1 going");

  const downloadPromise = page.waitForEvent("download");
  await card.getByRole("link", { name: "Download CSV" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/^event-\d+-attendees\.csv$/);
  const text = await readFile(await download.path(), "utf8");
  const lines = text.trim().split(/\r?\n/);
  expect(lines[0]).toBe("name,email,signedUpAt");
  expect(lines).toHaveLength(2);
  expect(lines[1]).toContain(`CSV Tester,${email},`);
});
