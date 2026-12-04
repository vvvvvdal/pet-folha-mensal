# Conferência mensal do Forms de atividades

O PET Folha monta o link do Forms já preenchido. Para isso, guarda no código os
códigos das perguntas (`entry.*`) e o texto exato de cada opção
([form-report.ts](../src/lib/form-report.ts)), além da lista fechada de
"Nome completo" ([form-names.ts](../src/lib/form-names.ts)). O Forms é da
coordenação geral. Se ele muda, o preenchimento automático quebra sem ninguém
perceber.

A conferência é um Apps Script na conta que tem acesso de editor ao Forms.
Todo dia 20 ele compara a estrutura do Forms com a do mês anterior e manda
e-mail se algo mudou. O dia 20 deixa tempo para corrigir o app antes do fim do
mês, quando todos preenchem.

- Lê só a estrutura: perguntas, opções, obrigatoriedade e caminhos entre seções.
- Não lê respostas, não altera o Forms e não guarda senha nem token em lugar nenhum.
- Sem mudanças, não manda nada. Falha na execução chega por e-mail do próprio Google.

Última conferência manual: 04/12/2026. Tudo batia com o app, exceto "Nome
completo", que virou lista fechada. O app passou a casar o nome do perfil com a
lista e a pedir a escolha quando não acha.

## Instalar (uma vez)

1. Na conta com acesso de editor, abra o Forms em modo de edição e copie o
   link da barra de endereço (termina em `/edit`).
2. Abra [script.google.com](https://script.google.com) e clique em **Novo projeto**.
   Dê o nome "Conferência do Forms PET".
3. Apague o conteúdo do arquivo `Código.gs` e cole o conteúdo de
   [conferir-forms.gs](../scripts/google-apps-script/conferir-forms.gs).
4. Na linha `LINK_DE_EDICAO`, troque o texto entre aspas pelo link copiado no passo 1.
   Salve.
5. No seletor de funções, no topo, escolha `instalar` e clique em **Executar**.
   O Google pede autorização: ler formulários, enviar e-mail em seu nome e
   rodar sozinho. Aceite. Se aparecer "O Google não verificou este app", é
   porque o script é seu: clique em **Avançado** e depois em **Acessar**.
6. O registro de execução deve mostrar "Referência guardada com 34 itens.
   Conferência agendada para todo dia 20." (Em 04/12/2026 eram 24 perguntas
   e 10 quebras de seção.)
7. Para testar o e-mail sem esperar o dia 20, rode `conferirForms`: sem
   mudanças, o registro mostra "Forms sem mudanças."

## Quando chegar o e-mail

1. Leia a lista de mudanças. Se for opção, título ou nome da lista, peça a
   atualização de `form-report.ts` ou `form-names.ts`. Se for pergunta nova
   ou seção nova, decida onde ela entra no app.
2. Depois que o app estiver atualizado e publicado, rode `aceitarMudancas` no
   Apps Script. A próxima conferência parte da estrutura nova.

Para conferir fora do dia 20, rode `conferirForms` à mão.

## Limites

- Um caminho alterado entre seções aparece só como "caminho mudou"; o detalhe
  precisa ser visto no Forms.
- Se o link de edição mudar (Forms copiado ou recriado), a conferência falha e
  o Google avisa por e-mail. Troque `LINK_DE_EDICAO` e rode `instalar` de novo.
