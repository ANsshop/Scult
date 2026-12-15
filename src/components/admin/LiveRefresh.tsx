"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Tient la page à jour sans la recharger : redemande les chiffres au serveur toutes les `every` secondes, tant que
 * l'onglet est à l'écran. Affiche depuis quand ils datent, et un bouton pour les redemander tout de suite.
 */
export function LiveRefresh({ every = 15, at }: { every?: number; at: number }) {
  const router = useRouter();
  const [now, setNow] = useState(at);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    const pull = window.setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, every * 1000);
    return () => { window.clearInterval(tick); window.clearInterval(pull); };
  }, [every, router]);
  const age = Math.max(0, Math.round((now - at) / 1000));
  return (
    <span className="inline-flex items-center gap-2 text-[0.78rem] text-discret">
      <span aria-hidden className="admin-pouls-point h-2 w-2 rounded-full bg-[#0ca30c]" />
      <span aria-live="off">Mis à jour il y a {age} s</span>
      <button type="button" onClick={() => router.refresh()} className="cursor-pointer underline underline-offset-2 hover:text-texte">Actualiser</button>
    </span>
  );
}
