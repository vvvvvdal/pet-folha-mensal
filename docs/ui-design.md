# Guia de design da interface

Este guia adapta os padrões de estrutura, componentes e verificação do Frequência Hub à identidade e aos fluxos do PET. O comportamento da interface e as evidências de verificação ficam no [registro de UI/UX](ui-ux.md). A origem e a atribuição dos componentes adaptados de coss ui constam em [THIRD-PARTY-UI.md](THIRD-PARTY-UI.md).

## Composição escolhida

Na tela de **Frequência** no computador, o resumo do mês (com alternância **Mensal** / **Semanal**) fica acima da faixa **Nova atividade** em duas linhas e da lista em largura total (**Registros de \<mês\>**), com filtros **Todas**, **Pendentes no Forms** e **Sem comprovante**. No celular, a inclusão continua em folha inferior com corpo rolável e preservação do preenchimento ao voltar.

Na aba **Folha**, o painel **Antes de imprimir** substitui a barra antiga de botões, reunindo horas do mês, pendências do Forms, páginas de comprovantes e o prazo do 1º dia útil (orientando o envio conforme cada GAT, sem fixar e-mail único), com ação principal **Imprimir ou salvar PDF** (ou **Baixar modelo em PDF** no modo em branco). Em contêineres com 1300 px ou mais, o painel fica ao lado da prévia A4; abaixo disso, fica acima dela sem rolagem horizontal da página.

As janelas operacionais (**Editar atividade**, **Enviar ao Forms**, **Conferir comprovantes** e **Minhas folhas**) usam `editor-panel` com superfície opaca (`--surface`), cabeçalho fixo e rolagem no corpo. No celular, ocupam a folha inferior. No computador, as janelas seguem três larguras: 720 px para formulários e leitura longa (atividade, Forms, perfil, comprovantes, Minhas folhas, Ajuda, Configurações), 560 px para escolhas curtas (**Antes de sair**, **Sair da conta**, conflito de versões) e 420 px para confirmações e avisos de uma ação (**Avaliação e sugestões**, **PDF pronto**). A prévia de impressão e o gerenciamento dos comprovantes ficam em abas próprias.

## Identidade, temas e tipografia

A interface usa os tokens definidos em `src/app/globals.css` e as marcas do [manual de identidade do PET-Saúde Clima](visual-identity/manual-de-idv.pdf). A aplicação abre em tema claro e guarda a preferência Claro/Escuro/Sistema no navegador. Sistema acompanha as mudanças do aparelho. Inter é a família do corpo e Plus Jakarta Sans a dos títulos, com alternativas definidas no CSS. A escala de referência usa 16 px para texto principal e campos, pelo menos 14 px para metadados e ações compactas, 20–24 px para títulos de blocos e 28 px para o título da área de trabalho. A folha oficial usa papel branco e sua escala própria.

| Token | Escuro | Claro | Papel |
| --- | --- | --- | --- |
| `--background` | `#17181c` | `#f6f8f6` | Fundo |
| `--surface` | `#1f2126` | `#ffffff` | Superfície |
| `--foreground` | `#edf0f4` | `#202e26` | Texto principal |
| `--body` | `#cbd0d9` | `#46594d` | Texto de apoio |
| `--muted` | `#a6adb9` | `#627269` | Metadados |
| `--primary` | `#355b44` | `#007c46` | Ação principal |
| `--accent` | `#a1ccab` | `#00733e` | Acento PET |
| `--control-border` | `#818b85` | `#758278` | Contorno de controles |
| `--info` | `#86c9e5` | `#006b92` | Informação e foco |
| `--danger` | `#ff9f99` | `#b72c29` | Erro ou ação destrutiva |
| `--warning` | `#edc577` | `#94600b` | Aviso |

Use os tokens locais para superfícies, bordas e estados. Combine cor e texto para indicar erro, seleção ou aviso.

## Componentes e acessibilidade

