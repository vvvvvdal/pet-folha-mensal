import { test, expect, type Page, type Locator } from "@playwright/test";

const user = {
  id: "redesign-profile",
  name: "Participante de teste com nome bastante comprido para verificar a apresentação",
  role: "Estudante",
  gatNumber: "04",
  gatName: "Mangaba",
  createdAt: "2026-10-01T00:00:00.000Z",
};
const activity = {
  id: "redesign-activity", date: "2026-11-30", start: "14:00", end: "15:30",
  description: "Descrição longa da atividade para conferir a apresentação em telas pequenas e também quando há muito conteúdo registrado.",
  modality: "Síncrona virtual", hours: 2,
};

async function seedProfile(page: Page) {
  await page.clock.install({ time: new Date("2026-11-12T15:00:00Z") });
  await page.addInitScript(({ user, activity }) => {
    if (sessionStorage.getItem("redesign-seeded")) return;
    localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([user]));
    localStorage.setItem("pet_folha_active_profile_id_v2", user.id);
    localStorage.setItem(`pet_folha_activities_v2_${user.id}_2026-11`, JSON.stringify([activity]));
    sessionStorage.setItem("redesign-seeded", "1");
  }, { user, activity });
}

async function openAccount(page: Page) {
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  const avatar = page.getByRole("button", { name: "Conta", exact: true });
  if (await avatar.isVisible()) {
    await avatar.click();
    await expect(page.getByRole("heading", { name: "Conta", exact: true })).toBeVisible();
  } else {
    await page.locator(".profile-trigger").click();
    await expect(page.locator("#profile-menu")).toBeVisible();
  }
}

test("entrada apresenta passos, permite pular e lembra a escolha", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img", { name: "Passo 1 de 3" })).toBeVisible();
  await page.locator(".onboarding-steps").getByRole("button", { name: "Como funciona" }).click();
  await expect(page.getByRole("img", { name: "Passo 2 de 3" })).toBeVisible();
  await page.locator(".onboarding-steps").getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByLabel("Nome completo", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nome completo", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Passo 1 de 3" })).toHaveCount(0);

  await page.evaluate(() => localStorage.removeItem("pet_folha_onboarding_seen"));
  await page.reload();
  await page.getByRole("button", { name: "Pular", exact: true }).click();
  await expect(page.getByLabel("Nome completo", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nome completo", { exact: true })).toBeVisible();
});

