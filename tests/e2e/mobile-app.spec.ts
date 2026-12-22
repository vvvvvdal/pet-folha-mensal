import { test, expect, type Page } from "@playwright/test";
import { activityAction } from "./activity-actions";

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
  await expect(page.locator(".topbar-title")).toHaveText("Frequência");
  await expect(page.locator(".topbar-title")).toBeInViewport();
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

  await page.getByRole("button", { name: "Conta", exact: true }).click();
  await page.getByRole("button", { name: "Avaliar o PET Folha" }).click();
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
  await page.getByRole("button", { name: "Conta", exact: true }).click();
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
  await menu.evaluate((el) => Promise.allSettled(el.getAnimations().map((animation) => animation.finished)));
  const [menuBox, triggerBox] = [(await menu.boundingBox())!, (await trigger.boundingBox())!];
  expect(menuBox.y).toBeGreaterThan(triggerBox.y + triggerBox.height);
  expect(menuBox.x).toBeGreaterThanOrEqual(12);
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(page.viewportSize()!.width - 12);
  expect(await menu.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("o menu do PDF abre colado no botão, inteiro na tela e sem escurecer", async ({ page }) => {
  await page.getByRole("button", { name: "Folha", exact: true }).click();
  const trigger = page.getByRole("button", { name: "PDF", exact: true });
  await expect(trigger).toBeEnabled({ timeout: 30_000 });
  await trigger.click();
  const menu = page.getByRole("region", { name: "Opções do PDF" });
  await expect(menu.getByRole("link", { name: "Baixar PDF" })).toBeVisible({ timeout: 30_000 });
  await menu.evaluate((el) => Promise.allSettled(el.getAnimations().map((animation) => animation.finished)));
  const [menuBox, triggerBox] = [(await menu.boundingBox())!, (await trigger.boundingBox())!];
  const gap = menuBox.y - (triggerBox.y + triggerBox.height);
  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(16);
  expect(menuBox.x).toBeGreaterThanOrEqual(12);
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(page.viewportSize()!.width - 12);
  expect(await menu.evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("as linhas da Conta com seta abrem uma tela inteira com voltar", async ({ page }) => {
  await page.getByRole("button", { name: "Conta", exact: true }).click();
  const viewport = page.viewportSize()!;
  for (const row of ["Meu perfil", "Ajuda e suporte", "Adicionar à tela inicial", "Configurações"]) {
    await page.getByRole("button", { name: row, exact: true }).click();
    const screen = page.locator("dialog[open]");
    await expect(screen).toBeVisible();
    await screen.evaluate((el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
    const box = (await screen.locator(":scope > *").boundingBox())!;
    expect([box.x, box.y, box.width, box.height].map(Math.round), row).toEqual([0, 0, viewport.width, viewport.height]);
    const back = screen.locator("[data-page-head] button:has(.page-back)");
    const backBox = (await back.boundingBox())!;
    expect([backBox.x, backBox.width, backBox.height], row).toEqual([16, 44, 44]);
    // Once by the arrow, once by the phone's own back gesture.
    await back.click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await page.getByRole("button", { name: row, exact: true }).click();
    await expect(screen).toBeVisible();
    await page.goBack();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page.locator(".topbar-title")).toHaveText("Conta");
  }
});

test("na Conta, todas as linhas começam no mesmo ponto, com ou sem seta", async ({ page }) => {
  await page.locator(".mobile-tabbar").getByRole("button", { name: "Conta" }).click();
  const icons = await page.locator(".account-card > button > svg:first-child").evaluateAll((items) => items.filter((item) => (item as SVGElement).getBoundingClientRect().width).map((item) => Math.round(item.getBoundingClientRect().x)));
  expect(icons.length).toBeGreaterThan(5);
  expect(new Set(icons).size).toBe(1);
  // Pulling the page down shows the color of the top bar, not a gap.
  const [html, bar] = await page.evaluate(() => [document.documentElement, document.querySelector(".app-topbar")!].map((el) => getComputedStyle(el).backgroundColor));
  expect(html).toBe(bar);
});

test("as janelas deixam espaço embaixo do último botão", async ({ page }) => {
  await page.locator(".mobile-tabbar").getByRole("button", { name: "Conta" }).click();
  const space = () => page.evaluate(() => {
    const dialog = document.querySelector("dialog[open]")!;
    const buttons = [...dialog.querySelectorAll<HTMLElement>("a, button")].filter((el) => el.offsetParent);
    return innerHeight - buttons.at(-1)!.getBoundingClientRect().bottom;
  });
  await page.getByRole("button", { name: "Avaliar o PET Folha", exact: true }).click();
  await expect.poll(space).toBeGreaterThanOrEqual(16);
  await page.locator("dialog[open]").getByRole("button", { name: "Fechar", exact: true }).click();
  await page.locator(".account-screen").getByRole("button", { name: "Sair", exact: true }).click();
  await expect.poll(space).toBeGreaterThanOrEqual(16);
  const widths = await page.locator("dialog[open] .conclusion-actions > button").evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().width)));
  expect(new Set(widths).size).toBe(1);
});

test("com reduzir movimento a folha aparece sem deslizar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Novidades", exact: true }).click();
  const sheet = page.getByRole("region", { name: "Novidades" });
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("tocar no cartão abre os detalhes, e cada ação sai dali", async ({ page }) => {
  await page.getByRole("button", { name: "Reunião do GAT 2", exact: true }).click();
  const details = page.getByRole("dialog", { name: "Detalhes da atividade" });
  await expect(details.getByRole("heading", { name: "Reunião do GAT 2" })).toBeVisible();
  await expect(details.getByText("14:00 às 15:30")).toBeVisible();
  await expect(details.getByRole("button", { name: "Anexar comprovante" })).toBeVisible();
  await details.getByRole("button", { name: "Editar", exact: true }).click();
  await expect(details).toBeHidden();
  await expect(page.getByRole("dialog", { name: "Editar atividade", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Reunião do GAT 2", exact: true }).click();
  await details.getByRole("button", { name: "Enviar ao Forms", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Enviar ao Forms", exact: true })).toBeVisible();
});

test("o botão de três pontos mostra editar, Forms e excluir, e fecha com Esc", async ({ page }) => {
  const more = page.getByRole("button", { name: "Mais ações: Reunião do GAT 2", exact: true });
  const target = (await more.boundingBox())!;
  expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(44);
  await more.click();
  const menu = page.getByRole("menu", { name: "Ações de Reunião do GAT 2" });
  await expect(menu.getByRole("menuitem")).toHaveText(["Editar", "Enviar ao Forms", "Excluir"]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(more).toBeFocused();
  // Opening the menu never opens the card behind it.
  await expect(page.getByRole("dialog", { name: "Detalhes da atividade" })).toBeHidden();
});

test("deslizar um cartão mostra editar e excluir, e abrir outro fecha o primeiro", async ({ page }) => {
  const swipes = page.locator(".record-swipe");
  const slide = (index: number) => swipes.nth(index).evaluate((row) => { row.scrollLeft = row.scrollWidth; });
  const left = (index: number) => swipes.nth(index).evaluate((row) => row.scrollLeft);
  await swipes.nth(0).scrollIntoViewIfNeeded();
  expect(await left(0)).toBe(0);
  await slide(0);
  await expect(swipes.nth(0).getByRole("button", { name: /^Excluir atividade/ })).toBeInViewport({ ratio: 1 });
  await slide(1);
  await expect.poll(() => left(0)).toBe(0);
  expect(await left(1)).toBeGreaterThan(80);
});

test("a barra tem itens do mesmo tamanho, e o + abre o formulário de qualquer uma", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "Adicionar atividade", exact: true });
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 740 });
    for (const tab of ["Folha", "Comprovantes", "Frequência"]) {
      await page.locator(".mobile-tabbar").getByRole("button", { name: tab }).click();
      await expect(page.getByRole("heading", { name: tab, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      // One title, in the top bar, whole.
      await expect(page.locator(".topbar-title")).toHaveText(tab);
      expect(await page.locator(".topbar-title").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      const add = await box(page, ".add-activity-slot button");
      const bar = await box(page, ".mobile-tabbar");
      // The + sits at the exact center of the bar, and every item has the same size.
      expect(Math.abs(add.x + add.width / 2 - (bar.x + bar.width / 2))).toBeLessThan(1);
      const sizes = await page.locator(".mobile-tabbar button").evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return `${r.width}x${r.height}`; }));
      expect(sizes).toEqual(Array(5).fill("48x48"));
      const icons = await page.locator(".mobile-tabbar button > :is(svg, .avatar)").evaluateAll((items) => items.map((item) => { const r = item.getBoundingClientRect(); return `${r.width}x${r.height}`; }));
      expect(icons).toEqual(Array(5).fill("28x28"));
    }
    await page.locator(".mobile-tabbar").getByRole("button", { name: "Folha" }).click();
    await page.locator(".add-activity-slot button").click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test("as pendências do resumo abrem a lista filtrada", async ({ page }) => {
  await page.getByRole("button", { name: "10 atividades pendentes no Forms" }).click();
  await expect(page.getByRole("button", { name: /^Pendentes no Forms/ })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await box(page, ".activity-list")).y).toBeLessThan(120);
});

test("duas abas abertas não apagam o que a outra salvou", async ({ page, context }) => {
  const other = await context.newPage();
  await other.addInitScript(() => sessionStorage.setItem("mobile-app-seeded", "1"));
  await other.goto("/");
  await activityAction(other, "Excluir", "Reunião do GAT 1");
  await other.getByRole("dialog", { name: "Excluir atividade?" }).getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(page.locator(".record-card")).toHaveCount(9);
});
