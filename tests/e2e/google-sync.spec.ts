import { test, expect, type Page, type Route } from "@playwright/test";
import { activityAction } from "./activity-actions";

// Login com Google e cópia no Drive, com as rotas do servidor e a API do Drive simuladas.
const SUB = "google-sub-123";
const sessionUser = { sub: SUB, email: "ana@exemplo.com", name: "Ana Souza" };

interface FakeFile {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
  appProperties: Record<string, string>;
  content?: string;
  modifiedTime: string;
  trashed?: boolean;
}

class FakeDrive {
  files = new Map<string, FakeFile>();
  private seq = 0;
  private clock = Date.parse("2026-11-20T12:00:00Z");
  private stamp() {
    this.clock += 1000;
    return new Date(this.clock).toISOString();
  }
  create(meta: Partial<FakeFile>, content?: string) {
    const file: FakeFile = {
      id: meta.id ?? this.reserveId(),
      name: meta.name ?? "sem nome",
      mimeType: meta.mimeType ?? "application/json",
      parents: meta.parents,
      appProperties: meta.appProperties ?? {},
      content,
      modifiedTime: this.stamp(),
    };
    this.files.set(file.id, file);
    return file;
  }
  reserveId() {
    return `f${++this.seq}`;
  }
  update(id: string, meta: Partial<FakeFile>, content?: string) {
    const file = this.files.get(id)!;
    Object.assign(file, { ...meta, appProperties: { ...file.appProperties, ...meta.appProperties } });
    if (content !== undefined) file.content = content;
    file.modifiedTime = this.stamp();
    return file;
  }
  byProp(key: string, value: string) {
    return [...this.files.values()].filter((file) => !file.trashed && file.appProperties[key] === value);
  }
}

function monthCopy(monthKey: string, activities: object[], user = { id: "perfil-drive", name: "Ana Souza", role: "Estudante", gatNumber: "04", gatName: "Mangaba", createdAt: "2026-08-03T00:00:00.000Z" }) {
  return JSON.stringify({ version: "1.3", attachments: [], exportedAt: "2026-11-20T12:00:00Z", user, monthKey, activities });
}

function parseMultipart(body: string, contentType: string) {
  const boundary = /boundary=([^;]+)/.exec(contentType)![1];
  const parts = body.split(`--${boundary}`).slice(1, -1).map((part) => part.split("\r\n\r\n").slice(1).join("\r\n\r\n").replace(/\r\n$/, ""));
  return { meta: JSON.parse(parts[0]), content: parts[1] };
}

