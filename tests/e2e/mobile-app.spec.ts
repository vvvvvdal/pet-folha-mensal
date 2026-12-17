import { test, expect, type Page } from "@playwright/test";

// Phones follow the iPhone pattern: windows rise as sheets, Drive/Cópia are menus under their button,
// confirmations are centered alerts, and the page behind any window stops (no scroll, top bar in place).
const user = { id: "mobile-app", name: "Ana Clara Souza", role: "Estudante", gatNumber: "04", gatName: "Mangaba", createdAt: "2026-10-01T00:00:00.000Z" };
const activities = Array.from({ length: 10 }, (_, index) => ({
  id: `mobile-${index}`, date: `2026-11-${String(index + 1).padStart(2, "0")}`, start: "14:00", end: "15:30",
  description: `Reunião do GAT ${index + 1}`, modality: "Síncrona virtual", hours: 2,
}));

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "comportamento só do celular");
  await page.clock.install({ time: new Date("2026-11-12T15:00:00Z") });
  await page.addInitScript(({ user, activities }) => {
    if (sessionStorage.getItem("mobile-app-seeded")) return;
    localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([user]));
    localStorage.setItem("pet_folha_active_profile_id_v2", user.id);
    localStorage.setItem(`pet_folha_activities_v2_${user.id}_2026-11`, JSON.stringify(activities));
    sessionStorage.setItem("mobile-app-seeded", "1");
  }, { user, activities });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
});

const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;
const htmlOverflow = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).overflow);

test("Novidades sobe como folha, o topo fica no lugar e a página para atrás", async ({ page }) => {
  await page.mouse.wheel(0, 900);
  await expect(page.locator(".dashboard-shell")).toHaveAttribute("data-title-hidden", "");
  await expect(page.locator(".topbar-title")).toHaveText("Frequência");
  await page.getByRole("button", { name: "Novidades", exact: true }).click();
  const sheet = page.getByRole("region", { name: "Novidades" });
  await expect(sheet).toBeVisible();
  const viewport = page.viewportSize()!;
  await expect.poll(async () => Math.round((await sheet.boundingBox())!.y + (await sheet.boundingBox())!.height)).toBe(viewport.height);
  expect((await sheet.boundingBox())!.width).toBe(viewport.width);
  expect((await box(page, ".app-topbar")).y).toBe(0);
  expect(await htmlOverflow(page)).toBe("hidden");
  const dim = await sheet.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor);
  expect(dim).toBe("rgba(0, 0, 0, 0.4)");
  // The bottom bar stays where it was, darkened, without its own blur.
  const tabbar = page.locator(".mobile-tabbar");
  expect((await tabbar.boundingBox())!.y).toBeLessThan(viewport.height);
  expect(await tabbar.evaluate((el) => getComputedStyle(el).backdropFilter)).toBe("none");

  await sheet.getByRole("button", { name: "OK" }).click();
  await expect(sheet).toBeHidden();
  expect(await htmlOverflow(page)).not.toBe("hidden");
});

test("arrastar a folha para baixo pelo topo fecha", async ({ page }) => {
  await page.getByRole("button", { name: "Novidades", exact: true }).click();
  const sheet = page.getByRole("region", { name: "Novidades" });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(400);
  const top = (await sheet.boundingBox())!;
  await page.mouse.move(top.x + 60, top.y + 30);
  await page.mouse.down();
  await page.mouse.move(top.x + 60, top.y + 330, { steps: 6 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();

  await page.getByRole("button", { name: "Abrir Conta" }).click();
  await page.getByRole("button", { name: "Ajuda e suporte" }).click();
  const help = page.locator("dialog[open]");
  await expect(help).toHaveClass(/pet-dialog-sheet/);
  await page.waitForTimeout(400);
  const panel = (await help.locator(":scope > div").boundingBox())!;
  expect(Math.round(panel.y + panel.height)).toBe(page.viewportSize()!.height);
  await page.mouse.move(panel.x + 40, panel.y + 24);
  await page.mouse.down();
  await page.mouse.move(panel.x + 40, panel.y + 324, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("tocar fora fecha a folha, mas a confirmação fica no centro esperando a escolha", async ({ page }) => {
  await page.getByRole("button", { name: "Abrir Conta" }).click();
  await page.getByRole("button", { name: "Avaliar o PET Folha" }).click();
  await expect(page.locator("dialog[open]")).toHaveClass(/pet-dialog-sheet/);
  await page.mouse.click(180, 20);
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  await page.locator(".mobile-tabbar button").first().click();
  await page.getByRole("button", { name: /Excluir/ }).first().click();
  const alert = page.locator("dialog[open]");
  await expect(alert).toHaveClass(/pet-dialog-alert/);
  const card = (await alert.locator(":scope > div").boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(Math.abs(card.y + card.height / 2 - viewport.height / 2)).toBeLessThan(40);
  // The sticky bottom bar stays on screen under the alert.
  expect((await box(page, ".mobile-tabbar")).y).toBeLessThan(viewport.height);
  await page.mouse.click(180, 20);
  await expect(alert).toBeVisible();
  await alert.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("o menu Cópia abre sob o botão, inteiro na tela e sem escurecer", async ({ page }) => {
  const trigger = page.locator(".mobile-copy");
  await trigger.click();
  const menu = page.getByRole("region", { name: "Cópia de segurança" });
  await expect(menu).toBeVisible();
  await menu.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
  const [menuBox, triggerBox] = [(await menu.boundingBox())!, (await trigger.boundingBox())!];
  expect(menuBox.y).toBeGreaterThan(triggerBox.y + triggerBox.height);
  expect(menuBox.x).toBeGreaterThanOrEqual(12);
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(page.viewportSize()!.width - 12);
  expect(await menu.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("com reduzir movimento a folha aparece sem deslizar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Novidades", exact: true }).click();
  const sheet = page.getByRole("region", { name: "Novidades" });
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});
