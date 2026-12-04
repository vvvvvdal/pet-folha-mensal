# TASKS: Rastreamento de Tarefas e Entregas

## Tarefas Concluídas
- [x] Inicialização do projeto com Next.js 15 (App Router), TypeScript e Tailwind CSS.
- [x] Configuração da porta de desenvolvimento padrão para 5000 (`next dev -p 5000`).
- [x] Migração dos assets, templates oficiais (`.docx`, `.pdf`, `.xlsx`) e logo do PET.
- [x] Implementação dos tokens de conforto óptico e anti-fadiga visual (`frontend-design-ultimate`).
- [x] **Painel de Configurações Locais**: Interface para criação, edição e exclusão de usuários, GATs, funções e templates; o bloqueio por PIN limita acesso casual, sem atribuir autoridade institucional aos dados do navegador.
- [x] **Motor Anti-Duplicação e Normalização de Participantes**: Normalização algorítmica (`normalizeName`), bloqueio rigoroso de nomes idênticos no cadastro e rotina de auto-desduplicação para limpar clones órfãos pré-existentes no `localStorage`.
- [x] **Ajuste de Conforto Óptico (Dark Slate Suave)**: Transição do preto absoluto (`#09090b`) para uma paleta carvão/slate balanceada (`#141720` canvas, `#1b202c` surface, `#232938` elevated, bordas `#2b3346`), garantindo descanso visual e contraste confortável.
- [x] **Isolamento Transparente de Dados de Perfis**: Remoção do auto-povoamento acidental de atividades de exemplo para novos usuários. Novos participantes começam com a folha zerada (0h), com botão opcional de carregar exemplos do GAT e ação de zerar folha.
- [x] **UX Simplificada de Backup (Sem Jargão Técnico)**: Substituição de termos como "Exportar JSON" por ações claras e acessíveis como "Salvar Cópia" e "Restaurar", protegendo os dados do bolsista contra limpezas de histórico.
- [x] **Redesign Minimalista e Despoluição Visual (`shadcn` + `vercel-web-design-guidelines`)**: Eliminação de barreiras de login, remoção de banners e ruído visual, bloqueio exclusivo em Dark Mode, formulário compacto e barra de progresso em linha.
- [x] **Arquitetura Local-First & Conformidade LGPD (Privacy by Design)**: Dados 100% no navegador (`localStorage`), zero custos com nuvem e sem risco de vazamento de dados de terceiros.
- [x] **Generalização Dinâmica por GAT**: Botão de atalho e formulário injetam dinamicamente o número e tema do GAT ativo (`Reunião do GAT ${user.gatNumber} (${user.gatName})`).
- [x] Implementação da regra canônica de cálculo de horas PET (`CEILING - FLOOR`).
- [x] Componente `OfficialSheet.tsx` e regras de impressão `@media print` gerando folha A4 Paisagem idêntica ao modelo do Ministério da Saúde.
- [x] Criação da documentação canônica em `docs/` (`architecture.md`, `regimento-pet.md`, `deployment-vercel.md`).
- [x] **Identidade Visual Oficial (PET-Saúde Clima)**: Integração da paleta oficial do Cerrado/Saúde/Clima (`#008D4C`, `#00A3E0`, `#F9BD47`, `#DE3831`, `#94C12D`), logos em alta resolução vetorial, favicon oficial e suporte a alternância dinâmico Modo Claro / Modo Escuro suave.
- [x] **Simplificação e Limpeza Administrativa**: Remoção de campos desnecessários de e-mail no Admin, confirmação de segurança na exclusão de templates, e redução dos modelos padrão para 2 essenciais (Reunião do GAT e Reunião Geral).
- [x] **Licenciamento e Autoria**: Licença MIT adicionada ao repositório com atribuição oficial a Felipe Gonçalves Vidal e Robert Francisco Taveira no rodapé e metadados.
- [x] **Fluxo Guiado de Onboarding e Backup**: Landing page com explicação simplificada de arquivos `.json` e segurança 100% local, tela de bloqueio de saída com download forçado do backup e folha A4.
- [x] **Ciclo de Ergonomia e Operação (23/09/2026)**: Inclusão de edição de lançamentos, confirmação para exclusão, controles de saída responsivos sem ações duplicadas, ícones de calendário e hora consistentes entre temas, restauração do acesso administrativo no mobile e ajustes para preservar a folha em A4 paisagem.
- [x] **Correção do Bloqueio do Painel (24/09/2026)**: Remoção do bypass `auth=1`, do hash público/fallback e dos PINs legados de perfil; validação server-side, sessão assinada em cookie `HttpOnly` e documentação explícita do limite de confiança do `localStorage`.

