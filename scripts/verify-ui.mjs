import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import Module, { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test, { afterEach } from "node:test";
afterEach(() => {
  delete globalThis.window;
});

// Compile the real TS/TSX modules in memory. No browser, network, or user records.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = createRequire(path.join(root, "package.json"));
const ts = load("typescript");
// CSS is bundled by Next.js; static markup checks do not execute stylesheets.
Module._extensions[".css"] = () => {};
// `server-only` só existe no bundle do Next.js; aqui basta um módulo vazio.
const serverOnlyStub = path.join(root, "scripts", "__server-only-stub__.js");
const serverOnlyModule = new Module(serverOnlyStub);
serverOnlyModule.loaded = true;
Module._cache[serverOnlyStub] = serverOnlyModule;
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) {
  if (name === "server-only") return serverOnlyStub;
  return originalResolve.call(
    this,
    name.startsWith("@/") ? path.join(root, "src", name.slice(2)) : name,
    ...args,
  );
};
for (const ext of [".ts", ".tsx"]) {
  Module._extensions[ext] = (module, filename) => {
    const source = readFileSync(filename, "utf8");
    const result = ts.transpileModule(source, {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2020,
      },
    });
    module._compile(result.outputText, filename);
  };
}
const React = load("react");
const { renderToStaticMarkup } = load("react-dom/server");
const {
  calcPetHours,
  hoursByWeekOfMonth,
  getCurrentMonth,
  getDefaultActivityDate,
  PROJECT_MONTHS,
} = load("./src/lib/pet-calculator.ts");
const storage = load("./src/lib/storage.ts");
const { DEFAULT_GATS, DEFAULT_ROLES } = load("./src/types/index.ts");
const { LandingPage } = load("./src/components/LandingPage.tsx");
const { FAQ, HelpModal } = load("./src/components/Help.tsx");
const { DialogProvider } = load("./src/context/DialogContext.tsx");
const { Navbar } = load("./src/components/Navbar.tsx");
const { ActivityForm } = load("./src/components/ActivityForm.tsx");
const { ActivityTable } = load("./src/components/ActivityTable.tsx");
const { EditActivityModal } = load("./src/components/EditActivityModal.tsx");
const { ProfileModal } = load("./src/components/ProfileModal.tsx");
const { ExitModal } = load("./src/components/ExitModal.tsx");
const { OfficialSheet } = load("./src/components/OfficialSheet.tsx");
const noop = () => {};
const render = (element) =>
  renderToStaticMarkup(React.createElement(DialogProvider, null, element));
const sampleUser = {
  id: "test-ui",
  name: "Participante de teste",
  role: "Estudante",
  gatNumber: "04",
  gatName: "Mangaba",
  createdAt: "2026-10-01T00:00:00.000Z",
};
const sampleActivity = {
  id: "test-activity",
  date: "2026-10-06",
  start: "14:00",
  end: "15:30",
  modality: "Síncrona virtual",
  description: "Atividade de teste",
  hours: 2,
};
function isolatedStorage() {
  const records = new Map();
  globalThis.window = {};
  globalThis.localStorage = {
    get length() { return records.size; },
    key: (index) => [...records.keys()][index] ?? null,
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)),
    removeItem: (key) => records.delete(key),
    clear: () => records.clear(),
  };
  return records;
}

test("cálculo oficial: frações, horários iguais e intervalos inválidos", () => {
  assert.equal(calcPetHours("14:00", "15:30"), 2);
  assert.equal(calcPetHours("13:30", "17:30"), 5);
  assert.equal(calcPetHours("19:00", "20:40"), 2);
  assert.equal(calcPetHours("14:00", "14:00"), 0);
  assert.equal(calcPetHours("15:00", "14:00"), 0);
  assert.equal(calcPetHours("", ""), 0);
});

test("resumo semanal inclui limites do mês e ignora datas de outros meses", () => {
  const weeks = hoursByWeekOfMonth([
    { date: "2026-11-01", hours: 2 },
    { date: "2026-11-02", hours: 5 },
    { date: "2026-11-30", hours: 4 },
    { date: "2026-12-01", hours: 9 },
    { date: "2026-11-31", hours: 10 },
  ], "2026-11");
  assert.deepEqual(weeks.map(({ start, end, hours }) => [start, end, hours]), [
    [1, 1, 2], [2, 8, 5], [9, 15, 0], [16, 22, 0], [23, 29, 0], [30, 30, 4],
  ]);
  assert.equal(hoursByWeekOfMonth([], "2026-02").at(-1).end, 28);
  assert.equal(hoursByWeekOfMonth([], "2028-02").at(-1).end, 29);
  assert.deepEqual(hoursByWeekOfMonth([], "2026-13"), []);
});

