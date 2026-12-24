import { test, expect, type Locator, type Page } from "@playwright/test";
import { activityAction } from "./activity-actions";

// Every form field must stay inside the screen and never cover its neighbour.
// The "iphone" project runs this file in WebKit, where date and time inputs keep a wide native size.
const user = {
  id: "fields-profile",
  name: "Participante com nome comprido para conferir os campos",
  role: "Estudante",
  gatNumber: "04",
  gatName: "Mangaba",
  createdAt: "2026-10-01T00:00:00.000Z",
};
const activity = {
  id: "fields-activity", date: "2026-11-10", start: "13:30", end: "17:30",
  description: "Reunião do GAT", modality: "Síncrona virtual", hours: 5,
};

async function seed(page: Page) {
  await page.clock.install({ time: new Date("2026-11-12T15:00:00Z") });
  await page.addInitScript(({ user, activity }) => {
    if (sessionStorage.getItem("fields-seeded")) return;
    localStorage.setItem("pet_folha_onboarding_seen", "1");
    localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([user]));
    localStorage.setItem("pet_folha_active_profile_id_v2", user.id);
    localStorage.setItem(`pet_folha_activities_v2_${user.id}_2026-11`, JSON.stringify([activity]));
    sessionStorage.setItem("fields-seeded", "1");
  }, { user, activity });
}

async function expectFieldsFit(dialog: Locator, where: string) {
  // A window that is still sliding in has its fields off screen for a moment.
  await dialog.evaluate((el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
  const problems = await dialog.evaluate((root) => {
    const width = document.documentElement.clientWidth;
    const fields = [...root.querySelectorAll<HTMLElement>("input, select, textarea")].filter((field) => {
      if (field instanceof HTMLInputElement && ["hidden", "checkbox", "radio", "file"].includes(field.type)) return false;
      const box = field.getBoundingClientRect();
      return box.width > 2 && box.height > 2 && getComputedStyle(field).visibility !== "hidden";
    });
    const boxes = fields.map((field) => ({ name: field.id || field.getAttribute("name") || field.tagName, box: field.getBoundingClientRect() }));
    const found: string[] = [];
    for (const { name, box } of boxes)
      if (box.left < -0.5 || box.right > width + 0.5) found.push(`${name} sai da tela (${Math.round(box.left)}–${Math.round(box.right)} de ${width})`);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].box;
        const b = boxes[j].box;
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 1 && y > 1) found.push(`${boxes[i].name} invade ${boxes[j].name}`);
      }
    return found;
  });
  expect(problems, where).toEqual([]);
}

async function openProfile(page: Page) {
  const avatar = page.getByRole("button", { name: "Conta", exact: true });
  if (await avatar.isVisible()) {
    await expect(async () => {
      await avatar.click();
      await expect(page.getByRole("heading", { name: "Conta", exact: true })).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByRole("button", { name: "Meu perfil", exact: true }).click();
  } else {
    await page.locator(".profile-trigger").click();
    await page.getByRole("menuitem", { name: "Meu perfil", exact: true }).click();
  }
}

async function checkForms(page: Page, where: string) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible({ timeout: 30_000 });

  await page.locator("#add-activity-trigger").click();
  const add = page.getByRole("dialog", { name: "Adicionar atividade", exact: true });
  await expect(add.getByLabel("Entrada", { exact: true })).toBeVisible();
  await add.getByLabel("Data", { exact: true }).fill("2026-11-20");
  await add.getByLabel("Entrada", { exact: true }).fill("13:30");
  await add.getByLabel("Saída", { exact: true }).fill("17:30");
  await expectFieldsFit(add, `${where}: adicionar atividade`);
  await page.keyboard.press("Escape");
  const discard = page.getByRole("dialog", { name: "Descartar atividade?" });
  if (await discard.isVisible().catch(() => false)) await discard.getByRole("button", { name: "Descartar", exact: true }).click();
  await expect(add).toBeHidden();

  await activityAction(page, "Editar");
  const edit = page.getByRole("dialog", { name: "Editar atividade", exact: true });
  await expect(edit.getByLabel("Entrada", { exact: true })).toBeVisible();
  await expectFieldsFit(edit, `${where}: editar atividade`);
  await edit.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(edit).toBeHidden();

  await page.getByRole("button", { name: /^Enviar ao Forms:/ }).first().click();
  const forms = page.getByRole("dialog", { name: "Enviar ao Forms", exact: true });
  await expect(forms.getByLabel("Tipo de atividade", { exact: true })).toBeVisible();
  await expectFieldsFit(forms, `${where}: Forms`);
  await page.keyboard.press("Escape");
  await expect(forms).toBeHidden();

  await openProfile(page);
  const profile = page.getByRole("dialog", { name: "Meu perfil", exact: true });
  await expect(profile.getByLabel("Nome completo", { exact: true })).toBeVisible();
  await expectFieldsFit(profile, `${where}: perfil`);
}

test("campos cabem na tela e não se sobrepõem", async ({ page }, testInfo) => {
  await seed(page);
  if (testInfo.project.name !== "desktop") {
    await checkForms(page, testInfo.project.name);
    return;
  }
  for (const width of [1440, 768]) {
    await page.setViewportSize({ width, height: 1000 });
    await checkForms(page, `${width}px`);
  }
});

test("listas de escolha usam uma seta só, com folga e sem cortar o texto", async ({ page }) => {
  await seed(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible({ timeout: 30_000 });
  // Phones draw their own arrow beside the month; the list over it is invisible.
  const month = page.getByLabel("Mês da folha");
  const ownArrow = await page.locator(".month-short svg").isVisible();
  await expect(month).toHaveCSS("opacity", ownArrow ? "0" : "1");

  await page.locator("#add-activity-trigger").click();
  const list = page.locator("#activity-modality");
  await expect(list).toBeVisible();
  await list.selectOption("Síncrona presencial");
  await expect(list).toHaveCSS("appearance", "none");
  const arrows: string[] = [];
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
    const look = await list.evaluate((element: HTMLSelectElement) => {
      const style = getComputedStyle(element);
      const pen = document.createElement("canvas").getContext("2d")!;
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const room = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return { image: style.backgroundImage, repeat: style.backgroundRepeat, right: parseFloat(style.paddingRight), spare: room - pen.measureText(element.selectedOptions[0].text).width };
    });
    expect(look.image).toContain("svg");
    expect(look.repeat).toBe("no-repeat");
    expect(look.right).toBeGreaterThanOrEqual(32);
    expect(look.spare).toBeGreaterThanOrEqual(0);
    arrows.push(look.image);
  }
  expect(arrows[0]).not.toBe(arrows[1]);

  // High contrast keeps the browser's arrow.
  await page.emulateMedia({ forcedColors: "active" });
  await expect(list).toHaveCSS("background-image", "none");
  await expect(list).not.toHaveCSS("appearance", "none");
});
