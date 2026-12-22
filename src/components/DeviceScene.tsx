import Image from "next/image";
import type { CSSProperties } from "react";
import "./device-scene.css";

/* The app at the top of the home page, acting out one real entry: an activity goes in on the phone and the
   month grows there and on the computer. The screens are captures of the app with fictional data; only the
   rings are drawn here, so they can fill. Timing lives in device-scene.css. */

const IMAGES = "/images/landing";

function Shot({ name, width, height, sizes, className }: { name: string; width: number; height: number; sizes: string; className?: string }) {
  return (["claro", "escuro"] as const).map((theme) => (
    <Image key={theme} className={["device-shot", `device-shot-${theme}`, className].filter(Boolean).join(" ")}
      src={`${IMAGES}/${name}-${theme}.webp`} alt="" width={width} height={height} sizes={sizes} loading="lazy" />
  ));
}

/** The filled part of a ring, over the capture. Position and size are percentages of the screen. */
function Arc({ x, y, size, from, to, week }: { x: number; y: number; size: number; from: number; to: number; week?: boolean }) {
  return (
    <svg className="device-arc" viewBox="0 0 40 40" data-week={week || undefined}
      style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, "--from": from } as CSSProperties}>
      <circle cx="20" cy="20" r="17" pathLength="100" strokeDasharray={`${to} 100`} />
    </svg>
  );
}

export function DeviceScene() {
  const phone = { width: 780, height: 1688, sizes: "290px" };
  const sheet = { width: 780, height: 1586, sizes: "290px" };
  const computer = { width: 1760, height: 1100, sizes: "(max-width: 1000px) 88vw, 880px" };
  return (
    <figure className="entry-showcase" aria-label="Tela do PET Folha com dados de exemplo" data-play>
      <div className="entry-computer"><div className="device-screen">
        <Shot name="inicio-computador" {...computer} />
        <Shot name="inicio-computador-antes" {...computer} className="device-before" />
        <Arc x={28.203} y={38.598} size={5.625} from={56} to={66} />
        <Arc x={51.926} y={38.598} size={5.625} from={0} to={37.5} week />
        <span className="device-saved" />
      </div></div>
      <div className="entry-phone"><div className="device-screen">
        <Shot name="inicio-celular" {...phone} />
        <Shot name="inicio-celular-antes" {...phone} className="device-before" />
        <Arc x={9.231} y={26.953} size={26.667} from={56} to={66} />
        <Arc x={8.205} y={45.34} size={10.256} from={0} to={37.5} week />
        <span className="device-dim" />
        <div className="device-sheet">
          <Shot name="atividade-cheia" {...sheet} />
          <Shot name="atividade-vazia" {...sheet} className="device-empty" />
        </div>
        <span className="device-tap" data-cue />
        <span className="device-tap device-tap-save" />
      </div></div>
      <figcaption className="sr-only">Exemplo com dados fictícios: uma atividade de 3 horas entra pelo celular e o mês passa de 18 para 21 de 32 horas, no celular e no computador.</figcaption>
    </figure>
  );
}
