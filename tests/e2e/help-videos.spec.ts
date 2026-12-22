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

test("página inicial toca na tela grande o vídeo escolhido na lista", async ({ page, isMobile }) => {
  await page.route(/youtube-nocookie\.com|youtube\.com|ytimg\.com/, (route) => route.abort());
  await page.goto("/");
  const section = page.locator("#videos");
  await expect(section.getByRole("heading", { name: "Aprenda em menos de 1 minuto." })).toBeVisible();
  const choices = section.locator(".tutorial-choice");
  await expect(choices).toHaveCount(8);
  await expect(choices.first()).toHaveAttribute("aria-current", "true");
  // No player before a tap.
  await expect(section.locator("iframe")).toHaveCount(0);

  await section.getByRole("button", { name: "Assistir: PET Folha em 1 minuto" }).click();
  const frame = section.locator("iframe");
  await expect(frame).toHaveAttribute("src", new RegExp(isMobile ? "smk1YcifLcg" : "6Aq9r_TUC_E"));
  // The play button leaves the page; focus goes to the player that took its place.
  await expect(section.locator(".tutorial-frame")).toBeFocused();

  const forms = choices.filter({ hasText: "Enviar ao Forms" });
  await forms.click();
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute("title", "Vídeo: Enviar ao Forms");
  await expect(forms).toHaveAttribute("aria-current", "true");
  await expect(choices.first()).not.toHaveAttribute("aria-current", "true");
});

test("página inicial mostra telas reais do app e os 3 passos com o prazo do GAT", async ({ page, isMobile }) => {
  await page.goto("/");
  const showcase = page.getByRole("figure", { name: "Tela do PET Folha com dados de exemplo" });
  // Phones show the phone; computers show both. Only the light theme images are on screen.
  // The final screens only: the scene's earlier screens and window lie over them.
  const visible = showcase.locator(".device-screen > img:not(.device-before):visible");
  await expect(visible).toHaveCount(isMobile ? 1 : 2);
  await expect(visible.last()).toHaveAttribute("src", /inicio-celular-claro/);
  if (!isMobile) await expect(visible.first()).toHaveAttribute("src", /inicio-computador-claro/);
  const steps = page.locator("#como-funciona .entry-steps > li");
  await expect(steps).toHaveCount(3);
  // Each step acts out its own scene, and ends on its final picture.
  for (const [index, name] of [/entram 2 horas na folha/, /21 de 32 horas no mês/, /assinada pelo participante/].entries()) {
    const step = steps.nth(index);
    await step.scrollIntoViewIfNeeded();
    await expect(step.getByRole("img", { name })).toBeVisible();
    await expect.poll(() => step.evaluate((element) => element.getAnimations({ subtree: true }).every((animation) => animation.playState === "finished")), { timeout: 10_000 }).toBe(true);
    await expect(step).toHaveCSS("opacity", "1");
  }
  await expect(steps.nth(2)).toContainText("ou até o dia que o seu GAT definir");
  // Every image exists and nothing is wider than the page.
  for (const image of await page.locator(".entry-page main img:visible").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("as telas do topo encenam uma atividade: o mês vai de 18 para 21 h no celular e no computador", async ({ page, isMobile }) => {
  await page.goto("/");
  const scene = page.locator(".entry-showcase");
  await expect(scene).toContainText("o mês passa de 18 para 21 de 32 horas");
  const before = scene.locator(".device-before:visible");
  await expect(before).toHaveCount(isMobile ? 1 : 2);
  await scene.locator("[data-cue]").evaluate((element) => element.scrollIntoView({ block: "center" }));
  await expect(scene).toHaveAttribute("data-in", "");
  // It ends on the month with the new activity: the earlier screens and the window are gone.
  await expect.poll(() => scene.evaluate((element) => element.getAnimations({ subtree: true }).filter((animation) => animation.timeline === document.timeline).every((animation) => animation.playState === "finished")), { timeout: 12_000 }).toBe(true);
  for (const layer of await before.all()) await expect(layer).toHaveCSS("opacity", "0");
  const phone = (await scene.locator(".entry-phone .device-screen").boundingBox())!;
  const sheet = (await scene.locator(".device-sheet").boundingBox())!;
  expect(sheet.y).toBeGreaterThanOrEqual(phone.y + phone.height - 1);
});

test("com movimento reduzido, a página inicial aparece direto no estado final", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Sua folha do mês, pronta para assinar." })).toBeVisible();
  await expect(page.locator(".entry-page")).not.toHaveAttribute("data-motion");
  for (const layer of await page.locator(".device-before:visible, .device-dim").all()) await expect(layer).toHaveCSS("opacity", "0");
  for (const element of await page.locator(".entry-page [data-reveal]").all()) await expect(element).toHaveCSS("opacity", "1");
  expect(await page.locator(".entry-page").evaluate((element) => element.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running").length)).toBe(0);
});
