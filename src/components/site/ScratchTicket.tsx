"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { claimTicketAction, drawTicketAction, type ClaimState, type DrawState } from "@/lib/ticket/actions";
import { useLaunch } from "./LaunchContext";
import { useI18n } from "@/lib/i18n/client";

/**
 * Le ticket à gratter (demandé le 2026-12-04, « comme sur les sites américains ») : il s'ouvre une fois, quelques
 * secondes après l'arrivée ; on gratte, on voit son lot, on laisse son e-mail pour recevoir le code.
 * Refermé sans gratter, il reste accessible par un onglet rose sur le bord droit de l'écran.
 *
 * Le lot n'est pas choisi ici : `drawTicketAction` le tire sur le serveur à l'ouverture, et ce composant ne fait
 * que le cacher sous une couche à gratter. Lots, chances et textes : lib/content/ticket.ts.
 *
 * Mémoire du navigateur (`fools-ticket`) : « vu » (déjà ouvert une fois : on ne le rouvre plus tout seul),
 * « fini » (gain réclamé ou plus de ticket : plus rien ne s'affiche). `fools-promo` : le code gagné, que le
 * formulaire de paiement reprend tout seul quand la boutique vend.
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

export function ScratchTicket() {
  const pathname = usePathname();
  const launch = useLaunch();
  const { t, tr } = useI18n();
  const ticket = tr(TICKET);
  const dialog = useRef<HTMLDialogElement>(null);
  const confetti = useRef<ConfettiHandle>(null);
  const [stage, setStage] = useState<"idle" | "tab" | "done">("idle");
  const [open, setOpen] = useState(false);
  const [draw, setDraw] = useState<DrawState | null>(null);
  const [revealed, setRevealed] = useState(false);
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
  const reveal = () => {
    setRevealed(true);
    confetti.current?.burst(0.5, 0.46, 170, true);
    try { navigator.vibrate?.([40, 60, 120]); } catch { /* pas de vibreur */ }
  };

  return (
    <>
      {stage === "tab" && !open && (
        // L'onglet est tenu au bord de l'écran par cette enveloppe, pas par le bouton : `.btn-shine` (le reflet) met le
        // bouton en `position: relative`, ce qui l'emportait sur `fixed` — l'onglet tombait alors sous le pied de page,
        // étiré sur toute la largeur (« le ticket en bas du footer, c'est pas du tout esthétique », 2026-12-16).
        <div className="ticket-onglet fixed right-0 top-1/2 z-40">
          <button type="button" onClick={show} className="ticket-onglet-bouton btn-shine label block rounded-l-xl px-2.5 py-4 !text-[0.72rem] font-bold text-noir shadow-[0_6px_28px_rgb(255_47_146/0.55)]">
            <span className="[writing-mode:vertical-rl] rotate-180">{ticket.tab}</span>
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        onClose={() => { setOpen(false); if (read() === "fini") setStage("done"); }}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        aria-labelledby="ticket-titre"
        className="ticket-fenetre m-auto w-[min(27rem,calc(100vw-1.5rem))] max-w-none overflow-visible rounded-[1.6rem] p-[3px] text-white backdrop:bg-black/80 backdrop:backdrop-blur-[3px]"
      >
        {/* Le gros lot, en grand, HORS de la fenêtre et glissé derrière elle (demandé le 2026-12-04) : à sa droite sur
            ordinateur ; sur téléphone, où il n'y a pas de place à droite, il dépasse par le haut, côté droit. */}
        <div aria-hidden className={`ticket-gros-lot pointer-events-none absolute -top-[7.2rem] right-1 z-[-1] h-[13.5rem] w-[10.4rem] transition-[opacity,filter] duration-500 sm:left-[calc(100%-5.5rem)] sm:right-auto sm:top-[calc(50%-13rem)] sm:h-[26rem] sm:w-[20rem] ${revealed && draw?.ok ? (draw.prize === "pot" ? "ticket-gros-lot-gagne" : "opacity-45 grayscale") : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
          <img src={POT_BIG} alt="" className="h-full w-full object-contain drop-shadow-[0_18px_30px_rgb(0_0_0/0.6)]" />
        </div>
        {/* Le nom du gros lot, posé à côté du pot et non dessus : au-dessus de la fenêtre sur téléphone, sous le pot sur ordinateur */}
        <p aria-hidden className={`ticket-etiquette pointer-events-none absolute -top-[3.9rem] right-[11.4rem] grid whitespace-nowrap rounded-xl px-3 py-1.5 text-right leading-none text-noir transition-opacity duration-500 sm:left-[calc(100%+3.6rem)] sm:right-auto sm:top-[calc(50%+13.4rem)] sm:px-4 sm:py-2 sm:text-left ${revealed && draw?.ok && draw.prize !== "pot" ? "opacity-45" : ""}`}>
          <span className="label !text-[0.58rem] font-bold sm:!text-[0.66rem]">{ticket.jackpot}</span>
          <span className="display mt-1 text-[1rem] sm:text-[1.3rem]">{t(PRIZES.pot.big)}</span>
        </p>
        <div className="ticket-fond relative rounded-[1.45rem] p-5 sm:p-7">
          {/* Les paillettes et les confettis volent par-dessus tout, sans gêner les clics */}
          <Confetti ref={confetti} />
          <div className="flex items-start justify-between gap-4">
            <p className="label rounded-full bg-black/35 px-3 py-1 !text-[0.68rem] font-bold text-[#ffe066]">{ticket.eyebrow}</p>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={ticket.close} className="-m-2 grid h-9 w-9 place-items-center rounded-full text-white/80 hover:text-white">
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3 3l10 10M13 3 3 13" /></svg>
            </button>
          </div>
          <h2 id="ticket-titre" className="display mt-3 text-[clamp(1.7rem,6.6vw,2.35rem)] !leading-[0.93] [text-shadow:0_2px_0_rgb(0_0_0/0.25)]">
            {revealed && prize ? <>{ticket.titleWon[0]} <span className="ticket-or">{ticket.titleWon[1]}</span></> : <>{ticket.title[0]} <span className="ticket-or">{ticket.title[1]}</span></>}
          </h2>

          {/* Ce qu'il y a à gagner : les deux remises en vignettes. Le gros lot, lui, est le pot en grand, hors de la
              fenêtre (voir plus haut) : sa ligne n'est là que pour les lecteurs d'écran. */}
          <div className="relative mt-4">
            <ul aria-label={ticket.toWin} className="relative grid grid-cols-2 gap-2">
              {(Object.keys(PRIZES) as Prize[]).map((k) => {
                const mine = revealed && draw?.ok && draw.prize === k;
                if (k === "pot") return <li key={k} className="sr-only">{t(PRIZES[k].big)} {t(PRIZES[k].small)}</li>;
                return (
                  <li key={k} className={`relative grid justify-items-center gap-1 rounded-xl px-1.5 pb-2 pt-2.5 text-center transition-all duration-300 ${mine ? "ticket-jeton-gagne bg-[#ffe066] text-noir" : revealed ? "bg-black/25 opacity-45" : "bg-black/30"}`}>
                    <PrizeArt prize={k} className="h-14 w-14" />
                    <span className="label !text-[0.62rem] font-bold leading-tight">{t(PRIZES[k].small)}</span>
                  </li>
                );
              })}
            </ul>

          {/* Le ticket : le lot en dessous, le film doré à gratter par-dessus */}
          <div className={`ticket-carte relative z-[1] mt-4 overflow-hidden rounded-2xl bg-noir ${revealed ? "ticket-carte-gagnee" : ""}`}>
            <div className="flex items-center justify-between border-b border-dashed border-[#ffe066]/50 px-4 py-2">
              <span className="label !text-[0.62rem] text-[#ffe066]">FOOLS · N°001</span>
              <span className="label !text-[0.62rem] text-[#ffe066]">★ ★ ★</span>
            </div>
            <div className="relative aspect-[16/8]">
              <div aria-hidden={!revealed && Boolean(prize)} className={`absolute inset-0 grid place-content-center px-3 text-center ${revealed ? "ticket-lot" : ""}`}>
                {prize && draw?.ok ? (
                  <div className="flex items-center justify-center gap-3 sm:gap-4">
                    <PrizeArt prize={draw.prize} big className="h-[6.2rem] w-[6.2rem] shrink-0 sm:h-[7.2rem] sm:w-[7.2rem]" />
                    <div className="text-left">
                      <span className="label !text-[0.7rem] font-bold text-rose">{ticket.won}</span>
                      <strong className={`ticket-or display mt-1 block !leading-[0.9] ${draw.prize === "pot" ? "text-[clamp(1.5rem,7vw,2.1rem)]" : "text-[clamp(2.2rem,10.5vw,3.3rem)]"}`}>{t(prize.big)}</strong>
                      <span className="mt-1 block text-[0.95rem] font-semibold text-white">{t(prize.small)}</span>
                    </div>
                  </div>
                ) : draw && !draw.ok ? (
                  <span className="text-[0.95rem] text-white/80">{draw.reason === "limit" ? ticket.played : t("Le ticket n'a pas pu être chargé. Referme et réessaie.")}</span>
                ) : null}
              </div>
              {!revealed && !(draw && !draw.ok) && (
                <ScratchLayer ready={Boolean(prize)} label={ticket.scratch} onDone={reveal} onFlake={(x, y) => confetti.current?.flake(x, y)} />
              )}
            </div>
          </div>

          </div>

          {!revealed && prize && (
            <button type="button" onClick={reveal} className="mt-3 text-[0.8rem] text-white/80 underline underline-offset-4 hover:text-white">{ticket.skip}</button>
          )}

          {revealed && prize && (
            won ? (
              <div role="status" className="mt-5 rounded-xl bg-black/35 p-4 text-[0.95rem] leading-relaxed">
                {code && <p className="ticket-or display mb-2 text-[1.5rem] tracking-wide">{code}</p>}
                <p>{t(claim?.ok ? claim.message : code ? "C'est ton code. Il sera déjà saisi au moment de payer." : `Ton gain est réservé : le code arrive par e-mail${launch.open ? "." : ` le jour de la sortie (${launch.when}).`}`)}</p>
              </div>
            ) : (
              <form action={submit} className="mt-5">
                <label htmlFor="ticket-email" className="text-[0.95rem] font-semibold">{ticket.emailLabel}</label>
                {/* Un champ que seul un robot remplit */}
                <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
                  <input id="ticket-email" name="email" type="email" required autoComplete="email" inputMode="email" placeholder={t("toi@exemple.fr")} aria-describedby="ticket-etat" className="h-12 w-full min-w-0 shrink-0 rounded-btn border-2 sm:w-auto sm:flex-1 sm:shrink border-white/70 bg-white px-4 text-[1rem] text-noir placeholder:text-noir/45 focus:border-[#ffe066] focus:outline-none" />
                  <button type="submit" disabled={pending} className="ticket-bouton btn-shine label h-12 shrink-0 rounded-btn px-6 !text-[0.78rem] font-bold text-noir disabled:opacity-60">{pending ? "…" : ticket.submit}</button>
                </div>
                <p id="ticket-etat" aria-live="polite" className="mt-2 min-h-5 text-[0.85rem] font-semibold text-[#ffe066]">{claim && !claim.ok ? t(claim.message) : ""}</p>
              </form>
            )
          )}

          <p className="mt-3 text-[0.78rem] leading-relaxed text-white/75">
            {ticket.consent} <Link href={ticket.path} onClick={() => dialog.current?.close()} className="underline underline-offset-2 hover:text-white">{ticket.rules}</Link>
          </p>
        </div>
      </dialog>
    </>
  );
}

/** Une cocarde à pointes (étoile à 16 branches), tracée une fois. */
const BURST = Array.from({ length: 32 }, (_, k) => { const a = (k * Math.PI) / 16, r = k % 2 ? 41 : 50; return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`; }).join(" ");
const POT = "/bouffon/pre-workout-fools-detoure-400.webp";
const POT_BIG = "/bouffon/pre-workout-fools-detoure-800.webp";

/**
 * Le visuel d'un lot (demandé le 2026-12-04 : « des créas pour les lots ») : une cocarde rose pour −5 %, une
 * cocarde dorée pour −20 %, et le pot lui-même — le rendu du modèle 3D, pas une image inventée — barré d'un ruban
 * « offert » pour le gros lot. `big` : la version du gain, qui tourne doucement.
 */
function PrizeArt({ prize, big = false, className = "" }: { prize: Prize; big?: boolean; className?: string }) {
  const { t } = useI18n();
  if (prize === "pot") {
    return (
      <span aria-hidden className={`relative block ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- petit fichier fixe, déjà à la bonne taille */}
        <img src={POT} alt="" className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_10px_rgb(0_0_0/0.5)]" />
        <span className={`ticket-ruban absolute left-1/2 top-[58%] -translate-x-1/2 -rotate-12 whitespace-nowrap rounded-[3px] font-black uppercase text-noir ${big ? "px-2.5 py-0.5 text-[0.72rem]" : "px-1.5 py-px text-[0.5rem]"}`}>{t("Offert")}</span>
      </span>
    );
  }
  const gold = prize === "p20";
  return (
    <span aria-hidden className={`relative grid place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" className={`absolute inset-0 h-full w-full drop-shadow-[0_5px_8px_rgb(0_0_0/0.45)] ${big ? "ticket-cocarde" : ""}`}>
        <defs>
          <radialGradient id={`cocarde-${prize}`} cx="35%" cy="30%" r="80%">
            {gold ? <><stop offset="0" stopColor="#fffbe0" /><stop offset="0.45" stopColor="#ffd84d" /><stop offset="1" stopColor="#ff9d00" /></> : <><stop offset="0" stopColor="#ff9bd0" /><stop offset="0.45" stopColor="#ff2f92" /><stop offset="1" stopColor="#b00d63" /></>}
          </radialGradient>
        </defs>
        <polygon points={BURST} fill={`url(#cocarde-${prize})`} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="33" fill="none" stroke={gold ? "#b97a00" : "#fff"} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      </svg>
      <span className={`display relative !leading-none ${gold ? "text-noir" : "text-white"} ${big ? "text-[1.55rem]" : "text-[0.82rem]"}`}>{t(PRIZES[prize].big).replace(" ", "")}</span>
    </span>
  );
}

/** Les couleurs qui volent : le rose de la marque, de l'or, du blanc, et deux touches vives pour la fête. */
const COLORS = ["#ff2f92", "#ffe066", "#ffffff", "#ffb300", "#ff7ac1", "#37e6ff", "#9b5cff"];
const GOLD = ["#ffe066", "#ffb300", "#fff3b0", "#ffffff"];
type Bit = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; w: number; h: number; color: string; life: number; age: number };
export type ConfettiHandle = { burst: (x: number, y: number, n: number, big?: boolean) => void; flake: (x: number, y: number) => void };

/**
 * Une couche de particules par-dessus la fenêtre : les paillettes dorées qui sautent sous le doigt pendant qu'on
 * gratte (`flake`, en pixels de l'écran) et l'explosion de confettis au gain (`burst`, en fractions de la fenêtre).
 * Rien ne bouge pour qui a demandé moins d'animations.
 */
function Confetti({ ref }: { ref: React.Ref<ConfettiHandle> }) {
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
      bits.current = bits.current.filter((b) => b.age < b.life && b.y < height + 40);
      for (const b of bits.current) {
        b.age += dt; b.vy += 0.32 * dt; b.vx *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (b.life - b.age) / 18);
        ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.rot * 1.7)) + 1);
        ctx.restore();
      }
      if (bits.current.length) requestAnimationFrame(tick); else { running.current = false; ctx.clearRect(0, 0, width, height); }
    };
    requestAnimationFrame(tick);
  }, []);

  useImperativeHandle(ref, () => ({
    burst(fx, fy, n, big) {
      const el = canvas.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const { width, height } = el.getBoundingClientRect();
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2, speed = (big ? 5 : 3) + Math.random() * (big ? 11 : 5);
        bits.current.push({ x: fx * width, y: fy * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - (big ? 5 : 2), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, w: 5 + Math.random() * 7, h: 4 + Math.random() * 9, color: COLORS[i % COLORS.length], life: 90 + Math.random() * 70, age: 0 });
      }
      run();
    },
    flake(cx, cy) {
      const el = canvas.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = el.getBoundingClientRect();
      for (let i = 0; i < 3; i++) bits.current.push({ x: cx - r.left, y: cy - r.top, vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.6, w: 3 + Math.random() * 4, h: 3 + Math.random() * 4, color: GOLD[Math.floor(Math.random() * GOLD.length)], life: 34 + Math.random() * 22, age: 0 });
      run();
    },
  }), [run]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full" />;
}

