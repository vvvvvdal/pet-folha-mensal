import { test, expect } from "@playwright/test";

// The YouTube player is only created after a tap: phones get the vertical Short, larger screens the horizontal cut.
test("Ajuda mostra os vídeos e só cria o player ao tocar", async ({ page, isMobile }) => {
  const youtube: string[] = [];
  await page.route(/youtube-nocookie\.com|youtube\.com|ytimg\.com/, (route) => {
    youtube.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Mais opções" }).click();
  await page.getByRole("region", { name: "Mais opções" }).getByRole("button", { name: "Ajuda", exact: true }).click();
  const help = page.getByRole("dialog", { name: "Ajuda com sua folha" });
  await expect(help.getByRole("heading", { name: "Vídeos", exact: true })).toBeVisible();
  const rows = help.locator(".tutorial-row");
  await expect(rows).toHaveCount(7);
  await expect(help.locator("iframe")).toHaveCount(0);
  expect(youtube).toEqual([]);

  const first = rows.filter({ hasText: "Primeiro acesso" });
  await first.click();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  const frame = help.locator("iframe");
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute("title", "Vídeo: Primeiro acesso");
  const src = await frame.getAttribute("src");
  expect(src).toContain("https://www.youtube-nocookie.com/embed/");
  expect(src).toContain(isMobile ? "cQYaWpY7Wcc" : "Dt7yOLxnZgQ");
  await expect(help.getByRole("link", { name: "Abrir no YouTube" })).toHaveAttribute(
    "href",
    isMobile ? "https://www.youtube.com/shorts/cQYaWpY7Wcc" : "https://www.youtube.com/watch?v=Dt7yOLxnZgQ",
  );

  // Another video replaces the player; tapping the open one closes it.
  const forms = rows.filter({ hasText: "Enviar ao Forms" });
  await forms.click();
  await expect(frame).toHaveCount(1);
  await expect(first).toHaveAttribute("aria-expanded", "false");
  await forms.click();
  await expect(help.locator("iframe")).toHaveCount(0);
});

test("página inicial mostra os vídeos antes das dúvidas", async ({ page }) => {
  await page.route(/youtube-nocookie\.com|youtube\.com|ytimg\.com/, (route) => route.abort());
  await page.goto("/");
  const section = page.locator("#videos");
  await expect(section.getByRole("heading", { name: "Vídeos de cada parte" })).toBeVisible();
  await expect(section.locator(".tutorial-row")).toHaveCount(7);
  await expect(section.locator("iframe")).toHaveCount(0);
});
