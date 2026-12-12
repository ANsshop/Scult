"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

/**
 * Un compte à rebours jusqu'à une vraie échéance (`until`, ISO) : jours, heures, minutes, secondes.
 * Sans échéance (`until` nul), il reste figé sur `idleDays` jours : c'est l'état d'avant le départ, pas un chrono qui
 * tourne à vide. Arrivé à zéro, il s'arrête à zéro — il ne repart jamais.
 * Le serveur écrit une première valeur, le navigateur prend le relais chaque seconde (d'où suppressHydrationWarning).
 */
const split = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
};
const LABELS = ["jours", "heures", "min", "sec"];

export function Countdown({ until, idleDays, className = "" }: { until: string | null; idleDays: number; className?: string }) {
  const { t } = useI18n();
  const target = until ? new Date(until).getTime() : null;
  const [parts, setParts] = useState(() => (target ? split(target - Date.now()) : [idleDays, 0, 0, 0]));
  useEffect(() => {
    if (!target) return;
    const tick = () => setParts(split(target - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [target]);
  return (
    <div role="timer" aria-label={`${parts[0]} ${t("jours")}, ${parts[1]} ${t("heures")}, ${parts[2]} ${t("minutes")}`} className={`grid grid-cols-4 gap-1.5 ${className}`}>
      {parts.map((n, i) => (
        <span key={LABELS[i]} aria-hidden className="rounded-lg bg-white/[0.08] px-1 py-2">
          <span suppressHydrationWarning className="display block text-[1.55rem] !leading-none tabular-nums">{String(n).padStart(2, "0")}</span>
          <span className="label mt-1.5 block !text-[0.55rem] text-rose">{t(LABELS[i])}</span>
        </span>
      ))}
    </div>
  );
}
