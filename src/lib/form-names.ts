// "Nome completo" no Forms de atividades é uma lista fechada: o link pré-preenchido
// só marca o nome se o texto for idêntico a uma destas opções.
// Conferida no Forms em 04/12/2026. A conferência mensal (docs/forms-conferencia-mensal.md)
// avisa quando a coordenação adiciona, remove ou troca algum nome.
export const FORM_NAMES = [
  "Alexandre Soares da Silva",
  "Altafico Fernandes de Oliveira",
  "Ana Carla Baima de Souza",
  "Ana Cecília Silva dos Reis",
  "Ana Clara da Silva Rego",
  "Ana Késia Santos Caraiba",
  "Anderson Dias Pinheiro",
  "Andréa Vettorassi",
  "Anna Caroline de Azevedo Cunha",
  "Anna Raphaella Matos de Faria Rezende",
  "Bruno dos Santos Ferreira Roque",
  "Carla Cristina da Conceição Ferreira",
  "Cássio Henrique Alves de Oliveira",
  "Daniel Pires Coelho",
  "Eduarda Turíbio de Aguiar Gomes",
  "Elisabeth Cordeiro Vasco Gonzaga",
  "Ellen Jamily Gomes Fradico",
  "Eloíse Ribeiro de Arruda",
  "Fabio José Basilio",
  "Felipe Araújo Bárbara",
  "Felipe Gonçalves Vidal",
  "Fernanda Ramos Parreira",
  "Gabriela dos Santos Silva",
  "Gabriela Ferreira Lemos",
  "Gabriella Mendes Teixeira",
  "Gabriella Rodrigues Silva de Noronha",
  "Gabriely Gonçalves Borges",
  "Hanna Layse Mamede Macedo",
  "Helena Macedo Rabelo",
  "Heloiza Sant'ana Pereira",
  "Jalusa Andréia Storch Díaz",
  "João Victor Rodrigues Riva",
  "Jordanna de Souza Ferreira",
  "Joselma Dias da Silva",
  "Leandro Nascimento da Silva",
  "Lenora Taveira Rassi",
  "Leonora Rezende Pacheco",
  "Letícia Terra Nóbrega",
  "Lucas Gabriel Barbosa Silva",
  "Lucas Martins Ramos",
  "Luciana Bronzi de Souza",
  "Mamadú Lamarana Baldé",
  "Marcela Nunes Alencar Dantas",
  "Marcella Silva Costa",
  "Marcia Cristina de Jesus Tavares",
  "Márcia Regina de Oliveira Pedroso",
  "Marco Antônio Piza Ferrari e Silva",
  "Maria Luiza Dias Santana Monteiro",
  "Maria Tereza Fleury Serbeto",
  "Matheus Henrique Barbosa",
  "Naraiana de Oliveira Tavares",
  "Natália dos Reis Modesto",
  "Natália Rachel Sanches Ramos",
  "Nayara Figueiredo Vieira",
  "Patricia Pereira de Oliveira Borges",
  "Paulo Enrike Waizumi",
  "Raquel Paes Alves",
  "Robert Francisco Taveira",
  "Sara Gabriela de Oliveira Santos",
  "Suzani Bernini de Brito",
  "Tânya Marques Cardoso",
  "Vera Lucia dos Santos",
  "Yvonélio Nery Ferreira",
];

const CONNECTORS = new Set(["da", "das", "de", "do", "dos", "e"]);

function normalize(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`´]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function words(name: string) {
  return normalize(name).split(" ").filter((word) => word && !CONNECTORS.has(word));
}

/**
 * Finds the Forms option for a profile name. Accents, case and spacing do not matter.
 * A shortened name ("Felipe Vidal") matches only when exactly one option has the same
 * first and last name and contains every word typed. Returns null when unsure.
 */
export function matchFormName(name: string): string | null {
  const target = normalize(name);
  if (!target) return null;
  const exact = FORM_NAMES.find((option) => normalize(option) === target);
  if (exact) return exact;
  const typed = words(name);
  if (typed.length < 2) return null;
  const candidates = FORM_NAMES.filter((option) => {
    const optionWords = words(option);
    return optionWords[0] === typed[0] &&
      optionWords[optionWords.length - 1] === typed[typed.length - 1] &&
      typed.every((word) => optionWords.includes(word));
  });
  return candidates.length === 1 ? candidates[0] : null;
}