test("perfil novo, inclusão, edição, exclusão e isolamento por mês e participante", () => {
  isolatedStorage();
  const result = storage.registerProfile({
    name: sampleUser.name,
    role: sampleUser.role,
    gatNumber: "04",
  });
  assert.equal(result.success, true);
  const user = result.user;
  assert.deepEqual(storage.getActivitiesForMonth(user.id, "2026-10"), []);
  storage.saveActivitiesForMonth(user.id, "2026-10", [sampleActivity]);
  assert.equal(storage.getActivitiesForMonth(user.id, "2026-10")[0].hours, 2);
  storage.saveActivitiesForMonth(user.id, "2026-10", [
    { ...sampleActivity, end: "17:30", hours: calcPetHours("14:00", "17:30") },
  ]);
  assert.equal(storage.getActivitiesForMonth(user.id, "2026-10")[0].hours, 4);
  assert.deepEqual(storage.getActivitiesForMonth(user.id, "2026-11"), []);
  assert.deepEqual(
    storage.getActivitiesForMonth("outro-perfil", "2026-10"),
    [],
  );
  storage.clearActivitiesForMonth(user.id, "2026-10");
  assert.deepEqual(storage.getActivitiesForMonth(user.id, "2026-10"), []);
});

test("cópia de segurança mantém o formato e restaura o perfil e suas atividades", () => {
  isolatedStorage();
  storage.saveProfiles([sampleUser]);
  storage.saveActivitiesForMonth(sampleUser.id, "2026-10", [sampleActivity]);
  const backup = storage.exportUserData(sampleUser, "2026-10");
  assert.equal(JSON.parse(backup).version, "1.0");
  localStorage.clear();
  const result = storage.importUserData(backup);
  assert.equal(result.success, true);
  assert.equal(result.monthKey, "2026-10");
  assert.deepEqual(storage.getActivitiesForMonth(sampleUser.id, "2026-10"), [
    sampleActivity,
  ]);
  assert.equal(storage.getActiveProfile().name, sampleUser.name);
  storage.setActiveProfileId(null);
  assert.equal(storage.getActiveProfile(), null);
});

test("arquivos inválidos não alteram os registros existentes", () => {
  const records = isolatedStorage();
  storage.saveProfiles([sampleUser]);
  const before = JSON.stringify([...records]);
  for (const invalid of ["não é json", "{}", '{"user":{"name":"Teste"}}'])
    assert.equal(storage.importUserData(invalid).success, false);
  assert.equal(JSON.stringify([...records]), before);
});

test("cadastro repetido oferece o perfil local e preserva o mês anterior sem JSON", () => {
  isolatedStorage();
  storage.saveProfiles([sampleUser]);
  storage.saveActivitiesForMonth(sampleUser.id, "2026-10", [sampleActivity]);
  storage.setActiveProfileId(null);
  const result = storage.registerProfile({
    name: "  PARTICIPANTE DE TESTE ",
    role: "Tutor",
    gatNumber: "01",
  });
  assert.equal(result.success, false);
  assert.equal(result.existingUser?.id, sampleUser.id);
  assert.equal(storage.getStoredProfiles().length, 1);
  storage.setActiveProfileId(result.existingUser.id);
  assert.equal(storage.getActiveProfile().id, sampleUser.id);
  assert.equal(
    storage.getActivitiesForMonth(sampleUser.id, "2026-10").length,
    1,
  );
  assert.deepEqual(storage.getActivitiesForMonth(sampleUser.id, "2026-11"), []);
});

test("navegador novo e lista vazia não recebem participantes de exemplo", () => {
  isolatedStorage();
  assert.deepEqual(storage.getStoredProfiles(), []);
  storage.saveProfiles([]);
  assert.deepEqual(storage.getStoredProfiles(), []);
});

