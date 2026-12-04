# Documentação Canônica: PET Folha Mensal

Piloto Maestri/Codex/Gemini: [papéis e operação](AGENT-WORKFLOW.md).
Para planejar CI, logs e de-slop: [frentes e referências do Oracle](oracle-ci-logs-unslop.md).

Este diretório concentra a documentação técnica, arquitetural e normativa da aplicação web **PET Folha Mensal**.

---

## Sumário de Documentos

1. **[architecture.md](architecture.md)**: Arquitetura de software, padrão Local-First, modelo de dados, componentes React e estratégias de ergonomia mobile.
2. **[regimento-pet.md](regimento-pet.md)**: Normas do Edital SGTES/MS nº 23/2026, cálculo matemático de horas PET, composição dos 5 GATs e procedimentos de validação de bolsas.
3. **[deployment-vercel.md](deployment-vercel.md)**: Manual de deploy contínuo na Vercel, variáveis de ambiente e ativação do Vercel Analytics.
4. **[CONTRIBUTING.md](../CONTRIBUTING.md)**: Guia de colaboração, convenções Git, Conventional Commits e gates de aceitação.
5. **[AGENTS.md](../AGENTS.md)**: Contrato de execução para agentes de inteligência artificial.
6. **[entrega-2-login-google-drive.md](entrega-2-login-google-drive.md)**: Plano do login com Google obrigatório e da cópia automática no Google Drive.
7. **[forms-conferencia-mensal.md](forms-conferencia-mensal.md)**: Conferência mensal da estrutura do Forms de atividades (Apps Script) e o que fazer quando ele muda.

---

## Referências Oficiais e Institucionais

* [Repositório Oficial no GitHub](https://github.com/vvvvvdal/pet-folha-mensal)
* [Aplicação em Produção (Vercel)](https://pet-folha-mensal.vercel.app)
* [Formulário de Avaliação e Sugestões](https://docs.google.com/forms/d/e/1FAIpQLSfIxvavW_gq0xCUb6qx7VKK-I9tYino158tsCrNCO6IZ1Wf-A/viewform)
* **Plano Setorial de Saúde - AdaptaSUS** (Plano Clima Adaptação 2025-2035)
* **Plano de Ação em Saúde de Belém (BHAP)** (COP30)
* **Decreto Federal nº 11.908/2024** (Programa Brasil Saudável - Unir para Cuidar)
* **Mudanças Climáticas para Profissionais da Saúde: Guia de Bolso** (2ª edição revisada, Ministério da Saúde, 2026)

## Interface e usabilidade

- [Guia de design](ui-design.md): identidade, tokens, componentes e padrões de interação e validação.
- [Interface, componentes e verificação](ui-ux.md): organização das telas, temas, ajuda compartilhada e limites de verificação desta entrega.

- [Proposta de nova interface](ui-nova-interface.md): desenho em revisão, referências, tokens e roteiro de implementação.
- [Melhorias e ideias](melhorias-e-ideias.md): achados e sugestões para planejamento.

O [plano da reestruturação](ui-ux-restructure-plan.md) e suas
[evidências de UI/UX](validation/ui-ux-20261102/README.md) detalham a retomada sem
JSON, a escala de leitura, o diagnóstico local e a validação de impressão.
