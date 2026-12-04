import { expect, test, type Page } from "@playwright/test";

async function enterGame(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /find your own horizon/i })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: /enter aurelia bay/i }).click();
  await expect(page.locator(".mini-map-panel")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("canvas")).toBeVisible();
}

test("loads the 3D world after the lightweight start screen", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await enterGame(page);
  await expect(page.locator(".mission-card")).toContainText("A New Horizon");
  expect(pageErrors).toEqual([]);
});

test("PC and Phone graphics profiles can be changed and are saved", async ({ page }) => {
  await enterGame(page);
  await page.getByRole("button", { name: "Graphics settings" }).click();
  const dialog = page.getByRole("dialog", { name: "GRAPHICS SETTINGS" });
  await expect(dialog).toBeVisible();

  const phonePreset = dialog.locator(".preset-button").nth(0);
  await phonePreset.click();
  await expect(phonePreset).toHaveClass(/selected/);
  await expect.poll(async () => page.evaluate(() => {
    const value = localStorage.getItem("gtv6.aurelia-bay.graphics.v1");
    return value ? JSON.parse(value).preset : null;
  })).toBe("phone");

  const pcPreset = dialog.locator(".preset-button").nth(1);
  await pcPreset.click();
  await expect(pcPreset).toHaveClass(/selected/);
  await expect.poll(async () => page.evaluate(() => {
    const value = localStorage.getItem("gtv6.aurelia-bay.graphics.v1");
    return value ? JSON.parse(value).preset : null;
  })).toBe("pc");
  await dialog.getByRole("button", { name: "APPLY & CLOSE" }).click();
  await expect(dialog).toBeHidden();
});

test("mobile layout shows the minimap and supports car exit and re-entry", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterGame(page);
  await expect(page.locator(".accelerator-pedal")).toBeVisible();
  await expect(page.locator(".mini-map-panel")).toBeVisible();

  const interaction = page.locator(".interaction-button");
  await expect(interaction).toContainText("EXIT VEHICLE");
  await expect(interaction).toBeEnabled();
  await interaction.click();

  await expect(page.locator(".foot-controls-layer")).toBeVisible();
  const lookPad = page.locator(".look-pad");
  await expect(lookPad).toBeVisible();
  const lookBounds = await lookPad.boundingBox();
  expect(lookBounds).not.toBeNull();
  await page.mouse.move(lookBounds!.x + lookBounds!.width / 2, lookBounds!.y + lookBounds!.height / 2);
  await page.mouse.down();
  await page.mouse.move(lookBounds!.x + lookBounds!.width / 2 + 36, lookBounds!.y + lookBounds!.height / 2 - 22);
  await page.mouse.up();
  await expect(interaction).toContainText("ENTER VEHICLE");
  await interaction.click();
  await expect(page.locator(".controls-layer")).toBeVisible();
});
