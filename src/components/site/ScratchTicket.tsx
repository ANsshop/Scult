"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { claimTicketAction, drawTicketAction, type ClaimState, type DrawState } from "@/lib/ticket/actions";
import { publierTicket } from "@/lib/ticket/rappel";
import { useLaunch } from "./LaunchContext";
import { useI18n } from "@/lib/i18n/client";
import s from "./ticket-sourire.module.css";

/**
 * Le ticket à gratter (demandé le 2026-12-04, « comme sur les sites américains ») : il s'ouvre une fois, quelques
 * secondes après l'arrivée ; on gratte, on voit son lot, on laisse son e-mail pour recevoir le code.
 * Refermé sans gratter, il reste accessible : sur ordinateur par un onglet noir chromé au bord de l'écran ; sur
 * téléphone, où l'onglet gênait (2026-12-23), par la pilule de l'en-tête et le sourire du pied de page
 * (lib/ticket/rappel.ts).
 *
 * Le lot n'est pas choisi ici : `drawTicketAction` le tire sur le serveur à l'ouverture, et ce composant ne fait
 * que le cacher sous une couche à gratter. Lots, chances et textes : lib/content/ticket.ts.
 *
 * Mémoire du navigateur (`fools-ticket`) : « vu » (déjà ouvert une fois : on ne le rouvre plus tout seul),
 * « fini » (gain réclamé ou plus de ticket : plus rien ne s'affiche). `fools-promo` : le code gagné, que le
 * formulaire de paiement reprend tout seul quand la boutique vend.
 *
 * Le dessin (2026-12-20, piste « Le sourire », « c'est un grand oui ») : le sourire chromé de la marque en très grand,
 * coupé en deux mâchoires ; on gratte la bande blanche « GRATTE ICI » tenue entre les dents. Au gain, la bouche
 * mord d'un coup sec, glitche en tranches comme l'intro, puis se rouvre grand sur le lot. Matière :
 * ticket-sourire.module.css ; la morsure : `mordre`, plus bas.
 *
 * Langue (lib/i18n) : les textes de lib/content/ticket.ts et les messages rendus par le serveur restent en
 * français ; ils passent par `t`/`tr` à l'affichage, et le lien du règlement prend l'adresse de la langue.
 */
const KEY = "fools-ticket";
export const PROMO_KEY = "fools-promo";
/** Là où le ticket n'a rien à faire : l'admin, le paiement, le règlement lui-même, les pages de travail — et leurs adresses anglaises. */
const NOWHERE = /^(\/en)?\/(admin|checkout|panier|cart|desinscription|jeu|rules|apercu)(\/|$)/;

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* navigation privée : tant pis */ } };

const SOURIRE = "/brand/sourire-chrome.webp";
const POT = "/bouffon/pre-workout-fools-detoure-200.webp";

/* Repère de l'image du sourire : 921 × 370. La scène ajoute 125 unités au-dessus et au-dessous (921 × 620). */
const W = 921, H = 370, MARGE = 125, SCENE_H = 620;
/** Ouverture pendant le grattage (unités de l'image) ; gagnée, elle passe à 250 (ticket-sourire.module.css). */
const OUVERT = 200;
/** La ligne où les dents du haut rencontrent celles du bas, relevée sur l'image. */
export const MORSURE: [number, number][] = [
  [0, 24], [50, 62], [100, 100], [150, 130], [200, 157], [250, 177], [300, 196], [350, 210], [400, 220],
  [460, 223], [520, 219], [560, 212], [600, 203], [650, 189], [700, 170], [750, 147], [800, 120], [850, 86], [900, 32], [921, 14],
];

