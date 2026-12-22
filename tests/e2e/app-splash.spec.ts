import { test, expect, type Page } from "@playwright/test";

// Opening animation: once per app session, the PET symbol assembles and flies onto the app's logo
// (phone top bar, computer sidebar). Automation never sees it unless the URL asks with ?splash=1.
const user = { id: "splash", name: "Ana Clara Souza", role: "Estudante", gatNumber: "04", gatName: "Mangaba", createdAt: "2026-10-01T00:00:00.000Z" };

async function seed(page: Page) {
  await page.addInitScript((user) => {
    localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([user]));
    localStorage.setItem("pet_folha_active_profile_id_v2", user.id);
  }, user);
}

const splashOn = (page: Page) => page.evaluate(() => document.documentElement.hasAttribute("data-pet-splash"));

test("a abertura monta o símbolo e pousa no logo do app", async ({ page }, testInfo) => {
  await seed(page);
  // Beside the title on phones, in the sidebar on computers.
  const target = testInfo.project.name === "mobile" ? ".mobile-brand .brand img" : ".app-sidebar .brand img";
  // Watches from the first moment of the page, so a busy computer cannot miss the flight.
  // Just before it hands over, the flown symbol sits on the app's own logo.
  await page.addInitScript((selector) => {
    const watch = () => {
      const flight = document.querySelector(".app-splash-symbol")?.getAnimations().find((animation) => (animation.effect as KeyframeEffect).getKeyframes().some((frame) => String(frame.transform).includes("translate(")));
      if (!flight) return void requestAnimationFrame(watch);
      flight.pause();
      flight.currentTime = Number(flight.effect!.getComputedTiming().endTime) - 0.01;
      const a = document.querySelector(".app-splash-symbol")!.getBoundingClientRect();
      const logo = document.querySelector<HTMLElement>(selector)!;
      const b = logo.getBoundingClientRect();
      Object.assign(window, { petLanded: { dx: Math.abs(a.left + a.width / 2 - (b.left + b.width / 2)), dy: Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)), dw: Math.abs(a.width - b.width), logo: logo.style.opacity } });
      flight.play();
    };
    requestAnimationFrame(watch);
  }, target);
  await page.goto("/?splash=1");
  const splash = page.locator(".app-splash");
  const readLanding = () => page.evaluate(() => (window as unknown as { petLanded?: { dx: number; dy: number; dw: number; logo: string } }).petLanded ?? null);
  await expect.poll(readLanding, { timeout: 8000 }).not.toBeNull();
  const landed = await readLanding();
  // One logo at a time: the app's own waits for the symbol.
  expect(landed!.logo).toBe("0");
  expect(landed!.dx).toBeLessThan(3);
  expect(landed!.dy).toBeLessThan(3);
  expect(landed!.dw).toBeLessThan(3);
  await expect.poll(() => splashOn(page), { timeout: 4000 }).toBe(false);
  await expect(splash).toBeHidden();
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect(page.locator(target)).toHaveCSS("opacity", "1");

  // Once per session: reloading does not play it again.
  await page.reload();
  expect(await splashOn(page)).toBe(false);
  await expect(splash).toBeHidden();
});

test("um toque pula a abertura e o app fica usável", async ({ page }) => {
  await seed(page);
  await page.goto("/?splash=1");
  await expect(page.locator(".app-splash")).toBeVisible();
  await page.mouse.click(20, 400);
  await expect.poll(() => splashOn(page), { timeout: 1500 }).toBe(false);
  await page.getByRole("button", { name: "Adicionar atividade", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Adicionar atividade", exact: true })).toBeVisible();
});

test("sem perfil, pousa no logo da página inicial", async ({ page }) => {
  await page.goto("/?splash=1");
  await expect(page.locator(".app-splash")).toBeVisible();
  await expect.poll(() => splashOn(page), { timeout: 5000 }).toBe(false);
  await expect(page.locator(".entry-header .brand img")).toBeVisible();
});

test("com reduzir movimento ou sob automação não há abertura", async ({ page }) => {
  await seed(page);
  await page.goto("/");
  expect(await splashOn(page)).toBe(false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => sessionStorage.clear());
  await page.goto("/?splash=1");
  expect(await splashOn(page)).toBe(false);
  await expect(page.locator(".app-splash")).toBeHidden();
});
