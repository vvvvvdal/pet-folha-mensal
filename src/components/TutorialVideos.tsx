"use client";

import Image from "next/image";
import { ExternalLink, Play, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  TUTORIAL_CHANNEL_URL,
  TUTORIAL_VIDEOS,
  tutorialEmbedUrl,
  tutorialWatchUrl,
  type TutorialVideo,
} from "@/lib/tutorial-videos";

// Same breakpoint as the phone layout (Modal.tsx): phones play the vertical Short, larger screens the horizontal cut.
const PHONE = "(max-width: 899px)";

type Playing = { number: string; short: boolean };

/**
 * The tutorial list. The YouTube player only exists after a tap, in privacy-enhanced mode.
 * `featured` (home page) shows the first video large, next to the others.
 */
export function TutorialVideos({ heading = true, featured = false }: { heading?: boolean; featured?: boolean }) {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const baseId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  // The player opens under the row and can land below the fold of the Help scroll area.
  useEffect(() => {
    if (!playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    frameRef.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [playing]);
  const toggle = (number: string) => {
    if (playing?.number === number) return setPlaying(null);
    setPlaying({ number, short: window.matchMedia(PHONE).matches });
  };

  const player = (video: TutorialVideo, short: boolean) => {
    const id = short ? video.phone : video.computer;
    return (
      <div className="tutorial-player" id={`${baseId}-${video.number}`} data-short={short || undefined}>
        <div ref={frameRef} className="tutorial-frame">
          <iframe
            src={tutorialEmbedUrl(id)}
            title={`Vídeo: ${video.title}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <a href={tutorialWatchUrl(id, short)} target="_blank" rel="noreferrer">
          Abrir no YouTube
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    );
  };

  const text = (video: TutorialVideo, open: boolean, note?: string) => (
    <span className="tutorial-text">
      <strong>
        <span className="tutorial-number">{video.number}</span> · {video.title}
      </strong>
      <small>{open ? "Fechar vídeo" : note ? `${video.duration} · ${note}` : video.duration}</small>
    </span>
  );

  const thumb = (video: TutorialVideo, open: boolean, sizes: string) => (
    <span className="tutorial-thumb">
      <Image src={video.thumbnail} alt="" width={640} height={360} sizes={sizes} />
      <span className="tutorial-thumb-icon">
        {open ? <X size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </span>
    </span>
  );

  const row = (video: TutorialVideo) => {
    const open = playing?.number === video.number;
    return (
      <li key={video.number}>
        <button
          type="button"
          className="tutorial-row"
          aria-expanded={open}
          aria-controls={open ? `${baseId}-${video.number}` : undefined}
          onClick={() => toggle(video.number)}
        >
          {thumb(video, open, "128px")}
          {text(video, open)}
        </button>
        {open && player(video, playing.short)}
      </li>
    );
  };

  const [first, ...rest] = TUTORIAL_VIDEOS;
  const firstOpen = playing?.number === first.number;

  return (
    <div className="tutorial-videos" data-featured={featured || undefined}>
      <header>
        {heading && <h3>Vídeos</h3>}
        <a href={TUTORIAL_CHANNEL_URL} target="_blank" rel="noreferrer">
          Canal no YouTube
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </header>
      {featured ? (
        <div className="tutorial-layout">
          {/* The player goes above the button, so the button keeps focus when it opens and closes. */}
          <div className="tutorial-featured">
            {firstOpen && player(first, playing.short)}
            <button
              type="button"
              className="tutorial-featured-button"
              aria-expanded={firstOpen}
              aria-controls={firstOpen ? `${baseId}-${first.number}` : undefined}
              onClick={() => toggle(first.number)}
            >
              {!firstOpen && thumb(first, false, "(max-width: 899px) 100vw, 560px")}
              {text(first, firstOpen, "comece por aqui")}
            </button>
          </div>
          <ol>{rest.map(row)}</ol>
        </div>
      ) : (
        <ol>{TUTORIAL_VIDEOS.map(row)}</ol>
      )}
    </div>
  );
}
