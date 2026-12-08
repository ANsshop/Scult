"use client";

import { useEffect, useRef, useState } from "react";

/**
 * La vidéo de la section « Les clés de la salle. » (2026-12-08 : « on peut faire une vidéo pour le site, dans la
 * section jeu concours ? »), jouée sur l'écran d'une maquette de téléphone (PhoneMockup, dans GymDraw.tsx). Elle se
 * pose par-dessus l'image de l'écran au repos, au même cadrage, et sa première image est cette image : le film prend
 * sa place sans saut. Fabriquée par scripts/tirage-boucle.mjs.
 *
 * Le film n'est chargé qu'à l'approche de la section, ne tourne que lorsqu'elle est à l'écran, et jamais si le
 * visiteur a demandé moins de mouvement : dans ce cas, comme sans JavaScript, l'image reste seule. Décor pur :
 * muet, sans commandes, caché aux lecteurs d'écran (l'image dessous porte le texte de remplacement).
 */
export function TirageLoop({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); el.play().catch(() => { /* lecture refusée : l'image reste */ }); }
      else el.pause();
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // La source arrive après le premier passage à l'écran : on relance la lecture une fois qu'elle est posée.
  useEffect(() => { if (near) video.current?.play().catch(() => { /* idem */ }); }, [near]);

  return (
    <video
      ref={video}
      src={near ? src : undefined}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing ? "opacity-100" : "opacity-0"}`}
    />
  );
}