test("tema claro inicial e preferência Sistema acompanham o aparelho e persistem", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await seedProfile(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await openAccount(page);
  const options = page.getByRole("group", { name: "Tema" }).filter({ visible: true });
  await options.getByRole("button", { name: "Sistema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("Minhas folhas muda mês e o resumo semanal permanece após recarregar", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  const summary = page.getByRole("region", { name: "Resumo da frequência" });
  await summary.getByRole("button", { name: "Semanal" }).click();
  await expect(summary.getByRole("progressbar", { name: /Dias 30 a 30/ })).toHaveAttribute("aria-valuenow", "2");
  await page.reload();
  await expect(summary.getByRole("button", { name: "Semanal" })).toHaveAttribute("aria-pressed", "true");
  await summary.getByRole("button", { name: "Mensal" }).click();
  await page.getByRole("button", { name: "Folha", exact: true }).click();
  await page.getByRole("button", { name: "Minhas folhas", exact: true }).filter({ visible: true }).click();
  const sheets = page.getByRole("dialog", { name: "Minhas folhas" });
  const surface = sheets.locator(".saved-sheets");
  await expect(surface).toBeVisible();
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
    const bg = await surface.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");
    expect(bg).not.toBe("transparent");
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await sheets.getByRole("button", { name: /Outubro\/2026/ }).click();
  await expect(page.getByLabel("Mês da folha")).toHaveValue("2026-10");
  await expect(page.getByRole("heading", { name: "Folha", exact: true })).toBeVisible();
});

test("novidades abre pelo sino, fecha com Escape e devolve foco", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Novidades", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const region = page.getByRole("region", { name: "Novidades" });
  await expect(region).toBeVisible();
  await expect(page.getByRole("button", { name: "Fechar novidades" })).toHaveAttribute("aria-expanded", "true");
  await expect(region.getByRole("button", { name: /fechar/i })).toHaveCount(0);
  await expect(region).not.toContainText(/sino.*fechar/i);
  await page.keyboard.press("Escape");
  await expect(region).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(region).toBeVisible();
  await page.getByRole("button", { name: "Fechar novidades" }).click();
  await expect(region).toBeHidden();
});

test("interface com conteúdo longo cabe em larguras e temas com movimento reduzido", async ({ page }) => {
  await seedProfile(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ["light", "dark"]) {
      await page.evaluate((value) => {
        localStorage.setItem("pet_theme", value);
        document.documentElement.dataset.theme = value;
      }, theme);
      await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
      const overflow = await page.evaluate(() => ({ width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
      expect(overflow.content, `${width}px ${theme}`).toBeLessThanOrEqual(overflow.width + 1);
      const summary = page.getByRole("region", { name: "Resumo da frequência" });
      await expect(summary).toBeVisible();
      const box = await summary.boundingBox();
      expect(box, `${width}px ${theme} summary`).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    }
  }
});

async function addRedesignActivity(page: Page, description: string) {
  const trigger = page.locator("#add-activity-trigger");
  if (await trigger.isVisible()) await trigger.click();
  await page.getByLabel("Atividade realizada", { exact: true }).fill(description);
  await page.getByLabel("Data", { exact: true }).fill("2026-11-12");
  await page.getByLabel("Entrada", { exact: true }).fill("14:00");
  await page.getByLabel("Saída", { exact: true }).fill("15:30");
  await page.getByRole("dialog", { name: "Adicionar atividade", exact: true }).getByRole("button", { name: "Adicionar atividade", exact: true }).click();
}

async function storedDescriptions(page: Page): Promise<string[]> {
  return page.evaluate((id) => {
    const entries = JSON.parse(localStorage.getItem(`pet_folha_activities_v2_${id}_2026-11`) || "[]");
    return entries.map((entry: { description: string }) => entry.description);
  }, user.id);
}

test("aviso aparece no canto, sem sublinhado, e fecha no ×", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await addRedesignActivity(page, "Atividade para o aviso");
  const toast = page.locator(".pet-toast");
  await expect(toast).toContainText("Atividade adicionada.");
  const box = (await toast.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.y + box.height).toBeGreaterThan(viewport.height * 0.6);
  expect(box.x + box.width).toBeGreaterThan(viewport.width - 40);
  await expect(toast.getByRole("button", { name: "Desfazer", exact: true })).toHaveCSS("text-decoration-line", "none");
  await toast.getByRole("button", { name: "Dispensar aviso" }).click();
  await expect(toast).toHaveCount(0);
  expect(await storedDescriptions(page)).toContain("Atividade para o aviso");
});

test("desfazer altera só a última atividade e expira ao mudar de seção", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await addRedesignActivity(page, "Primeira atividade adicionada");
  await expect(page.getByText("Primeira atividade adicionada", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  expect(await storedDescriptions(page)).toContain("Primeira atividade adicionada");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByText("Primeira atividade adicionada", { exact: true })).toHaveCount(0);
  expect(await storedDescriptions(page)).toEqual([activity.description]);

  await addRedesignActivity(page, "Registro preservado após troca");
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeVisible();
  expect(await storedDescriptions(page)).toContain("Registro preservado após troca");
  await page.getByRole("button", { name: "Folha", exact: true }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);
  expect(await storedDescriptions(page)).toContain("Registro preservado após troca");
  await page.clock.fastForward(5_100);
  await expect(page.locator(".pet-toast")).toHaveCount(0);
  expect(await storedDescriptions(page)).toContain("Registro preservado após troca");
});

test("frequência não repete identificação nem mostra lembretes", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect(page.getByText("Lembretes da folha", { exact: false })).toHaveCount(0);
  await expect(page.locator(".app-topbar")).not.toContainText(user.name);
  await expect(page.locator(".profile-trigger")).toHaveCount(1);
  const trigger = page.locator("#add-activity-trigger");
  if (await trigger.isVisible()) await trigger.click();
  await expect(page.getByLabel("Modelo", { exact: true })).toBeVisible();
});

test("rodapé mantém tipografia uniforme em links e botões", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator(".entry-page .site-footer");
  await expect(footer).toBeVisible();
  const styles = await footer.locator("a, button").evaluateAll((elements) => elements.map((element) => {
    const style = getComputedStyle(element);
    return { size: style.fontSize, line: style.lineHeight, weight: style.fontWeight };
  }));
  expect(styles.length).toBeGreaterThan(2);
  for (const style of styles) {
    expect(style.size).toBe("14px");
    expect(style.line).toBe("21px");
    expect(style.weight).toBe(styles[0].weight);
  }
});