test("exemplo legado só sai da entrada se intacto, sem atividades e inativo; armazenamento é preservado", () => {
  const records = isolatedStorage();
  // Perfil fictício distribuído pela versão antiga, usado como fixture de migração.
  const legacy = { id: "mariana-rios", name: "Mariana Dias Rios", role: "Estudante", gatNumber: "01", gatName: "Araticum", createdAt: "2026-09-01T00:00:00.000Z" };
  storage.saveProfiles([legacy, sampleUser]);
  const before = JSON.stringify([...records]);
  assert.deepEqual(storage.getProfilesForAccess([legacy, sampleUser]), [sampleUser]);
  assert.equal(JSON.stringify([...records]), before);
  for (const value of ["[]", "invalid-json", JSON.stringify([sampleActivity])]) {
    records.set("pet_folha_activities_v2_mariana-rios_2026-10", value);
    assert.deepEqual(storage.getProfilesForAccess([legacy]), [legacy]);
  }
  records.delete("pet_folha_activities_v2_mariana-rios_2026-10");
  storage.setActiveProfileId(legacy.id);
  assert.deepEqual(storage.getProfilesForAccess([legacy]), [legacy]);
  storage.setActiveProfileId(null);
  for (const edited of [{ ...legacy, name: "Pessoa sintética" }, { ...legacy, email: "test@example.org" }, { ...legacy, extra: true }]) {
    assert.deepEqual(storage.getProfilesForAccess([edited]), [edited]);
  }
  assert.deepEqual(storage.getStoredProfiles(), [legacy, sampleUser]);
});

function verifyLabelTargets(html) {
  for (const [, id] of html.matchAll(/<label[^>]*for="([^"]+)"/g))
    assert.ok(html.includes('id="' + id + '"'), "Campo ausente: " + id);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(
    new Set(ids).size,
    ids.length,
    "Os campos devem ter identificadores únicos",
  );
}

test("entrada apresenta acesso e explicação visível do JSON e PDF antes do FAQ", () => {
  const html = render(
    React.createElement(LandingPage, {
      onLoginWithJson: noop,
      onCreateProfile: noop,
      gats: DEFAULT_GATS,
      roles: DEFAULT_ROLES,
      onOpenAdmin: noop,
      onOpenFeedback: noop,
    }),
  );
  assert.ok(html.indexOf('id="acesso"') < html.indexOf('id="files-title"'));
  assert.ok(html.indexOf('id="files-title"') < html.indexOf('id="perguntas"'));
  assert.match(html, /Guarda sua identificação, atividades, comprovantes e relatórios/);
  assert.match(html, /Ele não traz os registros de volta para edição/);
  assert.match(html, /Quem usa este navegador pode abrir/);
  // The title is one box per word, so it is compared as text.
  assert.match(html.replace(/<[^>]+>/g, ""), /Sua folha do mês, pronta para assinar/);
  verifyLabelTargets(html);
  assert.match(html, /Felipe Vidal/);
  assert.match(html, /Robert Taveira/);
  assert.doesNotMatch(html, /hubfrequencia@gmail.com|Ver preços/);
});

test("FAQ compartilhado inclui o tutorial e a ajuda usa o diálogo comum", () => {
  const html = renderToStaticMarkup(React.createElement(FAQ));
  assert.equal((html.match(/<details>/g) || []).length, 9);
  assert.match(html, /Posso lançar a atividade falando\?/);
  assert.match(html, /iPhone · Safari/);
  assert.match(html, /Android · Chrome/);
  const help = render(
    React.createElement(HelpModal, { isOpen: true, onClose: noop }),
  );
  assert.match(help, /<dialog/);
  assert.match(help, /class="pet-dialog screen-only pet-dialog-sheet pet-dialog-page"/);
  assert.equal((help.match(/<details>/g) || []).length, 9);
});

test("Ajuda lista os 8 vídeos sem carregar o YouTube antes do toque", () => {
  const help = render(
    React.createElement(HelpModal, { isOpen: true, onClose: noop }),
  );
  assert.equal((help.match(/class="tutorial-row"/g) || []).length, 8);
  assert.match(help, /aria-expanded="false"/);
  assert.match(help, /01<\/span> · Primeiro acesso/);
  assert.match(help, /images%2Ftutoriais%2F00\.jpg/);
  assert.doesNotMatch(help, /<iframe|youtube-nocookie|ytimg/);
  assert.match(help, /https:\/\/www\.youtube\.com\/@petfolha/);
});

test("painel mantém backup acessível sem ocultar ações em telas menores", () => {
  const html = render(
    React.createElement(Navbar, {
      user: sampleUser,
      activeTab: "dashboard",
      onTabChange: noop,
      onOpenProfileModal: noop,
      hasChanges: true,
      onExportBackup: noop,
      onImportBackup: noop,
      onOpenAdmin: noop,
      onOpenExitModal: noop,
      onOpenFeedback: noop,
      onOpenHelp: noop,
    }),
  );
  assert.match(html, /Salvar cópia/);
  assert.match(html, /Restaurar cópia/);
  assert.match(html, /aria-pressed="true"/);
  assert.doesNotMatch(html, /hidden (?:lg|md):flex/);
});

