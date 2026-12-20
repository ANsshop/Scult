"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { claimTicketAction, drawTicketAction, type ClaimState, type DrawState } from "@/lib/ticket/actions";
import { useLaunch } from "./LaunchContext";
import { Wordmark } from "./Wordmark";
import { useI18n } from "@/lib/i18n/client";
import s from "./ticket-fanzine.module.css";

/**
 * Le ticket à gratter (demandé le 2026-12-04, « comme sur les sites américains ») : il s'ouvre une fois, quelques
 * secondes après l'arrivée ; on gratte, on voit son lot, on laisse son e-mail pour recevoir le code.
 * Refermé sans gratter, il reste accessible par un onglet noir chromé sur le bord droit de l'écran.
 *
 * Le lot n'est pas choisi ici : `drawTicketAction` le tire sur le serveur à l'ouverture, et ce composant ne fait
 * que le cacher sous une couche à gratter. Lots, chances et textes : lib/content/ticket.ts.
 *
 * Mémoire du navigateur (`fools-ticket`) : « vu » (déjà ouvert une fois : on ne le rouvre plus tout seul),
 * « fini » (gain réclamé ou plus de ticket : plus rien ne s'affiche). `fools-promo` : le code gagné, que le
 * formulaire de paiement reprend tout seul quand la boutique vend.
 *
 * Le dessin (2026-12-20, piste « Le fanzine », choisie parmi quatre : l'ancienne fenêtre rose et or faisait
 * « trop IA ») : une page photocopiée et scotchée, titre en lettres découpées, lot caché sous un coup de marqueur
 * noir qu'on gratte, tampon « GAGNÉ » rose qui bave. Ni or, ni confettis, ni halo. Matière : ticket-fanzine.module.css.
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

const ROSE = "#ff2e93";
/** Le pot passé à la photocopieuse : gris, contraste dur, déjà fait dans le fichier (plus de filtre CSS à calculer). */
const POT = "/ticket/pot-copie-400.webp";
/** Les id des filtres SVG : à part de ceux de la page de travail (app/apercu/ticket/fanzine), qui peut coexister en dev. */

