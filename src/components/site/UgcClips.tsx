"use client";

import { useEffect, useRef, useState } from "react";
import type { UgcClip } from "@/lib/content/ugc";

/**
 * Les vidéos verticales, côte à côte : un rail qu'on fait glisser au doigt sur téléphone, quatre colonnes
 * sur ordinateur. Chaque vidéo est muette, en boucle, et ne se charge qu'en arrivant à l'écran : tant qu'elle
 * est hors champ, seule son image d'attente pèse. Elle se met en pause en sortant de l'écran, et d'un toucher.
 * Mouvement réduit demandé par le visiteur : rien ne démarre seul, on lance d'un toucher.
 */
export function UgcClips({ clips, aiTag }: { clips: UgcClip[]; aiTag: string }) {
  return (
    <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 no-scrollbar md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
      {clips.map((clip) => (
        <li key={clip.id} className="w-[64vw] max-w-[17.5rem] shrink-0 snap-center md:w-auto md:max-w-none">
          <Clip clip={clip} aiTag={aiTag} />
        </li>
      ))}
    </ul>
  );
}

function Clip({ clip, aiTag }: { clip: UgcClip; aiTag: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  /** Le visiteur a mis en pause lui-même : on ne relance pas dans son dos au prochain passage à l'écran. */
  const held = useRef(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    held.current = calm;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !held.current) video.play().catch(() => {});
        else if (!entry.isIntersecting) video.pause();
      },
      { threshold: 0.6 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      held.current = false;
      video.play().catch(() => {});
    } else {
      held.current = true;
      video.pause();
    }
  }

  return (
    <figure className="relative aspect-[9/16] overflow-hidden rounded-card bg-noir">
      <video
        ref={ref}
        className="h-full w-full object-cover"
        src={`/ugc/${clip.id}.mp4`}
        poster={`/ugc/${clip.id}.webp`}
        muted
        loop
        playsInline
        preload="none"
        aria-label={clip.alt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Mettre en pause : ${clip.label}` : `Lire la vidéo : ${clip.label}`}
        className="group absolute inset-0 flex items-center justify-center"
      >
        <span
          aria-hidden
          className={`flex h-14 w-14 items-center justify-center rounded-full bg-noir/70 text-white transition-opacity duration-300 ${playing ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "opacity-100"}`}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
            {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}
          </svg>
        </span>
      </button>
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-noir/80 to-transparent p-3 pt-10 text-white">
        <span className="text-[0.95rem] font-semibold leading-tight">{clip.label}</span>
        {clip.ai && <span className="shrink-0 rounded-full bg-noir/75 px-2 py-1 text-[0.6875rem] font-medium leading-none">{aiTag}</span>}
      </figcaption>
    </figure>
  );
}