Botões têm texto ou nome acessível, estado de foco visível e alvo de pelo menos 44 × 44 px, inclusive ações só com ícone. A ação principal tem destaque; ações secundárias e destrutivas conservam hierarquia distinta. Avisos descrevem o resultado conhecido e orientam o próximo passo, sem afirmar que o navegador concluiu um salvamento que não pode confirmar. Falhas preservam o preenchimento quando possível.

`Modal` usa `dialog` nativo, nome acessível, contenção e retorno de foco e fechamento por Escape. Confirmações de ações destrutivas explicam o efeito.

Toda confirmação usa `confirm()` de `DialogContext`, com a mesma regra:
- **Título**: uma pergunta com o objeto ("Excluir atividade?", "Limpar o mês?").
- **Mensagem**: o efeito em uma frase.
- **Botão principal**: o verbo da ação (Excluir, Descartar, Limpar mês, Remover, Restaurar), nunca "Sim" ou "OK". Em vermelho quando destrói algo.
- **Botão seguro**: "Cancelar", exceto em rascunho, onde vira "Continuar editando" ou "Continuar conferindo". Vem primeiro no DOM e recebe o foco.
- **Layout**: no celular, os botões ficam empilhados em largura total, com a ação em cima.

Fechar **Adicionar atividade** com algo preenchido (X, Voltar, Escape ou arrastar) pergunta "Descartar atividade?". Não há rascunho guardado depois de fechar. `Frame`, `FrameHeader` e `FramePanel` agrupam conteúdo; `SegmentedControl` usa grupo e botões com `aria-pressed`, em `src/components/ui/access-controls.tsx`. Reutilize os componentes e tokens existentes antes de criar variantes.

## Layout e interação

- Em larguras pequenas, priorize a ordem de leitura e deixe conteúdo e ações quebrarem linha. A prévia da folha pode rolar dentro da própria região.
- Em espaço amplo, agrupe campos relacionados na faixa **Nova atividade** acima da lista completa do mês. Data, chegada e saída pedem larguras menores que a descrição. No celular, o botão fixo abre a folha inferior e os registros seguem em cartões.
- Use **Frequência**, **Folha** e **Comprovantes** no menu lateral (computador) e na barra inferior (celular). O GAT aparece uma vez só, no perfil (menu lateral no computador, Conta no celular). No celular, Conta é uma aba; no computador, o menu do perfil reúne identificação, meses, tema, ajuda e saída.
- A barra inferior do celular flutua sobre o conteúdo: uma cápsula de 64 px, afastada 16 px das laterais, com fundo sólido e sombra. Cinco itens iguais de 48 px: Frequência, Folha, **+**, Comprovantes e Conta. O **+** fica no centro e abre a nova atividade em qualquer aba. **Só ícones, sem rótulo embaixo**, como no Instagram (decisão do usuário em 22/12/2026). O nome vai no `aria-label`, e o topo mostra por escrito a aba aberta. A aba ativa ganha fundo verde claro.
- **Janelas no celular seguem o iPhone (Apple HIG), em três tipos** (`src/components/mobile-app.css`):
  - **Folha:** Novidades, Avaliação, PDF pronto, editores e detalhes da atividade sobem da parte de baixo, com cantos de 32 px no topo, puxador e espaço para a barra do iPhone. Fecham por X, Escape, toque fora ou arrastando o topo para baixo. O conflito do Drive é a exceção, porque exige uma escolha.
  - **Menu:** PDF, Drive, Cópia e Anexar abrem logo abaixo do botão, inteiros na tela, sem escurecer. No PDF, onde o aparelho permite, a primeira opção é Compartilhar ou imprimir, que abre a janela do próprio sistema.
  - **Tela inteira:** Meu perfil, Ajuda, Adicionar à tela inicial e Configurações entram pela direita, com o topo verde e a seta de voltar (`phonePage` em `Modal.tsx`, cabeçalho com `data-page-head`). O gesto de voltar do aparelho também fecha. No computador continuam como janela no centro.
  - **Como escolher:** ação rápida abre colada no botão (menu); linha com seta abre tela inteira; tarefa curta no meio de outra, ou leitura rápida, sobe de baixo (folha); confirmar algo sem volta aparece no centro (alerta).
  - **Seta na linha:** só em linha que abre outra tela. Ação imediata (Salvar cópia, Restaurar cópia) não tem seta, e link externo usa o ícone de sair do app.
  - **Alerta:** as confirmações (`variant="alert"`) ficam no centro e só fecham pelos botões ou Escape.
