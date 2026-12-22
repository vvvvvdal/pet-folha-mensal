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
 * `featured` (home page) has one screen and the list beside it: choosing a video plays it on that screen.
 */
export function TutorialVideos({ heading = true, featured = false }: { heading?: boolean; featured?: boolean }) {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const baseId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(TUTORIAL_VIDEOS[0].number);
  // The large play button leaves the page when the player takes its place, so focus goes to the player.
  const focusPlayer = useRef(false);
  // The player opens under the row and can land below the fold of the Help scroll area.
  useEffect(() => {
    if (!playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    frameRef.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    if (focusPlayer.current) frameRef.current?.focus({ preventScroll: true });
    focusPlayer.current = false;
  }, [playing]);
  const toggle = (number: string) => {
    setSelected(number);
    if (playing?.number === number) return setPlaying(null);
    setPlaying({ number, short: window.matchMedia(PHONE).matches });
  };

  const player = (video: TutorialVideo, short: boolean) => {
    const id = short ? video.phone : video.computer;
    return (
      <div className="tutorial-player" id={`${baseId}-${video.number}`} data-short={short || undefined}>
        <div ref={frameRef} className="tutorial-frame" tabIndex={-1}>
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

  const text = (video: TutorialVideo, open: boolean) => (
    <span className="tutorial-text">
      <strong>
        <span className="tutorial-number">{video.number}</span> · {video.title}
      </strong>
      <small>{open ? "Fechar vídeo" : video.duration}</small>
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

  const channel = (
    <a href={TUTORIAL_CHANNEL_URL} target="_blank" rel="noreferrer">
      Canal no YouTube
      <ExternalLink size={14} aria-hidden="true" />
    </a>
  );

  if (featured) {
    const current = TUTORIAL_VIDEOS.find((video) => video.number === selected) ?? TUTORIAL_VIDEOS[0];
    return (
      <div className="tutorial-videos tutorial-stage-layout">
        <div className="tutorial-stage">
          {playing ? player(current, playing.short) : (
            <button
              type="button"
              className="tutorial-stage-button"
              aria-label={`Assistir: ${current.title}`}
              onClick={() => { focusPlayer.current = true; toggle(current.number); }}
            >
              <span className="tutorial-thumb">
                <Image src={current.thumbnail} alt="" width={640} height={360} sizes="(max-width: 899px) 100vw, 640px" />
                <span className="tutorial-thumb-icon"><Play size={28} aria-hidden="true" /></span>
              </span>
            </button>
          )}
          {!playing && channel}
        </div>
        <ol>
          {TUTORIAL_VIDEOS.map((video) => (
            <li key={video.number}>
              <button
                type="button"
                className="tutorial-choice"
                aria-current={video.number === selected || undefined}
                onClick={() => { if (playing?.number !== video.number) toggle(video.number); }}
              >
                <span>{video.title}</span>
                <small>{video.duration}</small>
              </button>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="tutorial-videos">
      <header>
        {heading && <h3>Vídeos</h3>}
        {channel}
      </header>
      <ol>{TUTORIAL_VIDEOS.map(row)}</ol>
    </div>
  );
}