export function ScratchTicket() {
  const pathname = usePathname();
  const launch = useLaunch();
  const { t, tr, lang } = useI18n();
  const ticket = tr(TICKET);
  const dialog = useRef<HTMLDialogElement>(null);
  const eclats = useRef<EclatsHandle>(null);
  const [stage, setStage] = useState<"idle" | "tab" | "done">("idle");
  const [open, setOpen] = useState(false);
  const [draw, setDraw] = useState<DrawState | null>(null);
  const [revealed, setRevealed] = useState(false);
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
    setDraw((current) => {
      if (current?.ok) return current;
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      const source = new URLSearchParams(window.location.search).get("utm_source")?.toLowerCase() ?? "direct";
      drawTicketAction({ source, device: mobile ? "mobile" : "desktop" }).then((result) => {
        setDraw(result);
        if (result.ok && result.claimed) setRevealed(true);
        if (!result.ok && result.reason === "limit") write("fini");
      });
      return current;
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

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // Le tampon est décodé dès l'ouverture : au gain, l'image est prête et rien ne saccade pendant qu'il se frappe.
  useEffect(() => {
    if (!open) return;
    const img = new Image();
    img.src = `/ticket/tampon-gagne-${lang}.webp`;
    img.decode?.().catch(() => { /* il se chargera au gain */ });
  }, [open, lang]);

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

  if (hidden || stage === "done" && !open) return null;
  const prize = draw?.ok ? PRIZES[draw.prize] : null;
  const already = draw?.ok && draw.claimed;
  const won = claim?.ok || already;
  const code = claim?.ok ? claim.code : draw?.ok ? draw.code : null;
  const mine = revealed && draw?.ok ? draw.prize : null;
  const reveal = () => {
    setRevealed(true);
    try { navigator.vibrate?.([40, 60, 120]); } catch { /* pas de vibreur */ }
  };
  const title = revealed && prize ? ticket.titleWon : ticket.title;

  return (
    <>
      {stage === "tab" && !open && (
        // L'onglet est tenu au bord de l'écran par cette enveloppe, pas par le bouton : `.btn-shine` (le reflet) met le
        // bouton en `position: relative`, ce qui l'emportait sur `fixed` — l'onglet tombait alors sous le pied de page,
        // étiré sur toute la largeur (« le ticket en bas du footer, c'est pas du tout esthétique », 2026-12-16).
        <div className="ticket-onglet fixed right-0 top-1/2 z-40">
          <button type="button" onClick={show} className="ticket-onglet-bouton btn-shine label block rounded-l-xl px-2.5 py-4 !text-[0.72rem] font-bold">
            <span className="[writing-mode:vertical-rl] rotate-180">{ticket.tab}</span>
          </button>
        </div>
      )}
      {/* Le <dialog> est transparent : la feuille fait tout. Trop haute pour l'écran (petits téléphones), elle défile
          à l'intérieur ; le haut est rembourré pour que le scotch qui dépasse de la feuille ne soit pas coupé. */}
      <dialog
        ref={dialog}
        onClose={() => { setOpen(false); if (read() === "fini") setStage("done"); }}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        aria-labelledby="ticket-titre"
        className={`${s.fenetre} m-auto max-h-[calc(100dvh-0.75rem)] w-[min(27rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto overflow-x-hidden overscroll-contain border-0 bg-transparent p-0 pb-1 pt-2.5 text-[#0b0b0b] backdrop:bg-black/85`}
      >
        {/* `tabIndex={-1}` : à l'ouverture, le focus se pose sur la feuille et non sur la croix (pas d'anneau sur la croix) */}
        <div ref={sheet} tabIndex={-1} className="relative" style={{ outline: "none" }}>
          <div className={`relative overflow-hidden px-4 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-4 ${s.feuille}`}>
            {/* La matière de la photocopie : bord de vitre, traces, taches et points de toner. Des images fixes
                (public/ticket/, fabriquées une fois avec les filtres de la piste) : calculés en direct, ces filtres
                faisaient ramer l'iPhone à chaque animation (2026-12-20, « l'animation quand on gagne fait bugger mon tel »). */}
            <span aria-hidden className={s.bordToner} />
            <span aria-hidden className={s.trace} style={{ top: "31%" }} />
            <span aria-hidden className={s.trace} style={{ top: "77%", opacity: 0.08 }} />
            <span aria-hidden className={s.toner} />
            <span aria-hidden className={s.tachesV} />
            <span aria-hidden className={s.tachesH} />
            {/* Les bouts de feutre qui sautent sous le doigt, par-dessus tout, sans gêner les clics */}
            <Eclats ref={eclats} />

            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                {/* L'étiquette, sur un bout de scotch */}
                <p className="relative ml-0.5 mt-1.5 -rotate-[2.5deg]">
                  <span aria-hidden className={`${s.ruban} -inset-x-3 -inset-y-1.5`} />
                  <span className="label relative !text-[0.62rem] font-bold">{ticket.eyebrow}</span>
                </p>
                <button type="button" onClick={() => dialog.current?.close()} aria-label={ticket.close} className="-m-1.5 grid h-10 w-10 shrink-0 place-items-center">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#0b0b0b" strokeWidth="3.2" strokeLinecap="round" aria-hidden>
                    <path d="M4.5 5 C9 9.5 14 14.5 19.5 19.2" />
                    <path d="M19 4.2 C14 9 9.5 14.2 4.8 19.5" />
                  </svg>
                </button>
              </div>

              {/* Le titre : la première moitié en lettres découpées, la seconde au surligneur rose */}
              <h2 id="ticket-titre" className="mt-1">
                <span className="sr-only">{`${title[0]} ${title[1]}`}</span>
                <span aria-hidden className="block">
                  {revealed && prize
                    ? <Rancon texte={title[0]} graine={8} taille="1.8rem" ordre={[0, 3, 1, 4, 2, 5, 1, 0, 3]} />
                    : <Rancon texte={title[0]} graine={2} taille="2.45rem" ordre={[0, 1, 2, 3, 5, 4]} />}
                </span>
                {/* Avant le gain, le surligneur est le vrai titre : gros, coupé en deux lignes comme sur la piste.
                    Gagné, il rapetisse : le formulaire doit tenir dans un petit écran sans défiler. */}
                <span aria-hidden className={`display mt-1.5 block !leading-[1.14] tracking-[-0.03em] ${revealed && prize ? "text-[1.16rem] sm:text-[1.3rem]" : "max-w-[11.5em] text-[1.45rem] sm:text-[1.6rem]"}`}>
                  <span className={s.surligneur}>{title[1].replace(/ à /, " à ")}</span>
                </span>
              </h2>

              <Lots mine={mine} off={draw?.ok === false && draw.reason === "limit"} />

              {/* Le ticket collé : souche numérotée, perforations, la zone à gratter, la mention de fabrication */}
              <div className="relative mt-3.5 border-2 border-[#0b0b0b] bg-white" style={{ transform: "rotate(-0.6deg)" }}>
                <Ruban className="-left-4 -top-2.5 h-5 w-16 -rotate-[28deg]" />
                <Ruban className="-bottom-2 -right-4 h-5 w-16 -rotate-[24deg]" />
                <div className="flex items-center justify-between bg-[#0b0b0b] px-3 py-1 text-[#f1efe9]">
                  <Wordmark className="h-[0.58rem] w-auto" />
                  <span aria-hidden className="label !text-[0.54rem]">{t("Série 001 · N° 000 001")}</span>
                </div>
                <div className={`${s.perfo} bg-[#0b0b0b]`} />
                <div className="relative mx-2 my-1.5 aspect-[2.4/1] overflow-hidden">
                  {/* Le lot, imprimé sous le film, en retrait des coins (que le feutre laisse voir) */}
                  <div aria-hidden={!revealed && Boolean(prize)} className="absolute inset-0 grid content-center pl-6 pr-4">
                    {prize && draw?.ok ? (
                      <Gain prize={draw.prize} />
                    ) : draw && !draw.ok ? (
                      <span className={`max-w-[17rem] text-[0.9rem] font-semibold leading-snug ${draw.reason === "limit" ? "pb-7" : ""}`}>{draw.reason === "limit" ? ticket.played : t("Le ticket n'a pas pu être chargé. Referme et réessaie.")}</span>
                    ) : null}
                  </div>
                  {!revealed && !(draw && !draw.ok) && (
                    <ScratchLayer ready={Boolean(prize)} label={ticket.scratch} onDone={reveal} onFlake={(x, y) => eclats.current?.flake(x, y)} />
                  )}
                </div>
                {revealed && prize && <Tampon />}
                {draw?.ok === false && draw.reason === "limit" && <TamponDeja />}
                <div className="flex items-end justify-between gap-3 border-t-2 border-dashed border-[#0b0b0b] px-3 pb-1 pt-1">
                  <span aria-hidden className="label !text-[0.5rem] leading-snug text-[#3b3a37]">{t("Tiré à la photocopieuse")}<br />{t("Collé main · série 001")}</span>
                  <CodeBarres className="h-[1.1rem] w-[5rem]" />
                </div>
              </div>

              {!revealed && prize && (
                <button
                  type="button"
                  onClick={(e) => {
                    // Au clavier (detail 0) ou avec une souris : focus sur le champ. Au doigt, sur la feuille : sur le
                    // champ, le clavier de l'iPhone s'ouvrirait tout seul et cacherait le lot.
                    focusAfter.current = e.detail === 0 || window.matchMedia("(pointer: fine)").matches ? "email" : "sheet";
                    reveal();
                  }}
                  className="relative mt-3.5 text-[0.88rem] font-semibold"
                >
                  {ticket.skip}
                  <svg aria-hidden viewBox="0 0 200 8" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2 w-full">
                    <path d="M2,5 C30,1 50,7 80,4 S140,2 198,5" fill="none" stroke={ROSE} strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                </button>
              )}

              {revealed && prize && (
                won ? (
                  <div role="status" className="mt-3.5 text-[0.9rem] leading-snug">
                    {/* Le code, sur une étiquette noire de pinceuse collée de travers */}
                    {code && <p className={`label mb-2.5 inline-block -rotate-[1.5deg] bg-[#0b0b0b] px-3.5 py-2 !text-[1.2rem] font-bold !tracking-[0.14em] text-[#f1efe9] ${s.etiquette}`}>{code}</p>}
                    <p className="font-semibold">{t(claim?.ok ? claim.message : code ? "C'est ton code. Il sera déjà saisi au moment de payer." : `Ton gain est réservé : le code arrive par e-mail${launch.open ? "." : ` le jour de la sortie (${launch.when}).`}`)}</p>
                  </div>
                ) : (
                  <form action={submit} className="mt-2.5">
                    <label htmlFor="ticket-email" className="text-[0.9rem] font-semibold">{ticket.emailLabel}</label>
                    {/* Un champ que seul un robot remplit */}
                    <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                    {/* La case au feutre noir, le bouton rose à bord noir */}
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input id="ticket-email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" inputMode="email" placeholder={t("toi@exemple.fr")} aria-describedby="ticket-etat" className="h-11 w-full min-w-0 shrink-0 border-2 border-[#0b0b0b] bg-white px-3.5 text-[1rem] text-[#0b0b0b] placeholder:text-[#0b0b0b]/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff2e93] sm:w-auto sm:flex-1 sm:shrink" />
                      <button type="submit" disabled={pending} className="label h-11 shrink-0 border-2 border-[#0b0b0b] px-6 !text-[0.76rem] font-bold text-[#0b0b0b] active:translate-y-px disabled:opacity-60" style={{ background: ROSE }}>{pending ? "…" : ticket.submit}</button>
                    </div>
                    <p id="ticket-etat" aria-live="polite" className="mt-1 min-h-4 text-[0.8rem] font-bold leading-tight">{claim && !claim.ok ? t(claim.message) : ""}</p>
                  </form>
                )
              )}

              <p className={`${revealed && prize && !won ? "mt-1" : "mt-3"} text-[0.72rem] leading-snug text-[#3b3a37]`}>
                {ticket.consent} <Link href={ticket.path} onClick={() => dialog.current?.close()} className="font-semibold text-[#0b0b0b] underline decoration-[#0b0b0b] decoration-2 underline-offset-2">{ticket.rules}</Link>
              </p>
            </div>
          </div>
          {/* Le scotch qui tient la feuille, posé par-dessus son bord */}
          <Ruban className="-top-2 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[3deg]" />
        </div>
      </dialog>
    </>
  );
}

/* Hasard fixe (même rendu serveur et navigateur : la fenêtre fermée est rendue par le serveur) : mulberry32. */
function hasard(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/* Les styles des lettres découpées : chaque lettre vient d'un autre magazine. */
const COUPES: { fond: string; encre: string; police: string; extra?: CSSProperties }[] = [
  { fond: "#0b0b0b", encre: "#f1efe9", police: "var(--font-display)" },
  { fond: "#ffffff", encre: "#0b0b0b", police: "Georgia, 'Times New Roman', serif", extra: { fontWeight: 700 } },
  { fond: ROSE, encre: "#0b0b0b", police: "var(--font-affiche)", extra: { fontStyle: "italic", fontWeight: 800 } },
  { fond: "#d6d3cb", encre: "#0b0b0b", police: "var(--font-mono)", extra: { fontWeight: 800 } },
  { fond: "#ffffff", encre: "#0b0b0b", police: "var(--font-display)" },
  { fond: "#1c1c1c", encre: "#ffffff", police: "Georgia, 'Times New Roman', serif", extra: { fontStyle: "italic", fontWeight: 700 } },
];

/** Un titre en lettres découpées. `ordre` fixe quelle coupe va à quelle lettre, pour que le rose tombe bien. */
function Rancon({ texte, graine, taille, ordre }: { texte: string; graine: number; taille: string; ordre: number[] }) {
  const r = hasard(graine);
  let n = 0;
  return (
    <span className="flex flex-wrap items-center gap-x-[0.28em] gap-y-[0.1em]" style={{ fontSize: taille }}>
      {texte.toUpperCase().split(" ").map((mot, i) => (
        <span key={i} className="inline-flex items-center gap-[0.05em] whitespace-nowrap">
          {[...mot].map((c, j) => {
            const coupe = COUPES[ordre[n++ % ordre.length]];
            const point = c === ".";
            return (
              <span
                key={j}
                className={s.lettre}
                style={{
                  background: point ? "#0b0b0b" : coupe.fond,
                  color: point ? "#f1efe9" : coupe.encre,
                  fontFamily: point ? "var(--font-display)" : coupe.police,
                  fontSize: `${point ? 0.7 : 0.86 + r() * 0.32}em`,
                  transform: `rotate(${(r() - 0.5) * 16}deg) translateY(${(r() - 0.5) * 0.16}em)`,
                  alignSelf: point ? "flex-end" : undefined,
                  ...(point ? {} : coupe.extra),
                }}
              >
                {c}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

function Ruban({ className }: { className: string }) {
  return <span aria-hidden className={`${s.ruban} ${className}`} />;
}

/* Un trait de marqueur rose fait main autour d'un lot (ouvert, il dépasse). */
function Entoure({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 120" preserveAspectRatio="none" className={`pointer-events-none absolute ${className}`}>
      {/* Deux passes un peu décalées font le bord irrégulier du feutre, sans filtre (trop lourd sur téléphone) */}
      <path d="M118,8 C60,2 8,20 6,58 C4,98 70,116 120,112 C176,108 198,80 192,48 C186,18 140,6 88,12" fill="none" stroke={ROSE} strokeWidth="4.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d="M116,10 C62,5 11,22 9,57 C8,95 71,113 121,109 C173,105 195,79 190,49 C184,21 139,9 92,14" fill="none" stroke={ROSE} strokeWidth="1.8" strokeLinecap="round" opacity="0.7" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Les trois lots, découpés et collés. Le gros lot est entouré au marqueur rose ; une fois gratté, c'est le lot
 *  gagné qui l'est, et les autres pâlissent. */
function Lots({ mine, off = false }: { mine: Prize | null; off?: boolean }) {
  const { t, tr } = useI18n();
  const ticket = tr(TICKET);
  // Plus de ticket pour cette connexion : rien n'est entouré, tout pâlit (sinon la page promet ce qu'elle refuse)
  const pale = (k: Prize) => (off || (mine && mine !== k) ? "opacity-40" : "");
  const circled = off ? null : mine ?? "pot";
  return (
    <div className="relative mt-2.5">
      <p id="ticket-lots" className="label !text-[0.58rem] font-bold">{ticket.toWin}</p>
      <ul aria-labelledby="ticket-lots" className="mt-1 grid grid-cols-[1fr_1fr_1.5fr] items-stretch gap-2">
        {(["p5", "p20"] as const).map((k, i) => (
          <li key={k} className="relative grid" style={{ transform: `rotate(${i ? 1.6 : -1.8}deg)` }}>
            <span className={`grid content-center justify-items-center px-1 py-1.5 text-center ${s.coupon} ${pale(k)}`} style={{ background: i ? "#ffffff" : "#d6d3cb" }}>
              <span className="display text-[1.3rem] !leading-none">{t(PRIZES[k].big)}</span>
              <span className="label mt-1 !text-[0.58rem] !tracking-[0.04em] font-bold leading-tight">{t(PRIZES[k].small)}</span>
            </span>
            {circled === k && <Entoure className="-left-2.5 -top-2.5 h-[calc(100%+1.25rem)] w-[calc(100%+1.25rem)]" />}
          </li>
        ))}
        <li className="relative grid" style={{ transform: "rotate(-1deg)" }}>
          {/* `pt-1` : la mention du haut descend sous le trait rose qui entoure le lot ; le pot rapetisse d'autant,
              pour que l'état gagné tienne toujours sans défiler sur un petit iPhone */}
          <span className={`flex items-center gap-1 bg-white pb-0.5 pl-0.5 pr-1.5 pt-1 ${s.coupon} ${pale("pot")}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
            <img src={POT} alt="" className="h-[3.4rem] w-[2.5rem] shrink-0 object-contain" />
            <span className="grid min-w-0 leading-none">
              <span className="label whitespace-nowrap !text-[0.58rem] !tracking-[0.02em] font-bold">{ticket.jackpot}</span>
              <span className="display mt-0.5 text-[0.86rem] !leading-[0.9]">{t(PRIZES.pot.big)}</span>
              <span className="mt-0.5 text-[0.62rem] font-semibold leading-tight">{t(PRIZES.pot.small)}</span>
            </span>
          </span>
          {circled === "pot" && <Entoure className="-left-2 -top-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)]" />}
        </li>
      </ul>
    </div>
  );
}

/** Le lot imprimé sous le film : « Tu as gagné », le lot en très grand, sa ligne. Le pot a son image photocopiée. */
function Gain({ prize }: { prize: Prize }) {
  const { t, tr } = useI18n();
  const ticket = tr(TICKET);
  const p = PRIZES[prize];
  const etiquette = <span className="label justify-self-start bg-[#0b0b0b] px-1.5 py-0.5 !text-[0.56rem] font-bold text-[#f1efe9]">{ticket.won}</span>;
  if (prize === "pot") {
    return (
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
        <img src={POT} alt="" className="h-[6.4rem] w-[4.4rem] shrink-0 object-contain" />
        <div className="grid min-w-0">
          {etiquette}
          <strong className="display mt-1.5 block max-w-[9rem] text-[1.9rem] !leading-[0.86] tracking-[-0.04em]">{t(p.big)}</strong>
          <span className="mt-1.5 text-[0.85rem] font-semibold leading-tight">{t(p.small)}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="grid">
      {etiquette}
      <strong className="display mt-1.5 block text-[3.3rem] !leading-[0.82] tracking-[-0.06em]">{t(p.big)}</strong>
      <span className="mt-1.5 text-[0.9rem] font-semibold">{t(p.small)}</span>
    </div>
  );
}

/**
 * Le tampon rond « GAGNÉ », encre rose qui bave, frappé de travers sur le bord du ticket. Une image par langue
 * (public/ticket/tampon-gagne-fr|en.webp, rendue une fois avec le filtre « bave » de la piste) : animer un SVG filtré
 * faisait recalculer le filtre à chaque image et ramer les iPhone.
 */
function Tampon() {
  const { lang } = useI18n();
  return (
    <div aria-hidden className="pointer-events-none absolute -right-3 top-[28%] z-[2] rotate-[-14deg]">
      {/* eslint-disable-next-line @next/next/no-img-element -- petit fichier fixe */}
      <img src={`/ticket/tampon-gagne-${lang}.webp`} alt="" width={96} height={96} className={`h-[5.4rem] w-[5.4rem] ${s.frappe}`} />
    </div>
  );
}

/** Plus de ticket pour cette connexion : un tampon « DÉJÀ GRATTÉ » à l'encre noire, frappé en bas du ticket. */
function TamponDeja() {
  const { lang } = useI18n();
  return (
    <div aria-hidden className="pointer-events-none absolute bottom-7 right-3 z-[2] rotate-[-8deg]">
      {/* eslint-disable-next-line @next/next/no-img-element -- petit fichier fixe */}
      <img src={`/ticket/tampon-deja-${lang}.webp`} alt="" width={150} height={46} className={`h-[2.9rem] w-[9.4rem] ${s.frappe}`} />
    </div>
  );
}

/* Un code-barres de fabrication, tiré une fois. */
const BARRES = (() => {
  const r = hasard(21);
  const out: [number, number][] = [];
  for (let x = 0; x < 96;) { const w = 0.8 + Math.floor(r() * 3) * 0.8; out.push([x, w]); x += w + 0.8 + Math.floor(r() * 2) * 0.8; }
  return out;
})();
function CodeBarres({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 96 20" preserveAspectRatio="none" className={className}>
      {BARRES.map(([x, w], i) => <rect key={i} x={x} y="0" width={w} height="20" fill="#0b0b0b" />)}
    </svg>
  );
}

type Bit = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; r: number; pts: number[]; life: number; age: number };
type EclatsHandle = { flake: (x: number, y: number) => void };

/**
 * Les petits bouts de feutre noir qui sautent sous le doigt pendant qu'on gratte (`flake`, en pixels de l'écran)
 * et retombent. Rien ne bouge pour qui a demandé moins d'animations.
 */
function Eclats({ ref }: { ref: React.Ref<EclatsHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bits = useRef<Bit[]>([]);
  const running = useRef(false);

  const run = useCallback(() => {
    if (running.current) return;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    running.current = true;
    let before = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(40, now - before) / 16.7;
      before = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = el.getBoundingClientRect();
      if (el.width !== Math.round(width * dpr)) { el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      bits.current = bits.current.filter((b) => b.age < b.life && b.y < height + 20);
      ctx.fillStyle = "#0b0b0b";
      for (const b of bits.current) {
        b.age += dt; b.vy += 0.36 * dt; b.vx *= 0.97; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (b.life - b.age) / 10);
        ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        // Un éclat : un petit polygone irrégulier, pas un rond
        ctx.beginPath();
        for (let k = 0; k < b.pts.length; k++) { const a = (k / b.pts.length) * Math.PI * 2; ctx.lineTo(Math.cos(a) * b.r * b.pts[k], Math.sin(a) * b.r * b.pts[k]); }
        ctx.fill();
        ctx.restore();
      }
      if (bits.current.length) requestAnimationFrame(tick); else { running.current = false; ctx.clearRect(0, 0, width, height); }
    };
    requestAnimationFrame(tick);
  }, []);

  useImperativeHandle(ref, () => ({
    flake(cx, cy) {
      const el = canvas.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const box = el.getBoundingClientRect();
      for (let i = 0; i < 2; i++) {
        bits.current.push({ x: cx - box.left, y: cy - box.top, vx: (Math.random() - 0.5) * 5, vy: -1.5 - Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, r: 1.2 + Math.random() * 2.2, pts: Array.from({ length: 4 + Math.floor(Math.random() * 3) }, () => 0.5 + Math.random() * 0.7), life: 26 + Math.random() * 18, age: 0 });
      }
      run();
    },
  }), [run]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full" />;
}

/**
 * La couche à gratter : un gros coup de marqueur noir posé à la main sur le lot, « GRATTE ICI » repassé au
 * correcteur blanc ; on l'arrache au doigt ou à la souris, par éclats. Passé la moitié du feutre, elle s'efface
 * d'elle-même. `ready` : le lot est arrivé du serveur — avant, on ne gratte pas.
 */
function ScratchLayer({ ready, label, onDone, onFlake }: { ready: boolean; label: string; onDone: () => void; onFlake?: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [gone, setGone] = useState(false);

  // Le film de marqueur (dessin : le commentaire de Film, app/apercu/ticket/fanzine/Proposition.tsx).
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let painted = 0;
    const paint = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      // Fenêtre encore fermée (taille nulle), ou déjà peint à cette taille : rien à faire. On ne repeint jamais
      // un ticket entamé : `touched` est posé au premier coup de doigt.
      if (width < 2 || height < 2 || painted === Math.round(width) || canvas.dataset.touched) return;
      painted = Math.round(width);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width, h = canvas.height;
      // Repère 400 × 200, comme le dessin de la piste
      const X = (u: number) => (u / 400) * w, Y = (v: number) => (v / 200) * h;
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // Les allers-retours du feutre : virages à 5-9 % des bords, les bouts ronds festonnent les côtés
      const zigzag = (pas: number, depart: number, fin: number) => {
        const pts: [number, number][] = [];
        for (let v = depart, gauche = true; v < fin; v += pas, gauche = !gauche) {
          pts.push([X(gauche ? 22 + Math.random() * 12 : 378 - Math.random() * 12), Y(v + (Math.random() - 0.5) * 6)]);
        }
        return pts;
      };
      const trace = (pts: [number, number][], dy = 0) => { ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y + dy)); ctx.stroke(); };
      const passe1 = zigzag(19, 20, 190), passe2 = zigzag(25, 30, 180);
      // Un fond plein sous le milieu des passes : le lot ne doit jamais transparaître, même entre deux traits
      ctx.fillStyle = "#191919";
      ctx.fillRect(X(36), Y(32), X(328), Y(140));
      ctx.strokeStyle = "#191919"; ctx.lineWidth = h * 0.23; trace(passe1);
      ctx.globalAlpha = 0.8; ctx.strokeStyle = "#050505"; ctx.lineWidth = h * 0.19; trace(passe2);
      // Les stries : la pointe sèche laisse des filets plus clairs dans le sens du trait
      ctx.lineWidth = dpr;
      ctx.globalAlpha = 0.22; ctx.strokeStyle = "#4a4a4a";
      trace(passe1, h * 0.06); trace(passe1, -h * 0.06); trace(passe2, -h * 0.04);
      // Les bords qui mordent : de petits disques semés le long du tracé, débordant côté papier
      ctx.globalAlpha = 1; ctx.fillStyle = "#191919";
      for (let i = 0; i < 300; i++) {
        const pts = Math.random() < 0.5 ? passe1 : passe2;
        const k = Math.floor(Math.random() * (pts.length - 1)), f = Math.random();
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
        const a = Math.random() * Math.PI * 2, d = h * 0.105 + Math.random() * 3 * dpr;
        ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * f + Math.cos(a) * d, y0 + (y1 - y0) * f + Math.sin(a) * d, (1 + Math.random() * 3) * dpr * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      // Les manques de toner : des points gris, posés seulement sur le noir (rien ne s'ouvre sur le lot)
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "#5a5a5a"; ctx.globalAlpha = 0.6;
      for (let i = 0; i < 1200; i++) ctx.fillRect(Math.random() * w, Math.random() * h, dpr, dpr);
      ctx.globalAlpha = 1;
      // « GRATTE ICI » au correcteur blanc, penché, souligné d'un seul geste
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((-4 * Math.PI) / 180);
      const text = label.toUpperCase();
      let size = h * 0.23;
      ctx.font = `${Math.round(size)}px ${getComputedStyle(canvas).fontFamily}`;
      const room = w * 0.66, measured = ctx.measureText(text).width;
      if (measured > room) { size *= room / measured; ctx.font = `${Math.round(size)}px ${getComputedStyle(canvas).fontFamily}`; }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f1efe9";
      ctx.strokeStyle = "#f1efe9";
      ctx.lineWidth = Math.max(1, size * 0.03);
      ctx.fillText(text, 0, 0);
      ctx.strokeText(text, 0, 0);
      const half = Math.min(ctx.measureText(text).width, room) / 2;
      ctx.lineWidth = Math.max(2, h * 0.02);
      ctx.beginPath(); ctx.moveTo(-half * 1.02, size * 0.68); ctx.bezierCurveTo(-half * 0.4, size * 0.55, half * 0.3, size * 0.72, half * 1.05, size * 0.5); ctx.stroke();
      ctx.restore();
      // Quelques manques dans le blanc
      ctx.fillStyle = "#191919";
      for (let i = 0; i < 260; i++) ctx.fillRect(w * 0.15 + Math.random() * w * 0.7, h * 0.3 + Math.random() * h * 0.45, dpr, dpr);
      ctx.globalCompositeOperation = "source-over";
    };
    // La fenêtre s'ouvre après le montage : on peint dès que la couche a une taille, et quand la police est là.
    const watch = new ResizeObserver(paint);
    watch.observe(canvas);
    document.fonts?.ready.then(() => { painted = 0; paint(); });
    return () => watch.disconnect();
  }, [label]);

  // Le grattage
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !ready) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    let last: { x: number; y: number } | null = null;
    let checked = 0;
    // Les coins et les festons sont déjà transparents : on ne compte que le feutre réellement arraché.
    let base = -1;
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
    };
    // Le pinceau : un éclat (polygone irrégulier de 7 points) posé à chaque pas, comme la tranche d'une pièce
    const chip = (x: number, y: number) => {
      const r = canvas.height * 0.13;
      ctx.beginPath();
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + Math.random() * 0.5, d = r * (0.55 + Math.random() * 0.55); ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
      ctx.fill();
    };
    const scratch = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      ctx.globalCompositeOperation = "destination-out";
      const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (canvas.height * 0.05)));
      for (let i = 0; i <= steps; i++) chip(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    };
    const clearShare = () => {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) { total++; if (data[i] < 40) clear++; }
      return clear / total;
    };
    const cleared = () => { const now = clearShare(); return base >= 1 ? 1 : (now - base) / (1 - base); };
    const down = (e: PointerEvent) => {
      if (base < 0) base = clearShare();
      canvas.dataset.touched = "1"; canvas.setPointerCapture(e.pointerId); last = at(e); scratch(last, last);
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const p = at(e);
      scratch(last, p);
      last = p;
      onFlake?.(e.clientX, e.clientY);
      const now = performance.now();
      if (now - checked > 140) { checked = now; if (cleared() > 0.48) finish(); }
    };
    const up = () => { last = null; if (base >= 0 && cleared() > 0.48) finish(); };
    // Une seule fois : le dernier coup de doigt et le relâché peuvent tous deux franchir le seuil.
    let done = false;
    const finish = () => { if (done) return; done = true; setGone(true); window.setTimeout(onDone, 380); };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => { canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); };
  }, [ready, onDone, onFlake]);

  return <canvas ref={ref} aria-hidden className={`display absolute inset-0 h-full w-full touch-none select-none transition-opacity duration-300 ${ready ? "cursor-grab active:cursor-grabbing" : "cursor-wait"} ${gone ? "opacity-0" : ""}`} />;
}
