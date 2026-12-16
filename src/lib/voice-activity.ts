import type { ActivityTemplate, ModalityType } from "@/types";
import { cleanActivityDescription } from "./pet-calculator";

/**
 * Reads one spoken (or typed) sentence about a PET activity and extracts the form fields.
 * Example: "reunião do gat 4 aconteceu hoje começou as 19:15 acabou as 21".
 * Rules only, no network: the browser already turned the audio into text.
 */

export type SpeechField = "description" | "start" | "end";

export interface SpeechActivity {
  description?: string;
  templateId?: string;
  date?: string;
  start?: string;
  end?: string;
  modality?: ModalityType;
  /** Fields the sentence did not give, in form order. */
  missing: SpeechField[];
  /** Short notes for the person, such as a date outside the sheet's month. */
  notes: string[];
}

export interface SpeechContext {
  monthKey: string;
  today?: Date;
  templates?: ActivityTemplate[];
  gatNumber?: string;
  gatName?: string;
}

const MONTHS = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEKDAYS: Record<string, number> = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
const NUMBER_WORDS: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18,
  dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50,
};

// Hour: digits, number words up to "vinte e três", noon and midnight.
// Longer words first, so "dezesseis" is not read as "dez".
const HOUR = String.raw`(?:\d{1,2}|(?:meio[- ]dia|meia[- ]noite|vinte e (?:uma|um|duas|dois|tres)|dezesseis|dezessete|dezoito|dezenove|quatorze|catorze|quinze|treze|doze|onze|vinte|zero|uma|um|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)\b)`;
const MINUTES = String.raw`(?:\d{1,2}|(?:quarenta e cinco|vinte e cinco|meia|quinze|trinta|quarenta|cinquenta|vinte|dez|cinco)\b)`;
const PERIOD = String.raw`(?:\s+(?:da|de)\s+(?:manha|tarde|noite))`;
// A time as people say it: "19:15", "19h15", "19 horas", "sete e meia", "2 da tarde".
const TIME = String.raw`${HOUR}(?:\s*[:h]\s*\d{2}|\s*h(?:oras?|rs?)?\b|\s+horas?\b)?(?:\s+e\s+${MINUTES}(?:\s+minutos?)?)?${PERIOD}?`;
const LINK = String.raw`(?:\s+(?:as|a|ate|foi|em|por volta d[ae]s?|perto d[ae]s?|umas|mais ou menos))*\s+`;

const START_WORDS = String.raw`(?:comecou|comecamos|comecei|comeco|iniciou|iniciamos|iniciei|inicio|entrei|entrada|cheguei|chegada|a partir d[ae]s?)`;
const END_WORDS = String.raw`(?:acabou|acabamos|acabei|terminou|terminamos|terminei|termino|encerrou|encerramos|fim|sai|saida)`;

const MODALITY_RULES: { pattern: RegExp; modality: ModalityType; remove: boolean }[] = [
  { pattern: /\bassincrona(?: virtual)?\b/g, modality: "Assíncrona virtual", remove: true },
  { pattern: /\bsincrona presencial\b/g, modality: "Síncrona presencial", remove: true },
  { pattern: /\bsincrona(?: virtual)?\b/g, modality: "Síncrona virtual", remove: true },
  { pattern: /\b(?:modalidade\s+)?presencial(?:mente)?\b|\bpessoalmente\b/g, modality: "Síncrona presencial", remove: true },
  { pattern: /\b(?:modalidade\s+)?(?:online|on-line|virtual(?:mente)?|remot[ao])\b|\b(?:pelo|no|via) (?:google )?meet\b|\bpor (?:chamada|videochamada)\b/g, modality: "Síncrona virtual", remove: true },
  { pattern: /\bsozinh[oa]\b/g, modality: "Assíncrona virtual", remove: true },
  // Hints kept in the description: they say what happened, not only how.
  { pattern: /\bna ubs\b|\bno campus\b|\bna universidade\b|\bno territorio\b/g, modality: "Síncrona presencial", remove: false },
  { pattern: /\bem casa\b|\bleitura\b|\bestud(?:o|ei|ar)\b/g, modality: "Assíncrona virtual", remove: false },
];

