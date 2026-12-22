import Image from "next/image";
import "./step-scenes.css";

/* The three steps of the home page, acted out once each when they show up (step-scenes.css).
   Every number follows the real rule and the same fictional month as the screens at the top. */

/** 14:00 to 15:30 is an hour and a half; the hour that started counts whole. */
export function HoursScene() {
  return (
    <div className="scene scene-hours" role="img" aria-label="Exemplo: das 14:00 às 15:30 entram 2 horas na folha, porque a hora iniciada conta inteira.">
      <div className="scene-fields">
        <span><small>Entrada</small><b><i>14:00</i></b></span>
        <span><small>Saída</small><b><i>15:30</i></b></span>
      </div>
      <div className="scene-clock">
        <div className="scene-track"><i /><i /></div>
        <div className="scene-ticks"><small>14 h</small><small>15 h</small><small>16 h</small></div>
      </div>
      <p className="scene-total"><strong>2 h</strong><span>A hora iniciada conta inteira.</span></p>
    </div>
  );
}

function SceneRing({ value, children }: { value: number; children?: string }) {
  return (
    <span className="scene-ring">
      <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" /><circle cx="20" cy="20" r="17" pathLength="100" strokeDasharray={`${value} 100`} /></svg>
      {children && <b>{children}</b>}
    </span>
  );
}

export function ProgressScene() {
  return (
    <div className="scene scene-progress" role="img" aria-label="Exemplo: 21 de 32 horas no mês e 3 de 8 horas na semana.">
      <div className="scene-month">
        <SceneRing value={66}>66%</SceneRing>
        <p><small>Horas no mês</small><span><strong>21</strong> de 32 h</span><small>Faltam 11 h</small></p>
      </div>
      <div className="scene-week">
        <SceneRing value={37.5} />
        <p><small>Semana 23 a 29</small><span><strong>3</strong> de 8 h</span></p>
        <p><small>Entrega</small><span><strong>ter, 01/12</strong></span></p>
      </div>
    </div>
  );
}

export function SheetScene() {
  return (
    <div className="scene scene-sheet" role="img" aria-label="Exemplo da folha oficial, assinada pelo participante.">
      <div className="scene-paper">
        <Image src="/images/landing/passo-folha.webp" alt="" width={1820} height={1100} sizes="(max-width: 899px) 100vw, 760px" loading="lazy" />
        <svg className="scene-signature" viewBox="0 0 150 48">
          <path pathLength="100" d="M6 38 C14 30 24 8 29 7 C33 7 28 28 31 36 C33 40 38 32 41 28 M17 27 C24 24 32 24 37 25 M41 28 C42 37 45 24 48 26 C51 28 48 37 52 35 C57 32 57 26 61 26 C65 27 57 35 62 36 C67 36 66 26 69 27 C70 31 68 36 72 35" />
          <path pathLength="100" d="M106 10 C98 4 86 9 90 17 C94 24 106 24 101 34 C97 41 84 38 82 32 M104 32 C109 24 114 27 111 33 C108 38 104 34 109 29 C114 27 116 36 119 28 C119 38 124 35 126 28 C126 38 130 34 133 29 C136 26 139 30 134 36 C130 46 122 44 128 38 C134 33 141 33 146 28 M157 27 C151 24 146 33 150 35 C154 36 157 30 158 27 C157 33 159 36 165 31" />
        </svg>
      </div>
    </div>
  );
}
