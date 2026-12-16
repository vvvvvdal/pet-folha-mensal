import { test, expect, type Page } from "@playwright/test";
import { parseActivitySpeech } from "../../src/lib/voice-activity";
import { DEFAULT_TEMPLATES } from "../../src/lib/storage";

// "Preencher falando": a sentence fills Adicionar atividade, and nothing is saved before Adicionar.
const context = {
  monthKey: "2026-12",
  today: new Date(2026, 11, 15, 10),
  templates: DEFAULT_TEMPLATES,
  gatNumber: "04",
  gatName: "Mangaba",
};

test.describe("frase da atividade", () => {
  const cases: [string, Record<string, string>][] = [
    [
      "reunião do gat 4 aconteceu hoje começou as 19:15 acabou as 21",
      { description: "Reunião do GAT 04 (Mangaba)", date: "2026-12-15", start: "19:15", end: "21:00", modality: "Síncrona virtual" },
    ],
    [
      "oficina de libras presencial ontem das 2 às 5 e meia",
      { description: "Oficina de LIBRAS", date: "2026-12-14", start: "14:00", end: "17:30", modality: "Síncrona presencial" },
    ],
    [
      "estudo do material de audiodescrição dia 3 das 8h às 10h",
      { description: "Estudo do material de audiodescrição", date: "2026-12-03", start: "08:00", end: "10:00", modality: "Assíncrona virtual" },
    ],
    [
      "Reunião geral do PET na segunda das 14 às 16",
      { description: "Reunião geral do PET", date: "2026-12-14", start: "14:00", end: "16:00", modality: "Síncrona presencial" },
    ],
    [
      "fiz uma visita na UBS ontem das sete e meia às onze",
      { description: "Visita na UBS", date: "2026-12-14", start: "07:30", end: "11:00", modality: "Síncrona presencial" },
    ],
    ["leitura de artigos das 8 às 10 da noite", { start: "20:00", end: "22:00" }],
    ["reunião com a preceptora 03/12 de 9 até 11:30 online", { date: "2026-12-03", start: "09:00", end: "11:30", modality: "Síncrona virtual" }],
    ["preparei os slides começou 14h terminou 17h40", { description: "Preparei os slides", start: "14:00", end: "17:40" }],
    ["das dezesseis às dezoito reunião de planejamento", { description: "Reunião de planejamento", start: "16:00", end: "18:00" }],
  ];
  for (const [sentence, expected] of cases) {
    test(sentence, () => {
      const result = parseActivitySpeech(sentence, context);
      for (const [key, value] of Object.entries(expected)) expect(result[key as keyof typeof result], key).toBe(value);
      expect(result.missing).toEqual([]);
    });
  }

  test("avisa o que faltou e não troca a data por outro mês", () => {
    const noTimes = parseActivitySpeech("reunião do gat 4 hoje", context);
    expect(noTimes.missing).toEqual(["start", "end"]);
    const otherMonth = parseActivitySpeech("oficina 3 de novembro das 14 às 16", context);
    expect(otherMonth.date).toBeUndefined();
    expect(otherMonth.notes.join(" ")).toContain("outro mês");
    const onlyTimes = parseActivitySpeech("das 19 às 21", context);
    expect(onlyTimes.description).toBeUndefined();
    expect([onlyTimes.start, onlyTimes.end]).toEqual(["19:00", "21:00"]);
  });
});

const user = {
  id: "voice-profile",
  name: "Pessoa de teste",
  role: "Estudante",
  gatNumber: "04",
  gatName: "Mangaba",
  createdAt: "2026-12-01T00:00:00.000Z",
};
const storageKey = `pet_folha_activities_v2_${user.id}_2026-12`;

test.use({ timezoneId: "America/Sao_Paulo" });

/** Replaces the browser's speech recognition: it "hears" window.__speech.sentence or fails with .error. */
async function seed(page: Page, speech: "fake" | "none") {
  await page.clock.install({ time: new Date("2026-12-15T15:00:00Z") });
  await page.addInitScript(({ user, speech }) => {
    localStorage.setItem("pet_folha_onboarding_seen", "1");
    localStorage.setItem("pet_folha_profiles_v2", JSON.stringify([user]));
    localStorage.setItem("pet_folha_active_profile_id_v2", user.id);
    const scope = window as unknown as Record<string, unknown>;
    if (speech === "none") {
      delete scope.SpeechRecognition;
      delete scope.webkitSpeechRecognition;
      return;
    }
    scope.__speech = { sentence: "", error: "" };
    class FakeRecognition {
      lang = "";
      onresult: ((event: unknown) => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        const { sentence, error } = scope.__speech as { sentence: string; error: string };
        setTimeout(() => {
          if (error) this.onerror?.({ error });
          else this.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, 0: { transcript: sentence } } } });
          this.onend?.();
        }, 50);
      }
      stop() {}
      abort() {}
    }
    scope.SpeechRecognition = FakeRecognition;
    scope.webkitSpeechRecognition = FakeRecognition;
  }, { user, speech });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Frequência", exact: true })).toBeVisible({ timeout: 30_000 });
  await page.locator("#add-activity-trigger").click();
  return page.getByRole("dialog", { name: "Adicionar atividade", exact: true });
}