const FILLER = /\b(?:aconteceu|acontece|rolou|teve|tive|fiz|participei(?: d[ao])?|realizei|realizamos|foi|era)\b/g;
const EDGE_WORDS = new Set(["e", "um", "uma", "de", "do", "da", "dos", "das", "as", "a", "o", "os", "que", "no", "na", "em", "com", "foi", "ai", "entao", "tipo", "la", "hoje", "dia"]);

/** Lowercase without accents, same length as the input so spans map back to the original text. */
function fold(text: string): string {
  let out = "";
  for (const char of text.toLowerCase()) out += char.length === 1 ? char.normalize("NFD")[0] : char;
  return out;
}

function wordNumber(value: string): number | undefined {
  const clean = value.trim().replace(/-/g, " ");
  if (/^\d+$/.test(clean)) return Number(clean);
  if (clean === "meio dia") return 12;
  if (clean === "meia noite") return 0;
  if (clean === "meia") return 30;
  const parts = clean.split(" e ");
  let total = 0;
  for (const part of parts) {
    const n = NUMBER_WORDS[part.trim()];
    if (n === undefined) return undefined;
    total += n;
  }
  return total;
}

interface ParsedTime {
  hour: number;
  minute: number;
  period?: "manha" | "tarde" | "noite";
  /** Said in a way that can only be a time of day ("19:15", "2 horas", "da tarde"). */
  explicit: boolean;
}

function parseTime(raw: string): ParsedTime | undefined {
  const text = raw.trim();
  const period = text.match(/\b(?:da|de)\s+(manha|tarde|noite)$/)?.[1] as ParsedTime["period"];
  const body = period ? text.replace(/\s+(?:da|de)\s+(?:manha|tarde|noite)$/, "") : text;
  const hourMatch = body.match(new RegExp(`^${HOUR}`));
  if (!hourMatch) return undefined;
  const hour = wordNumber(hourMatch[0]);
  if (hour === undefined) return undefined;
  const rest = body.slice(hourMatch[0].length);
  let minute = 0;
  const colon = rest.match(/^\s*[:h]\s*(\d{2})/);
  const spoken = rest.match(new RegExp(`\\be\\s+(${MINUTES})`));
  if (colon) minute = Number(colon[1]);
  else if (spoken) minute = wordNumber(spoken[1]) ?? 0;
  if (hour > 23 || minute > 59) return undefined;
  const explicit = Boolean(colon || spoken || period || /h|hora/.test(rest) || /meio|meia/.test(hourMatch[0]));
  return { hour, minute, period, explicit };
}

function toClock(time: ParsedTime): number {
  let hour = time.hour;
  if ((time.period === "tarde" || time.period === "noite") && hour < 12) hour += 12;
  // Nobody in the PET works from 1 to 6 in the morning: "das 2 às 4" is in the afternoon.
  if (!time.period && hour >= 1 && hour <= 6) hour += 12;
  return hour * 60 + time.minute;
}

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
const isoDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

type Span = [number, number];