/** Height of the switch and width of each option. Fails if a label is cut or runs over the next one. */
async function switchSize(group: Locator) {
  return group.evaluate((element) => {
    const options = [...element.children] as HTMLElement[];
    if (options.some((option) => option.scrollWidth > option.clientWidth)) throw new Error("Texto não cabe na opção");
    return [element, ...options].map((item, index) => {
      const box = item.getBoundingClientRect();
      return Math.round(index ? box.width : box.height);
    });
  });
}

test("Mensal e Semanal não mudam de tamanho ao trocar", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  const period = page.getByRole("group", { name: "Período do resumo e da lista" });
  const sizes: number[][] = [];
  for (const name of ["Mensal", "Semanal"]) {
    await period.getByRole("button", { name, exact: true }).click();
    sizes.push(await switchSize(period));
  }
  expect(sizes[1]).toEqual(sizes[0]);
});

test("opções de acesso mantêm a mesma área ao trocar", async ({ page }) => {
  await page.addInitScript((profile) => {
    localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([profile]));
    localStorage.removeItem("pet_folha_active_profile_id_v2");
    localStorage.setItem("pet_folha_onboarding_seen", "1");
  }, user);
  await page.goto("/");
  const frame = page.locator("#acesso .ui-frame");
  const choices = page.getByRole("group", { name: "Como deseja começar" });
  await expect(choices).toBeVisible();
  const sizes = [];
  const switches: number[][] = [];
  for (const name of ["Continuar", "Primeiro acesso", "Restaurar cópia"]) {
    await choices.getByRole("button", { name, exact: true }).click();
    const box = await frame.boundingBox();
    expect(box).not.toBeNull();
    sizes.push(box!);
    switches.push(await switchSize(choices));
  }
  for (const size of switches) expect(size).toEqual(switches[0]);
  for (const box of sizes) {
    expect(Math.abs(box.width - sizes[0].width)).toBeLessThanOrEqual(1);
    expect(Math.abs(box.height - sizes[0].height)).toBeLessThanOrEqual(1);
    expect(box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(box.height).toBeGreaterThanOrEqual(500);
  }
  if (page.viewportSize()!.width >= 900) expect(sizes[0].width).toBeCloseTo(720, 0);
});

