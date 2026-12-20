"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { Button } from "@/components/ui/Button";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./affiche.module.css";

export const META = {
  nom: "L'affiche",
  idee: "Le ticket est une affiche du site : fond noir, grain, filets fins et étiquettes mono aux quatre coins, titre géant blanc puis rose, le vrai pot posé dedans, et un bloc rose plein au wordmark FOOLS qu'on gratte ; au gain, il part en glitch comme l'intro et le lot claque en énorme.",
};

const ROSE = "#ff2e93";
const NOIR = "#070707";
const POT = "/bouffon/pre-workout-fools-detoure-400.webp";

/** Les rectangles du wordmark FOOLS (même dessin que Wordmark.tsx et public/brand/logo.svg), grille de 560 × 120. */
const BLOCS: [number, number, number, number][] = [
  [0, 0, 96, 24], [0, 0, 24, 120], [0, 48, 72, 24],
  [116, 0, 96, 24], [116, 0, 24, 120], [188, 0, 24, 120], [116, 96, 96, 24],
  [232, 0, 96, 24], [232, 0, 24, 120], [304, 0, 24, 120], [232, 96, 96, 24],
  [348, 0, 24, 120], [348, 96, 96, 24],
  [464, 0, 96, 24], [464, 0, 24, 72], [464, 48, 96, 24], [536, 48, 24, 72], [464, 96, 96, 24],
];

/* Les tranches du glitch : hauteurs inégales (fractions du bloc), passe où chacune s'éteint (1 à 5), sauts en X (%). */
const TRANCHES: { h: number; fin: number; x: [number, number, number, number, number] }[] = [
  { h: 0.09, fin: 3, x: [-14, 9, -5, 3, -1] },
  { h: 0.15, fin: 2, x: [11, -16, 6, -3, 1] },
  { h: 0.07, fin: 5, x: [-22, 12, -8, 5, -2] },
  { h: 0.13, fin: 1, x: [8, -6, 4, -2, 0] },
  { h: 0.11, fin: 4, x: [-9, 18, -7, 4, -2] },
  { h: 0.06, fin: 3, x: [26, -10, 7, -4, 2] },
  { h: 0.16, fin: 2, x: [-6, 13, -9, 3, -1] },
  { h: 0.1, fin: 4, x: [15, -8, 11, -5, 2] },
  { h: 0.13, fin: 5, x: [-11, 7, -14, 6, -3] },
];

/* Les barres roses : position dans le bloc (%), épaisseur (px), départ (ms). Elles débordent sur toute la fenêtre. */
const BARRES: { top: string; h: number; d: number }[] = [
  { top: "9%", h: 9, d: 30 },
  { top: "46%", h: 22, d: 150 },
  { top: "81%", h: 6, d: 290 },
];

type Phase = "ouvert" | "glitch" | "gagne";
const reduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Le contexte 2D du film, toujours avec la même option (la première demande la fixe). */
const ctx2d = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true });

export function Proposition() {
  const [partie, setPartie] = useState(0);
  return (
    <div className="relative isolate overflow-hidden">
      {/* Le site derrière le voile du vrai ticket (noir à 85 %) */}
      {/* eslint-disable-next-line @next/next/no-img-element -- décor fixe de la page de travail */}
      <img src="/bouffon/hero-dark-mobile-780.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/85" />
      <div className="flex flex-col items-center lg:flex-row lg:items-start lg:justify-center lg:gap-14 lg:py-14">
        <div className="flex flex-col items-center">
          {/* La cellule a la hauteur d'un écran de téléphone : on y voit la fenêtre comme sur le site */}
          <div data-cellule="demo" className="grid min-h-[100dvh] place-items-center px-3 py-1.5 lg:min-h-0 lg:py-0">
            <Fenetre key={partie} live />
          </div>
          <div className="flex items-center gap-4 pb-10 pt-4">
            <p className="label !text-[0.62rem] text-white/50">Démo · gratte au doigt</p>
            <button type="button" onClick={() => setPartie((n) => n + 1)} className="label rounded-full border border-white/40 px-4 py-2 !text-[0.66rem] font-bold text-white hover:border-[#ff2e93] hover:text-[#ff2e93]">
              Rejouer
            </button>
          </div>
        </div>
        <div className="flex flex-col items-center">
          <div data-cellule="gagne" className="grid min-h-[100dvh] place-items-center px-3 py-1.5 lg:min-h-0 lg:py-0">
            <Fenetre live={false} />
          </div>
          <p className="label pb-10 pt-4 !text-[0.62rem] text-white/50">Gagné · formulaire</p>
        </div>
      </div>
    </div>
  );
}