function findTimes(text: string, spans: Span[]) {
  let start: ParsedTime | undefined;
  let end: ParsedTime | undefined;
  const take = (match: RegExpMatchArray) => spans.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);

  // "das 19 às 21", "de 2 até 5 e meia", "entre 14h e 16h", "às 19 até às 21".
  const range = new RegExp(`\\b(?:das|de|desde|entre|as|a partir das?)\\s+(${TIME})\\s+(?:as|a|ate(?: as)?|e)\\s+(${TIME})`);
  const rangeMatch = text.match(range);
  if (rangeMatch) {
    start = parseTime(rangeMatch[1]);
    end = parseTime(rangeMatch[2]);
    if (start && end) take(rangeMatch);
    else start = end = undefined;
  }
  // "19:15 às 21", only when the first part is clearly a time of day.
  if (!start) {
    const loose = text.match(new RegExp(`(${TIME})\\s+(?:as|a|ate)\\s+(${TIME})`));
    const first = loose && parseTime(loose[1]);
    const second = loose && parseTime(loose[2]);
    if (loose && first?.explicit && second) {
      start = first;
      end = second;
      take(loose);
    }
  }
  if (!start) {
    const match = text.match(new RegExp(`\\b${START_WORDS}${LINK}(${TIME})`));
    const parsed = match && parseTime(match[1]);
    if (match && parsed) {
      start = parsed;
      take(match);
    }
  }
  if (!end) {
    const match = text.match(new RegExp(`\\b(?:${END_WORDS}${LINK}|ate(?: as)?\\s+)(${TIME})`));
    const parsed = match && parseTime(match[1]);
    if (match && parsed) {
      end = parsed;
      take(match);
    }
  }

  let startMinutes = start ? toClock(start) : undefined;
  let endMinutes = end ? toClock(end) : undefined;
  if (start && end && startMinutes !== undefined && endMinutes !== undefined) {
    // "das 7 da noite às 9" and "das 10 às 1": the end follows the start into the afternoon/night.
    if (!end.period && endMinutes <= startMinutes && endMinutes + 12 * 60 < 24 * 60) endMinutes += 12 * 60;
    // "das 8 às 10 da noite": the start is in the evening too.
    if (!start.period && (end.period === "tarde" || end.period === "noite") && startMinutes < 12 * 60 && startMinutes + 12 * 60 < endMinutes) startMinutes += 12 * 60;
  }
  return { start: startMinutes, end: endMinutes };
}

function findDate(text: string, spans: Span[], context: SpeechContext, notes: string[]): string | undefined {
  const today = context.today ?? new Date();
  const [year, month] = context.monthKey.split("-").map(Number);
  const take = (match: RegExpMatchArray) => spans.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
  let date: Date | undefined;

  const relative = text.match(/\b(anteontem|ontem|hoje)\b/);
  const weekday = text.match(/\b(?:(?:na|no|nessa|nesta|neste|nesse|essa|esta|este|esse|ultima|ultimo)\s+)?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:[- ]feira)?(?:\s+passad[ao])?\b/);
  const numeric = text.match(/\b(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  const named = text.match(new RegExp(`\\b(?:dia\\s+)?(\\d{1,2})\\s+de\\s+(${MONTHS.join("|")})\\b`));
  const day = text.match(/\bdia\s+(\d{1,2})\b/);

  if (relative) {
    const back = { hoje: 0, ontem: 1, anteontem: 2 }[relative[1] as "hoje" | "ontem" | "anteontem"];
    date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    take(relative);
  } else if (numeric) {
    const y = numeric[3] ? Number(numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]) : year;
    date = new Date(y, Number(numeric[2]) - 1, Number(numeric[1]));
    take(numeric);
  } else if (named) {
    date = new Date(year, MONTHS.indexOf(named[2]), Number(named[1]));
    take(named);
  } else if (day) {
    date = new Date(year, month - 1, Number(day[1]));
    take(day);
  } else if (weekday) {
    const target = WEEKDAYS[weekday[1]];
    const back = (today.getDay() - target + 7) % 7;
    date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    take(weekday);
  }
  if (!date || Number.isNaN(date.getTime())) return undefined;
  const iso = isoDate(date);
  if (!iso.startsWith(context.monthKey)) {
    notes.push("Essa data é de outro mês. A data não foi alterada.");
    return undefined;
  }
  return iso;
}