- **Escurecimento e trava no celular:**
  - Folhas e alertas escurecem com preto a 40%, sem desfoque.
  - Enquanto há janela aberta, só o `<html>` trava a rolagem. Travar também o `<body>` o transforma numa caixa de rolagem própria, e a barra inferior fixa cai para o fim da página.
  - O fundo do `<html>` escurece junto, porque o Safari do iOS 26 não pinta o `::backdrop` sob as barras de status e de endereço ([WebKit 300965](https://bugs.webkit.org/show_bug.cgi?id=300965)).
  - A barra inferior escurece junto com a página.
- **Abertura animada** (`AppSplash.tsx`, `app-splash.css`, símbolo em `PetSymbol.tsx`, extraído da página 5 do [manual](visual-identity/manual-de-idv.pdf)):
  - **Quando:** uma vez por abertura do app, no celular e no computador; recarregar na mesma sessão não repete.
  - **Sequência, em cerca de 1,4 s:** as peças do símbolo entram uma a uma (folha, cruz vermelha, sol, cruz azul, capelo), "PET Folha" sobe letra a letra e o símbolo voa até o logo (barra lateral no computador, ao lado do nome da aba no celular, cabeçalho na página inicial). O logo do destino fica escondido durante o voo, para nunca haver dois na tela.
  - **App ainda carregando:** o logo montado "respira" até o app estar pronto, por no máximo 4 s.
  - **Pular:** um toque, um clique ou uma tecla.
  - **"Reduzir movimento" e automação:** a abertura não aparece; em automação, só com `?splash=1`.
  - **Primeiro quadro:** o script de início é um `<script>` inline no `<head>`, para tema e abertura valerem antes da primeira pintura.
- **Visual do celular** (até 899 px, `phone-look.css`), a partir de telas vistas na App Store em 22/12/2026:
  - **Topo na cor da marca** (`--hero`), que some atrás do primeiro cartão (Copilot Money). A barra do topo é sempre verde, com botões brancos translúcidos.
  - **Horas em anel** (Bevel, Opal). O número continua em texto ao lado. Em Semanal, cinco anéis em linha, e a situação de cada semana aparece em palavras na lista.
  - **Atividades em cartões com a data ao lado** (Airbnb), com sombra suave no lugar de contorno (`--card-shadow`). O dia repetido não se repete.
  - **Tocar no cartão abre os detalhes** (`ActivityDetails.tsx`), com todas as ações por extenso. **Deslizar para a esquerda** mostra editar e excluir (Linear). O deslize é só um atalho.
  - **Botão +** no centro da barra inferior. É o mesmo `#add-activity-trigger` do computador.
  - Mês curto ("Dez 2026") sobre o seletor nativo. Busca e modalidade abrem pela lupa.
  - **Cada informação aparece uma vez por tela.** O número de atividades fica no filtro "Todas", as horas ficam no resumo, e o GAT fica no perfil. Título de seção não leva rótulo pequeno em cima nem frase que repete o título. Contagem zerada não aparece.
  - **Status na lista:** Forms e comprovante usam o mesmo botão: mesma cápsula, fundo (`--surface-raised`), tamanho e cor de texto. Só mudam o ícone e a cor dele: cinza quando falta, verde quando está feito e âmbar em "Revisar", quando a atividade mudou depois do envio. Nunca contorno em um, fundo colorido em outro e texto solto em outro. O aviso do Drive no topo segue a mesma regra. No celular ele é um círculo igual aos vizinhos, com ponto amarelo quando pede atenção. Sempre ícone com palavra.
  - **Botão ··· em cada atividade:** sempre visível, 44 px, com Editar, Forms e Excluir (por último, em vermelho, depois de uma linha). Referência: Spotify. No celular, deslizar o cartão continua como atalho para o que já está no menu.
  - **Semana:** o texto diz quanto falta ("Faltam 6 h"), e não "em andamento".
  - "N atividades pendentes no Forms" é um botão que abre a lista já filtrada.
- **Computador:** mesmos anéis e cartões suaves. O nome da atividade abre os detalhes.
- **Edições simultâneas:** um mês editado durante o download do Drive vira conflito, nunca é sobrescrito. Outra aba que salva o mesmo mês atualiza esta.
- **Conta na barra do celular:** usa um ícone de pessoa no mesmo traço e tamanho dos outros. Só vira foto quando a pessoa entra com Google. Iniciais num círculo cheio pareciam um segundo botão "+".
- **Topo do celular:** logo e nome da aba, lado a lado, no topo verde fixo. O logo colorido fica em um círculo branco, porque direto no verde ele não se lê; abaixo de 360 px ele sai para caber "Comprovantes". O nome da aba aparece uma vez só, e o `<h1>` continua na página para leitores de tela. Embaixo, só o mês.
  - **Puxar a página para baixo:** o fundo do `<html>` e o `theme-color` são o verde do topo enquanto a página está no começo, para não abrir uma faixa clara no iPhone.
- **Seletores de uma opção** (Mensal/Semanal, Tema, tipo de folha, entrada) têm um visual só: trilho `--surface-raised` e a escolhida em `--surface` com sombra leve. Escolher muda fundo e cor, nunca o peso da letra, para o controle não mudar de tamanho nem quebrar linha.
- **Cantos arredondados** seguem os três tipos de forma da Apple ([WWDC25, novo design](https://developer.apple.com/videos/play/wwdc2025/356/)) e a escala de `interface.css` (`--radius-sm` 8, `--radius-md` 12, `--radius-lg` 16, `--radius-xl` 24, `--radius-2xl` 32, `--radius-pill`). Não use valores fora dela:
  - **Cápsula** (`--radius-pill`) para botões, chips, seletores (Mensal/Semanal, Tema), mês, barra inferior e barras de progresso.
  - **Fixo:** 8 para etiquetas e miniaturas, 12 para campos, 16 para blocos dentro de cartões e janelas, 24 para cartões, menus e janelas do computador, 32 para as folhas que sobem no celular.
  - **Concêntrico** para o que fica dentro de outra forma: o raio de dentro é o de fora menos o espaçamento. Exemplos: menu de 24 com 8 de espaço tem itens de 16; o aviso do Forms fica a 12 da borda do cartão de 24 e usa 12.
  - O canto contínuo da Apple (`corner-shape: squircle`) fica de fora enquanto o Safari não o suportar.
- No topo do celular, Cópia de segurança (pasta com seta), Drive (pasta) e Novidades (sino) são ícones redondos de 44 px, com o nome para leitores de tela. As mesmas ações aparecem por extenso na Conta.
- No topo do celular, o status do Drive é só um ícone redondo: ✓ verde salvo, nuvem azul com anel girando enviando, âmbar sem conexão ou com login vencido, vermelho em falha (tocar tenta de novo). O texto fica para leitores de tela e no `title`.
- **Poucas linhas na moldura.** Só ficam a divisória vertical da barra lateral e a linha do perfil dentro dela. O topo tem a cor da página e não tem linha; no celular, como fica fixo, ganha material translúcido e uma linha fina só quando o conteúdo rola por baixo. Separação entre blocos vem de espaço e de cartões; linhas só dentro de listas e tabelas.
- **Sem rodapé depois do login** (como Linear, Notion, Gmail). A página inicial mantém o rodapé com Privacidade e Termos. Dentro do app:
  - "Avaliar o PET Folha" fica no menu do perfil e na Conta;
  - Projeto, Privacidade, Termos e créditos ficam na faixa "Sobre", no fim da Ajuda;
  - Modelo em branco fica na aba Folha.
- **Vídeos tutoriais** (`src/components/TutorialVideos.tsx`, dados em `src/lib/tutorial-videos.ts`): lista no topo da Ajuda, em que cada linha tem miniatura local, número, título e duração. Na página inicial (`featured`), depois dos três passos, há um palco com o vídeo escolhido e a lista dos 8 ao lado (embaixo, no celular); tocar em um título já toca nele. Um vídeo por vez. Abaixo de 900 px toca o Short vertical (9:16, até `min(70dvh, 560px)`), acima o vídeo horizontal. O iframe do YouTube só existe depois do toque, em `youtube-nocookie.com`.
- **Página inicial** (`src/components/LandingPage.tsx`, estilos em `entry-redesign.css`): o mesmo visual do app.
  - **Topo:** verde (`--hero`), com o título, um botão de login e telas reais (computador e celular; só o celular em telas pequenas).
  - **Ordem:** três passos em cartões, cada um com uma cena viva (`StepScenes.tsx`); vídeos; dois arquivos (PDF e .json); dúvidas; e o botão de login de novo no fim.
  - **Imagens:** `public/images/landing/`, com dados fictícios, claro e escuro. Mudou uma tela do app que aparece ali, refaça a imagem.
  - **Movimento, uma vez cada** (`device-scene.css`, `step-scenes.css` e o fim de `entry-redesign.css`; `src/lib/reveal-on-scroll.ts` marca o que apareceu):
    - **Entrada:** as palavras do título sobem, depois o texto, o botão e as telas. Com a abertura animada, espera o símbolo pousar.
    - **As telas do topo se encenam** (`DeviceScene.tsx`): um toque no + do celular abre a janela, os campos se preenchem, a atividade entra e o mês vai de 18 para 21 h; "Salvo no Drive" acende e o computador acompanha. Começa quando o + está visível. São capturas do app com dados fictícios (antes, janela vazia, janela preenchida, depois), sem a parte cheia dos anéis, que é desenhada por cima. Mudou uma dessas telas, refaça as capturas e confira a posição dos anéis e dos toques.
    - **Os três passos se encenam:** 14:00 às 15:30 enche 1 h 30 e completa a hora iniciada até dar 2 h; o anel do mês e o da semana enchem; a folha oficial se aproxima para ser assinada e volta inteira. No computador, um depois do outro.
    - **Rolagem:** o celular anda um pouco à frente do computador; em telas pequenas, cresce de 92% a 100%.
    - **Fim:** o símbolo do PET se monta de novo, com as peças da abertura.
    - **O resto fica parado.** Com "reduzir movimento", tudo aparece direto no estado final.
    - **Referências observadas em 22/12/2026:** [Copilot Money](https://www.copilot.money) (pedaços da interface se montam uma vez), [Linear](https://linear.app) (tela que sobe e peça que acompanha a rolagem), [Family](https://family.co) (palavras que sobem) e [FitFolio](https://www.fitfolio.com.br) (celulares ligados à rolagem).
- **Preencher falando** (`src/components/VoiceFill.tsx`; frase lida por `src/lib/voice-activity.ts`, microfone em `src/lib/use-speech-input.ts`). Fica no topo de Adicionar atividade, como botão secundário largo. Uma frase preenche descrição, data, modalidade, entrada e saída. Nada é salvo sem tocar em Adicionar.
  - **Transcrição:** feita pelo próprio navegador (`SpeechRecognition` em pt-BR), sem servidor nem chave de API. O Chrome envia o áudio ao Google e o Safari à Apple, como diz a Privacidade.
  - **Leitura da frase:** por regras locais, sem IA. Reconhece hoje, ontem, anteontem, dia 3, 03/12 e dias da semana. Reconhece horários como "19:15", "19h15", "sete e meia", "das 2 às 5" (1 a 6 sem período contam como tarde) e "da noite". Reconhece palavras de modalidade e os modelos do formulário: "reunião do GAT" usa o modelo do GAT.
  - **Depois de preencher:** mostra "Você disse: …" e marca por um instante os campos que mudaram. Se faltar algo, avisa e foca o primeiro campo vazio. Uma segunda frase completa só o que trouxer.
  - **Firefox, sem a API:** o botão vira "Preencher com uma frase", um campo de texto que segue a mesma leitura. O campo também aparece quando o microfone é negado ou não há conexão. Brave, Chromium e webviews têm a API sem o serviço do Google e falham com `network` mesmo online: nesse caso o aviso indica outro navegador, não falta de conexão.
  - **Leitor de tela:** o texto parcial não é anunciado enquanto a pessoa fala, senão o microfone captaria a leitura.
- No celular, o ícone de status do Drive é um botão. Tocar abre um balão com o mesmo texto do computador ("Salvo no Drive · há 20 h") e, se falhou, "Tentar de novo". É o padrão da nuvem do Google Docs.
- Mantenha o sino de **Novidades** na entrada e na aplicação. Use popover nativo ancorado ao sino, sem ×: sino alterna, clique fora e Escape fecham. Marcador de leitura compartilhado no navegador; novidades não vistas completas e histórico expansível.
- Mantenha rótulos visíveis, erros próximos ao campo, ordem de teclado lógica e o preenchimento em caso de erro. Apresente o cálculo PET antes de incluir a atividade.
- **Listas de escolha (`select`):** uma seta só, a mesma `ChevronDown` do resto do app, na regra única de `globals.css`. A folga dela até a borda direita parece igual à do texto até a esquerda; campo com folga diferente de 12 px ajusta `--select-arrow-x`. O campo precisa caber a maior opção; se não couber, ele ganha a linha inteira. Só terminam em reticências os textos que não cabem nem na linha inteira, como os tipos de atividade do Forms e nomes de pessoa muito longos. Em alto contraste, a seta é a do navegador. Medidas comparadas com [Carbon](https://carbondesignsystem.com/components/select/style/) e [Red Hat](https://ux.redhat.com/elements/select/style/).
- Em listas compactas, use a informação necessária para identificar cada item e deixe detalhes extensos quebrarem linha. A seleção múltipla oferece um resumo no item e a lista completa no diálogo.

## Movimento e estados

Use transições discretas de foco, hover e abertura onde os componentes já as oferecem. Respeite a preferência por movimento reduzido. Durante carregamento ou gravação, mostre a operação em andamento e desative as ações que dependem dela. Em caso de falha, informe se a pessoa pode tentar novamente e preserve a seleção. Prefira confirmação para remoção, substituição de dados e descarte de rascunho.

## Comprovantes e cópia

A aba **Comprovantes** oferece no cabeçalho **Fotos da galeria** (seletor exclusivo de imagens para abrir direto a galeria no celular e tablet) e **PDF ou arquivos** (seletor geral de documentos e imagens), além de posicionar **Atividades sem comprovante** logo no topo antes da lista de arquivos salvos. Na aba **Frequência**, o botão **Anexar** de cada atividade sem anexo permite enviar o comprovante diretamente sem trocar de aba, exibindo a atividade selecionada no topo da revisão e recolhendo as demais. Em envios gerais, as atividades sem comprovante aparecem primeiro. PDFs com múltiplas páginas oferecem a opção **Incluir só a 1ª página no PDF final**. Fotos mantêm
as proporções, imagens grandes são otimizadas ao anexar quando reduzirem o peso da cópia e todas as páginas saem em JPEG adaptativo na impressão. A miniatura
abre o arquivo original em outra aba. **Alterar atividades** (ou **Escolher atividades**) é a ação secundária. Remover usa ícone com nome
acessível e confirmação.

A inclusão segue **escolher arquivos → conferir prévias e atividades → salvar**.
Cada arquivo pode comprovar várias atividades ou ficar sem atividade. A seleção
fica temporária até **Salvar comprovantes**. Cancelar pede confirmação. O lote
revisado é gravado inteiro ou permanece para correção se houver erro, excesso de
páginas ou mudança nas atividades. Os originais e os formatos de cópia são mantidos.

Os limites ficam em **Formatos e limites**, junto da quantidade de páginas do PDF.
Prévia e atividades aparecem também ao alterar um arquivo já salvo.

## Consistência de telas e linguagem

- Janelas usam a largura comum de 720 px, limitada pela tela. Cabeçalho, corpo
  rolável e ações seguem os mesmos espaçamentos. No celular, editores usam
  folha inferior com ações acessíveis. A altura cresce com conteúdo e zoom.
- O acesso mantém a mesma área entre Continuar, Primeiro acesso e Restaurar
  cópia, com mínimo suficiente para a maior aba em cada largura.
- Rodapés da entrada e aplicação compartilham estrutura e links. Texto, links
  e botões usam 14 px, mesma entrelinha e peso. O rodapé da aplicação ocupa a
  largura completa e encontra o limite inferior da barra lateral.
- Barra lateral de 304 px em telas largas e 280 px entre 900–1199 px. O menu
  de perfil cabe dentro dela. Painéis flutuantes usam sombra neutra, sem brilho verde.
- O cabeçalho da entrada reúne ajuda, tema e configurações em Mais opções.
  Na aplicação, a identificação fica no perfil, sem repetição no cabeçalho.
- Modelo de atividade usa seletor. O botão de saída diz Sair. O bloco Lembretes
  da folha e a instrução repetida de fechar o sino foram removidos.
- Textos da interface usam frases diretas, sem travessões ou ponto e vírgula.
  Evitar instrução óbvia e repetição. Preservar rótulos, unidades, prazos,
  riscos de perda de dados e confirmação manual dos envios.

## Referências

| Fonte | Aplicação no PET |
| --- | --- |
| [Guia do Frequência Hub, revisão 79edea5](https://github.com/vvvvvdal/frequencia-hub/blob/79edea5dc3a4632da5a15e6a3c5d9d44b3bd7964/docs/UI-DESIGN.md) | Estrutura, densidade dos formulários, rótulos, resumo de seleção, ações em telas estreitas e validação proporcional. |
| [coss ui](https://coss.com/ui) | Origem de Frame e Segmented Control. O PET reutiliza as adaptações locais com HTML nativo. |
| [Manual de identidade do PET](visual-identity/manual-de-idv.pdf) | Aplicação da marca e da paleta institucional. |
| [Plano de reestruturação do PET](ui-ux-restructure-plan.md) | Hierarquia da entrada, percurso mensal, ergonomia e impressão oficial. |

## Verificação proporcional

Para cada alteração, registrar telas, larguras, temas e interações afetadas. Conferir reflow, foco, teclado, estados de erro e confirmações em celular e desktop, nos dois temas; avaliar zoom real de 200% quando aplicável. Para comprovantes, verificar lotes, múltiplos vínculos e remoção, limites incluindo repetições, migração das versões 1.0–1.3, restauração e ordem/conteúdo do PDF após assinaturas. Conferir também dados do Forms e preservação de originais. Executar os gates pertinentes (`npm run test:ui`, `npm run lint`, `npm run typecheck`, `npm run build` e `npm run test:e2e`) conforme a mudança e registrar resultados e limites reais. Revisões físicas de celular e impressão não são substituídas por emulação.
