import { expect, test, type Page } from "@playwright/test";

async function createEvent(page: Page, title: string) {
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Location", { exact: true }).fill("Room E2E");
  await page.getByLabel("Starts at", { exact: true }).fill("2026-12-20T18:00");
  await page.getByRole("button", { name: "Create event" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();
}

test("US-04: edit an event, then delete it (cancel first, then confirm)", async ({ page }) => {
  const title = `E2E edit ${Date.now()}`;
  const renamed = `${title} renamed`;
  await page.goto("/");
  await createEvent(page, title);

  // AC1: edit
  const card = page.getByRole("listitem").filter({ hasText: title });
  await card.getByRole("button", { name: "Edit" }).click();
  await card.getByLabel("Title", { exact: true }).fill(renamed);
  await card.getByLabel("Location", { exact: true }).fill("Room 204");
  await card.getByRole("button", { name: "Save" }).click();
  const renamedCard = page.getByRole("listitem").filter({ hasText: renamed });
  await expect(renamedCard).toContainText("Room 204");

  // AC3: cancelling the confirmation keeps the event
  page.once("dialog", (d) => d.dismiss());
  await renamedCard.getByRole("button", { name: "Delete" }).click();
  await expect(renamedCard).toBeVisible();

  // AC3: confirming removes it
  page.once("dialog", (d) => d.accept());
  await renamedCard.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText(renamed)).toHaveCount(0);
});

test("US-04 AC2: saving an empty title shows an error and keeps the old title", async ({ page }) => {
  const title = `E2E invalid ${Date.now()}`;
  await page.goto("/");
  await createEvent(page, title);

  const card = page.getByRole("listitem").filter({ hasText: title });
  await card.getByRole("button", { name: "Edit" }).click();
  await card.getByLabel("Title", { exact: true }).fill("   ");
  await card.getByRole("button", { name: "Save" }).click();
  await expect(card.getByText("title is required")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();
});