async function say(page: Page, sentence: string, error = "") {
  await page.evaluate(([sentence, error]) => {
    (window as unknown as { __speech: object }).__speech = { sentence, error };
  }, [sentence, error]);
  await page.getByRole("button", { name: "Preencher falando" }).click();
}

test("fala preenche os campos e só salva em Adicionar", async ({ page }) => {
  const dialog = await seed(page, "fake");
  await say(page, "reunião do gat 4 aconteceu hoje começou as 19:15 acabou as 21");

  await expect(dialog.getByText("Você disse:")).toContainText("reunião do gat 4 aconteceu hoje");
  await expect(dialog.getByText("Confira os campos e toque em Adicionar.")).toBeVisible();
  await expect(dialog.getByLabel("Atividade realizada")).toHaveValue("Reunião do GAT 04 (Mangaba)");
  await expect(dialog.getByLabel("Data", { exact: true })).toHaveValue("2026-12-15");
  await expect(dialog.getByLabel("Modalidade")).toHaveValue("Síncrona virtual");
  await expect(dialog.getByLabel("Entrada", { exact: true })).toHaveValue("19:15");
  await expect(dialog.getByLabel("Saída", { exact: true })).toHaveValue("21:00");
  await expect(dialog.locator(".hours-preview strong")).toHaveText("2h");
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey) ?? "[]").toBe("[]");

  await dialog.getByRole("button", { name: "Adicionar atividade" }).click();
  await expect(dialog).toBeHidden();
  const saved = JSON.parse((await page.evaluate((key) => localStorage.getItem(key), storageKey)) ?? "[]");
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ date: "2026-12-15", start: "19:15", end: "21:00", hours: 2 });
});

test("avisa o que faltou e uma segunda frase completa", async ({ page }) => {
  const dialog = await seed(page, "fake");
  await say(page, "reunião do gat 4 hoje");
  await expect(dialog.getByText("Faltou a entrada e a saída. Complete abaixo ou fale de novo.")).toBeVisible();
  await expect(dialog.getByLabel("Entrada", { exact: true })).toBeFocused();

  await say(page, "das 19 às 21");
  await expect(dialog.getByLabel("Atividade realizada")).toHaveValue("Reunião do GAT 04 (Mangaba)");
  await expect(dialog.getByLabel("Entrada", { exact: true })).toHaveValue("19:00");
  await expect(dialog.getByLabel("Saída", { exact: true })).toHaveValue("21:00");
  await expect(dialog.getByText("Confira os campos e toque em Adicionar.")).toBeVisible();
});

test("microfone negado oferece escrever a frase", async ({ page }) => {
  const dialog = await seed(page, "fake");
  await say(page, "", "not-allowed");
  await expect(dialog.getByText("Permita o microfone no navegador para usar, ou escreva a frase abaixo.")).toBeVisible();
  await expect(dialog.getByLabel("Frase da atividade")).toBeVisible();
});

test("navegador sem serviço de voz não fala em falta de conexão", async ({ page }) => {
  const dialog = await seed(page, "fake");
  await say(page, "", "network");
  await expect(dialog.getByText(/Este navegador não transcreve voz/)).toBeVisible();
  await expect(dialog.getByText(/Sem conexão/)).toHaveCount(0);
  await expect(dialog.getByLabel("Frase da atividade")).toBeVisible();
});

test("sem transcrição no navegador, a frase escrita preenche sem enviar", async ({ page }) => {
  const dialog = await seed(page, "none");
  await expect(dialog.getByRole("button", { name: "Preencher falando" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Preencher com uma frase" }).click();
  const sentence = dialog.getByLabel("Frase da atividade");
  await sentence.fill("oficina de libras presencial ontem das 2 às 5 e meia");
  await sentence.press("Enter");

  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Você escreveu:")).toBeVisible();
  await expect(dialog.getByLabel("Atividade realizada")).toHaveValue("Oficina de LIBRAS");
  await expect(dialog.getByLabel("Data", { exact: true })).toHaveValue("2026-12-14");
  await expect(dialog.getByLabel("Modalidade")).toHaveValue("Síncrona presencial");
  await expect(dialog.getByLabel("Entrada", { exact: true })).toHaveValue("14:00");
  await expect(dialog.getByLabel("Saída", { exact: true })).toHaveValue("17:30");
});