/** La hauteur de la ligne de morsure en x (interpolée). */
function yMorsure(x: number) {
  for (let i = 1; i < MORSURE.length; i++) {
    const [x0, y0] = MORSURE[i - 1], [x1, y1] = MORSURE[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return MORSURE[MORSURE.length - 1][1];
}

const pct = (x: number, y: number) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`;
/* Les deux mâchoires : la même image, découpée le long de la morsure (découpe fixe, jamais animée) */
export const CLIP_HAUT = `polygon(0% 0%, 100% 0%, ${[...MORSURE].reverse().map(([x, y]) => pct(x, y)).join(", ")})`;
export const CLIP_BAS = `polygon(${MORSURE.map(([x, y]) => pct(x, y)).join(", ")}, 100% 100%, 0% 100%)`;

/** Les bandes de la bouche fermée pendant la morsure : haut et bas (en % de la bouche) et leurs sauts en X, par pas. */
const TRANCHES: { de: number; a: number; x: [number, number, number, number] }[] = [
  { de: 0, a: 19, x: [-5, 3, -1.5, 1] },
  { de: 19, a: 36, x: [4, -6, 2.5, -1] },
  { de: 36, a: 49, x: [-8, 5, -3, 0] },
  { de: 49, a: 61, x: [7, -3, 4, -1.5] },
  { de: 61, a: 78, x: [-3, 7, -2, 1] },
  { de: 78, a: 100, x: [5, -4, 1.5, 0] },
];
/** Les trois barres roses du glitch : position, épaisseur (en % de la scène) et départ (ms). */
const BARRES = [{ top: 24, h: 5, at: 90 }, { top: 52, h: 11, at: 150 }, { top: 78, h: 3.5, at: 200 }];

/** Les cases de la bande où l'on compte le grattage (repère de la scène), sans les bouts cachés hors de la fenêtre. */
const PAS = 12;
const CASES: [number, number][] = [];
for (let x = 70; x <= W - 70; x += PAS)
  for (let y = 0; y <= SCENE_H; y += PAS) if (Math.abs(y - MARGE - yMorsure(x)) < OUVERT / 2 - 12) CASES.push([x, y]);
/** Gratté à ce point, le lot sort. */
const SEUIL = 0.48;

/** La durée de la morsure, et l'instant où les dents se touchent (la fenêtre passe alors à l'état gagné). */
const MORSURE_MS = 640, CONTACT_MS = 90;

/**
 * Des valeurs tenues par paliers égaux, sans `steps()` : chaque palier est posé deux fois (début et fin), la bascule
 * se fait d'un coup au même instant. C'est ce qui tient dans WebKit, où `steps()` restait figé en fin d'animation.
 */
function paliers(valeurs: Keyframe[]): Keyframe[] {
  return valeurs.flatMap((v, i) => [{ ...v, offset: i / valeurs.length }, { ...v, offset: (i + 1) / valeurs.length }]);
}
const ty = (p: number) => `translate3d(0, ${p}%, 0)`;
const tx = (p: number | string) => `translate3d(${typeof p === "number" ? `${p}%` : p}, 0, 0)`;

/**
 * La morsure, jouée sur la scène (Web Animations, rien que transform et opacity). Aucune ne garde sa dernière image
 * (`fill` jamais à « forwards ») : une fois finie, chaque pièce retombe sur son état fixe du CSS, qui EST l'état
 * gagné — rien ne peut rester coincé à mi-course.
 */
function mordre(scene: HTMLElement): Animation[] {
  const q = <T extends Element>(sel: string) => [...scene.querySelectorAll<T & HTMLElement>(sel)];
  const run: Animation[] = [];
  const joue = (el: Element | undefined, k: Keyframe[], o: KeyframeAnimationOptions) => { if (el) run.push(el.animate(k, { duration: MORSURE_MS, ...o })); };
  const ferme = CONTACT_MS / MORSURE_MS;
  // Les mâchoires : se ferment d'un coup sec (un peu au-delà, elles se chevauchent), restent closes, se rouvrent plus grand
  for (const [sel, sens] of [["[data-haut]", -1], ["[data-bas]", 1]] as const) {
    joue(q(sel)[0], [
      { offset: 0, transform: ty(sens * 27.03), easing: "cubic-bezier(0.7, 0, 1, 0.5)" },
      { offset: ferme, transform: ty(-sens * 1.5) },
      { offset: 0.515, transform: ty(-sens * 1.5), easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
      { offset: 0.78, transform: ty(sens * 38.5), easing: "ease-in-out" },
      { offset: 1, transform: ty(sens * 33.78) },
    ], {});
  }
  // Pendant que les bandes sautent, les deux mâchoires s'effacent, puis reviennent
  joue(q("[data-machoires]")[0], [
    { offset: 0, opacity: 1 }, { offset: ferme, opacity: 1 }, { offset: ferme, opacity: 0 },
    { offset: 0.515, opacity: 0 }, { offset: 0.515, opacity: 1 }, { offset: 1, opacity: 1 },
  ], {});
  // La bouche fermée en bandes qui sautent en X à chaque pas (4 pas de 60 ms)
  q("[data-tranche]").forEach((el, i) => {
    joue(el, paliers(TRANCHES[i].x.map((x) => ({ opacity: 1, transform: tx(x) }))), { duration: 240, delay: CONTACT_MS });
  });
  // Toute la bouche cogne au moment où les dents se touchent
  joue(q("[data-bouche]")[0], [
    { offset: 0, transform: "scale(1)", easing: "cubic-bezier(0.7, 0, 1, 0.5)" },
    { offset: ferme, transform: "scale(1.1, 0.88)" }, { offset: 0.24, transform: "scale(1.1, 0.88)" },
    { offset: 0.24, transform: "scale(1.06, 0.95)" }, { offset: 0.34, transform: "scale(1.06, 0.95)" },
    { offset: 0.34, transform: "scale(1.03)" }, { offset: 0.515, transform: "scale(1.03)", easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
    { offset: 0.8, transform: "scale(0.99)" }, { offset: 1, transform: "scale(1)" },
  ], {});
  // La bande disparaît quand les dents se touchent : elle l'a mangée (son état fixe, gagné, est déjà invisible)
  joue(q("canvas")[0], [{ offset: 0, opacity: 1 }, { offset: ferme, opacity: 1 }, { offset: ferme, opacity: 0 }, { offset: 1, opacity: 0 }], {});
  // Le lot : caché pendant la morsure, il sort d'un coup à la réouverture, par sauts
  q("[data-lot] > *").forEach((el) => joue(el, [
    { offset: 0, opacity: 1, transform: "none" }, { offset: ferme, opacity: 1, transform: "none" },
    { offset: ferme, opacity: 0, transform: "scale(1.5)" }, { offset: 0.55, opacity: 0, transform: "scale(1.5)" },
    { offset: 0.55, opacity: 1, transform: `${tx(-7)} scale(1.35)` }, { offset: 0.61, opacity: 1, transform: `${tx(-7)} scale(1.35)` },
    { offset: 0.61, opacity: 1, transform: `${tx(5)} scale(1.2)` }, { offset: 0.67, opacity: 1, transform: `${tx(5)} scale(1.2)` },
    { offset: 0.67, opacity: 1, transform: `${tx(-2)} scale(1.1)`, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
    { offset: 0.85, opacity: 1, transform: "none" }, { offset: 1, opacity: 1, transform: "none" },
  ], {}));
  // Trois barres roses pleines traversent la bouche en 5 pas
  q("[data-barre]").forEach((el, i) => {
    joue(el, paliers([0, 1, 2, 3, 4].map((k) => ({ opacity: 1, transform: tx(-101 + 40.4 * k) }))), { duration: 240, delay: BARRES[i].at });
  });
  return run;
}

export function ScratchTicket() {
  const pathname = usePathname();
  const launch = useLaunch();
  const { t, tr } = useI18n();
  const ticket = tr(TICKET);
  const dialog = useRef<HTMLDialogElement>(null);
  const [stage, setStage] = useState<"idle" | "tab" | "done">("idle");
  const [open, setOpen] = useState(false);
  const [draw, setDraw] = useState<DrawState | null>(null);
  const tirage = useRef<DrawState | null>(null);
  const [revealed, setRevealed] = useState(false);
  // La morsure en cours : la bande reste montée jusqu'à la fin, et le titre et le formulaire sautent à leur arrivée
  const [anim, setAnim] = useState(false);
  const fini = useRef(false);
  const timers = useRef<number[]>([]);
  const scene = useRef<HTMLDivElement>(null);
  const titre = useRef<HTMLSpanElement>(null);
  // L'adresse tapée, gardée ici : un <form action> de React 19 se vide après l'envoi, même quand l'adresse est refusée
  const [email, setEmail] = useState("");
  // « Tout gratter » se démonte au clic : le focus doit aller quelque part (voir l'effet plus bas)
  const focusAfter = useRef<"email" | "sheet" | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [claim, submit, pending] = useActionState<ClaimState, FormData>(claimTicketAction, null);
  const hidden = NOWHERE.test(pathname);

  const show = useCallback(() => {
    setOpen(true);
    if (read() !== "fini") write("vu");
    setStage("tab");
    // Le tirage est demandé hors du rendu (appeler l'action dans un `setDraw(fn)` faisait râler React : « Cannot
    // update Router while rendering ScratchTicket ») ; un tirage réussi est gardé, un échec se retente à la réouverture.
    if (tirage.current?.ok) return;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const source = new URLSearchParams(window.location.search).get("utm_source")?.toLowerCase() ?? "direct";
    drawTicketAction({ source, device: mobile ? "mobile" : "desktop" }).then((result) => {
      tirage.current = result;
      setDraw(result);
      if (result.ok && result.claimed) { fini.current = true; setRevealed(true); }
      if (!result.ok && result.reason === "limit") write("fini");
    });
  }, []);

  // À l'arrivée : la première fois, le ticket s'ouvre tout seul après quelques secondes (l'intro rose est passée).
  useEffect(() => {
    if (hidden) return;
    const state = read();
    if (state === "fini") { setStage("done"); return; }
    if (state === "vu") { setStage("tab"); return; }
    const timer = window.setTimeout(show, pathname === "/" || pathname === "/en" ? 5200 : 3200);
    return () => window.clearTimeout(timer);
  }, [hidden, pathname, show]);

  // Les rappels hors de la fenêtre (pilule de l'en-tête, sourire du pied de page) : un ticket attend dès qu'il a été
  // vu une fois et tant qu'il n'est pas réclamé. Ils restent montés pendant que la fenêtre est ouverte : à la
  // fermeture, le focus retourne au rappel qui l'a ouverte.
  useEffect(() => {
    publierTicket(!hidden && stage === "tab", show);
    return () => publierTicket(false, null);
  }, [hidden, stage, show]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // Le sourire et le pot sont décodés dès l'ouverture : au gain, tout est prêt et rien ne saccade pendant la morsure.
  useEffect(() => {
    if (!open) return;
    for (const src of [SOURIRE, POT]) {
      const img = new Image();
      img.src = src;
      img.decode?.().catch(() => { /* elle se chargera à l'affichage */ });
    }
  }, [open]);

  // Après « Tout gratter », le focus passe au champ e-mail (ou à la feuille s'il n'y en a pas) au lieu de tomber sur la page
  useEffect(() => {
    if (!revealed || !focusAfter.current) return;
    const target = focusAfter.current === "email" ? document.getElementById("ticket-email") : null;
    focusAfter.current = null;
    (target ?? sheet.current)?.focus();
  }, [revealed]);

  // Gain réclamé : on s'en souvient, et le code suit jusqu'au paiement.
  useEffect(() => {
    if (!claim?.ok) return;
    write("fini");
    if (claim.code) { try { localStorage.setItem(PROMO_KEY, claim.code); } catch { /* idem */ } }
  }, [claim]);

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  /** Le lot sort : la morsure, puis l'état gagné quand les dents se touchent. */
  const gagner = useCallback(() => {
    if (fini.current) return;
    fini.current = true;
    try { navigator.vibrate?.([30, 50, 70]); } catch { /* pas de vibreur */ }
    const el = scene.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setRevealed(true); return; }
    // D'abord la morsure seule (rien à remettre en page) ; quand les dents se touchent, la fenêtre passe à l'état
    // gagné en un seul rendu (titre, lots, formulaire) ; la bande est démontée une fois la morsure jouée.
    mordre(el);
    setAnim(true);
    timers.current.push(window.setTimeout(() => setRevealed(true), CONTACT_MS), window.setTimeout(() => setAnim(false), MORSURE_MS + 60));
  }, []);

  // L'état gagné arrive pendant la morsure : le titre saute, sa ligne rose aussi, le formulaire glisse un peu après.
  // Avant la peinture (layout effect) : le formulaire ne doit pas apparaître une image avant de partir de zéro.
  useLayoutEffect(() => {
    if (!revealed || !anim) return;
    const el = titre.current, apres = sheet.current?.querySelector("[data-apres]");
    const saut = (v: number[]) => paliers(v.map((x) => ({ transform: tx(`${x}px`) })));
    el?.animate(saut([-8, 9, -4, 0]), { duration: 240 });
    el?.querySelector("[data-rose]")?.animate(saut([-7, 6, -3, 2]), { duration: 240, delay: 60 });
    apres?.animate([{ opacity: 0, transform: "translate3d(0, 10px, 0)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 370, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
  }, [revealed, anim]);

  if (hidden || stage === "done" && !open) return null;
  const prize = draw?.ok ? draw.prize : null;
  const failed = draw?.ok === false ? draw.reason : null;
  const limit = failed === "limit";
  const already = draw?.ok && draw.claimed;
  const won = claim?.ok || already;
  const code = claim?.ok ? claim.code : draw?.ok ? draw.code : null;
  const gagne = revealed && Boolean(prize);
  const film = !failed && (!revealed || anim);
  const title = failed ? (limit ? ticket.titleLimit : ticket.titleError) : gagne ? ticket.titleWon : ticket.title;

  return (
    <>
      {stage === "tab" && !open && (
        // L'onglet est tenu au bord de l'écran par cette enveloppe, pas par le bouton : `.btn-shine` (le reflet) met le
        // bouton en `position: relative`, ce qui l'emportait sur `fixed` — l'onglet tombait alors sous le pied de page,
        // étiré sur toute la largeur (« le ticket en bas du footer, c'est pas du tout esthétique », 2026-12-16).
        // Au bord GAUCHE depuis le 2026-12-22 (« mets-le à gauche de l'écran, pas à droite, ça cache un peu le
        // bouffon ») : la droite est à la mascotte qui tend la main vers le pot, sur l'accueil.
        // Ordinateur seulement depuis le 2026-12-23 (« le ticket à gauche de l'écran est gênant sur téléphone ») : sur
        // téléphone il recouvrait le texte une fois sur deux ; la pilule de l'en-tête et le pied de page le remplacent.
        <div className="ticket-onglet fixed left-0 top-1/2 z-40 max-md:hidden">
          <button type="button" onClick={show} className="ticket-onglet-bouton btn-shine label block rounded-r-xl px-2.5 py-4 !text-[0.72rem] font-bold">
            <span className="[writing-mode:vertical-rl] rotate-180">{ticket.tab}</span>
          </button>
        </div>
      )}
      {/* La fenêtre sombre arrondie, sur le voile noir (sans flou). Trop haute pour l'écran, elle défile à l'intérieur. */}
      <dialog
        ref={dialog}
        onClose={() => { setOpen(false); if (read() === "fini") setStage("done"); }}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        aria-labelledby="ticket-titre"
        className={`${s.fenetre} m-auto max-h-[calc(100dvh-0.75rem)] w-[min(27rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto overflow-x-hidden overscroll-contain rounded-[var(--radius-card)] border border-white/15 bg-[#070707] p-0 text-[#f2f0ea] backdrop:bg-black/85`}
      >
        {/* `tabIndex={-1}` : à l'ouverture, le focus se pose sur la fenêtre et non sur la croix (pas d'anneau sur la croix) */}
        <div ref={sheet} tabIndex={-1} className="relative" style={{ outline: "none" }}>
          <span aria-hidden className={s.grain} />
          <div className="relative px-4 pb-4 pt-3 sm:px-5">
            <div className="flex items-center justify-between">
              <p className="label font-bold text-rose">{ticket.eyebrow}</p>
              <button type="button" onClick={() => dialog.current?.close()} aria-label={ticket.close} className="-mr-2 grid h-10 w-10 place-items-center text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
              </button>
            </div>

            {/* Le titre comme celui du hero : condensé italique, blanc puis rose. Le nom du dialogue : la phrase entière, lue d'un trait. */}
            <h2 id="ticket-titre" className="affiche relative z-10 -mt-1">
              <span className="sr-only">{`${title[0]} ${title[1]}`}</span>
              <span ref={titre} aria-hidden className="block">
                <span className={`block text-white ${gagne || failed ? "text-[2.5rem]" : "text-[3.6rem] !leading-[0.86]"}`}>{title[0]}</span>
                <span data-rose className={`block text-rose ${gagne || failed ? "text-[2.5rem]" : "mt-0.5 text-[2.05rem] !leading-[0.9]"}`}>{title[1]}</span>
              </span>
            </h2>

            {/* La scène : le lot, la bande à gratter, les deux mâchoires par-dessus */}
            <div
              ref={scene}
              data-etat={failed ? "ferme" : gagne ? "gagne" : "jeu"}
              className={`${s.scene} ${gagne || failed ? "mt-1" : "-mt-1.5"} ${film && !revealed ? (prize ? "cursor-grab active:cursor-grabbing" : "cursor-wait") : ""}`}
            >
              {prize && (
                <div data-lot aria-hidden={!revealed} className={s.lot}>
                  <Lot prize={prize} />
                </div>
              )}
              {film && <Bande scene={scene} ready={Boolean(prize) && !revealed} label={ticket.scratch} gone={revealed} onDone={gagner} />}
              <div data-bouche aria-hidden className={s.bouche}>
                <div data-machoires className={s.machoires}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- image fixe de la marque */}
                  <img data-haut src={SOURIRE} alt="" draggable={false} className={`${s.machoire} ${s.haut}`} style={{ clipPath: CLIP_HAUT }} />
                  {/* eslint-disable-next-line @next/next/no-img-element -- la même, l'autre moitié */}
                  <img data-bas src={SOURIRE} alt="" draggable={false} className={`${s.machoire} ${s.bas}`} style={{ clipPath: CLIP_BAS }} />
                </div>
                {/* La bouche fermée en bandes, le temps de la morsure (posées d'avance, invisibles : rien à monter au gain) */}
                {film && TRANCHES.map((b) => (
                  <div key={b.de} data-tranche className={s.tranche} style={{ top: `${b.de}%`, height: `${b.a - b.de}%` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- la même image, recadrée dans sa bande */}
                    <img src={SOURIRE} alt="" draggable={false} style={{ top: `${(-b.de / (b.a - b.de)) * 100}%`, height: `${(100 / (b.a - b.de)) * 100}%` }} />
                  </div>
                ))}
              </div>
              {film && BARRES.map((b) => <span key={b.top} data-barre aria-hidden className={s.barre} style={{ top: `${b.top}%`, height: `${b.h}%` }} />)}
              {limit && (
                <p aria-hidden className={`${s.scelle} affiche whitespace-nowrap rounded-[0.3rem] bg-[#f2f0ea] px-4 pb-1 pt-1.5 text-[2.2rem] !leading-none text-[#070707]`}>
                  {ticket.scratched}
                </p>
              )}
            </div>

            {!limit && <Lots mine={gagne ? prize : null} />}

            {failed ? (
              <p className="mt-2 text-[0.95rem] font-semibold leading-snug">{limit ? ticket.played : ticket.loadError}</p>
            ) : !gagne ? (
              <div className="mt-1.5 flex justify-center">
                <button
                  type="button"
                  disabled={!prize}
                  onClick={(e) => {
                    // Au clavier (detail 0) ou avec une souris : focus sur le champ. Au doigt, sur la fenêtre : sur le
                    // champ, le clavier de l'iPhone s'ouvrirait tout seul et cacherait le lot.
                    focusAfter.current = e.detail === 0 || window.matchMedia("(pointer: fine)").matches ? "email" : "sheet";
                    gagner();
                  }}
                  className={`label h-11 font-bold text-white underline decoration-rose decoration-2 underline-offset-[6px] ${prize ? "" : "invisible"}`}
                >
                  {ticket.skip}
                </button>
              </div>
            ) : won ? (
              <div role="status" data-apres className="mt-3 text-[0.9rem] leading-snug">
                {/* Le code, sur la bande blanche qu'on grattait, en grand */}
                {code && (
                  <p className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3 rounded-[var(--radius-chip)] bg-[#f2f0ea] px-4 py-2.5 text-[#070707]">
                    <span className="label !text-[0.62rem] font-bold">{ticket.yourCode}</span>
                    <span className="label select-all !text-[1.35rem] font-bold !tracking-[0.12em]">{code}</span>
                  </p>
                )}
                <p className="font-semibold">{t(claim?.ok ? claim.message : code ? "C'est ton code. Il sera déjà saisi au moment de payer." : `Ton gain est réservé : le code arrive par e-mail${launch.open ? "." : ` le jour de la sortie (${launch.when}).`}`)}</p>
              </div>
            ) : (
              <form action={submit} data-apres className="mt-3">
                <label htmlFor="ticket-email" className="text-[0.9rem] font-semibold">{ticket.emailLabel}</label>
                {/* Un champ que seul un robot remplit */}
                <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                  <input id="ticket-email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" inputMode="email" placeholder={t("toi@exemple.fr")} aria-describedby="ticket-etat" className="h-12 w-full min-w-0 rounded-[var(--radius-chip)] border border-white/25 bg-[#121212] px-3.5 text-[1rem] text-white outline-none placeholder:text-white/35 focus:border-rose sm:flex-1" />
                  <button type="submit" disabled={pending} className="btn-shine label inline-flex h-12 shrink-0 items-center justify-center rounded-[var(--radius-btn)] bg-rose px-6 !text-[0.75rem] font-bold text-[#070707] disabled:opacity-60">{pending ? "…" : ticket.submit}</button>
                </div>
                {/* Vide, il ne prend aucune place : l'état gagné tient sans défiler sur un petit iPhone */}
                <p id="ticket-etat" aria-live="polite" className="mt-1 text-[0.8rem] font-bold leading-tight text-rose empty:mt-0">{claim && !claim.ok ? t(claim.message) : ""}</p>
              </form>
            )}

            <p className={`${gagne ? "mt-2.5" : "mt-1"} text-[0.72rem] leading-snug text-[#8d8a83]`}>
              {ticket.consent} <Link href={ticket.path} onClick={() => dialog.current?.close()} className="font-semibold text-white underline decoration-rose decoration-2 underline-offset-2">{ticket.rules}</Link>
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Le lot, entre les dents. Le pot, plus long, est écrit plus petit pour rester lisible entre les dents à 375 px. */
function Lot({ prize }: { prize: Prize }) {
  const { t, tr } = useI18n();
  const ticket = tr(TICKET);
  const p = PRIZES[prize];
  return (
    <div className="grid justify-items-center whitespace-nowrap text-center">
      <span className="label !text-[0.66rem] font-bold text-rose">{ticket.won}</span>
      {/* Sur une ligne : `.affiche` équilibre les titres (`text-wrap: balance`), ce qui relançait le retour à la ligne */}
      <strong className={`affiche mt-1 block pr-1 text-white ![text-wrap:nowrap] ${prize === "pot" ? "text-[2.6rem] !leading-[0.85]" : "text-[4.1rem] !leading-[0.78]"}`}>{t(p.big)}</strong>
      <span className="label mt-1.5 !text-[0.66rem] font-bold text-white">{t(p.small)}</span>
    </div>
  );
}

/** Les trois lots, en pastilles ; le gros lot en rose. Gagné : le lot tiré passe en rose, les autres pâlissent. */
function Lots({ mine }: { mine: Prize | null }) {
  const { t, tr } = useI18n();
  const ticket = tr(TICKET);
  const plein = (k: Prize) => (mine ? mine === k : k === "pot");
  const pastille = (k: Prize) => `rounded-[var(--radius-chip)] ${plein(k) ? "bg-rose text-[#070707]" : "border border-white/25 text-white"} ${mine && mine !== k ? "opacity-35" : ""}`;
  return (
    <div className={mine ? "mt-1.5" : ""}>
      {/* Gagné, le lot tiré se lit seul : l'étiquette « À gagner » laisse sa place au formulaire */}
      <p id="ticket-lots" className={`label !text-[0.62rem] text-[#8d8a83] ${mine ? "sr-only" : ""}`}>{ticket.toWin}</p>
      <ul aria-labelledby="ticket-lots" className={`${mine ? "" : "mt-1.5"} grid grid-cols-[1fr_1fr_2.1fr] gap-1.5`}>
        {(["p5", "p20"] as const).map((k) => (
          <li key={k} className={`grid place-items-center py-2 ${pastille(k)}`}>
            <span className="affiche pr-0.5 text-[1.6rem] !leading-none">{t(PRIZES[k].big)}</span>
          </li>
        ))}
        <li className={`flex items-center gap-1.5 py-1 pl-1 pr-2 ${pastille("pot")}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- le vrai pot, déjà détouré */}
          <img src={POT} alt="" className="h-10 w-7 shrink-0 object-contain" />
          <span className="grid min-w-0 leading-none">
            <span className="label !text-[0.56rem] !tracking-[0.08em] font-bold">{ticket.jackpot}</span>
            <span className="affiche mt-0.5 text-[1.12rem] !leading-none">{t(PRIZES.pot.big)}</span>
            <span className="mt-0.5 text-[0.62rem] font-semibold leading-tight">{t(PRIZES.pot.small)}</span>
          </span>
        </li>
      </ul>
    </div>
  );
}

/**
 * La bande blanche « GRATTE ICI » tenue entre les dents, sur un <canvas> peint une fois ; on la gratte au doigt ou
 * à la souris sur toute la scène. Passé le seuil, `onDone` (la morsure). `ready` : le lot est arrivé du serveur —
 * avant, on ne gratte pas. `gone` : l'état gagné, où elle est déjà mangée (la morsure la fait disparaître).
 */
function Bande({ scene, ready, label, gone, onDone }: { scene: React.RefObject<HTMLDivElement | null>; ready: boolean; label: string; gone: boolean; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  // La bande, peinte à la taille de la scène (jamais repeinte une fois entamée)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let peint = 0;
    const peindre = () => {
      const { width, height } = el.getBoundingClientRect();
      // Fenêtre encore fermée (taille nulle), déjà peinte à cette taille, ou entamée : rien à faire
      if (width < 2 || Math.round(width) === peint || el.dataset.touche) return;
      peint = Math.round(width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      const ctx = el.getContext("2d");
      if (!ctx) return;
      const sx = el.width / W, sy = el.height / SCENE_H;
      // La bande : la morsure épaissie de l'ouverture, plus 10 unités cachées sous les dents
      const demi = OUVERT / 2 + 10;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.beginPath();
      MORSURE.forEach(([x, y]) => ctx.lineTo(x * sx, (MARGE + y - demi) * sy));
      [...MORSURE].reverse().forEach(([x, y]) => ctx.lineTo(x * sx, (MARGE + y + demi) * sy));
      ctx.closePath();
      ctx.fillStyle = "#f2f0ea";
      ctx.fill();
      // Le grain, seulement sur le blanc
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "#070707";
      for (let i = 0; i < 2600; i++) {
        ctx.globalAlpha = 0.05 + Math.random() * 0.12;
        ctx.fillRect(Math.random() * el.width, Math.random() * el.height, dpr, dpr);
      }
      ctx.globalAlpha = 1;
      // « GRATTE ICI » posé lettre par lettre sur la courbe du sourire ; plus long (anglais), il rapetisse pour tenir
      const texte = label.toUpperCase();
      const famille = getComputedStyle(el).fontFamily;
      let taille = 104 * sx;
      ctx.font = `italic 800 ${taille}px ${famille}`;
      const espace = () => 0.01 * taille;
      let largeurs = [...texte].map((c) => ctx.measureText(c).width + espace());
      let total = largeurs.reduce((a, b) => a + b, 0);
      const place = 560 * sx;
      if (total > place) {
        taille *= place / total;
        ctx.font = `italic 800 ${taille}px ${famille}`;
        largeurs = [...texte].map((c) => ctx.measureText(c).width + espace());
        total = largeurs.reduce((a, b) => a + b, 0);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let x = (W / 2) * sx - total / 2;
      [...texte].forEach((c, i) => {
        const cx = x + largeurs[i] / 2;
        const u = cx / sx;
        const pente = Math.atan2((yMorsure(u + 4) - yMorsure(u - 4)) * sy, 8 * sx);
        ctx.save();
        ctx.translate(cx, (MARGE + yMorsure(u) + 6) * sy);
        ctx.rotate(pente);
        ctx.fillText(c, 0, 0);
        ctx.restore();
        x += largeurs[i];
      });
      ctx.globalCompositeOperation = "source-over";
    };
    const veille = new ResizeObserver(peindre);
    veille.observe(el);
    // La police du titre peut arriver après la première peinture : on repeint avec elle (tant que rien n'est gratté)
    const repeindre = () => { peint = 0; peindre(); };
    document.fonts?.load(`italic 800 16px ${getComputedStyle(el).fontFamily}`).then(repeindre, () => {});
    document.fonts?.ready.then(repeindre);
    return () => veille.disconnect();
  }, [label]);

  // Le grattage, sur toute la scène
  useEffect(() => {
    const zone = scene.current, el = ref.current;
    if (!zone || !el || !ready) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let dernier: { x: number; y: number } | null = null;
    let gagnee = false;
    // Le grattage est compté sur une grille (CASES) : aucune relecture des pixels, rien ne bloque le doigt
    const fait = new Uint8Array(CASES.length);
    let n = 0;
    const point = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * el.width, y: ((e.clientY - r.top) / r.height) * el.height };
    };
    const trait = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = el.width * 0.085;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
      // Les cases touchées par le trait (repère de la scène)
      const sx = el.width / W, sy = el.height / SCENE_H;
      const ax = a.x / sx, ay = a.y / sy, bx = b.x / sx, by = b.y / sy;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const r2 = ((el.width * 0.085) / 2 / sx) ** 2;
      for (let i = 0; i < CASES.length; i++) {
        if (fait[i]) continue;
        const [cx, cy] = CASES[i];
        const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / l2));
        const ex = ax + t * dx - cx, ey = ay + t * dy - cy;
        if (ex * ex + ey * ey < r2) { fait[i] = 1; n++; }
      }
    };
    // Une seule fois : le dernier coup de doigt et le relâché peuvent tous deux franchir le seuil
    const fin = () => { if (gagnee || n / CASES.length <= SEUIL) return; gagnee = true; onDone(); };
    const bas = (e: PointerEvent) => {
      if (gagnee) return;
      el.dataset.touche = "1";
      zone.setPointerCapture(e.pointerId);
      dernier = point(e);
      trait(dernier, dernier);
    };
    const bouge = (e: PointerEvent) => {
      if (!dernier || gagnee) return;
      const p = point(e);
      trait(dernier, p);
      dernier = p;
      fin();
    };
    const haut = () => { if (!dernier) return; dernier = null; fin(); };
    zone.addEventListener("pointerdown", bas);
    zone.addEventListener("pointermove", bouge);
    zone.addEventListener("pointerup", haut);
    zone.addEventListener("pointercancel", haut);
    return () => {
      zone.removeEventListener("pointerdown", bas);
      zone.removeEventListener("pointermove", bouge);
      zone.removeEventListener("pointerup", haut);
      zone.removeEventListener("pointercancel", haut);
    };
  }, [scene, ready, onDone]);

  return <canvas ref={ref} aria-hidden className={`affiche ${s.film} ${gone ? "opacity-0" : ""}`} />;
}