async function mockGoogle(page: Page, drive: FakeDrive, session: { authenticated: boolean; picture?: string }) {
  const state = { ...session, loggedOut: false, rejectNextPdf: false };
  const pdfUploads = new Map<string, { id?: string; meta: Partial<FakeFile> }>();
  let uploadCounter = 0;
  await page.route("**/api/google/session", (route) =>
    route.fulfill({ json: state.authenticated && !state.loggedOut ? { configured: true, authenticated: true, ...sessionUser, picture: state.picture } : { configured: true, authenticated: false } }));
  await page.route("**/api/google/token", (route) => route.fulfill({ json: { accessToken: "token-de-teste", expiresAt: Date.now() + 3_600_000 } }));
  await page.route("**/api/google/logout", (route) => {
    state.loggedOut = true;
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("https://www.googleapis.com/**", async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const id = /\/files\/([^/?]+)/.exec(url.pathname)?.[1];
    if (url.pathname === "/drive/v3/files/generateIds")
      return route.fulfill({ json: { ids: [drive.reserveId()] } });
    if (url.pathname.startsWith("/pdf-session/")) {
      const upload = pdfUploads.get(url.pathname)!;
      if (state.rejectNextPdf) {
        state.rejectNextPdf = false;
        return route.fulfill({ status: 503 });
      }
      const bytes = request.postDataBuffer()?.toString("latin1");
      const file = upload.id ? drive.update(upload.id, upload.meta, bytes) : drive.create(upload.meta, bytes);
      return route.fulfill({ json: { id: file.id } });
    }
    if (url.pathname.startsWith("/upload/drive/v3/files")) {
      if (url.searchParams.get("uploadType") === "resumable") {
        const path = `/pdf-session/${++uploadCounter}`;
        pdfUploads.set(path, { id, meta: JSON.parse(request.postData() ?? "{}") });
        return route.fulfill({ headers: { Location: `https://www.googleapis.com${path}`, "Access-Control-Expose-Headers": "Location" } });
      }
      const { meta, content } = parseMultipart(request.postData() ?? "", request.headers()["content-type"]);
      const file = id ? drive.update(id, meta, content) : drive.create(meta, content);
      return route.fulfill({ json: { id: file.id, modifiedTime: file.modifiedTime } });
    }
    if (url.pathname === "/drive/v3/files" && method === "GET") {
      const q = url.searchParams.get("q") ?? "";
      const value = /key='petFolha' and value='(\w+)'/.exec(q)?.[1] ?? "";
      const month = /key='monthKey' and value='([^']+)'/.exec(q)?.[1];
      const files = drive.byProp("petFolha", value).filter((file) => !month || file.appProperties.monthKey === month).map((file) => ({ ...file, content: undefined, size: String(file.content?.length ?? 0) }));
      return route.fulfill({ json: { files } });
    }
    if (url.pathname === "/drive/v3/files" && method === "POST") {
      const file = drive.create(JSON.parse(request.postData() ?? "{}"));
      return route.fulfill({ json: { id: file.id } });
    }
    if (id && method === "GET") {
      const file = drive.files.get(id);
      if (!file) return route.fulfill({ status: 404, json: {} });
      if (url.searchParams.get("alt") === "media") return route.fulfill({ body: file.content ?? "", contentType: "application/json" });
      return route.fulfill({ json: { ...file, content: undefined } });
    }
    return route.fulfill({ status: 400, json: { error: `não simulado: ${method} ${url.pathname}` } });
  });
  return state;
}

async function seedLocal(page: Page, profile?: object, monthKey?: string, activities?: object[], extra: Record<string, string> = {}) {
  await page.clock.install({ time: new Date("2026-11-23T15:00:00Z") });
  await page.addInitScript(({ profile, monthKey, activities, extra }) => {
    if (sessionStorage.getItem("google-sync-seeded")) return;
    localStorage.setItem("pet_folha_onboarding_seen", "1");
    if (profile) {
      localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([profile]));
      localStorage.setItem(`pet_folha_activities_v2_${(profile as { id: string }).id}_${monthKey}`, JSON.stringify(activities ?? []));
    } else localStorage.setItem("pet_folha_profiles_v2", "[]");
    for (const [key, value] of Object.entries(extra)) localStorage.setItem(key, value);
    sessionStorage.setItem("google-sync-seeded", "1");
  }, { profile, monthKey, activities, extra });
}

const reuniao = { id: "a1", date: "2026-11-10", start: "14:00", end: "15:30", modality: "Síncrona virtual", description: "Reunião do GAT 04 (Mangaba)", hours: 2 };
const localProfile = { id: "perfil-local", name: "Ana Souza", role: "Estudante", gatNumber: "04", gatName: "Mangaba", createdAt: "2026-08-03T00:00:00.000Z" };

