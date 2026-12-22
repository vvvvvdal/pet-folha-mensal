"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Download,
  FileText,
  FolderDown,
  HelpCircle,
  Moon,
  MoreHorizontal,
  Settings2,
  Sun,
} from "lucide-react";
import { UserProfile, UserRole, GATInfo } from "@/types";
import { useTheme } from "@/lib/theme";
import { revealOnScroll } from "@/lib/reveal-on-scroll";
import { watchPageScroll } from "@/lib/watch-scroll";
import { Brand } from "./Brand";
import { FAQ, HelpModal } from "./Help";
import { TutorialVideos } from "./TutorialVideos";
import { GoogleAccess, GoogleButton } from "./GoogleAccess";
import type { GoogleLoginError } from "@/lib/google-session";
import { NewsPopover } from "./NewsPopover";
import { Onboarding } from "./Onboarding";
import { PetSymbol } from "./PetSymbol";
import { DeviceScene } from "./DeviceScene";
import { HoursScene, ProgressScene, SheetScene } from "./StepScenes";
import "./entry-redesign.css";
import { SiteFooter } from "./SiteFooter";
import { Frame, FrameHeader, FramePanel, SegmentedControl, SegmentedControlItem } from "./ui/access-controls";

interface LocalAccessProps {
  google?: never;
  loginError?: never;
  onLoginWithJson: (file: File) => void;
  onCreateProfile: (name: string, gatNumber: string, role: UserRole) => void;
  profiles?: UserProfile[];
  onSelectProfile?: (profile: UserProfile) => void;
  gats: Record<string, GATInfo>;
  roles: string[];
  onOpenAdmin: () => void;
}


/** A real app screen with fictional data. CSS shows the one for the current theme; the hidden lazy image is not fetched. */
const TITLE = "Sua folha do mês, pronta para assinar.";

function setUpPage(page: HTMLElement | null) {
  if (!page) return;
  const cleanups = [watchPageScroll(page), revealOnScroll(page)];
  return () => cleanups.forEach((cleanup) => cleanup?.());
}

type LandingPageProps = {
  onOpenFeedback: () => void;
} & (LocalAccessProps | { google: true; loginError?: GoogleLoginError });