/** La fenêtre du ticket. `live` : on gratte et le gain s'anime ; sinon, l'état gagné, immobile. */
function Fenetre({ live }: { live: boolean }) {
  const [phase, setPhase] = useState<Phase>(live ? "ouvert" : "gagne");
  const prize: Prize = "p20";
  const id = useId();

  const declenche = useCallback(() => {
    setPhase((p) => (p === "ouvert" ? (reduit() ? "gagne" : "glitch") : p));
    try { navigator.vibrate?.([30, 50, 90]); } catch { /* pas de vibreur */ }
  }, []);

  // Le glitch dure 560 ms, puis la fenêtre passe à l'état gagné (titre, formulaire)
  useEffect(() => {
    if (phase !== "glitch") return;
    const t = window.setTimeout(() => setPhase("gagne"), 560);
    return () => window.clearTimeout(t);
  }, [phase]);

  const gagne = phase === "gagne";
  const ouvert = phase === "ouvert";
  const anime = live && !ouvert;
  const titre = gagne ? TICKET.titleWon : TICKET.title;

  return (
    <div
      role="dialog"
      aria-labelledby={`${id}-titre`}
      data-fenetre={live ? "demo" : "gagne"}
      className="@container relative w-[min(27rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.5rem] bg-[#070707] px-4 pb-3 pt-1 text-[#f2f0ea] ring-1 ring-white/20"
    >
      <span aria-hidden className={s.grain} />

      {/* Coin haut : l'étiquette, le wordmark, la croix */}
      <div className="relative z-20 flex h-9 items-center justify-between border-b border-white/15">
        <p className="label !text-[0.6rem] font-bold">{TICKET.eyebrow}</p>
        <Wordmark className="absolute left-1/2 h-[0.55rem] w-auto -translate-x-1/2 text-white/55" />
        <button type="button" aria-label={TICKET.close} className="-mr-2 grid h-9 w-9 place-items-center text-white">
          <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M4 4l16 16M20 4L4 20" />
          </svg>
        </button>
      </div>

      {/* L'affiche : le titre en deux couleurs, le pot posé sur le filet (sous l'en-tête, la croix reste libre),
          un filet vertical entre les deux. Au gain, une barre rose traverse le titre. */}
      <div className="relative h-[11.5rem]">
        <span aria-hidden className="absolute bottom-0 right-[6.95rem] top-0 w-px bg-white/15" />
        {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
        <img src={POT} alt="" width={400} height={690} className="pointer-events-none absolute -bottom-px right-0 z-10 h-[11.1rem] w-auto" />
        {phase === "glitch" && (
          <div aria-hidden className="pointer-events-none absolute -inset-x-4 inset-y-0 z-20 overflow-hidden">
            <span className={s.barre} style={{ top: "31%", height: 7, animationDelay: "90ms" }} />
          </div>
        )}
        {/* « Gratte. » aussi grand que possible sans toucher le filet du pot (375 px compris) */}
        <h2 id={`${id}-titre`} className={`affiche relative z-10 pt-3 ${phase === "glitch" ? s.saute : ""}`}>
          <span key={`a-${gagne}`} className={`block text-white ${gagne ? "max-w-[12rem] text-[3.85rem]" : "text-[length:min(4.6rem,calc((100cqw-7.5rem)/2.95))]"} ${anime && gagne ? s.entre : ""}`}>{titre[0]}</span>
          <span key={`b-${gagne}`} className={`mt-1 block max-w-[11rem] text-[1.85rem] !leading-[0.92] text-[#ff2e93] ${anime && gagne ? s.entreRose : ""}`}>{titre[1]}</span>
        </h2>
        {/* Gagné, le titre prend deux lignes : l'étiquette s'efface, la rangée des lots dit déjà lequel est sorti */}
        {!gagne && <p className="label absolute bottom-1.5 left-0 z-10 !text-[0.56rem] text-white/50">{TICKET.toWin}</p>}
      </div>

      <Lots mine={gagne ? prize : null} />

      {/* Le bloc à gratter : le lot imprimé en noir et rose sur un bloc blanc (on le voit tout de suite sous le film),
          le film rose par-dessus. Les barres débordent sur la fenêtre. */}
      <div className="relative mt-3">
        <div className="@container relative aspect-[2.45/1] overflow-hidden rounded-[1rem] bg-[#f2f0ea]">
          <Lot prize={prize} anime={anime} />
          {live && <Film phase={phase} onSeuil={declenche} />}
        </div>
        {phase === "glitch" && (
          <div aria-hidden className="pointer-events-none absolute -inset-x-4 inset-y-0 z-20 overflow-hidden">
            {BARRES.map((b, i) => <span key={i} className={s.barre} style={{ top: b.top, height: b.h, animationDelay: `${b.d}ms` }} />)}
          </div>
        )}
      </div>

      {ouvert ? (
        <Button type="button" onClick={declenche} className="mt-3 w-full">{TICKET.skip}</Button>
      ) : gagne ? (
        <form onSubmit={(e) => e.preventDefault()} className={`mt-2.5 ${anime ? s.apparait : ""}`}>
          <label htmlFor={`${id}-email`} className="block text-[0.85rem] font-semibold">{TICKET.emailLabel}</label>
          <input id={`${id}-email`} type="email" autoComplete="email" inputMode="email" placeholder="toi@exemple.fr" className="mt-1.5 h-11 w-full rounded-[0.75rem] border border-white/30 bg-transparent px-3.5 text-[1rem] text-white placeholder:text-white/35 focus:border-[#ff2e93] focus:outline-none" />
          <Button type="submit" className="mt-2 w-full">{TICKET.submit}</Button>
        </form>
      ) : (
        // Pendant le glitch : la place du bouton, vide, pour que rien ne saute
        <div className="mt-3 h-12" />
      )}

      {/* Coin bas : la mention et le règlement */}
      <div className="mt-3 flex items-end justify-between gap-4 border-t border-white/15 pt-2">
        <p className="max-w-[16.5rem] text-[0.68rem] leading-snug text-white/55">{TICKET.consent}</p>
        <Link href={TICKET.path} className="label shrink-0 !text-[0.6rem] font-bold text-white underline decoration-[#ff2e93] decoration-2 underline-offset-4">{TICKET.rules}</Link>
      </div>
    </div>
  );
}

/** Les trois lots, en colonnes séparées par des filets, dans l'italique du titre. Gagné : le lot gagné passe en rose, les autres pâlissent. */
function Lots({ mine }: { mine: Prize | null }) {
  const pale = (k: Prize) => (mine && mine !== k ? "opacity-35" : "");
  const rose = (k: Prize) => (mine === k ? "text-[#ff2e93]" : "");
  return (
    <ul className="grid grid-cols-[1fr_1fr_1.45fr] border-b border-white/15">
      {(["p5", "p20"] as const).map((k, i) => (
        <li key={k} className={`border-r border-white/15 py-2 pr-2 ${i ? "pl-2.5" : ""} ${pale(k)}`}>
          <span className={`affiche block whitespace-nowrap text-[1.85rem] !leading-[0.82] ${rose(k)}`}>{PRIZES[k].big.replace(" ", "\u00a0")}</span>
          <span className="label mt-1 block whitespace-nowrap !text-[0.52rem] !tracking-[0.05em] text-white/55">{PRIZES[k].small}</span>
        </li>
      ))}
      <li className={`py-2 pl-2.5 ${pale("pot")}`}>
        <span className="label block !text-[0.5rem] font-bold text-[#ff2e93]">{TICKET.jackpot}</span>
        <span className={`affiche mt-1 block whitespace-nowrap text-[1.42rem] !leading-[0.82] ${rose("pot")}`}>{PRIZES.pot.big}</span>
        <span className="label mt-1 block whitespace-nowrap !text-[0.52rem] !tracking-[0.05em] text-white/55">{PRIZES.pot.small}</span>
      </li>
    </ul>
  );
}

/**
 * Le lot imprimé sous le film, sur le bloc blanc : en haut, « Tu as gagné » et ce que vaut le lot ; dessous, le lot
 * en énorme, dans l'italique du hero, noir puis rose, avec son double rose qui saute au gain.
 */
function Lot({ prize, anime }: { prize: Prize; anime: boolean }) {
  const p = PRIZES[prize];
  const [chiffre, signe] = prize === "pot" ? [p.big, ""] : p.big.split(" ");
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-x-3 top-2.5 flex items-center justify-between">
        <span className="label rounded-[0.3rem] bg-[#ff2e93] px-1.5 py-0.5 !text-[0.56rem] font-bold text-[#070707]">{TICKET.won}</span>
        <span className="label !text-[0.56rem] font-bold text-[#070707]">{p.small}</span>
      </div>
      {prize === "pot" ? (
        <div className={`absolute inset-x-3 bottom-2 top-9 flex items-center gap-3 ${anime ? s.coup : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
          <img src={POT} alt="" className="h-full w-auto" />
          <strong className="affiche block text-[2.6rem] !leading-[0.84] text-[#070707]">{p.big}</strong>
        </div>
      ) : (
        <div className={`absolute inset-x-0 bottom-1.5 top-8 flex items-center justify-center ${anime ? s.coup : ""}`}>
          <strong className="affiche relative block whitespace-nowrap pr-[0.06em] text-[35cqw] !leading-[0.74]">
            <span aria-hidden className={`${s.double} absolute inset-0 text-[#ff2e93]`}>{chiffre}{signe ? `\u202f${signe}` : ""}</span>
            <span className="relative text-[#070707]">{chiffre}<span className="text-[#ff2e93]">{signe ? `\u202f${signe}` : ""}</span></span>
          </strong>
        </div>
      )}
    </div>
  );
}

/** Écrit une étiquette mono espacée (0,14 em), lettre par lettre : `letterSpacing` du canvas manque sur des Safari récents. */
function etiquette(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, taille: number, aDroite = false) {
  const pas = taille * 0.14;
  const largeur = [...texte].reduce((n, c) => n + ctx.measureText(c).width + pas, -pas);
  let cx = aDroite ? x - largeur : x;
  for (const c of texte) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + pas; }
}

/** Peint le film : aplat rose, grain, filets et étiquettes noirs aux coins, le wordmark FOOLS géant en noir. */
function peindre(canvas: HTMLCanvasElement) {
  const { width, height } = canvas.getBoundingClientRect();
  if (width < 2 || height < 2) return false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = ctx2d(canvas);
  if (!ctx) return false;
  const w = canvas.width, h = canvas.height;
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = ROSE;
  ctx.fillRect(0, 0, w, h);
  // Le grain imprimé : des points noirs et blancs, très légers
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? "rgb(7 7 7 / 0.16)" : "rgb(255 255 255 / 0.14)";
    ctx.fillRect(Math.random() * w, Math.random() * h, dpr, dpr);
  }
  const marge = 12 * dpr, taille = 10 * dpr, haut = 10 * dpr + taille, bas = h - 10 * dpr - taille * 0.2;
  ctx.fillStyle = NOIR;
  ctx.font = `700 ${taille}px ${getComputedStyle(canvas).fontFamily}`;
  ctx.textBaseline = "alphabetic";
  etiquette(ctx, TICKET.scratch.toUpperCase(), marge, haut, taille);
  etiquette(ctx, "N° 001", w - marge, haut, taille, true);
  etiquette(ctx, "FOOLSLABS.COM", marge, bas, taille);
  etiquette(ctx, TICKET.scratch.toUpperCase(), w - marge, bas, taille, true);
  // Les filets fins sous et au-dessus des étiquettes
  const f1 = haut + 6 * dpr, f2 = bas - taille - 6 * dpr;
  ctx.fillRect(marge, f1, w - 2 * marge, Math.max(1, dpr));
  ctx.fillRect(marge, f2, w - 2 * marge, Math.max(1, dpr));
  // Le wordmark, aussi grand que l'espace entre les filets le permet
  const dispoH = f2 - f1 - 16 * dpr, dispoW = w - 2 * marge;
  const k = Math.min(dispoW / 560, dispoH / 120);
  const ox = (w - 560 * k) / 2, oy = f1 + (f2 - f1 - 120 * k) / 2;
  for (const [x, y, bw, bh] of BLOCS) ctx.fillRect(ox + x * k, oy + y * k, bw * k, bh * k);
  return true;
}

