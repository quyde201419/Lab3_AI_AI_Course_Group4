import { expect, test } from "@playwright/test";

test("create an event, find it by search and sign up for it", async ({ page }) => {
  const title = `E2E demo ${Date.now()}`;
  await page.goto("/");

  // US-01: create
  // exact: "Title" would otherwise also match "Search events by title"
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Location", { exact: true }).fill("Room E2E");
  await page.getByLabel("Starts at", { exact: true }).fill("2026-12-20T18:00");
  await page.getByRole("button", { name: "Create event" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();

  // US-02: search narrows the list to our event only
  await page.getByRole("searchbox", { name: "Search events by title" }).fill(title);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  const card = page.getByRole("listitem").filter({ hasText: title });

  // US-03: sign up -> 1 going, and the search filter stays
  await expect(card).toContainText("0 going");
  await card.getByLabel("Your name").fill("E2E Tester");
  await card.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`);
  await card.getByRole("button", { name: "Sign up" }).click();
  await expect(card).toContainText("1 going");
  await expect(page.getByRole("listitem")).toHaveCount(1);
});