test("landing do PET pede login e explica a permissão do Drive", async ({ page }) => {
  const drive = new FakeDrive();
  await seedLocal(page);
  await mockGoogle(page, drive, { authenticated: false });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sua folha do mês, pronta para assinar." })).toBeVisible();
  await expect(page.getByRole("figure", { name: "Tela do PET Folha com dados de exemplo" })).toBeVisible();
  // The same button at the top and at the end of the page.
  const logins = page.getByRole("link", { name: "Fazer login com o Google" });
  await expect(logins).toHaveCount(2);
  for (const login of await logins.all()) await expect(login).toHaveAttribute("href", "/api/google/login");
  await expect(page.locator("#acesso").getByRole("link", { name: "Fazer login com o Google" })).toBeVisible();
  await expect(page.locator(".entry-privacy").getByRole("link", { name: "Política de privacidade" })).toHaveAttribute("href", "/privacidade");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Política de privacidade" })).toHaveAttribute("href", "/privacidade");
  await expect(footer.getByRole("link", { name: "Termos e condições" })).toHaveAttribute("href", "/termos");
  const explanation = page.getByText(/Se o Google mostrar a caixa do Drive/);
  await expect(explanation).toBeHidden();
  const screenshot = page.getByRole("img", { name: /a caixa fica à direita/ });
  await expect(screenshot).toBeHidden();
  const helpToggle = page.getByText("Ver o que marcar no login", { exact: true });
  await helpToggle.focus();
  await helpToggle.press("Enter");
  await expect(explanation).toBeVisible();
  await expect(screenshot).toBeVisible();
  await expect.poll(() => screenshot.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: "Abrir minha folha" })).toHaveCount(0);
});

test("permissão recusada mostra como tentar de novo e mantém a folha local", async ({ page }) => {
  await seedLocal(page, localProfile, "2026-11", [reuniao]);
  const session = await mockGoogle(page, new FakeDrive(), { authenticated: false });
  await page.route("**/api/google/login?prompt=consent", (route) => {
    session.authenticated = true;
    return route.fulfill({ status: 303, headers: { location: "/" } });
  });
  await page.goto("/?origem=teste&login=erro&motivo=permissao#misc");
  await expect(page.getByText(/Ao tentar de novo, marque a caixa do Drive/)).toBeFocused();
  await expect(page.getByRole("img", { name: /a caixa fica à direita/ })).toBeVisible();
  await expect(page).toHaveURL(/\/\?origem=teste#misc$/);
  const retry = page.getByRole("link", { name: "Tentar novamente com o Google" });
  await expect(retry).toHaveAttribute("href", "/api/google/login?prompt=consent");
  await page.keyboard.press("Tab");
  await expect(retry).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Encontramos uma folha aqui" })).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("pet_folha_activities_v2_perfil-local_2026-11") ?? "[]"));
  expect(stored).toEqual([reuniao]);
});

test("cancelar o Google exibe uma mensagem sem abrir a instrução de permissão", async ({ page }) => {
  await seedLocal(page);
  await mockGoogle(page, new FakeDrive(), { authenticated: false });
  await page.goto("/?login=erro&motivo=negado");
  await expect(page.getByText("A entrada com Google não foi autorizada")).toBeFocused();
  await expect(page.getByRole("link", { name: "Tentar novamente com o Google" })).toHaveAttribute("href", "/api/google/login");
  await expect(page.getByRole("img", { name: /a caixa fica à direita/ })).toBeHidden();
});

test("sem Google configurado, a entrada oferece acesso local", async ({ page }) => {
  await seedLocal(page, localProfile);
  await page.route("**/api/google/session", (route) => route.fulfill({ json: { configured: false, authenticated: false } }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Continuar com este perfil" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Fazer login com o Google" })).toHaveCount(0);
});

