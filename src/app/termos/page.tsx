import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "../privacidade/privacidade.css";

export const metadata: Metadata = {
  title: "Termos e condições · PET Folha",
  description: "Condições de uso do PET Folha, a folha de frequência mensal do PET-Saúde Clima UFG.",
};

const CONTACT = "petsaudeufg.smsgoiania@gmail.com";
const REPOSITORY = "https://github.com/vvvvvdal/pet-folha-mensal";

export default function TermsPage() {
  return (
    <main className="privacy-page">
      <article>
        <p className="privacy-back"><Link href="/"><ArrowLeft size={18} aria-hidden="true" />Voltar ao PET Folha</Link></p>
        <h1>Termos e condições</h1>
        <p className="privacy-updated">Atualizados em 15 de dezembro de 2026.</p>

        <p>
          O PET Folha é uma ferramenta gratuita para participantes do PET-Saúde Clima UFG registrarem atividades, anexarem
          comprovantes e prepararem a folha de frequência mensal. Ao usar o app, você concorda com as condições abaixo.
        </p>

        <h2>O que o app faz e o que não faz</h2>
        <ul>
          <li>Calcula as horas pela regra do programa: cada hora iniciada conta como hora cheia.</li>
          <li>Preenche a atividade a partir de uma frase falada ou escrita. O app pode entender errado: confira os campos antes de adicionar.</li>
          <li>Monta a folha no modelo do Ministério da Saúde para você baixar e assinar.</li>
          <li>Prepara o link do Google Forms de cada atividade. O envio acontece no Google, feito por você.</li>
          <li>Não substitui as orientações da coordenação nem o processo de entrega definido pelo seu GAT.</li>
        </ul>

        <h2>Sua responsabilidade</h2>
        <ul>
          <li>Conferir datas, horários, descrições e comprovantes antes de assinar e enviar.</li>
          <li>Assinar a folha e entregá-la no prazo, pelo caminho que o seu GAT definir.</li>
          <li>Registrar somente atividades que você realizou.</li>
        </ul>

        <h2>Seus dados</h2>
        <p>
          Suas atividades e comprovantes ficam no seu aparelho e na pasta PET Folha do seu Google Drive. Os detalhes estão na{" "}
          <Link href="/privacidade">Política de privacidade</Link>.
        </p>

        <h2>Disponibilidade</h2>
        <p>
          O app é mantido por participantes do programa, sem garantia de funcionamento contínuo. Ele pode mudar ou ficar fora
          do ar. As mudanças aparecem em Novidades, no próprio app.
        </p>

        <h2>Código aberto</h2>
        <p>
          O código está publicado sob a licença MIT em{" "}
          <a href={REPOSITORY} target="_blank" rel="noopener noreferrer">github.com/vvvvvdal/pet-folha-mensal</a>.
        </p>

        <h2>Contato</h2>
        <p>
          Dúvidas sobre o programa ou sobre estes termos: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
        <p className="privacy-related">Veja também a <Link href="/privacidade">Política de privacidade</Link>.</p>
      </article>
    </main>
  );
}