test("janelas usam largura coerente e cabem na tela", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  await openAccount(page);
  const avatar = page.getByRole("button", { name: "Conta", exact: true });
  if (await avatar.isVisible()) await page.getByRole("button", { name: "Meu perfil", exact: true }).click();
  else await page.getByRole("menuitem", { name: "Meu perfil" }).click();
  const profile = page.getByRole("dialog", { name: "Meu perfil" });
  await expect(profile).toBeVisible();
  const profileBox = await profile.boundingBox();
  expect(profileBox).not.toBeNull();
  expect(profileBox!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (page.viewportSize()!.width >= 900) expect(profileBox!.width).toBeCloseTo(720, 0);
  await page.keyboard.press("Escape");
  // No footer inside the app: "Avaliar o PET Folha" lives in Conta (phone) and in the profile menu (desktop).
  if (await avatar.isVisible()) await page.getByRole("button", { name: "Avaliar o PET Folha", exact: true }).click();
  else {
    await page.locator(".profile-trigger").click();
    await page.getByRole("menuitem", { name: "Avaliar o PET Folha" }).click();
  }
  const feedback = page.getByRole("dialog", { name: "Avaliação e sugestões" });
  await expect(feedback).toBeVisible();
  const feedbackBox = await feedback.boundingBox();
  expect(feedbackBox).not.toBeNull();
  expect(feedbackBox!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  // Short notices use the compact 420px width, like confirmations and "PDF pronto".
  const contents = await feedback.locator(":scope > div").boundingBox();
  expect(contents!.width).toBeCloseTo(Math.min(420, feedbackBox!.width), 0);
  await page.keyboard.press("Escape");
  if (page.viewportSize()!.width >= 900) {
    // Short choices ("Antes de sair") use the 560px width.
    await page.locator(".profile-trigger").click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
    const exit = page.getByRole("dialog", { name: "Antes de sair" });
    await expect(exit).toBeVisible();
    expect((await exit.locator(".editor-panel").boundingBox())!.width).toBeCloseTo(560, 0);
    await page.keyboard.press("Escape");
  }
});

test("fechar atividade preenchida pergunta antes de descartar", async ({ page }) => {
  await seedProfile(page);
  await page.goto("/");
  const trigger = page.locator("#add-activity-trigger");
  await trigger.click();
  const form = page.getByRole("dialog", { name: "Adicionar atividade", exact: true });
  const description = form.getByLabel("Atividade realizada", { exact: true });
  await description.fill("Rascunho que deve continuar disponível");
  await form.getByLabel("Entrada", { exact: true }).fill("14:00");

  await form.getByRole("button", { name: "Fechar atividade", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Descartar atividade?" });
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByRole("button", { name: "Continuar editando", exact: true })).toBeFocused();
  await confirmation.getByRole("button", { name: "Continuar editando", exact: true }).click();
  await expect(confirmation).toBeHidden();
  await expect(description).toHaveValue("Rascunho que deve continuar disponível");
  await expect(form.getByLabel("Entrada", { exact: true })).toHaveValue("14:00");

  await form.getByRole("button", { name: "Voltar à lista", exact: true }).click();
  await confirmation.getByRole("button", { name: "Descartar", exact: true }).click();
  await expect(form).toBeHidden();
  await expect(trigger).toHaveText(/Adicionar/);
  await trigger.click();
  await expect(description).toHaveValue("");
  await expect(form.getByLabel("Entrada", { exact: true })).toHaveValue("");

  // Nothing filled: closes without asking.
  await form.getByRole("button", { name: "Fechar atividade", exact: true }).click();
  await expect(form).toBeHidden();
  await expect(confirmation).toHaveCount(0);
});

test("navegação e menus cabem na tela e a barra lateral fica parada", async ({ page }, testInfo) => {
  await seedProfile(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  if (testInfo.project.name === "desktop") {
    for (const width of [1000, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const sidebar = page.locator(".app-sidebar");
      const profile = page.locator(".profile-trigger");
      await expect(page.locator(".dashboard-shell .site-footer")).toHaveCount(0);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      // The top bar has no line and the logo shares its 88px band.
      await expect(page.locator(".app-topbar")).toHaveCSS("border-bottom-width", "0px");
      const brand = await page.locator(".sidebar-inner > .brand > :first-child").boundingBox();
      const topbar = await page.locator(".app-topbar").boundingBox();
      expect(Math.abs((brand!.y + brand!.height / 2) - (topbar!.y + topbar!.height / 2))).toBeLessThanOrEqual(2);
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      const sidebarBox = await sidebar.boundingBox();
      expect(sidebarBox!.width).toBe(width === 1440 ? 304 : 280);
      const inner = await page.locator(".sidebar-inner").boundingBox();
      expect(Math.abs(inner!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(inner!.height - 900)).toBeLessThanOrEqual(1);
      await profile.click();
      const menu = page.locator("#profile-menu");
      const menuBox = await menu.boundingBox();
      const triggerBox = await profile.boundingBox();
      expect(menuBox!.x).toBeCloseTo(triggerBox!.x, 0);
      expect(menuBox!.width).toBeCloseTo(triggerBox!.width, 0);
      expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(triggerBox!.y);
      // Five actions plus the theme switch; still fits between the tabs and the profile at 900px tall.
      expect(menuBox!.height).toBeLessThanOrEqual(320);
      await expect(menu.getByRole("menuitem", { name: "Meu perfil" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(profile).toBeFocused();
    }
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.locator(".profile-trigger").click();
    const navigation = page.getByRole("navigation", { name: "Seções da folha" });
    const menu = page.locator("#profile-menu");
    const tabsBox = await navigation.boundingBox();
    expect((await menu.boundingBox())!.y).toBeGreaterThanOrEqual(tabsBox!.y + tabsBox!.height);
    expect(await menu.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    await navigation.getByRole("button", { name: "Folha", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Folha", exact: true })).toBeVisible();
    await expect(page.locator("#profile-menu")).toBeHidden();
  } else {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    // The sticky top bar only gets a shadow once content scrolls under it.
    const shell = page.locator(".dashboard-shell");
    await expect(shell).not.toHaveAttribute("data-scrolled");
    await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
    await expect(shell).toHaveAttribute("data-scrolled", "");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(shell).not.toHaveAttribute("data-scrolled");
  }
});

test("opções da entrada são acessíveis por teclado", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Mais opções" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("region", { name: "Mais opções" });
  await expect(panel.getByRole("button", { name: "Ajuda", exact: true })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Tema", exact: true })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Configurações" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});
