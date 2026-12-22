"use client";

import { ChevronDown, X } from "lucide-react";
import { Modal, PageCloseIcon } from "./Modal";
import { TutorialVideos } from "./TutorialVideos";

const localQuestions = [
  [
    "Como começo minha folha?",
    "Informe seu nome, função e GAT. Nos próximos meses, abra seu perfil neste navegador e escolha o mês. Você não precisa de uma cópia para começar um novo mês aqui.",
  ],
  [
    "Como restauro minha folha?",
    "Use “Restaurar cópia” e escolha o arquivo .json que você salvou. Ele guarda sua identificação, atividades, comprovantes e relatórios. O PDF serve para assinatura e não restaura os registros.",
  ],
  [
    "Onde ficam meus dados?",
    "Neste navegador. Limpar seus dados pode apagar os registros. Use “Salvar cópia” e guarde o arquivo .json em local seguro.",
  ],
  [
    "Perdi a cópia. Posso continuar?",
    "Se ainda usa o mesmo navegador, abra seu perfil em “Continuar”. Em outro aparelho ou após limpar os dados, você pode começar um novo mês. Para recuperar registros antigos, use a cópia ou o navegador original. Os aparelhos não são sincronizados.",
  ],
];

const googleQuestions = [
  [
    "Como começo minha folha?",
    "Entre com o Google. Vincule uma folha deste navegador ou importe seu arquivo .json no primeiro acesso. Se estiver começando do zero, confira seu nome, função e GAT. A primeira atividade salva cria a pasta PET Folha no Drive.",
  ],
  [
    "Por que preciso autorizar o Google Drive?",
    "O PET Folha usa a permissão para salvar e recuperar os meses na pasta PET Folha. Na tela do Google, marque a caixa do Drive se ela aparecer e selecione “Continuar”. A permissão vale para os arquivos que você usa com o app.",
  ],
  [
    "Como abro minha folha em outro aparelho?",
    "Entre com a mesma conta Google. O PET Folha busca os meses sincronizados na pasta PET Folha do seu Drive.",
  ],
  [
    "Como baixo ou importo uma cópia manual?",
    "Na Conta, escolha “Baixar cópia .json” ou “Importar cópia .json”. Se o arquivo antigo estiver no Drive, baixe-o antes de importar. Importe um arquivo por mês e acompanhe o envio até aparecer “Salvo no Drive”.",
  ],
];

const commonQuestions = [
  [
    "Como as horas são calculadas?",
    "Cada hora iniciada conta como uma hora inteira. Por exemplo, das 13h30 às 17h30 são 5 horas. A referência é de 8 horas por semana e cerca de 32 horas por mês.",
  ],
  [
    "Posso lançar a atividade falando?",
    "Sim. Em “Adicionar atividade”, toque em “Preencher falando” e diga a atividade, o dia e os horários, por exemplo: “reunião do GAT 4 hoje das 19:15 às 21”. Os campos se preenchem e você confere antes de tocar em Adicionar. Se faltar algo, complete à mão ou fale de novo. No Firefox, use “Preencher com uma frase” e escreva, ou dite pelo microfone do teclado.",
  ],
  [
    "Como preparo o formulário de cada atividade?",
    "Em “Atividades do mês”, escolha “Forms” e confira os dados. Abra o formulário e envie pelo Google. Depois volte e marque “Já enviei”. Se editar a atividade, confira o envio novamente.",
  ],
  [
    "Como gero e assino a folha?",
    "Em “Comprovantes”, escolha os arquivos, confira as prévias e selecione as atividades de cada um. Um arquivo pode comprovar várias atividades. Depois, escolha “Salvar comprovantes”. Em “Folha”, confira e baixe o PDF. Os comprovantes aparecem depois da folha, e arquivos sem atividade ficam no final. Assine o PDF de forma digital e entregue pelo caminho que o seu GAT definir.",
  ],
];

const installTitle = "Adicionar à tela inicial";

function HomeScreenGuide() {
  return (
    <div className="home-screen-guide">
      <section aria-label="iPhone">
        <strong>iPhone · Safari</strong>
        <ol>
          <li>Abra o PET Folha no Safari. Toque em <b>Compartilhar</b>, na barra ou no menu da página.</li>
          <li>Escolha <b>Adicionar à Tela de Início</b>.</li>
          <li>Se aparecer, ative <b>Abrir como App da Web</b>. Toque em <b>Adicionar</b>.</li>
        </ol>
      </section>
      <section aria-label="Android">
        <strong>Android · Chrome</strong>
        <ol>
          <li>Abra o PET Folha no Chrome e toque no menu de três pontos.</li>
          <li>Toque em <b>Instalar e criar atalho</b> ou <b>Adicionar à tela inicial</b>.</li>
          <li>Confirme em <b>Instalar</b> ou <b>Instalar app</b>. Se só aparecer <b>Criar atalho</b>, escolha essa opção e confirme.</li>
        </ol>
      </section>
    </div>
  );
}

export function FAQ({ google = false }: { google?: boolean }) {
  const questions = google ? googleQuestions : localQuestions;
  return (
    <div className="faq-list">
      {[...questions, ...commonQuestions].map(([question, answer]) => (
        <details key={question}>
          <summary>
            {question}
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
      <details>
        <summary>
          Como coloco o PET Folha na tela inicial?
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        <HomeScreenGuide />
      </details>
    </div>
  );
}

export function HelpModal({
  google,
  topic,
  isOpen,
  onClose,
}: {
  google?: boolean;
  topic?: "general" | "install";
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;
  const isInstallGuide = topic === "install";
  return (
    <Modal isOpen={isOpen} onClose={onClose} label={isInstallGuide ? installTitle : "Ajuda com sua folha"} phonePage>
      <div className={isInstallGuide ? "help-panel" : "help-panel help-panel-fixed"}>
        <div className="flex shrink-0 items-start justify-between gap-4 mb-4" data-page-head>
          <div>
            <h2>{isInstallGuide ? installTitle : "Ajuda"}</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label={isInstallGuide ? "Fechar tutorial" : "Fechar ajuda"}
          >
            <PageCloseIcon />
          </button>
        </div>
        {isInstallGuide ? <HomeScreenGuide /> : (
          <div className="help-panel-scroll">
            <TutorialVideos />
            <h3 className="help-subhead">Dúvidas frequentes</h3>
            <FAQ google={google} />
          </div>
        )}
        {!isInstallGuide && (
          // Inside the app there is no footer: project, legal pages and credits live here.
          <footer className="help-about">
            <nav aria-label="Sobre o PET Folha">
              <a href="https://github.com/vvvvvdal/pet-folha-mensal" target="_blank" rel="noreferrer">Projeto</a>
              <a href="/privacidade">Política de privacidade</a>
              <a href="/termos">Termos e condições</a>
            </nav>
            <p>
              © {new Date().getFullYear()} PET-Saúde Clima · <a href="https://www.linkedin.com/in/vvvvvdal/" target="_blank" rel="noreferrer">Felipe Vidal</a>
              {" e "}
              <a href="https://www.linkedin.com/in/robert-taveira/" target="_blank" rel="noreferrer">Robert Taveira</a>
            </p>
          </footer>
        )}
      </div>
    </Modal>
  );
}
