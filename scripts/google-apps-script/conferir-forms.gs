/**
 * Conferência mensal do Forms de atividades do PET-Saúde Clima.
 *
 * Roda na conta Google de quem tem acesso de editor ao Forms (Apps Script, sem servidor).
 * Lê só a estrutura: perguntas, opções, obrigatoriedade e caminhos entre seções.
 * Nunca lê respostas nem altera o formulário.
 *
 * Todo dia 20 compara o Forms com a última estrutura guardada. Se algo mudou,
 * manda um e-mail com a lista de mudanças para o PET Folha ser atualizado.
 * Passo a passo: docs/forms-conferencia-mensal.md
 */

// Cole aqui o link de EDIÇÃO do Forms (o que termina em /edit).
const LINK_DE_EDICAO = "COLE_AQUI_O_LINK_DE_EDICAO_DO_FORMS";
const DIA_DO_MES = 20;
const CHAVE = "estruturaForms";

/** Rode uma vez: guarda a estrutura atual como referência e agenda a conferência mensal. */
function instalar() {
  const estrutura = lerEstrutura();
  PropertiesService.getScriptProperties().setProperty(CHAVE, JSON.stringify(estrutura));
  ScriptApp.getProjectTriggers()
    .filter((gatilho) => gatilho.getHandlerFunction() === "conferirForms")
    .forEach((gatilho) => ScriptApp.deleteTrigger(gatilho));
  ScriptApp.newTrigger("conferirForms").timeBased().onMonthDay(DIA_DO_MES).atHour(9).create();
  Logger.log("Referência guardada com " + estrutura.length + " itens. Conferência agendada para todo dia " +
    DIA_DO_MES + ".");
}

/** Roda sozinha todo mês. Também pode ser rodada à mão para conferir na hora. */
function conferirForms() {
  const guardada = PropertiesService.getScriptProperties().getProperty(CHAVE);
  if (!guardada) throw new Error("Rode a função instalar() antes.");
  const mudancas = comparar(JSON.parse(guardada), lerEstrutura());
  if (mudancas.length === 0) {
    Logger.log("Forms sem mudanças.");
    return;
  }
  const corpo = [
    "O Forms de atividades mudou desde a última conferência:",
    "",
    ...mudancas.map((linha) => "- " + linha),
    "",
    "O PET Folha precisa ser atualizado (src/lib/form-report.ts e src/lib/form-names.ts).",
    "Depois de atualizar o app, rode aceitarMudancas() no Apps Script para a próxima conferência partir daqui.",
  ].join("\n");
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
    "PET Folha: o Forms de atividades mudou (" + mudancas.length + ")", corpo);
  Logger.log(corpo);
}

/** Depois de atualizar o PET Folha: a estrutura atual vira a nova referência. */
function aceitarMudancas() {
  const estrutura = lerEstrutura();
  PropertiesService.getScriptProperties().setProperty(CHAVE, JSON.stringify(estrutura));
  Logger.log("Nova referência guardada com " + estrutura.length + " itens.");
}

function lerEstrutura() {
  const form = FormApp.openByUrl(LINK_DE_EDICAO);
  return form.getItems().map((item) => {
    const tipo = String(item.getType());
    const base = { id: item.getId(), tipo: tipo, titulo: item.getTitle() };
    if (tipo === "PAGE_BREAK") {
      const quebra = item.asPageBreakItem();
      const destino = quebra.getGoToPage();
      return Object.assign(base, {
        depois: destino ? destino.getId() : String(quebra.getPageNavigationType()),
      });
    }
    const pergunta = comoPergunta(item, tipo);
    if (!pergunta) return base;
    Object.assign(base, { obrigatoria: pergunta.isRequired() });
    if (pergunta.getChoices) {
      base.opcoes = pergunta.getChoices().map((opcao) => {
        const destino = tipo === "MULTIPLE_CHOICE" || tipo === "LIST" ? opcao.getGotoPage() : null;
        return destino ? opcao.getValue() + " → " + destino.getTitle() : opcao.getValue();
      });
    }
    if (pergunta.hasOtherOption) base.outro = pergunta.hasOtherOption();
    return base;
  });
}

function comoPergunta(item, tipo) {
  const conversao = {
    MULTIPLE_CHOICE: "asMultipleChoiceItem", LIST: "asListItem", CHECKBOX: "asCheckboxItem",
    TEXT: "asTextItem", PARAGRAPH_TEXT: "asParagraphTextItem", DATE: "asDateItem",
    TIME: "asTimeItem", DATETIME: "asDateTimeItem", SCALE: "asScaleItem", DURATION: "asDurationItem",
    GRID: "asGridItem", CHECKBOX_GRID: "asCheckboxGridItem",
  };
  // Upload de arquivo não tem conversão no FormApp: só confere tipo e título.
  return conversao[tipo] ? item[conversao[tipo]]() : null;
}

function comparar(antes, agora) {
  const mudancas = [];
  const porId = (lista) => new Map(lista.map((item) => [item.id, item]));
  const anterior = porId(antes);
  const atual = porId(agora);
  const nome = (item) => "“" + item.titulo + "”";

  antes.forEach((item) => {
    if (!atual.has(item.id)) mudancas.push("Saiu ou foi recriada: " + nome(item));
  });
  agora.forEach((item) => {
    const velho = anterior.get(item.id);
    if (!velho) {
      mudancas.push("Nova" + (item.obrigatoria ? " (obrigatória)" : "") + ": " + nome(item) + " [" + item.tipo + "]");
      return;
    }
    if (velho.tipo !== item.tipo) mudancas.push(nome(item) + ": tipo mudou de " + velho.tipo + " para " + item.tipo);
    if (velho.titulo !== item.titulo) mudancas.push("Título mudou: " + nome(velho) + " → " + nome(item));
    if (velho.obrigatoria !== item.obrigatoria)
      mudancas.push(nome(item) + (item.obrigatoria ? " passou a ser obrigatória" : " deixou de ser obrigatória"));
    if (velho.depois !== item.depois) mudancas.push("Caminho entre seções mudou antes de " + nome(item));
    if (velho.outro !== item.outro) mudancas.push(nome(item) + ": opção “Outro” " + (item.outro ? "entrou" : "saiu"));
    const antesOpcoes = velho.opcoes || [];
    const agoraOpcoes = item.opcoes || [];
    const entraram = agoraOpcoes.filter((opcao) => antesOpcoes.indexOf(opcao) < 0);
    const sairam = antesOpcoes.filter((opcao) => agoraOpcoes.indexOf(opcao) < 0);
    if (entraram.length) mudancas.push(nome(item) + ": entrou " + entraram.map((o) => "“" + o + "”").join(", "));
    if (sairam.length) mudancas.push(nome(item) + ": saiu " + sairam.map((o) => "“" + o + "”").join(", "));
    if (!entraram.length && !sairam.length && antesOpcoes.join("\n") !== agoraOpcoes.join("\n"))
      mudancas.push(nome(item) + ": a ordem das opções mudou");
  });
  const ordemAntes = antes.map((item) => item.id).filter((id) => atual.has(id));
  const ordemAgora = agora.map((item) => item.id).filter((id) => anterior.has(id));
  if (ordemAntes.join() !== ordemAgora.join()) mudancas.push("A ordem das perguntas ou seções mudou");
  return mudancas;
}
