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
  await expect(rows).toHaveCount(8);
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

test("página inicial destaca o vídeo 00 e só cria o player ao tocar", async ({ page, isMobile }) => {
  await page.route(/youtube-nocookie\.com|youtube\.com|ytimg\.com/, (route) => route.abort());
  await page.goto("/");
  const section = page.locator("#videos");
  await expect(section.getByRole("heading", { name: "Vídeos tutoriais" })).toBeVisible();
  // The featured video plus seven rows: eight buttons, and no player before a tap.
  await expect(section.locator("button[aria-expanded]")).toHaveCount(8);
  await expect(section.locator(".tutorial-row")).toHaveCount(7);
  await expect(section.locator("iframe")).toHaveCount(0);

  const featured = section.locator(".tutorial-featured-button");
  await featured.click();
  await expect(featured).toHaveAttribute("aria-expanded", "true");
  await expect(featured).toBeFocused();
  const src = await section.locator("iframe").getAttribute("src");
  expect(src).toContain(isMobile ? "smk1YcifLcg" : "6Aq9r_TUC_E");
  await featured.click();
  await expect(section.locator("iframe")).toHaveCount(0);
});

test("página inicial mostra a tela real do app e os 3 passos com o prazo do GAT", async ({ page, isMobile }) => {
  await page.goto("/");
  const showcase = page.getByRole("figure", { name: "Tela do PET Folha com dados de exemplo" });
  await expect(showcase.locator(".entry-count + .sr-only")).toHaveText("21");
  // Only the screen for this width and theme (light) is shown.
  const visible = showcase.locator("img:visible");
  await expect(visible).toHaveCount(1);
  await expect(visible).toHaveAttribute("src", new RegExp(isMobile ? "app-celular-claro" : "app-computador-claro"));
  const steps = page.locator("#como-funciona .entry-timeline > li");
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(2)).toContainText("ou até o dia que o seu GAT definir");
});
