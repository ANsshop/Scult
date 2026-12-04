"use client";

import { createElement, useEffect, useState } from "react";

/**
 * Une visionneuse 3D toute simple, pour montrer un modèle à l'essai (pages /apercu) : on le fait tourner au doigt
 * ou à la souris, il tourne tout seul tant qu'on n'y touche pas. Même bibliothèque que le pot (model-viewer),
 * chargée seulement ici.
 */
export function ModelPreview({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    import("@google/model-viewer").then(() => setReady(true)).catch(() => { /* pas de 3D sur ce navigateur */ });
  }, []);
  if (!ready) return <div className={`grid place-items-center text-doux ${className}`}>Chargement du modèle…</div>;
  return createElement("model-viewer", {
    src, alt, class: className,
    "camera-controls": "", "auto-rotate": "", "auto-rotate-delay": "0", "rotation-per-second": "24deg", "interaction-prompt": "none",
    "shadow-intensity": "1", "shadow-softness": "0.9", exposure: "1.05", "environment-image": "neutral", "camera-orbit": "20deg 80deg 105%", "min-camera-orbit": "auto 20deg auto", "max-camera-orbit": "auto 100deg auto",
    style: { width: "100%", height: "100%", background: "transparent" },
  });
}
