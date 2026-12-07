"use client";

import Image from "next/image";
import { ExternalLink, Play, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  TUTORIAL_CHANNEL_URL,
  TUTORIAL_VIDEOS,
  tutorialEmbedUrl,
  tutorialWatchUrl,
} from "@/lib/tutorial-videos";

// Same breakpoint as the phone layout (Modal.tsx): phones play the vertical Short, larger screens the horizontal cut.
const PHONE = "(max-width: 899px)";

type Playing = { number: string; short: boolean };

/** The tutorial list. The YouTube player only exists after a tap, in privacy-enhanced mode. */
export function TutorialVideos({ heading = true }: { heading?: boolean }) {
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
  return (
    <div className="tutorial-videos">
      <header>
        {heading && <h3>Vídeos</h3>}
        <a href={TUTORIAL_CHANNEL_URL} target="_blank" rel="noreferrer">
          Canal no YouTube
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </header>
      <ol>
        {TUTORIAL_VIDEOS.map((video) => {
          const open = playing?.number === video.number;
          const playerId = `${baseId}-${video.number}`;
          const id = open && playing.short ? video.phone : video.computer;
          return (
            <li key={video.number}>
              <button
                type="button"
                className="tutorial-row"
                aria-expanded={open}
                aria-controls={open ? playerId : undefined}
                onClick={() => toggle(video.number)}
              >
                <span className="tutorial-thumb">
                  <Image src={video.thumbnail} alt="" width={640} height={360} sizes="128px" />
                  <span className="tutorial-thumb-icon">
                    {open ? <X size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                  </span>
                </span>
                <span className="tutorial-text">
                  <strong>
                    <span className="tutorial-number">{video.number}</span> · {video.title}
                  </strong>
                  <small>{open ? "Fechar vídeo" : video.duration}</small>
                </span>
              </button>
              {open && (
                <div className="tutorial-player" id={playerId} data-short={playing.short || undefined}>
                  <div ref={frameRef} className="tutorial-frame">
                    <iframe
                      src={tutorialEmbedUrl(id)}
                      title={`Vídeo: ${video.title}`}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                  <a href={tutorialWatchUrl(id, playing.short)} target="_blank" rel="noreferrer">
                    Abrir no YouTube
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