test("conta nova cria a folha e envia o mês ao Drive", async ({ page }) => {
  const drive = new FakeDrive();
  await seedLocal(page);
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Complete seu cadastro" })).toBeVisible();
  await expect(page.getByText(/quando você salvar a primeira atividade/i)).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Ana Souza");
  await page.getByRole("button", { name: "Começar minha folha" }).click();
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect(page.getByText("Google Drive conectado", { exact: true }).filter({ visible: true })).toBeVisible();
  expect(drive.byProp("petFolha", "month")).toHaveLength(0);

  // No celular, o formulário abre numa janela.
  const trigger = page.locator("#add-activity-trigger");
  if (await trigger.isVisible()) await trigger.click();
  await page.getByLabel("Atividade realizada", { exact: true }).fill("Oficina de audiodescrição");
  await page.getByLabel("Data", { exact: true }).fill("2026-11-23");
  await page.getByLabel("Entrada", { exact: true }).fill("14:00");
  await page.getByLabel("Saída", { exact: true }).fill("15:30");
  await page.getByRole("dialog", { name: "Adicionar atividade", exact: true }).getByRole("button", { name: "Adicionar atividade", exact: true }).click();
  await page.clock.runFor(4000);

  await expect.poll(() => drive.byProp("petFolha", "month").length).toBe(1);
  const [month] = drive.byProp("petFolha", "month");
  expect(month.appProperties.monthKey).toBe("2026-11");
  expect(month.parents).toEqual([drive.byProp("petFolha", "root")[0].id]);
  expect(JSON.parse(month.content!).activities[0].description).toBe("Oficina de audiodescrição");
  expect(JSON.parse(month.content!).user.googleSub).toBe(SUB);
  await expect(page.getByRole("status").filter({ hasText: "Salvo no Drive" }).first()).toBeVisible();
});

test("primeiro acesso importa o JSON, envia ao Drive e distingue o e-mail dos relatórios", async ({ page }) => {
  const drive = new FakeDrive();
  const backupUser = { ...localProfile, email: "relatorios@exemplo.com" };
  await seedLocal(page);
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Importar uma cópia .json" })).toBeVisible();
  await page.getByLabel("Cópia .json para importar").setInputFiles({
    name: "novembro.json",
    mimeType: "application/json",
    buffer: Buffer.from(monthCopy("2026-11", [reuniao], backupUser)),
  });
  const confirm = page.getByRole("dialog", { name: "Restaurar esta cópia?" });
  await expect(confirm.getByText(/O mês será enviado à pasta PET Folha/)).toBeVisible();
  await confirm.getByRole("button", { name: "Restaurar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect.poll(() => drive.byProp("petFolha", "month").length).toBe(1);
  const copy = JSON.parse(drive.byProp("petFolha", "month")[0].content!);
  expect(copy.user).toMatchObject({ googleSub: SUB, email: backupUser.email });
  expect(copy.activities[0].id).toBe(reuniao.id);

  const avatar = page.getByRole("button", { name: "Conta", exact: true });
  if (await avatar.isVisible()) {
    await avatar.click();
    await page.getByRole("button", { name: "Meu perfil", exact: true }).click();
  } else {
    await page.locator(".profile-trigger").click();
    await page.getByRole("menuitem", { name: "Meu perfil", exact: true }).click();
  }
  const profile = page.getByRole("dialog", { name: "Meu perfil" });
  await expect(profile.getByText(sessionUser.email)).toBeVisible();
  await expect(profile.getByLabel("E-mail dos relatórios")).toHaveValue(backupUser.email);
});

test("outro aparelho traz os meses do Drive", async ({ page }) => {
  const drive = new FakeDrive();
  const folder = drive.create({ name: "PET Folha", mimeType: "application/vnd.google-apps.folder", appProperties: { petFolha: "root" } });
  drive.create({ name: "PET Folha - Ana Souza - 2026-11.json", parents: [folder.id], appProperties: { petFolha: "month", monthKey: "2026-11", profileId: "perfil-drive" } }, monthCopy("2026-11", [reuniao]));
  await seedLocal(page);
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Bem-vindo\(a\) de volta, Ana/ })).toBeVisible();
  await page.getByRole("button", { name: "Abrir minha folha" }).click();
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect(page.getByText("Reunião do GAT 04 (Mangaba)").filter({ visible: true }).first()).toBeVisible();
  const profiles = await page.evaluate(() => JSON.parse(localStorage.getItem("pet_folha_profiles_v2") ?? "[]"));
  expect(profiles[0].googleSub).toBe(SUB);
});

