import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/docs/motion/toaster");
  await expect(page.locator('[data-slot="toaster"]')).toHaveCount(1);
});

test("updates the loading toast in place and dismisses it with Escape", async ({
  page,
}) => {
  await page.getByRole("button", { exact: true, name: "Promise" }).click();
  const card = page.locator('[data-slot="toast"]');
  await expect(card).toHaveText("Publishing…");
  const loading = await card.evaluateHandle((node) => node);
  await expect(card).toHaveText("Published");
  await expect(card).toHaveCount(1);
  expect(
    await card.evaluate((node, original) => node === original, loading)
  ).toBe(true);
  await loading.dispose();
  await card.getByRole("button").press("Escape");
  await expect(card).toHaveCount(0);
});

test("pauses the stack on focus and resumes the remaining time", async ({
  page,
}) => {
  await page.getByRole("button", { exact: true, name: "Success" }).click();
  await page.getByRole("button", { exact: true, name: "Error" }).click();
  const cards = page.locator('[data-slot="toast"]');
  await expect(cards).toHaveCount(2);
  await page.mouse.move(0, 0);
  // Leave about one second on the timer before pausing.
  await page.waitForTimeout(3000);
  await cards.first().getByRole("button").focus();
  await expect
    .poll(async () => {
      const first = await cards.first().boundingBox();
      const last = await cards.last().boundingBox();
      return first && last && first.y >= last.y + last.height;
    })
    .toBe(true);
  // Wait beyond the four-second timeout while Motion uses the real frame clock.
  await page.waitForTimeout(4600);
  await expect(cards).toHaveCount(2);
  await page.getByRole("button", { exact: true, name: "Success" }).focus();
  await expect(cards).toHaveCount(0, { timeout: 2500 });
});

test("holds a notification on hover and dismisses a horizontal swipe", async ({
  page,
}) => {
  await page.getByRole("button", { exact: true, name: "Success" }).click();
  const card = page.locator('[data-slot="toast"]');
  await card.hover();
  // Wait beyond the four-second timeout while Motion uses the real frame clock.
  await page.waitForTimeout(4600);
  await expect(card).toBeVisible();
  const box = await card.boundingBox();
  if (!box) {
    throw new Error("Missing toast");
  }
  await page.mouse.down();
  await page.mouse.move(box.x + 15, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(card).toHaveCount(0, { timeout: 2000 });
});

test("resumes after the focused notification disappears without focusout", async ({
  page,
}) => {
  await page.getByRole("button", { exact: true, name: "Success" }).click();
  await page.getByRole("button", { exact: true, name: "Error" }).click();
  await page.mouse.move(0, 0);
  const cards = page.locator('[data-slot="toast"]');
  await expect(cards).toHaveCount(2);
  const dismiss = cards.first().getByRole("button");
  await dismiss.focus();
  await dismiss.evaluate((button) => {
    button.addEventListener("focusout", (event) => event.stopPropagation(), {
      once: true,
    });
  });
  await dismiss.press("Escape");
  await expect(cards).toHaveCount(1);
  await expect(cards).toHaveText("Changes saved");
  await expect(cards).toHaveCount(0, { timeout: 6000 });
});