export function LandingPage(props: LandingPageProps) {
  const { google, loginError, onOpenFeedback } = props;
  const local = props.google ? undefined : props;
  const { profiles = [], gats = {}, roles = [] } = local ?? {};
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<"local" | "create" | "upload">(
    profiles.length ? "local" : "create",
  );
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (google || profiles.length || typeof window === "undefined") return false;
    try { return localStorage.getItem("pet_folha_onboarding_seen") !== "1"; }
    catch { return true; }
  });
  const [name, setName] = useState("");
  const [gat, setGat] = useState(Object.keys(gats)[0] || "");
  const [role, setRole] = useState(roles[0] || "");
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileId, setProfileId] = useState(profiles[0]?.id || "");
  const fileRef = useRef<HTMLInputElement>(null);
  const optionsTrigger = useRef<HTMLButtonElement>(null);
  const optionsPanel = useRef<HTMLDivElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  function positionOptions() {
    const rect = optionsTrigger.current?.getBoundingClientRect();
    if (!rect || !optionsPanel.current) return;
    optionsPanel.current.style.setProperty("--options-top", `${rect.bottom + 8}px`);
    optionsPanel.current.style.setProperty("--options-right", `${Math.max(12, window.innerWidth - rect.right)}px`);
  }
  useEffect(() => {
    if (!optionsOpen) return;
    window.addEventListener("scroll", positionOptions, true);
    window.addEventListener("resize", positionOptions);
    return () => {
      window.removeEventListener("scroll", positionOptions, true);
      window.removeEventListener("resize", positionOptions);
    };
  }, [optionsOpen]);
  function optionsAction(action: () => void) {
    optionsPanel.current?.hidePopover();
    action();
  }

  function finishOnboarding() {
    try { localStorage.setItem("pet_folha_onboarding_seen", "1"); } catch { /* Access remains available without storage. */ }
    setShowOnboarding(false);
  }

  function createProfile(event: FormEvent) {
    event.preventDefault();
    if (name.trim() && gat && role) local?.onCreateProfile(name.trim(), gat, role);
  }

  return (
    <div ref={setUpPage} className="entry-page screen-only">
      <a href="#acesso" className="skip-link">
        Pular para o acesso
      </a>
      <header className="entry-header">
        <div className="entry-header-inner">
          <Brand />
          <nav aria-label="Seções e preferências">
            <a className="entry-nav-link" href="#como-funciona">Como funciona</a>
            <a className="entry-nav-link" href="#videos">Vídeos</a>
            <a className="entry-nav-link" href="#perguntas">Dúvidas</a>
            <a className="entry-header-access" href="#acesso">{google ? "Entrar" : "Continuar minha folha"}</a>
            <NewsPopover id="entry-news" variant="entry" />
            <button ref={optionsTrigger} type="button" className="icon-button entry-options-trigger"
              aria-label="Mais opções" aria-controls="entry-options" aria-expanded={optionsOpen}
              popoverTarget="entry-options" onClick={positionOptions}>
              <MoreHorizontal size={22} aria-hidden="true" />
            </button>
            <div ref={optionsPanel} id="entry-options" popover="auto" className="entry-options-panel"
              aria-label="Mais opções" role="region"
              onBeforeToggle={(event) => { if (event.newState === "open") positionOptions(); }}
              onToggle={(event) => setOptionsOpen(event.newState === "open")}>
              <button type="button" onClick={() => optionsAction(() => setHelpOpen(true))}><HelpCircle size={20} aria-hidden="true" />Ajuda</button>
              <button type="button" aria-pressed={theme === "dark"} onClick={() => optionsAction(toggleTheme)}>{theme === "dark" ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}Tema</button>
              {local && <button type="button" onClick={() => optionsAction(local.onOpenAdmin)}><Settings2 size={20} aria-hidden="true" />Configurações</button>}
            </div>
          </nav>
        </div>
      </header>
      <main className="start-main">
        <section className="entry-hero" aria-labelledby="entry-title">
          <div className="entry-hero-copy">
            <h1 id="entry-title">{TITLE.split(" ").map((word, index) => <Fragment key={index}>{index > 0 && " "}<span className="entry-word"><span style={{ animationDelay: `${index * 55}ms` }}>{word}</span></span></Fragment>)}</h1>
            <p className="entry-lead">Anote cada atividade quando ela acontece. O PET Folha soma as horas pela regra do programa e monta a folha oficial em PDF.</p>
            {google ? <GoogleAccess error={loginError} /> : (
              <>
                <div className="entry-hero-actions">
                  <a className="entry-white-button" href="#acesso" onClick={() => setTab("create")}>Começar agora</a>
                  <a className="entry-clear-button" href="#acesso" onClick={() => setTab(profiles.length ? "local" : "create")}>Continuar minha folha</a>
                </div>
                <p className="entry-privacy">Sem cadastro e sem senha. Os registros ficam neste aparelho.</p>
              </>
            )}
          </div>
          <DeviceScene />
        </section>
        {local && <div className="start-layout">
          <section id="acesso" aria-labelledby="access-title">
            <Frame>
              <FrameHeader><h2 id="access-title">Abrir minha folha</h2></FrameHeader>
              <FramePanel>
                {showOnboarding ? <Onboarding onComplete={finishOnboarding} onRestore={() => { setTab("upload"); finishOnboarding(); }} /> : <>
                <SegmentedControl aria-label="Como deseja começar">
                  {profiles.length > 0 && (
                    <SegmentedControlItem selected={tab === "local"} onClick={() => setTab("local")}>Continuar</SegmentedControlItem>
                  )}
                  <SegmentedControlItem selected={tab === "create"} onClick={() => setTab("create")}>Primeiro acesso</SegmentedControlItem>
                  <SegmentedControlItem selected={tab === "upload"} onClick={() => setTab("upload")} aria-label="Restaurar cópia">Restaurar</SegmentedControlItem>
                </SegmentedControl>
                {tab === "local" ? (
                  <form className="start-form" onSubmit={(event) => {
                    event.preventDefault();
                    const profile = profiles.find((item) => item.id === profileId);
                    if (profile) local.onSelectProfile?.(profile);
                  }}>
                    <p className="access-hint">Abra seu perfil e escolha o mês. Você pode começar um novo mês sem o arquivo anterior.</p>
                    <div className="field">
                      <label htmlFor="entry-profile">Perfil neste navegador</label>
                      <select id="entry-profile" value={profileId} onChange={(event) => setProfileId(event.target.value)} required>
                        {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name} · {profile.role} · GAT {profile.gatNumber}</option>)}
                      </select>
                    </div>
                    <button className="primary-button w-full" type="submit">Continuar com este perfil <ArrowRight size={18} /></button>
                  </form>
                ) : tab === "create" ? (
                  <form onSubmit={createProfile} className="start-form">
                    <p className="access-hint">
                      Informe sua identificação uma vez. Nos próximos meses,
                      continue com o mesmo perfil.
                    </p>
                    <div className="field">
                      <label htmlFor="entry-name">Nome completo</label>
                      <input
                        id="entry-name"
                        name="name"
                        autoComplete="name"
                        placeholder="Seu nome completo"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        maxLength={150}
                      />
                    </div>
                    <div className="start-field-row">
                      <div className="field">
                        <label htmlFor="entry-role">Função no PET</label>
                        <select
                          id="entry-role"
                          value={role}
                          onChange={(event) => setRole(event.target.value)}
                          required
                        >
                          {roles.map((item) => (
                            <option key={item}>{item}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="entry-gat">Grupo tutorial</label>
                        <select
                          id="entry-gat"
                          value={gat}
                          onChange={(event) => setGat(event.target.value)}
                          required
                        >
                          {Object.values(gats).map((item) => (
                            <option key={item.number} value={item.number}>
                              GAT {item.number} · {item.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      className="primary-button w-full"
                      disabled={!gat || !role}
                      type="submit"
                    >
                      Abrir minha folha <ArrowRight size={18} />
                    </button>
                  </form>
                ) : (
                  <div className="restore-entry">
                    <Download size={28} aria-hidden="true" />
                    <h3>Continue em outro aparelho</h3>
                    <p>
                      Abra a cópia de segurança (.json) salva anteriormente. O PDF é
                      a folha para assinatura e não restaura os registros.
                    </p>
                    <button
                      className="primary-button w-full"
                      type="button"
                      onClick={() => fileRef.current?.click()}
                    >
                      Selecionar cópia <ArrowRight size={18} />
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      aria-label="Cópia de segurança da folha"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) local.onLoginWithJson(file);
                        event.target.value = "";
                      }}
                    />
                    <p className="access-hint">
                      Sem a cópia? Procure seu perfil neste navegador. Em outro aparelho,
                      você pode começar um novo mês. Para recuperar registros antigos,
                      use a cópia ou o navegador original.
                    </p>
                  </div>
                )}
                <p className="local-note">
                  Os registros ficam neste navegador. Quem usa este navegador pode abrir os perfis salvos. Não há sincronização entre aparelhos.
                </p>
                </>}
              </FramePanel>
            </Frame>
          </section>
        </div>}
        <section id="como-funciona" className="entry-section" aria-labelledby="how-title">
          <h2 id="how-title">Três passos por mês.</h2>
          <ol className="entry-steps">
            <li data-reveal>
              <h3>Registre as atividades</h3>
              <p>Data, chegada, saída e o que foi feito. As horas aparecem antes de você salvar.</p>
              <HoursScene />
            </li>
            <li data-reveal>
              <h3>Acompanhe as 8 h da semana</h3>
              <p>Veja quanto falta em cada semana e no mês, com a referência de cerca de 32 horas.</p>
              <ProgressScene />
            </li>
            <li data-reveal>
              <h3>Gere a folha e assine</h3>
              <p>O PDF sai no modelo oficial. Entregue assinado até o 1º dia útil do mês seguinte ou até o dia que o seu GAT definir.</p>
              <SheetScene />
            </li>
          </ol>
        </section>
        <section id="videos" className="entry-section" aria-labelledby="videos-title">
          <h2 id="videos-title">Aprenda em menos de 1 minuto.</h2>
          <div className="entry-card entry-videos" data-reveal><TutorialVideos featured /></div>
        </section>
        <section id="arquivos" className="entry-section" aria-labelledby="files-title">
          <h2 id="files-title">Dois arquivos, cada um com sua função.</h2>
          <div className="entry-files">
            <article className="entry-card">
              <span className="entry-file-icon"><FileText size={28} aria-hidden="true" /></span>
              <div>
                <h3>Folha para assinar (.pdf)</h3>
                <p>É o documento que você assina e envia. Ele não traz os registros de volta para edição.</p>
              </div>
            </article>
            <article className="entry-card">
              <span className="entry-file-icon"><FolderDown size={28} aria-hidden="true" /></span>
              <div>
                <h3>{google ? "Cópia manual (.json)" : "Cópia para continuar (.json)"}</h3>
                <p>Guarda sua identificação, atividades, comprovantes e relatórios. {google ? "Baixe pela Conta quando precisar." : "Use Restaurar cópia para abrir em outro aparelho."}</p>
              </div>
            </article>
          </div>
        </section>
        <section id="perguntas" className="entry-section" aria-labelledby="faq-title">
          <h2 id="faq-title">Dúvidas frequentes</h2>
          <div className="entry-card entry-faq"><FAQ google={google} /></div>
        </section>
        <section className="entry-end" aria-labelledby="end-title" data-play>
          <span className="entry-end-symbol"><PetSymbol ids="end-sym" /></span>
          <h2 id="end-title">Comece pela atividade de hoje.</h2>
          {google ? <GoogleButton /> : <a className="entry-white-button" href="#acesso">Abrir minha folha</a>}
        </section>
      </main>
      <SiteFooter
        onHelp={() => setHelpOpen(true)}
        onFeedback={onOpenFeedback}
        onNews={() => {
          const trigger = document.querySelector<HTMLButtonElement>('[aria-controls="entry-news"]');
          trigger?.scrollIntoView({ block: "center" });
          trigger?.focus({ preventScroll: true });
          trigger?.click();
        }}
      />
      <HelpModal google={google} isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