## Modo de Execução Atual: Localhost
- [x] Execução autossuficiente em `http://localhost:5000` com persistência local (`localStorage`).

## Comprovantes da folha mensal

- [x] Anexar comprovantes opcionais por perfil e mês, incluir no PDF para assinatura e levar os originais na cópia de segurança. [Fluxo e limites](docs/ui-ux.md).
- [x] Vincular comprovantes a atividades, reutilizar originais e atualizar PDF e cópia 1.3, com compatibilidade das versões anteriores. [Fluxo](docs/ui-ux.md#cópia-restauração-e-conclusão) e [padrão visual](docs/ui-design.md#comprovantes-e-cópia).

## Próximos Passos (Postergados para Etapa Futura)
- [x] Conferir a base após o pull: baseline antiga de 19 erros/5 avisos superada. Lint atual sem erros, com 3 avisos legados; demais gates e ambiente nas [evidências](docs/validation/ui-ux-20261102/README.md).
- [x] Implementar o [plano de reestruturação UI/UX](docs/ui-ux-restructure-plan.md): retomada de perfil sem JSON, tipografia maior, formulário/lista, referência de horas, diagnóstico/restauração e impressão protegida. [Comportamento](docs/ui-ux.md) e [evidências/limites](docs/validation/ui-ux-20261102/README.md).
- [x] Corrigir contraste das opções do seletor de mês no modo escuro, com teste de teclado e contraste nos dois temas; entrada/JSON/perfis refinados e publicados em `d93a128`. [Evidência local e produção](docs/validation/entry-theme-20261102/README.md).
- [ ] Conferir a primeira execução remota do CI após push humano: workflow preparado com tipagem, lint, testes locais, build e Playwright.
- [ ] Homologar a nova UI em smartphone físico, zoom real de 200% e impressora; matriz local emulada e PDFs conferidos. [Escopo](docs/validation/ui-ux-20261102/README.md).
- [ ] Homologar uma entrega real com [principal e apoios sob demanda](docs/AGENT-WORKFLOW.md), no app ou Maestri: login/modelo, contexto passado ao apoio, limites de escrita e gates do projeto.
- [x] **Deploy na Vercel (02/11/2026)**: snapshot de `d309198` publicado em produção, estado READY e domínio principal conferido. Retomada sem JSON, isolamento entre meses e fontes de 16px aprovados no navegador publicado. [Registro e limites](docs/validation/ui-ux-20261102/README.md#publicação-em-produção--02112026).

## Refinamento de UI/UX (31/10/2026)
- [x] Aplicar a composição escolhida no [esqueleto navegável](docs/wireframe-ui.html), com formulário ao lado da lista no desktop, inclusão em janela no celular e ações visíveis nas janelas de edição e Forms.
- [x] Entrada com acesso prioritário e FAQ; refinada em 02/11 com explicação visível de JSON/PDF, componentes do Hub e tratamento não destrutivo dos exemplos antigos. Prévia demonstrativa removida. [Detalhes](docs/ui-ux.md).
- [x] Temas por tokens semânticos, navegação responsiva, campos associados e modais nativos.
- [x] Verificação de tipos, lint e compilação de produção; regressão de cálculo e cópias de segurança.
- [x] Revisão posterior no navegador em 360/390/768/1440 px, claro/escuro, teclado/foco e PDF A4. A limitação da sessão de 31/10 foi superada na validação local de 02/11; homologação física permanece no item próprio acima.

- [x] Paginar frequências extensas automaticamente, manter assinaturas no final e lembrar o formulário por atividade.

## Forms assistido e novidades

- [x] Preparar a primeira etapa por atividade, copiar resumo e acompanhar confirmações manuais, com revisão após edição.
- [x] Preservar relatórios na cópia 1.2, lendo cópias antigas como pendentes.
- [x] Mostrar novidades com data de publicação e histórico expansível na entrada.
- [x] Conferir o Forms com acesso de editor (04/12/2026), casar o nome do perfil com a lista fechada de "Nome completo" e criar a [conferência mensal](docs/forms-conferencia-mensal.md).
- [x] Instalar o Apps Script da conferência mensal na conta da UFG com acesso de editor (04/12/2026, 34 itens de referência, todo dia 20 às 9h).

- [ ] Avaliar futura reformulação do Forms para reunir atividades em um envio, condicionada à definição do fluxo pela coordenação e ao acesso de edição.

## Nova interface — 12/11/2026

- [x] Implementar entrada/onboarding, navegação Frequência/Folha/Comprovantes, perfil/Conta, temas Claro/Escuro/Sistema, resumo mensal/semanal e novidades no sino conforme HTML e [decisões confirmadas](docs/ui-nova-interface.md).
- [x] Manter Salvar cópia como ação diária nos dois tamanhos e Sair com preservação dos dados e aviso de cópia.
- [x] Oferecer Desfazer da última inclusão/edição, invalidado por alterações posteriores ou troca de seção/mês. Lembretes locais foram retirados na revisão do mantenedor.

## Comprovantes e revisão geral — 12/11/2026

- [x] Miniaturas de fotos e primeira página dos PDFs, abertura do original e atividades por arquivo na conferência antes de salvar, com gravação atômica e preservação após erro.
- [x] Revisar textos e consistência visual: rodapés, janelas, acesso, sidebar e cabeçalho da entrada. Retirar nome duplicado, Lembretes da folha e instrução de fechar sino. Usar seletor Modelo e botão Sair.

- [x] Corrigir a sincronização do tema Sistema quando a preferência do aparelho muda antes da hidratação após recarregar.

## Lista larga, comprovantes por atividade, conferência da folha e Minhas folhas — 23/11/2026

- [x] Reorganizar **Frequência** no desktop com resumo **Mensal/Semanal**, faixa **Nova atividade** em duas linhas acima da lista em largura total, agrupamento semanal contra 8 h, filtros (**Todas**, **Pendentes no Forms**, **Sem comprovante**) e chip de comprovantes por atividade.
- [x] Evoluir **Comprovantes** com cartões clicáveis de atividades vinculadas, filtro por atividade, alerta para arquivos sem vínculo, truncamento seguro de nomes longos e lista expansível de atividades sem comprovante.
- [x] Substituir a barra da aba **Folha** pelo painel **Antes de imprimir** com checklist de horas, Forms, comprovantes/páginas e prazo do 1º dia útil (envio orientado por cada GAT, sem e-mail fixo), com layout adaptativo por container query.
- [x] Reestruturar **Minhas folhas** sobre `editor-panel` com superfície opaca nos dois temas, barra integrada de destino (**Frequência** / **Folha**), hierarquia visual entre meses preenchidos, abertos, atuais e vazios, e anos futuros expansíveis.
- [x] Alinhar `AGENTS.md` e `docs/regimento-pet.md` à regra operacional em que cada GAT define seu fluxo de entrega da folha assinada até o 1º dia útil.

## Entrega 2: login com Google e cópia no Google Drive — 25/11/2026

Plano: [docs/entrega-2-login-google-drive.md](docs/entrega-2-login-google-drive.md).

- [x] Telas aprovadas no canvas: entrada com Google, primeira entrada no aparelho, status de sincronização e conflito.
- [x] Motor de sincronização (`drive-sync.ts`, `use-drive-sync.ts`), entrada com Google, vínculo de folha local, status na barra, conflito, saída com opção de apagar dados do aparelho e página `/privacidade`.
- [x] Testes E2E com rotas do Google e Drive simulados (`tests/e2e/google-sync.spec.ts`).
- [x] Recuperar a landing com a prévia da folha e orientar sobre a permissão do Drive antes do login e após uma recusa.
- [x] Oferecer importação de JSON no primeiro acesso e distinguir o e-mail da conta Google do e-mail dos relatórios.
- [ ] Rotas do servidor `/api/google/*` (sessão em andamento em outra branch) e integração com esta branch.
- [ ] Projeto no Google Cloud, variáveis na Vercel e status **In production** (mantenedor).
- [ ] Teste manual com conta real: recusar Drive, conceder na nova tentativa, importar JSON e confirmar envio. Conferir também dois navegadores, conflito, revogação de acesso e saída.
- [ ] Sincronizar a nota do Obsidian quando a entrega for publicada.

## Identificação da entrega e PDF no celular — 26/11/2026

- [x] Gerar PDF para baixar, imprimir ou substituir o arquivo mensal na pasta PET Folha, com modelo em branco para baixar, imprimir e salvar como arquivo separado no Drive.
- [x] Registrar a confirmação de entrega por mês e sincronizá-la junto da cópia mensal. [Fluxo e limites](docs/ui-ux.md#pdf-e-entrega-da-folha-no-celular)
- [ ] Homologar download, menu de impressão e compartilhamento em iPhone e Android físicos.

- [x] Adicionar tutorial e ícone do PET Folha Mensal para [acesso pela tela inicial](docs/ui-ux.md#acesso-pela-tela-inicial).
