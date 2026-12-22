import { useId } from "react";
import TRACE from "./wordmark.json";

/**
 * Le wordmark FOOLS, inline pour hériter de la couleur du texte.
 *
 * Son dessin est le mot de l'étiquette du pot (2026-12-22, « il faut que ce soit la même [police] que celle du
 * pot ») : Barlow Condensed Black italique, resserré comme sur l'étiquette. Le tracé vient de wordmark.json, écrit
 * par scripts/logo-pot.mjs avec les réglages de scripts/3d/etiquette-vectoriel.mjs ; le même script écrit
 * public/brand/logo.svg (d'où vient le logo des e-mails) et le logo donné aux moteurs. Jusque-là le logo était
 * dessiné en rectangles.
 *
 * Au survol (du logo ou du lien qui le contient), un reflet de lumière le
 * traverse en diagonale, découpé dans la forme des lettres (`.logo-shine`
 * dans globals.css). Rien ne bouge en mouvement réduit.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox={`0 0 ${TRACE.w} ${TRACE.h}`} className={`logo-shine ${className}`} fill="currentColor" role="img" aria-label="FOOLS">
      <defs>
        <clipPath id={`${id}-lettres`}>
          <path d={TRACE.d} />
        </clipPath>
        <linearGradient id={`${id}-reflet`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="logo-corps" d={TRACE.d} />
      <g clipPath={`url(#${id}-lettres)`} aria-hidden>
        <rect className="logo-reflet" x="0" y="-40" width="120" height="200" fill={`url(#${id}-reflet)`} />
      </g>
    </svg>
  );
}
