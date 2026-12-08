import { expect, test } from "@playwright/test";

const shot = (name: string) => `test-results/screens/${test.info().project.name}-${name}.png`;

test("voice call: spoken question -> streamed captions + spoken answer with sources", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ask", exact: true })).toBeVisible();
  await page.screenshot({ path: shot("1-welcome") });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: shot("1-welcome-dark") });
  await page.emulateMedia({ colorScheme: "light" });

  await page.getByRole("button", { name: "Start Conversation" }).click();
  const call = page.getByRole("dialog", { name: "Voice call" });
  await expect(call.getByRole("button", { name: "End call" })).toBeVisible();

  // Captions must stream with the voice: visible early, then keep growing.
  const caption = call.getByTestId("live-caption");
  await expect(caption).toBeVisible({ timeout: 60_000 });
  const early = (await caption.innerText()).length;
  await page.screenshot({ path: shot("2-call-streaming") });
  await expect(async () => expect((await caption.innerText()).length).toBeGreaterThan(early + 5)).toPass({ timeout: 15_000 });
  await expect(caption).toContainText(/Riara/i, { timeout: 30_000 });
  await expect(call.getByRole("button", { name: /Source: Bill Mageni CV/ })).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: shot("3-call") });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: shot("3-call-dark") });
  await page.emulateMedia({ colorScheme: "light" });

  await call.getByRole("button", { name: /Source: Bill Mageni CV/ }).click();
  await expect(page.getByText(/answer was based on/)).toBeVisible();
  await page.screenshot({ path: shot("4-source") });
  await page.keyboard.press("Escape");

  await call.getByRole("button", { name: "End call" }).click();
  await expect(page.getByText(/Riara/i).first()).toBeVisible();
  await page.screenshot({ path: shot("5-thread-after-call") });
});

test("typed question -> text answer from documents", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("textbox").first();
  await box.fill("What programming languages does Bill know?");
  await box.press("Enter");
  await expect(page.getByText(/Python/).first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/-----/)).toHaveCount(0);
  await page.screenshot({ path: shot("6-typed") });
});

test("library loads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Library" }).first().click();
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Bill Mageni CV" })).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: shot("7-library"), fullPage: true });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: shot("7-library-dark"), fullPage: true });
});

test("library: upload -> ready -> delete with confirmation", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one project is enough (shared Azure index)");
  test.setTimeout(300_000); // free Search tier: on-demand indexer runs at most every 180 s
  await page.goto("/");
  await page.getByRole("button", { name: "Library" }).first().click();
  const name = "e2e-upload-note.txt";
  await page.locator('input[type="file"]').setInputFiles({ name, mimeType: "text/plain", buffer: Buffer.from("E2E test note: the office plant is called Ferdinand.") });
  const row = page.getByRole("listitem").filter({ hasText: "e2e-upload-note" });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row.getByText(/Ready/)).toBeVisible({ timeout: 240_000 });
  await row.getByRole("button", { name: `Delete ${name}` }).click();
  await expect(page.getByText(/This can’t be undone/)).toBeVisible();
  await page.screenshot({ path: shot("8-delete-confirm") });
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(row).toBeHidden({ timeout: 20_000 });
});