test("folha que já estava no navegador é vinculada e enviada", async ({ page }) => {
  const drive = new FakeDrive();
  await seedLocal(page, localProfile, "2026-11", [reuniao]);
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Encontramos uma folha aqui" })).toBeVisible();
  await page.getByRole("button", { name: "Vincular à minha conta" }).click();
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect.poll(() => drive.byProp("petFolha", "month").map((file) => file.appProperties.monthKey)).toEqual(["2026-11"]);
});

test("os atalhos do Drive ficam no topo, no desktop e no celular", async ({ page }, testInfo) => {
  const drive = new FakeDrive();
  await seedLocal(page, { ...localProfile, googleSub: SUB }, "2026-11", [reuniao], { pet_folha_active_profile_id_v2: localProfile.id });
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect.poll(() => drive.byProp("petFolha", "root").length).toBe(1);

  const toolbar = page.locator(".app-topbar");
  const trigger = toolbar.getByRole("button", { name: "Drive", exact: true });
  if (testInfo.project.name === "desktop") {
    await trigger.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("region", { name: "Google Drive e cópias" });
    const folder = drive.byProp("petFolha", "root")[0];
    await expect(menu.getByRole("link", { name: "Abrir no Drive" })).toHaveAttribute("href", `https://drive.google.com/drive/folders/${folder.id}`);
    await expect(menu.getByRole("button", { name: "Baixar cópia .json" })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("link")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.click();
  } else {
    // The longest section name fits beside the Drive buttons, on small and common phones.
    const full = page.viewportSize()!;
    await page.getByRole("button", { name: "Comprovantes", exact: true }).click();
    for (const width of [360, 375, 390, 402, 430]) {
      await page.setViewportSize({ width, height: full.height });
      expect(await page.locator(".topbar-title").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.setViewportSize(full);
    await page.getByRole("button", { name: "Frequência", exact: true }).click();
    await trigger.click();
    const menu = page.getByRole("region", { name: "Google Drive e cópias" });
    await expect(menu.getByRole("link", { name: "Abrir no Drive" })).toBeVisible();
    const box = await menu.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= page.viewportSize()!.width).toBe(true);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    // The sync icon opens a small bubble under it, fully on screen and in place (no slide in).
    const icon = toolbar.locator(".sync-phone-trigger");
    await expect(icon).toBeVisible();
    await icon.click();
    const bubble = page.getByRole("dialog", { name: "Cópia no Drive" });
    await expect(bubble).toBeVisible();
    await expect(bubble).toContainText("Drive");
    await page.waitForTimeout(400);
    const width = page.viewportSize()!.width;
    const iconBox = (await icon.boundingBox())!;
    const bubbleBox = (await bubble.boundingBox())!;
    expect(bubbleBox.x).toBeGreaterThanOrEqual(12 - 0.5);
    expect(bubbleBox.x + bubbleBox.width).toBeLessThanOrEqual(width - 12 + 0.5);
    expect(bubbleBox.y).toBeGreaterThanOrEqual(iconBox.y + iconBox.height);
    expect(bubbleBox.y).toBeLessThanOrEqual(iconBox.y + iconBox.height + 16);
    await page.keyboard.press("Escape");
    await expect(bubble).toBeHidden();
    await page.getByRole("button", { name: "Conta", exact: true }).click();
    await expect(page.getByRole("button", { name: "Abrir no Google Drive" })).toBeVisible();
  }
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Importar cópia .json", exact: true }).click();
  expect(await (await chooser).element().getAttribute("accept")).toBe(".json,application/json");
});

test("conflito entre aparelhos guarda a versão descartada", async ({ page }) => {
  const drive = new FakeDrive();
  const folder = drive.create({ name: "PET Folha", mimeType: "application/vnd.google-apps.folder", appProperties: { petFolha: "root" } });
  const remote = drive.create({ name: "PET Folha - Ana Souza - 2026-11.json", parents: [folder.id], appProperties: { petFolha: "month", monthKey: "2026-11", profileId: "perfil-local" } }, monthCopy("2026-11", [reuniao]));
  const local = { id: "perfil-local", name: "Ana Souza", role: "Estudante", gatNumber: "04", gatName: "Mangaba", googleSub: SUB, createdAt: "2026-08-03T00:00:00.000Z" };
  const syncState = { [SUB]: { folderId: folder.id, months: { "2026-11": { fileId: remote.id, remoteModified: "2026-11-01T00:00:00.000Z", dirty: true } } } };
  await seedLocal(page, local, "2026-11", [reuniao, { ...reuniao, id: "a2", date: "2026-11-12", description: "Produção de material em Braille" }], {
    pet_folha_active_profile_id_v2: "perfil-local",
    pet_folha_drive_sync_v1: JSON.stringify(syncState),
  });
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Novembro/2026 mudou em dois lugares" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("2 atividades · 4 h")).toBeVisible();
  await dialog.getByRole("button", { name: "Continuar com este aparelho" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => drive.byProp("petFolha", "conflict").length).toBe(1);
  await expect.poll(() => JSON.parse(drive.files.get(remote.id)!.content!).activities.length).toBe(2);
});

test("editar enquanto o Drive baixa não perde a edição", async ({ page }) => {
  const drive = new FakeDrive();
  const folder = drive.create({ name: "PET Folha", mimeType: "application/vnd.google-apps.folder", appProperties: { petFolha: "root" } });
  const remote = drive.create({ name: "PET Folha - Ana Souza - 2026-11.json", parents: [folder.id], appProperties: { petFolha: "month", monthKey: "2026-11", profileId: "perfil-local" } }, monthCopy("2026-11", [reuniao], { ...localProfile }));
  await seedLocal(page, { ...localProfile, googleSub: SUB }, "2026-11", [reuniao, { ...reuniao, id: "a2", date: "2026-11-12", description: "Oficina de Braille" }], {
    pet_folha_active_profile_id_v2: "perfil-local",
    pet_folha_drive_sync_v1: JSON.stringify({ [SUB]: { folderId: folder.id, months: { "2026-11": { fileId: remote.id, remoteModified: "2026-11-01T00:00:00.000Z", dirty: false } } } }),
  });
  await mockGoogle(page, drive, { authenticated: true });
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  const downloading = page.waitForRequest(/alt=media/);
  await page.route(/alt=media/, async (route) => { await held; await route.fallback(); });
  await page.goto("/");
  await downloading;
  await activityAction(page, "Excluir", "Oficina de Braille");
  await page.getByRole("dialog", { name: "Excluir atividade?" }).getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mais ações: Oficina de Braille" })).toHaveCount(0);
  const edited = await page.evaluate(() => localStorage.getItem("pet_folha_activities_v2_perfil-local_2026-11"));
  release();
  // The month changed in both places, so the person chooses; nothing is overwritten.
  await expect(page.getByRole("dialog", { name: "Novembro/2026 mudou em dois lugares" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("pet_folha_activities_v2_perfil-local_2026-11"))).toBe(edited);
});

test("sair da conta pode apagar os dados deste aparelho", async ({ page }) => {
  const drive = new FakeDrive();
  const local = { id: "perfil-local", name: "Ana Souza", role: "Estudante", gatNumber: "04", gatName: "Mangaba", googleSub: SUB, createdAt: "2026-08-03T00:00:00.000Z" };
  await seedLocal(page, local, "2026-11", [reuniao], { pet_folha_active_profile_id_v2: "perfil-local" });
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible();
  await expect.poll(() => drive.byProp("petFolha", "month").length).toBe(1);
  const avatar = page.getByRole("button", { name: "Conta", exact: true });
  if (await avatar.isVisible()) {
    await avatar.click();
    await page.locator(".account-screen").getByRole("button", { name: "Sair" }).click();
  } else {
    await page.locator(".profile-trigger").click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
  }
  const dialog = page.getByRole("dialog", { name: "Sair da conta" });
  await expect(dialog.getByText(/Tudo está salvo/)).toBeVisible();
  await dialog.getByLabel(/Apagar os dados deste aparelho/).check();
  await dialog.getByRole("button", { name: /Sair da conta/ }).click();
  await expect(page.locator("#acesso").getByRole("link", { name: "Fazer login com o Google" })).toBeVisible();
  const stored = await page.evaluate(() => ({
    profiles: localStorage.getItem("pet_folha_profiles_v2"),
    month: localStorage.getItem("pet_folha_activities_v2_perfil-local_2026-11"),
  }));
  expect(JSON.parse(stored.profiles ?? "[]")).toEqual([]);
  expect(stored.month).toBeNull();
});

test("PDF da folha é exportado separadamente e atualizado pelo mesmo ID", async ({ page }) => {
  const drive = new FakeDrive();
  await seedLocal(page, { ...localProfile, googleSub: SUB }, "2026-11", [reuniao], { pet_folha_active_profile_id_v2: localProfile.id });
  const google = await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await expect.poll(() => drive.byProp("petFolha", "month").length).toBe(1);
  await page.getByRole("button", { name: "Folha", exact: true }).click();
  const menuButton = page.getByRole("button", { name: "PDF", exact: true });
  const menu = page.getByRole("region", { name: "Opções do PDF" });
  const save = menu.getByRole("button", { name: "Salvar no Drive" });
  const link = menu.getByRole("link", { name: "Abrir PDF no Drive" });
  const openMenu = async () => {
    if (!(await menu.isVisible())) {
      await expect(menuButton).toBeEnabled({ timeout: 30_000 });
      await menuButton.click();
    }
    await expect(save).toBeEnabled({ timeout: 30_000 });
  };
  const saveToDrive = async () => {
    await openMenu();
    await save.click();
  };
  google.rejectNextPdf = true;
  await saveToDrive();
  await expect(page.getByRole("dialog", { name: "Não foi possível salvar no Drive" })).toBeVisible();
  await page.getByRole("dialog", { name: "Não foi possível salvar no Drive" }).getByRole("button", { name: "Entendido" }).click();
  await openMenu();
  await expect(menu.getByRole("link", { name: "Baixar PDF" })).toBeVisible();
  expect(drive.byProp("petFolha", "sheetPdf")).toHaveLength(0);
  await saveToDrive();
  await expect(page.locator(".pet-toast-message", { hasText: "PDF salvo no Drive." })).toBeVisible();
  await openMenu();
  await expect(link).toBeVisible();
  await page.keyboard.press("Escape");
  const [first] = drive.byProp("petFolha", "sheetPdf");
  expect(first.content).toMatch(/^%PDF-/);
  const oldContent = first.content;
  await page.getByRole("button", { name: "Frequência", exact: true }).click();
  await activityAction(page, "Editar");
  await page.getByLabel("Descrição da Atividade", { exact: true }).fill("Versão atualizada da atividade");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Folha", exact: true }).click();
  await saveToDrive();
  await expect.poll(() => drive.byProp("petFolha", "sheetPdf")[0]?.content).not.toBe(oldContent);
  expect(drive.byProp("petFolha", "sheetPdf").map((item) => item.id)).toEqual([first.id]);
  expect(drive.byProp("petFolha", "month")).toHaveLength(1);
  await openMenu();
  await expect(link).toHaveAttribute("href", `https://drive.google.com/file/d/${first.id}/view`);
  await page.keyboard.press("Escape");
  await page.getByRole("group", { name: "Tipo de folha" }).getByRole("button", { name: "Modelo em branco", exact: true }).click();
  await openMenu();
  await expect(link).toHaveCount(0);
  await page.keyboard.press("Escape");
  await saveToDrive();
  await openMenu();
  await expect(link).toBeVisible();
  await page.keyboard.press("Escape");
  const [blank] = drive.byProp("petFolha", "blankSheetPdf");
  expect(blank.name).toBe("PET Folha - Modelo em branco.pdf");
  expect(blank.appProperties.monthKey).toBeUndefined();
  expect(blank.content).toMatch(/^%PDF-/);
  expect(blank.id).not.toBe(first.id);
  const blankModified = blank.modifiedTime;
  await page.getByLabel("Mês da folha").selectOption("2026-10");
  await saveToDrive();
  await expect.poll(() => drive.byProp("petFolha", "blankSheetPdf")[0].modifiedTime).not.toBe(blankModified);
  expect(drive.byProp("petFolha", "blankSheetPdf").map((item) => item.id)).toEqual([blank.id]);
  expect(drive.byProp("petFolha", "sheetPdf").map((item) => item.id)).toEqual([first.id]);
  expect(drive.byProp("petFolha", "month")).toHaveLength(1);
});

test("a confirmação de entrega acompanha a cópia mensal em outro navegador", async ({ page, browser }) => {
  const drive = new FakeDrive();
  const profile = { ...localProfile, googleSub: SUB };
  await seedLocal(page, profile, "2026-11", [reuniao], { pet_folha_active_profile_id_v2: profile.id });
  await page.clock.setSystemTime(new Date("2026-12-07T15:00:00Z"));
  await mockGoogle(page, drive, { authenticated: true });
  await page.goto("/");
  await page.getByRole("button", { name: "Sim, já enviei" }).click();
  await expect.poll(() => drive.byProp("petFolha", "month").some((file) =>
    file.appProperties.monthKey === "2026-11" && JSON.parse(file.content ?? "{}").submission === "sent",
  ), { timeout: 12_000 }).toBe(true);

  const second = await browser.newContext({ locale: "pt-BR", baseURL: new URL(page.url()).origin });
  try {
    const remote = await second.newPage();
    await seedLocal(remote);
    await remote.clock.setSystemTime(new Date("2026-12-07T15:00:00Z"));
    await mockGoogle(remote, drive, { authenticated: true });
    await remote.goto("/");
    await remote.getByRole("button", { name: "Abrir minha folha", exact: true }).click();
    await remote.getByRole("button", { name: "Folha", exact: true }).click();
    await remote.getByLabel("Mês da folha").selectOption("2026-11");
    await expect(remote.getByText("Entrega marcada como enviada")).toBeVisible();
    await expect(remote.locator(".submission-reminder")).toHaveCount(0);
  } finally {
    await second.close();
  }
});

test("a conta mostra a foto do Google e volta às iniciais se a imagem falhar", async ({ page }, testInfo) => {
  const drive = new FakeDrive();
  await seedLocal(page, { ...localProfile, googleSub: SUB }, "2026-11", [reuniao], { pet_folha_active_profile_id_v2: localProfile.id });
  const picture = "https://lh3.googleusercontent.com/a/avatar-de-teste";
  await mockGoogle(page, drive, { authenticated: true, picture });
  await page.route(picture, (route) => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#007c46"/></svg>',
  }));
  await page.goto("/");
  const trigger = testInfo.project.name === "mobile"
    ? page.getByRole("button", { name: "Conta", exact: true })
    : page.locator(".profile-trigger");
  const avatar = trigger.locator(".profile-avatar");
  await expect(avatar.locator("img")).toBeVisible();
  await expect.poll(() => avatar.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  if (testInfo.project.name === "mobile") {
    await expect(trigger).toHaveAccessibleName("Conta");
    await trigger.click();
    await expect(page.locator(".account-screen .profile-avatar img")).toBeVisible();
  }

  await page.unroute(picture);
  await page.route(picture, (route) => route.abort());
  await page.reload();
  await expect(avatar).toHaveText("AS");
});