/**
 * La couche à gratter : un film rose posé sur le lot, qu'on efface au doigt ou à la souris. Passé la moitié de
 * la surface, elle s'efface d'elle-même. `ready` : le lot est arrivé du serveur — avant, on ne gratte pas.
 */
function ScratchLayer({ ready, label, onDone, onFlake }: { ready: boolean; label: string; onDone: () => void; onFlake?: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [gone, setGone] = useState(false);

  // Le film : dégradé rose, reflets en biais, grain, et le mot au milieu.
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
      const film = ctx.createLinearGradient(0, 0, w, h);
      film.addColorStop(0, "#f5b301"); film.addColorStop(0.22, "#ffe066"); film.addColorStop(0.42, "#fff6c2"); film.addColorStop(0.58, "#ffcf33"); film.addColorStop(0.8, "#ff9d00"); film.addColorStop(1, "#ffd84d");
      ctx.fillStyle = film;
      ctx.fillRect(0, 0, w, h);
      // Reflets en biais
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = "#fff";
      for (let x = -h; x < w; x += 46 * dpr) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h * 0.6, 0); ctx.lineTo(x + h * 0.6 + 9 * dpr, 0); ctx.lineTo(x + 9 * dpr, h); ctx.fill(); }
      // Grain
      ctx.globalAlpha = 0.1;
      for (let i = 0; i < (w * h) / 900; i++) { ctx.fillStyle = i % 2 ? "#000" : "#fff"; ctx.fillRect(Math.random() * w, Math.random() * h, dpr, dpr); }
      ctx.globalAlpha = 1;
      // Des étoiles roses et blanches semées sur l'or
      const star = (cx: number, cy: number, r: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, d = k % 2 ? r * 0.28 : r; ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } ctx.fill(); };
      const spots = [[0.08, 0.22, 0.09], [0.9, 0.2, 0.11], [0.16, 0.8, 0.07], [0.84, 0.78, 0.09], [0.5, 0.14, 0.06], [0.7, 0.88, 0.05], [0.3, 0.9, 0.05]];
      spots.forEach(([fx, fy, fr], k) => star(fx * w, fy * h, fr * h, k % 2 ? "#ffffff" : "#ff2f92"));
      ctx.fillStyle = "#1a0410";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${Math.round(h * 0.22)}px ${getComputedStyle(canvas).fontFamily}`;
      ctx.fillText(label.toUpperCase(), w / 2, h / 2);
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
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
    };
    const scratch = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = canvas.height * 0.26;
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x + 0.01, to.y + 0.01); ctx.stroke();
    };
    const cleared = () => {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) { total++; if (data[i] < 40) clear++; }
      return clear / total;
    };
    const down = (e: PointerEvent) => { canvas.dataset.touched = "1"; canvas.setPointerCapture(e.pointerId); last = at(e); scratch(last, last); };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const p = at(e);
      scratch(last, p);
      last = p;
      onFlake?.(e.clientX, e.clientY);
      const now = performance.now();
      if (now - checked > 140) { checked = now; if (cleared() > 0.48) finish(); }
    };
    const up = () => { last = null; if (cleared() > 0.48) finish(); };
    const finish = () => { setGone(true); window.setTimeout(onDone, 380); };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => { canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); };
  }, [ready, onDone, onFlake]);

  return (
    <>
      <canvas ref={ref} aria-hidden className={`display absolute inset-0 h-full w-full touch-none select-none transition-opacity duration-300 ${ready ? "cursor-grab active:cursor-grabbing" : "cursor-wait"} ${gone ? "opacity-0" : ""}`} />
      {/* Le reflet qui balaie le film tant qu'on n'a pas commencé à gratter */}
      {!gone && <span aria-hidden className="ticket-brillance pointer-events-none absolute inset-0" />}
    </>
  );
}