test("formulários e modais renderizam com campos rotulados e diálogos nativos", () => {
  const form = render(
    React.createElement(ActivityForm, {
      onSave: noop,
      templates: storage.DEFAULT_TEMPLATES,
    }),
  );
  verifyLabelTargets(form);
  for (const field of ["Data", "Entrada", "Saída"])
    assert.match(form, new RegExp('<label[^>]*for="[^"]+"[^>]*>' + field));
  const components = [
    [
      EditActivityModal,
      { activity: sampleActivity, onSave: noop, templates: [] },
    ],
    [
      ProfileModal,
      {
        currentUser: sampleUser,
        allProfiles: [sampleUser],
        gats: DEFAULT_GATS,
        roles: DEFAULT_ROLES,
        onSaveProfile: noop,
      },
    ],
    [
      ExitModal,
      {
        userName: sampleUser.name,
        onConfirmExit: noop,
        onDownloadJson: noop,
        onDownloadPdf: noop,
      },
    ],
  ];
  for (const [Component, props] of components) {
    const html = render(
      React.createElement(Component, { ...props, isOpen: true, onClose: noop }),
    );
    verifyLabelTargets(html);
    assert.match(html, /<dialog/);
    assert.match(html, /aria-label="/);
  }
});

test("folha oficial mantém estrutura, horas e áreas de assinatura", () => {
  const html = renderToStaticMarkup(
    React.createElement(OfficialSheet, {
      user: sampleUser,
      monthLabel: "Outubro/2026",
      activities: [sampleActivity],
      totalHours: 2,
    }),
  );
  assert.match(html, /TOTAL: 2 horas/);
  assert.match(html, /Assinatura do Participante/);
  assert.match(html, /Assinatura da Supervisão do GAT/);
  assert.equal(
    (html.match(/<tbody>[\s\S]*?<\/tbody>/)?.[0].match(/<tr/g) || []).length,
    10,
  );
  assert.doesNotMatch(
    html,
    /Perguntas frequentes|site-footer|Exemplo · dados fictícios/,
  );
});

test("CSS mantém impressão A4 paisagem isolada, temas e redução de movimento", () => {
  const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
  assert.match(css, /size: A4 landscape/);
  assert.match(css, /\.screen-only\s*\{\s*display: none !important/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /html\[data-theme="light"\]/);
  assert.doesNotMatch(css.slice(0, css.indexOf("@page")), /!important/);
});

test("lista oferece primeiro registro e exemplos opcionais; tabela e cartões mantêm edição e exclusão", () => {
  const props = {
    activities: [],
    totalHours: 0,
    editingId: null,
    onEdit: noop,
    onDelete: noop,
    user: sampleUser,
    monthLabel: "Outubro/2026",
    onLoadSamples: noop,
    onClearMonth: noop,
  };
  const empty = render(React.createElement(ActivityTable, props));
  assert.match(empty, /Registrar primeira atividade/);
  assert.match(empty, /Carregar exemplos do GAT/);
  const filled = render(
    React.createElement(ActivityTable, {
      ...props,
      activities: [sampleActivity],
      totalHours: 2,
    }),
  );
  assert.match(filled, /<table/);
  assert.match(filled, /aria-label="Editar atividade:/);
  assert.match(filled, /aria-label="Excluir atividade:/);
  assert.match(filled, /Atividade de teste/);
});

test("datas acompanham o mês escolhido e cobrem toda a vigência", () => {
  assert.equal(getCurrentMonth(new Date(2026, 10, 2)), "2026-11");
  assert.equal(getCurrentMonth(new Date(2025, 0, 1)), "2026-08");
  assert.equal(getCurrentMonth(new Date(2029, 0, 1)), "2028-08");
  assert.equal(PROJECT_MONTHS.length, 25);
  assert.equal(
    getDefaultActivityDate("2026-11", new Date(2026, 10, 2)),
    "2026-11-02",
  );
  assert.equal(
    getDefaultActivityDate("2026-10", new Date(2026, 10, 2)),
    "2026-10-01",
  );
});

test("validação completa da cópia ocorre antes de qualquer escrita", () => {
  const records = isolatedStorage();
  storage.saveProfiles([sampleUser]);
  const before = JSON.stringify([...records]);
  const valid = {
    version: "1.0",
    user: sampleUser,
    monthKey: "2026-10",
    activities: [sampleActivity],
  };
  for (const data of [
    { ...valid, activities: [null] },
    { ...valid, user: { name: "Incompleto" } },
    { ...valid, monthKey: "2026-99" },
    { ...valid, version: "99" },
    { ...valid, activities: [{ ...sampleActivity, date: "2026-02-30" }] },
    { ...valid, activities: [{ ...sampleActivity, start: "29:00" }] },
    { ...valid, activities: [sampleActivity, sampleActivity] },
  ])
    assert.equal(storage.importUserData(JSON.stringify(data)).success, false);
  assert.equal(JSON.stringify([...records]), before);
});

test("falha intermediária na restauração reverte todas as escritas já concluídas", () => {
  const records = isolatedStorage();
  storage.saveProfiles([sampleUser]);
  storage.setActiveProfileId(sampleUser.id);
  storage.saveActivitiesForMonth(sampleUser.id, "2026-10", [sampleActivity]);
  const before = JSON.stringify([...records]);
  const original = localStorage.setItem;
  let writes = 0;
  localStorage.setItem = (key, value) => {
    if (++writes === 2) throw new Error("quota");
    original(key, value);
  };
  const result = storage.importUserData(
    JSON.stringify({
      version: "1.0",
      user: sampleUser,
      monthKey: "2026-10",
      activities: [],
    }),
  );
  assert.equal(result.code, "STORAGE_FAILED");
  assert.equal(JSON.stringify([...records]), before);
});

test("falha da recuperação é explícita e detalhes de suporte não levam dados pessoais", () => {
  isolatedStorage();
  storage.saveProfiles([sampleUser]);
  const original = localStorage.setItem;
  let writes = 0;
  localStorage.setItem = (key, value) => {
    if (++writes > 1) throw new Error("SENTINELA_PRIVADA");
    original(key, value);
  };
  // Existing activity value forces rollback through setItem rather than removeItem.
  original(
    "pet_folha_activities_v2_test-ui_2026-10",
    JSON.stringify([sampleActivity]),
  );
  const result = storage.importUserData(
    JSON.stringify({
      version: "1.0",
      user: sampleUser,
      monthKey: "2026-10",
      activities: [],
    }),
  );
  assert.equal(result.code, "ROLLBACK_FAILED");
  const diagnostic = storage.getRestoreDiagnostic(result.code);
  assert.doesNotMatch(
    diagnostic,
    /SENTINELA|Participante|test-ui|Atividade|14:00/,
  );
  assert.deepEqual(Object.keys(JSON.parse(diagnostic)), [
    "operation",
    "code",
    "supportedSchema",
  ]);
});

test("cópia com nome igual e ID diferente não mescla participantes", () => {
  const records = isolatedStorage();
  storage.saveProfiles([sampleUser]);
  const before = JSON.stringify([...records]);
  const result = storage.importUserData(
    JSON.stringify({
      version: "1.0",
      user: { ...sampleUser, id: "other" },
      monthKey: "2026-10",
      activities: [],
    }),
  );
  assert.equal(result.code, "PROFILE_CONFLICT");
  assert.equal(JSON.stringify([...records]), before);
});

test("entrada oferece os perfis locais sem exigir cópia e resumo não promete aptidão", () => {
  const html = render(
    React.createElement(LandingPage, {
      profiles: [sampleUser],
      onSelectProfile: noop,
      onLoginWithJson: noop,
      onCreateProfile: noop,
      gats: DEFAULT_GATS,
      roles: DEFAULT_ROLES,
      onOpenAdmin: noop,
      onOpenFeedback: noop,
    }),
  );
  assert.match(html, /Continuar/);
  assert.match(html, /Você pode começar um novo mês sem o arquivo anterior/);
  assert.match(html, /Participante de teste/);
  const { StatsGrid } = load("./src/components/StatsGrid.tsx");
  const summary = renderToStaticMarkup(
    React.createElement(StatsGrid, { totalHours: 32, activitiesCount: 8, monthKey: "2026-11" }),
  );
  assert.doesNotMatch(summary, /Apta|Média semanal/);
  assert.match(summary, /Mensal/);
  assert.match(summary, /Semanal/);
});

test("tipo do Forms é sugerido pelo nome da atividade", () => {
  const { suggestActivityType } = load("./src/lib/form-report.ts");
  assert.equal(suggestActivityType("Reunião do GAT 04 (Mangaba)"), "Reunião Interna do seu GAT");
  assert.equal(suggestActivityType("Reuniao de GAT"), "Reunião Interna do seu GAT");
  assert.equal(suggestActivityType("Reunião geral do PET"), "Encontro Geral de todos os participantes do projeto");
  assert.equal(suggestActivityType("Atualização do site"), "");
});

test("preparo do Forms codifica as opções oficiais e a confirmação acompanha os dados", () => {
  const forms = load("./src/lib/form-report.ts");
  const user = { ...sampleUser, email: "teste@example.com", name: "Nome com acentuação" };
  const report = {
    ...forms.defaultFormReport(user),
    activityType: "Reunião Interna do seu GAT",
  };
  const url = new URL(forms.buildFormUrl(user, sampleActivity, report));
  // Fora da lista fechada do Forms, o nome fica para a pessoa escolher.
  assert.equal(url.searchParams.has("entry.1358311658"), false);
  assert.equal(url.searchParams.get("entry.333612427"), sampleActivity.date);
  assert.equal(url.searchParams.get("entry.1810741336"), "OUTUBRO/2026");
  assert.equal(url.searchParams.get("entry.1919744864"), "GT 4");
  assert.equal(url.searchParams.get("emailAddress"), user.email);
  assert.equal(url.searchParams.has("emailReceipt"), false);
  assert.equal(new URL(forms.buildFormUrl(user, sampleActivity, {
    ...report, extra: { receipt: "sim" },
  })).searchParams.has("emailReceipt"), false);
  assert.equal(forms.formReportStatus(user, { ...sampleActivity, formReport: report }), "Pendente");
  report.confirmation = {
    at: "2026-11-07T15:00:00.000Z",
    snapshot: forms.formSnapshot(user, sampleActivity, report),
  };
  const activity = { ...sampleActivity, formReport: report };
  assert.equal(forms.formReportStatus(user, activity), "Enviado");
  assert.equal(forms.formReportStatus(user, { ...activity, description: "Descrição editada" }), "Revisar envio");
  assert.equal(forms.formReportStatus({ ...user, email: "outro@example.com" }, activity), "Revisar envio");
  assert.throws(() => forms.buildFormUrl(user, activity, { ...report, activityType: "Opção inexistente" }));
  assert.throws(() => forms.buildFormUrl({ ...user, email: "" }, activity, report));
});

test("nome do perfil vira a opção exata da lista do Forms", () => {
  const { matchFormName, FORM_NAMES } = load("./src/lib/form-names.ts");
  const forms = load("./src/lib/form-report.ts");
  assert.equal(FORM_NAMES.length, 63);
  assert.equal(new Set(FORM_NAMES).size, FORM_NAMES.length);
  assert.equal(matchFormName("Felipe Gonçalves Vidal"), "Felipe Gonçalves Vidal");
  assert.equal(matchFormName("  felipe   goncalves VIDAL "), "Felipe Gonçalves Vidal");
  assert.equal(matchFormName("Felipe Vidal"), "Felipe Gonçalves Vidal");
  assert.equal(matchFormName("Heloiza Sant’ana Pereira"), "Heloiza Sant'ana Pereira");
  assert.equal(matchFormName("Marco Antonio Piza Ferrari Silva"), "Marco Antônio Piza Ferrari e Silva");
  assert.equal(matchFormName("Gabriela Silva"), "Gabriela dos Santos Silva");
  // Sobrenome final diferente, nome curto ou desconhecido: nada é marcado no Forms.
  assert.equal(matchFormName("Gabriela Santos"), null);
  assert.equal(matchFormName("Felipe"), null);
  assert.equal(matchFormName("Pessoa de Teste"), null);

  const user = { ...sampleUser, email: "teste@example.com", name: "felipe vidal" };
  const report = { ...forms.defaultFormReport(user), activityType: "Reunião Interna do seu GAT" };
  const name = (profile) => new URL(forms.buildFormUrl(profile, sampleActivity, report)).searchParams.get("entry.1358311658");
  assert.equal(name(user), "Felipe Gonçalves Vidal");
  const unlisted = { ...user, name: "Pessoa de Teste" };
  assert.equal(name(unlisted), null);
  assert.equal(name({ ...unlisted, formName: "Raquel Paes Alves" }), "Raquel Paes Alves");
  assert.equal(name({ ...unlisted, formName: "Nome fora da lista" }), null);
  // O nome escolhido não entra na confirmação: escolher não muda o status das atividades enviadas.
  assert.equal(forms.formSnapshot(unlisted, sampleActivity, report),
    forms.formSnapshot({ ...unlisted, formName: "Raquel Paes Alves" }, sampleActivity, report));
});

test("o link de eventos também preenche Qual foi a atividade?", () => {
  const forms = load("./src/lib/form-report.ts");
  const user = { ...sampleUser, email: "teste@example.com" };
  const activity = { ...sampleActivity, description: "Congresso - Mesa 13: PET-Saúde" };
  const report = {
    ...forms.defaultFormReport(user),
    activityType: "Participação em eventos",
    extra: { detail: "Congresso", eventKind: forms.FORM_PARTICIPATION[4] },
  };
  const params = new URL(forms.buildFormUrl(user, activity, report)).searchParams;
  assert.equal(params.get("entry.2090033171"), "Congresso");
  assert.equal(params.get("entry.1720416074"), report.extra.eventKind);
  assert.equal(params.get("entry.2101167383"), "Mesa 13: PET-Saúde");

  const simple = { ...activity, description: "Oficina PET (Síncrona virtual)" };
  assert.equal(new URL(forms.buildFormUrl(user, simple, report)).searchParams.get("entry.2101167383"), "Oficina PET");
  assert.equal(forms.suggestEventActivity("Congresso – Mesa – debate"), "Mesa – debate");
  assert.equal(forms.suggestEventActivity("Congresso — Mesa PET-Saúde"), "Mesa PET-Saúde");
  const edited = { ...report, extra: { ...report.extra, eventActivity: "Mesa e debate" } };
  assert.equal(new URL(forms.buildFormUrl(user, activity, edited)).searchParams.get("entry.2101167383"), "Mesa e debate");
  assert.equal(forms.isFormReport(edited), true);
  assert.notEqual(forms.formSnapshot(user, activity, edited), forms.formSnapshot(user, activity, report));
  assert.equal(JSON.parse(forms.formSnapshot(user, activity, report)).at(-1).length, 10);

  const other = { ...report, activityType: "Outros", extra: { detail: "Atividade avulsa" } };
  assert.equal(new URL(forms.buildFormUrl(user, activity, other)).searchParams.get("entry.2101167383"), "Atividade avulsa");
});

test("cópias 1.2 e 1.3 preservam relatórios e cópias antigas começam pendentes", () => {
  isolatedStorage();
  const forms = load("./src/lib/form-report.ts");
  const report = {
    ...forms.defaultFormReport(sampleUser),
    activityType: "Reunião Interna do seu GAT",
  };
  report.confirmation = {
    at: "2026-11-07T15:00:00.000Z",
    snapshot: forms.formSnapshot(sampleUser, sampleActivity, report),
  };
  storage.saveActivitiesForMonth(sampleUser.id, "2026-10", [{ ...sampleActivity, formReport: report }]);
  const exported = JSON.parse(storage.exportUserData(sampleUser, "2026-10", []));
  assert.equal(exported.version, "1.3");
  for (const version of ["1.2", "1.3"]) {
    const result = storage.inspectUserData(JSON.stringify({ ...exported, version }));
    assert.equal(result.success, true);
    assert.deepEqual(result.activities[0].formReport, report);
  }
  for (const version of ["1.0", "1.1"]) {
    const restored = storage.inspectUserData(JSON.stringify({ ...exported, version }));
    assert.equal(restored.success, true);
    assert.equal(restored.activities[0].formReport, undefined);
  }
  exported.activities[0].formReport.confirmation.at = "data inválida";
  assert.equal(storage.inspectUserData(JSON.stringify(exported)).success, false);
});

test("sessão Google: selagem AES-256-GCM rejeita adulteração, chave errada e expiração", () => {
  const env = { ...process.env };
  const realNow = Date.now;
  try {
    process.env.GOOGLE_CLIENT_ID = "cliente-teste.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "segredo-de-teste";
    process.env.GOOGLE_SESSION_SECRET = "a".repeat(32);
    const auth = load("./src/lib/google-auth.ts");
    const session = { refreshToken: "1//refresh-teste", sub: "123", email: "pessoa@teste.local", name: "Pessoa" };

    assert.equal(auth.isGoogleAuthConfigured(), true);
    const sealed = auth.sealSession(session);
    assert.match(sealed, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
    assert.doesNotMatch(sealed, /refresh-teste|pessoa@teste/);
    assert.deepEqual(auth.openSession(sealed), session);
    assert.notEqual(auth.sealSession(session), sealed, "IV aleatório a cada selagem");
    const withPicture = { ...session, picture: "https://lh3.googleusercontent.com/a/pessoa" };
    assert.deepEqual(auth.openSession(auth.sealSession(withPicture)), withPicture);

    const [version, iv, ciphertext, tag] = sealed.split(".");
    const flipped = (ciphertext[0] === "A" ? "B" : "A") + ciphertext.slice(1);
    assert.equal(auth.openSession([version, iv, flipped, tag].join(".")), null);
    assert.equal(auth.openSession([version, iv, ciphertext].join(".")), null);
    assert.equal(auth.openSession(["v2", iv, ciphertext, tag].join(".")), null);
    assert.equal(auth.openSession("lixo"), null);
    assert.equal(auth.openSession(undefined), null);
    // Cookie do fluxo OAuth usa outra chave derivada: não serve como sessão.
    const flow = auth.createOAuthFlow("http://localhost:5013/api/google/callback", true);
    assert.equal(auth.openSession(auth.sealOAuthFlow(flow)), null);
    assert.deepEqual(auth.openOAuthFlow(auth.sealOAuthFlow(flow)), flow);

    process.env.GOOGLE_SESSION_SECRET = "b".repeat(32);
    assert.equal(auth.openSession(sealed), null);
    process.env.GOOGLE_SESSION_SECRET = "a".repeat(32);
    assert.deepEqual(auth.openSession(sealed), session);

    Date.now = () => realNow() + (auth.GOOGLE_SESSION_MAX_AGE_SECONDS + 1) * 1000;
    assert.equal(auth.openSession(sealed), null);
    Date.now = realNow;

    process.env.GOOGLE_SESSION_SECRET = "curto";
    assert.equal(auth.isGoogleAuthConfigured(), false);
    assert.equal(auth.sealSession(session), null);
    assert.equal(auth.openSession(sealed), null);
  } finally {
    Date.now = realNow;
    process.env = env;
  }
});

test("sessão Google: PKCE S256 e id_token conferem aud, iss, exp e nonce", () => {
  const env = { ...process.env };
  try {
    process.env.GOOGLE_CLIENT_ID = "cliente-teste.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "segredo-de-teste";
    process.env.GOOGLE_SESSION_SECRET = "a".repeat(32);
    const auth = load("./src/lib/google-auth.ts");

    // Vetor do RFC 7636, apêndice B.
    assert.equal(
      auth.createCodeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
    const flow = auth.createOAuthFlow("http://localhost:5013/api/google/callback", true);
    const url = new URL(auth.buildAuthorizationUrl(flow, "consent"));
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("code_challenge"), auth.createCodeChallenge(flow.codeVerifier));
    assert.equal(url.searchParams.get("access_type"), "offline");
    assert.equal(url.searchParams.get("prompt"), "consent");
    assert.equal(url.searchParams.get("state"), flow.state);
    assert.match(url.searchParams.get("scope"), /^openid email profile https:\/\/www\.googleapis\.com\/auth\/drive\.file$/);

    const now = Math.floor(Date.now() / 1000);
    const idToken = (claims) =>
      ["e30", Buffer.from(JSON.stringify(claims)).toString("base64url"), "assinatura"].join(".");
    const valid = {
      aud: process.env.GOOGLE_CLIENT_ID,
      iss: "https://accounts.google.com",
      exp: now + 3600,
      iat: now,
      nonce: flow.nonce,
      sub: "123",
      email: "pessoa@teste.local",
      name: "Pessoa",
    };
    assert.deepEqual(auth.verifyIdToken(idToken(valid), flow.nonce), {
      sub: "123",
      email: "pessoa@teste.local",
      name: "Pessoa",
    });
    const picture = "https://lh3.googleusercontent.com/a/pessoa";
    assert.equal(auth.verifyIdToken(idToken({ ...valid, picture }), flow.nonce).picture, picture);
    for (const invalidPicture of ["http://lh3.googleusercontent.com/a/pessoa", "https://lh3.googleusercontent.com.example.org/foto"]) {
      assert.equal(auth.verifyIdToken(idToken({ ...valid, picture: invalidPicture }), flow.nonce).picture, undefined);
    }
    assert.equal(auth.verifyIdToken(idToken({ ...valid, aud: "outro-cliente" }), flow.nonce), null);
    assert.equal(auth.verifyIdToken(idToken({ ...valid, iss: "https://malicioso.local" }), flow.nonce), null);
    assert.equal(auth.verifyIdToken(idToken({ ...valid, exp: now - 3600 }), flow.nonce), null);
    assert.equal(auth.verifyIdToken(idToken({ ...valid, nonce: "outro" }), flow.nonce), null);
    assert.equal(auth.verifyIdToken(idToken({ ...valid, sub: "" }), flow.nonce), null);
    assert.equal(auth.verifyIdToken("nao.e.jwt.valido", flow.nonce), null);
  } finally {
    process.env = env;
  }
});

test("as telas não usam travessão", () => {
  const source = path.join(root, "src");
  const files = readdirSync(source, { recursive: true }).map(String).filter((file) => file.endsWith(".tsx") || file === path.join("lib", "releases.ts"));
  assert.ok(files.length > 20);
  for (const file of files) assert.doesNotMatch(readFileSync(path.join(source, file), "utf8"), /[\u2013\u2014]/, file);
});