function findModality(text: string, spans: Span[]): ModalityType | undefined {
  let modality: ModalityType | undefined;
  for (const rule of MODALITY_RULES) {
    for (const match of text.matchAll(rule.pattern)) {
      modality ??= rule.modality;
      if (rule.remove) spans.push([match.index ?? 0, (match.index ?? 0) + match[0].length]);
    }
  }
  return modality;
}

function fillTemplate(name: string, context: SpeechContext) {
  return name.replaceAll("{gatNumber}", context.gatNumber ?? "").replaceAll("{gatName}", context.gatName ?? "");
}

function findTemplate(text: string, context: SpeechContext): ActivityTemplate | undefined {
  const templates = context.templates ?? [];
  if (/\breuniao (?:do|de|com o|no) (?:nosso )?(?:gat|grupo)\b/.test(text)) {
    const gat = templates.find((template) => template.isGatSpecific || template.name.includes("{gatNumber}"));
    if (gat) return gat;
  }
  return templates.find((template) => {
    const key = fold(fillTemplate(template.name, context).replace(/\(.*?\)/g, "")).replace(/\s+/g, " ").trim();
    const words = key.split(" ");
    // "reunião geral" is enough for "Reunião geral do PET"; "reunião do" is not.
    const short = words.length >= 3 && !EDGE_WORDS.has(words[1]) ? words.slice(0, 2).join(" ") : "";
    return (key.length > 3 && text.includes(key)) || (short.length > 3 && new RegExp(`\\b${short}\\b`).test(text));
  });
}

function cleanDescription(original: string, folded: string, spans: Span[]): string {
  const keep = original.split("");
  for (const [from, to] of spans) for (let i = from; i < to; i++) keep[i] = " ";
  // Remove filler verbs found in the folded text from the same positions of the original.
  for (const match of folded.matchAll(FILLER)) {
    for (let i = match.index ?? 0; i < (match.index ?? 0) + match[0].length; i++) keep[i] = " ";
  }
  let words = keep.join("").replace(/[,;.!?]+/g, " ").split(/\s+/).filter(Boolean);
  while (words.length && EDGE_WORDS.has(fold(words[0]))) words = words.slice(1);
  while (words.length && EDGE_WORDS.has(fold(words[words.length - 1]))) words = words.slice(0, -1);
  let text = words.join(" ");
  text = text.replace(/\bgat\s*(\d{1,2})\b/gi, (_, n: string) => `GAT ${n.padStart(2, "0")}`).replace(/\bgat\b/gi, "GAT");
  text = text.replace(/\bpet\b/gi, "PET").replace(/\bubs\b/gi, "UBS").replace(/\blibras\b/gi, "LIBRAS").replace(/\bbraille\b/gi, "Braille");
  return cleanActivityDescription(text.charAt(0).toUpperCase() + text.slice(1));
}

export function parseActivitySpeech(sentence: string, context: SpeechContext): SpeechActivity {
  const original = sentence.replace(/\s+/g, " ").trim();
  const folded = fold(original);
  const spans: Span[] = [];
  const notes: string[] = [];

  const times = findTimes(folded, spans);
  const date = findDate(folded, spans, context, notes);
  const spokenModality = findModality(folded, spans);
  const template = findTemplate(folded, context);

  const description = template
    ? cleanActivityDescription(fillTemplate(template.name, context))
    : cleanDescription(original, folded, spans);
  const result: SpeechActivity = {
    description: description || undefined,
    templateId: template?.id,
    date,
    start: times.start !== undefined ? clock(times.start) : undefined,
    end: times.end !== undefined ? clock(times.end) : undefined,
    modality: spokenModality ?? template?.modality,
    missing: [],
    notes,
  };
  if (!result.description) result.missing.push("description");
  if (!result.start) result.missing.push("start");
  if (!result.end) result.missing.push("end");
  if (times.start !== undefined && times.end !== undefined && times.end <= times.start) {
    notes.push("A saída ficou antes da entrada. Confira os horários.");
  }
  return result;
}