/**
 * Le film rose à gratter (canvas). Passé 48 % gratté, il appelle `onSeuil`. Au glitch, il est recopié en tranches
 * (de petits canvas) qui sautent en X par pas francs et s'éteignent une à une.
 */
function Film({ phase, onSeuil }: { phase: Phase; onSeuil: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tranches = useRef<(HTMLCanvasElement | null)[]>([]);

  // La peinture : dès que le canvas a une taille, et de nouveau quand les polices sont là (si on n'a pas commencé)
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let peint = 0;
    const go = () => {
      const w = Math.round(canvas.getBoundingClientRect().width);
      if (canvas.dataset.touche || w === peint) return;
      if (peindre(canvas)) peint = w;
    };
    const obs = new ResizeObserver(go);
    obs.observe(canvas);
    document.fonts?.ready.then(() => { peint = 0; go(); });
    return () => obs.disconnect();
  }, []);

  // Le grattage
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || phase !== "ouvert") return;
    const ctx = ctx2d(canvas);
    if (!ctx) return;
    let dernier: { x: number; y: number } | null = null;
    let vu = 0;
    let fini = false;
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
    };
    // Un pinceau rond et net : un trait épais à bouts ronds, effacé du film
    const trait = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = canvas.height * 0.24;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
    };
    const part = () => {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let vide = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) { total++; if (data[i] < 40) vide++; }
      return vide / total;
    };
    const verifie = () => { if (!fini && part() > 0.48) { fini = true; onSeuil(); } };
    const down = (e: PointerEvent) => {
      canvas.dataset.touche = "1";
      canvas.setPointerCapture(e.pointerId);
      dernier = at(e);
      trait(dernier, dernier);
    };
    const move = (e: PointerEvent) => {
      if (!dernier) return;
      const p = at(e);
      trait(dernier, p);
      dernier = p;
      const now = performance.now();
      if (now - vu > 140) { vu = now; verifie(); }
    };
    const up = () => { if (!dernier) return; dernier = null; verifie(); };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [phase, onSeuil]);

  // Au glitch, avant l'affichage : le film (déjà entamé) est recopié dans les tranches
  useLayoutEffect(() => {
    if (phase !== "glitch") return;
    const src = ref.current;
    if (!src) return;
    let y = 0;
    TRANCHES.forEach((t, i) => {
      const c = tranches.current[i];
      const sh = i === TRANCHES.length - 1 ? src.height - y : Math.round(t.h * src.height);
      if (c && sh > 0) {
        c.width = src.width;
        c.height = sh;
        c.getContext("2d")?.drawImage(src, 0, y, src.width, sh, 0, 0, src.width, sh);
      }
      y += sh;
    });
  }, [phase]);

  let haut = 0;
  return (
    <>
      <canvas
        ref={ref}
        aria-hidden
        className={`label absolute inset-0 z-10 h-full w-full touch-none select-none ${phase === "ouvert" ? "cursor-grab active:cursor-grabbing" : "invisible"}`}
      />
      {phase === "glitch" && TRANCHES.map((t, i) => {
        const top = haut;
        haut += t.h;
        const style = {
          top: `${top * 100}%`,
          height: `${(i === TRANCHES.length - 1 ? 1 - top : t.h) * 100}%`,
          ...Object.fromEntries(t.x.map((x, j) => [`--x${j + 1}`, `${x}%`])),
          ...Object.fromEntries([2, 3, 4, 5].map((j) => [`--o${j}`, j <= t.fin ? 1 : 0])),
        } as CSSProperties;
        return <canvas key={i} ref={(c) => { tranches.current[i] = c; }} aria-hidden className={`${s.tranche} z-10`} style={style} />;
      })}
    </>
  );
}
