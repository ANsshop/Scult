"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./faux-rose.module.css";

export const META = {
  nom: "Le faux ticket rose",
  idee: "Le ticket s'ouvre en carte à gratter « girly » du faux site de l'intro ; on gratte, le rose glitche par bandes et révèle le vrai ticket FOOLS noir, le lot en énorme.",
};

/**
 * Piste « Le faux ticket rose » (2026-12-20) : la blague de l'intro, en petit. Deux couches exactement superposées :
 *  - dessous, le vrai ticket FOOLS, en HTML : noir, grain, Archivo Black blanc et rose, étiquettes mono, le lot énorme ;
 *  - dessus, le film : la même carte en version faux site rose (Pacifico, Quicksand, pot rose de l'intro), peinte
 *    une fois sur un canvas caché, puis recomposée en bandes horizontales. Gratter tue des cases de bande et fait
 *    glisser la bande par pas francs ; des barres roses pleines la traversent. Au gain, le reste du rose part comme
 *    l'intro : quatre passes, huit pas, quatre barres.
 * Chaque élément rose est peint à l'emplacement mesuré de son double noir : sous « Gratte. » en Pacifico, il y a
 * GRATTE. en Archivo Black ; sous le pot rose, le vrai pot.
 */

const ROSE = "#ff2e93";
const FRAMBOISE = "#b0246a";
const PAC = '"FauxRosePacifico", cursive';
const QS = '"FauxRoseQuicksand", "Trebuchet MS", sans-serif';
const PHOTO_ROSE = "/bouffon/hero-rose-mobile-780.webp";
const POT = "/bouffon/pre-workout-fools-detoure-400.webp";

/* Le glitch de l'intro (components/site/intro/script.ts) : décalages par pas, passes de chaque bande, barres. */
const SHIFT = [0.03, 0.05, 0.08, 0.11, 0.15, 0.2, 0.26, 0.34];
const PASSES = [2, 4, 0, 3, 4, 2, 1, 3, 4, 1, 2, 3];
const BARRES: [number, number, number, 1 | -1][] = [[12, 9, 0, -1], [21, 14, 40, 1], [46, 8, 190, -1], [58, 18, 260, 1], [69, 24, 330, 1], [88, 10, 440, -1]];
const PAS = 70; // ms par pas
const GLITCH_MS = PAS * 8;
const COLS = 14;
const SEUIL = 0.48;

type Rect = { x: number; y: number; w: number; h: number };
type Plan = { W: number; H: number; logo: Rect; etiquette: Rect; titre: Rect; lot: Rect; aGagner: Rect; puces: Rect[]; pied: number };
type Phase = "jeu" | "glitch" | "gagne";

/* Hasard fixe : mulberry32 */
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

const lent = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** La fenêtre du ticket. `gagnee` : l'état final, sans film. */
function Fenetre({ gagnee = false, lot = "p20" }: { gagnee?: boolean; lot?: Prize }) {
  const [phase, setPhase] = useState<Phase>(gagnee ? "gagne" : "jeu");
  const [email, setEmail] = useState("");
  const phaseRef = useRef(phase);
  const boite = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLSpanElement>(null);
  const etiquette = useRef<HTMLParagraphElement>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const aGagner = useRef<HTMLParagraphElement>(null);
  const puces = useRef<HTMLUListElement>(null);
  const pied = useRef<HTMLDivElement>(null);
  const revele = phase !== "jeu";
  const p = PRIZES[lot];

  const gagner = useCallback(() => {
    if (phaseRef.current !== "jeu") return;
    try { navigator.vibrate?.([40, 60, 120]); } catch { /* pas de vibreur */ }
    if (lent()) { phaseRef.current = "gagne"; setPhase("gagne"); return; }
    phaseRef.current = "glitch";
    setPhase("glitch");
    window.setTimeout(() => { phaseRef.current = "gagne"; setPhase("gagne"); }, GLITCH_MS + 40);
  }, []);

  // Les emplacements des éléments noirs, pour peindre leur double rose au même endroit
  const mesurer = useCallback((): Plan | null => {
    const b = boite.current?.getBoundingClientRect();
    if (!b || b.width < 2) return null;
    const r = (el: Element | null | undefined): Rect => {
      const q = el?.getBoundingClientRect();
      return q ? { x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height } : { x: 0, y: 0, w: 0, h: 0 };
    };
    return {
      W: b.width, H: b.height,
      logo: r(logo.current), etiquette: r(etiquette.current), titre: r(titre.current), lot: r(zone.current), aGagner: r(aGagner.current),
      puces: Array.from(puces.current?.children ?? []).map(r),
      pied: r(pied.current).y - 6,
    };
  }, []);

  const titreAvant = TICKET.title, titreApres = TICKET.titleWon;

  return (
    <div ref={boite} className={`relative w-[min(27rem,calc(100vw-1.5rem))] select-none overflow-hidden rounded-[1.5rem] bg-[#070707] text-[#f2f0ea] ${phase === "gagne" ? "" : "will-change-transform"} ${phase === "glitch" ? s.secoue : ""}`}>
      {/* — Le vrai ticket, dessous — */}
      <span aria-hidden className={s.grain} />
      <div className="relative px-4 pb-4 pt-3.5 sm:px-5">
        <div className="flex h-9 items-center gap-2.5 pr-10">
          <span ref={logo} className="inline-flex"><Wordmark className="h-[0.78rem] w-auto" /></span>
          <span aria-hidden className="h-3 w-px bg-white/25" />
          <p ref={etiquette} className="label !text-[0.64rem] font-bold text-rose">{TICKET.eyebrow}</p>
        </div>

        <h2 ref={titre} className="display mt-2 grid tracking-[-0.045em]">
          <span className="sr-only">{(revele ? titreApres : titreAvant).join(" ")}</span>
          <span aria-hidden className={`[grid-area:1/1] ${revele ? "invisible" : ""}`}>
            <span className="block text-[2.3rem] !leading-[0.9]">{titreAvant[0]}</span>
            <span className="mt-1 block text-[1.22rem] !leading-[0.95] text-rose">{titreAvant[1]}</span>
          </span>
          <span aria-hidden className={`[grid-area:1/1] ${revele ? "" : "invisible"}`}>
            <span className="block text-[2.3rem] !leading-[0.9]">{titreApres[0]}</span>
            <span className="block text-[2.3rem] !leading-[0.9] text-rose">{titreApres[1]}</span>
          </span>
        </h2>

        {/* Le lot : énorme, avec le vrai pot. Sous le film tant qu'on n'a pas gratté. */}
        <div ref={zone} aria-hidden={!revele} className="relative mt-3 h-[10.6rem] overflow-hidden rounded-[1.1rem] border border-white/15 bg-[#0e0e0e]">
          {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, détouré */}
          <img src={POT} alt="" className="absolute -bottom-9 -right-9 h-[12.5rem] w-auto rotate-[9deg]" />
          <div className={`relative flex h-full flex-col justify-center pl-4 ${phase === "glitch" ? s.entre : ""}`}>
            <span className="label w-max rounded-full bg-rose px-2.5 py-1 !text-[0.6rem] font-bold text-noir">{TICKET.won}</span>
            <Lot prize={lot} phase={phase} />
            <span className="label mt-1.5 !text-[0.62rem] font-bold text-[#d2cfc7]">{p.small}</span>
          </div>
        </div>

        <div className="mt-3">
          <p ref={aGagner} className="label !text-[0.6rem] font-bold text-[#8d8a83]">{TICKET.toWin}</p>
          <ul ref={puces} className="mt-1.5 grid grid-cols-[1fr_1fr_1.55fr] gap-2">
            {(["p5", "p20"] as const).map((k) => (
              <li key={k} className={`grid h-[4.1rem] content-center justify-items-center rounded-[0.75rem] border px-1 text-center ${revele && k === lot ? "border-rose bg-rose text-noir" : "border-white/15 bg-[#121212]"} ${revele && k !== lot ? "opacity-35" : ""}`}>
                <span className="display text-[1.4rem] !leading-none">{PRIZES[k].big}</span>
                <span className="label mt-1 whitespace-nowrap !text-[0.5rem] !tracking-[0.02em] font-bold">{PRIZES[k].small}</span>
              </li>
            ))}
            <li className={`flex h-[4.1rem] items-center gap-1 overflow-hidden rounded-[0.75rem] border pl-1 pr-1.5 ${revele && lot === "pot" ? "border-rose bg-rose text-noir" : "border-white/15 bg-[#121212]"} ${revele && lot !== "pot" ? "opacity-35" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, détouré */}
              <img src="/bouffon/pre-workout-fools-detoure-200.webp" alt="" className="h-[3.6rem] w-auto shrink-0" />
              <span className="grid min-w-0 leading-none">
                <span className={`label !text-[0.5rem] !tracking-[0.08em] font-bold ${revele && lot === "pot" ? "" : "text-rose"}`}>{TICKET.jackpot}</span>
                <span className="display mt-1 text-[0.86rem] !leading-[0.9]">{PRIZES.pot.big}</span>
                <span className="mt-0.5 text-[0.6rem] font-semibold leading-tight">{PRIZES.pot.small}</span>
              </span>
            </li>
          </ul>
        </div>

        {/* Le formulaire : là dès l'ouverture (la fenêtre ne change pas de taille au gain), inerte sous le film */}
        <div ref={pied} className="mt-3.5" inert={phase !== "gagne"}>
          <form onSubmit={(e) => e.preventDefault()}>
            <label htmlFor={`fr-email-${gagnee ? "g" : "d"}`} className="text-[0.88rem] font-semibold">{TICKET.emailLabel}</label>
            <input id={`fr-email-${gagnee ? "g" : "d"}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" placeholder="toi@exemple.fr" className="mt-1.5 h-11 w-full select-text rounded-[0.75rem] border border-white/25 bg-[#121212] px-3.5 text-[1rem] text-white placeholder:text-white/35 focus:outline-none focus-visible:border-rose" />
            <button type="submit" className="label mt-2 h-12 w-full rounded-full bg-rose !text-[0.76rem] font-bold text-noir active:scale-[0.98]">{TICKET.submit}</button>
          </form>
          <p className="mt-2.5 text-[0.7rem] leading-snug text-[#8d8a83]">
            {TICKET.consent} <a href={TICKET.path} className="font-semibold text-[#f2f0ea] underline decoration-rose decoration-2 underline-offset-2">{TICKET.rules}</a>
          </p>
        </div>
      </div>

      {/* — Le faux ticket rose, dessus — */}
      {phase !== "gagne" && (
        <>
          <Film mesurer={mesurer} declenche={phase === "glitch"} onSeuil={gagner} />
          <PiedRose pied={pied} boite={boite} part={phase === "glitch"} onTout={gagner} />
        </>
      )}

      {/* La croix : mignonne sur le rose, nette sur le noir */}
      <button type="button" aria-label={TICKET.close} className={`absolute right-3 top-3 z-30 grid h-10 w-10 place-items-center rounded-full ${revele ? "" : "bg-white/60"}`}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={revele ? "#f2f0ea" : FRAMBOISE} strokeWidth={revele ? 3 : 2.6} strokeLinecap={revele ? "square" : "round"} aria-hidden>
          <path d="M5 5 19 19M19 5 5 19" />
        </svg>
      </button>
    </div>
  );
}

/** Le lot en très grand. Son double rose saute au gain, puis reste posé de travers. */
function Lot({ prize, phase }: { prize: Prize; phase: Phase }) {
  const p = PRIZES[prize];
  const pot = prize === "pot";
  const taille = pot ? "text-[2.6rem] !leading-[0.86] max-w-[10rem]" : "text-[clamp(4.4rem,21vw,5.3rem)] !leading-[0.8]";
  const double = phase === "glitch" ? s.doubleSaute : phase === "gagne" ? s.doublePose : s.double;
  return (
    <strong className={`display relative mt-2 block tracking-[-0.06em] ${taille}`}>
      <span aria-hidden className={`absolute inset-0 text-rose ${double}`}>{p.big}</span>
      <span className="relative">{p.big}</span>
    </strong>
  );
}

/** Le pied du faux site : la pilule « Tout gratter d'un coup » et les mentions, en rose, posés sur le film. */
function PiedRose({ pied, boite, part, onTout }: { pied: RefObject<HTMLDivElement | null>; boite: RefObject<HTMLDivElement | null>; part: boolean; onTout: () => void }) {
  const [haut, setHaut] = useState<number | null>(null);
  useEffect(() => {
    const el = pied.current, b = boite.current;
    if (!el || !b) return;
    const caler = () => setHaut(el.getBoundingClientRect().top - b.getBoundingClientRect().top);
    caler();
    const watch = new ResizeObserver(caler);
    watch.observe(b);
    return () => watch.disconnect();
  }, [pied, boite]);
  return (
    <div className={`absolute inset-x-0 bottom-0 z-20 flex flex-col justify-center gap-5 px-4 pb-4 sm:px-5 ${s.quick} ${part ? s.part : ""}`} style={{ top: haut ?? "auto" }}>
      <button type="button" onClick={onTout} className={`mx-auto flex h-[3.3rem] w-full max-w-[21rem] items-center justify-center rounded-full text-[1.05rem] font-bold ${s.pilule}`}>
        {TICKET.skip}
      </button>
      <p className="text-center text-[0.72rem] font-semibold leading-snug" style={{ color: FRAMBOISE }}>
        {TICKET.consent} <a href={TICKET.path} className="font-bold underline underline-offset-2">{TICKET.rules}</a>
      </p>
    </div>
  );
}

type Bande = { y: number; h: number; vivant: boolean[]; off: number; jit: number; jitFin: number; passe: number; gagne: number[]; grattable: boolean };
type Barre = { y: number; h: number; x: number; w: number; fin: number };

/**
 * Le film : la carte rose, peinte une fois dans un canvas caché (`src`), recomposée en bandes dans le canvas visible.
 * On ne redessine que quand quelque chose bouge (un coup de doigt, un sursaut de bande, le gain).
 */
function Film({ mesurer, declenche, onSeuil }: { mesurer: () => Plan | null; declenche: boolean; onSeuil: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [peint, setPeint] = useState(false);
  const etat = useRef<{
    src: HTMLCanvasElement | null; dpr: number; W: number; H: number; colW: number;
    bandes: Bande[]; barres: Barre[]; total: number; tues: number; gain: number; raf: number; touche: boolean; fini: boolean;
  }>({ src: null, dpr: 1, W: 0, H: 0, colW: 0, bandes: [], barres: [], total: 1, tues: 0, gain: 0, raf: 0, touche: false, fini: false });
  const seuil = useRef(onSeuil);
  useEffect(() => { seuil.current = onSeuil; }, [onSeuil]);

  const dessiner = useCallback((now: number) => {
    const e = etat.current, c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx || !e.src) return;
    const { dpr, W, H, colW } = e;
    ctx.clearRect(0, 0, c.width, c.height);
    const t = e.gain ? now - e.gain : -1;
    const pas = t >= 0 ? Math.floor(t / PAS) : -1;
    for (const b of e.bandes) {
      let dx = b.off + (now < b.jitFin ? b.jit : 0);
      if (pas >= 0) {
        // Gain : la bande saute à chaque pas et s'éteint à sa passe (passe 0 : dès le départ)
        if (pas >= 8 || b.passe < Math.floor(pas / 2) + 1) continue;
        dx = b.off + b.gagne[pas];
      }
      const sy = Math.round(b.y * dpr), sh = Math.round((b.y + b.h) * dpr) - sy, ox = Math.round(dx * dpr);
      for (let c0 = 0; c0 < COLS;) {
        if (!b.vivant[c0]) { c0++; continue; }
        let c1 = c0;
        while (c1 < COLS && b.vivant[c1]) c1++;
        const sx = Math.round(c0 * colW * dpr), sw = Math.round(c1 * colW * dpr) - sx;
        ctx.drawImage(e.src, sx, sy, sw, sh, sx + ox, sy, sw, sh);
        c0 = c1;
      }
    }
    ctx.fillStyle = ROSE;
    for (const r of e.barres) if (now < r.fin) ctx.fillRect(Math.round(r.x * dpr), Math.round(r.y * dpr), Math.round(r.w * dpr), Math.round(r.h * dpr));
    if (t >= 0) {
      // Les barres pleines de l'intro : elles traversent la carte en cinq pas
      for (const [pos, ep, dep, sens] of BARRES) {
        const u = t - dep;
        if (u < 0 || u >= 240) continue;
        const f = Math.floor(u / 48) / 5;
        const x = sens > 0 ? -1.01 * W + f * 2.02 * W : 1.01 * W - f * 2.02 * W;
        ctx.fillRect(Math.round(x * dpr), Math.round((pos / 100) * H * dpr), Math.round(W * dpr), Math.round(ep * dpr));
      }
    }
  }, []);

  const boucle = useCallback((now: number) => {
    const e = etat.current;
    e.raf = 0;
    dessiner(now);
    e.barres = e.barres.filter((r) => now < r.fin);
    const encore = e.gain ? now - e.gain < GLITCH_MS : e.barres.length > 0 || e.bandes.some((b) => now < b.jitFin);
    if (encore) e.raf = requestAnimationFrame(boucle);
    else if (e.gain) ref.current?.getContext("2d")?.clearRect(0, 0, ref.current.width, ref.current.height);
  }, [dessiner]);

  const relancer = useCallback(() => {
    const e = etat.current;
    if (!e.raf) e.raf = requestAnimationFrame(boucle);
  }, [boucle]);

  // Peindre la carte rose (une fois, puis à chaque changement de taille tant qu'on n'a pas gratté)
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let vivant = true;
    const photo = new Image();
    photo.src = PHOTO_ROSE;
    const pret = Promise.all([
      photo.decode().catch(() => undefined),
      document.fonts?.load(`48px ${PAC}`).catch(() => undefined),
      document.fonts?.load(`700 16px ${QS}`).catch(() => undefined),
      document.fonts?.load(`600 16px ${QS}`).catch(() => undefined),
    ]);
    let taille = "";
    const peindre = async () => {
      await pret;
      const plan = mesurer();
      const e = etat.current;
      if (!vivant || !plan || e.touche || e.gain) return;
      const cle = `${Math.round(plan.W)}x${Math.round(plan.H)}`;
      if (cle === taille) return;
      taille = cle;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      c.width = Math.round(plan.W * dpr);
      c.height = Math.round(plan.H * dpr);
      e.src = peindreRose(plan, dpr, photo.naturalWidth ? photo : null);
      e.dpr = dpr; e.W = plan.W; e.H = plan.H; e.colW = plan.W / COLS;
      // Les bandes : hauteurs inégales, comme l'intro. Le pied (pilule, mentions) ne se gratte pas : il part au gain.
      const r = hasard(11);
      e.bandes = [];
      for (let y = 0, k = 0; y < plan.H; k++) {
        const h = Math.min(plan.H - y, 9 + Math.round(r() * 15));
        e.bandes.push({ y, h, vivant: Array(COLS).fill(true), off: 0, jit: 0, jitFin: 0, passe: PASSES[k % PASSES.length], gagne: SHIFT.map((v) => Math.round((r() - 0.5) * 2 * v * plan.W)), grattable: y + h / 2 < plan.pied });
        y += h;
      }
      e.total = e.bandes.filter((b) => b.grattable).length * COLS;
      e.tues = 0;
      dessiner(performance.now());
      setPeint(true);
    };
    peindre();
    const watch = new ResizeObserver(() => { peindre(); });
    watch.observe(c);
    return () => { vivant = false; watch.disconnect(); };
  }, [mesurer, dessiner]);

  // Le grattage
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let dernier: { x: number; y: number } | null = null;
    const at = (ev: PointerEvent) => { const q = c.getBoundingClientRect(); return { x: ev.clientX - q.left, y: ev.clientY - q.top }; };
    // Un coup de doigt : sur chaque bande touchée, une longueur de cases meurt (plus ou moins large selon la bande),
    // la bande glisse d'un pas franc et sursaute ; parfois une barre rose pleine la traverse.
    const coup = (x: number, y: number, now: number) => {
      const e = etat.current;
      let tue = 0;
      for (let i = 0; i < e.bandes.length; i++) {
        const b = e.bandes[i];
        // Un pouce, pas une pointe : ±22 px en hauteur, 18 à 40 px de chaque côté
        if (!b.grattable || b.y > y + 22 || b.y + b.h < y - 22) continue;
        const demi = 18 + Math.random() * 22;
        const c0 = Math.max(0, Math.floor((x - b.off - demi) / e.colW)), c1 = Math.min(COLS - 1, Math.floor((x - b.off + demi) / e.colW));
        let ici = false;
        for (let k = c0; k <= c1; k++) if (b.vivant[k]) { b.vivant[k] = false; e.tues++; tue++; ici = true; }
        if (!ici) continue;
        const sens = Math.random() < 0.5 ? -1 : 1;
        // Les voisines encaissent aussi : elles glissent d'un pas, sans perdre de cases
        for (const v of [e.bandes[i - 1], e.bandes[i + 1]]) if (v && v.grattable) { v.off = Math.max(-26, Math.min(26, v.off - sens * (2 + Math.round(Math.random() * 5)))); v.jit = sens * (6 + Math.random() * 14); v.jitFin = now + 50; }
        b.off = Math.max(-26, Math.min(26, b.off + sens * (2 + Math.round(Math.random() * 7))));
        b.jit = -sens * (10 + Math.random() * 26);
        b.jitFin = now + 60;
        if (Math.random() < 0.3) {
          const plein = Math.random() < 0.5;
          const gauche = Math.random() < 0.5;
          e.barres.push({ y: b.y + Math.random() * b.h, h: 2 + Math.round(Math.random() * 4), x: plein ? 0 : gauche ? 0 : x, w: plein ? e.W : gauche ? x : e.W - x, fin: now + 70 + Math.random() * 70 });
        }
      }
      return tue;
    };
    const trait = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const now = performance.now();
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 9));
      let tue = 0;
      for (let i = 0; i <= n; i++) tue += coup(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, now);
      if (tue) relancer();
      const e = etat.current;
      if (!e.fini && e.tues / e.total > SEUIL) { e.fini = true; seuil.current(); }
    };
    const down = (ev: PointerEvent) => {
      if (!etat.current.src || etat.current.gain) return;
      etat.current.touche = true;
      c.setPointerCapture(ev.pointerId);
      dernier = at(ev);
      trait(dernier, dernier);
    };
    const move = (ev: PointerEvent) => {
      if (!dernier) return;
      const p = at(ev);
      trait(dernier, p);
      dernier = p;
    };
    const up = () => { dernier = null; };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
    };
  }, [relancer]);

  // Le gain : le rose qui reste part d'un coup
  useEffect(() => {
    if (!declenche) return;
    const e = etat.current;
    e.fini = true;
    if (e.gain) return;
    e.gain = performance.now();
    relancer();
  }, [declenche, relancer]);

  useEffect(() => () => { const e = etat.current; if (e.raf) cancelAnimationFrame(e.raf); }, []);

  return <canvas ref={ref} aria-hidden className={`absolute inset-0 z-10 h-full w-full touch-none select-none ${peint ? "" : s.roseFond} ${declenche ? "pointer-events-none" : "cursor-grab active:cursor-grabbing"}`} />;
}

/* — La carte rose, peinte une fois — */

function pilule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2));
}

/** Un texte en Pacifico blanc, avec les deux ombres douces du titre de l'intro. */
function pacifico(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, taille: number) {
  ctx.font = `${taille}px ${PAC}`;
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(214, 51, 132, 0.5)"; ctx.shadowBlur = taille * 0.45; ctx.shadowOffsetY = taille * 0.12;
  ctx.fillText(texte, x, y);
  ctx.shadowColor = "rgba(255, 95, 168, 0.55)"; ctx.shadowBlur = 0; ctx.shadowOffsetY = Math.max(2, taille * 0.065);
  ctx.fillText(texte, x, y);
  ctx.shadowColor = "transparent"; ctx.shadowOffsetY = 0;
}

/** Réduit la taille d'un texte pour qu'il tienne dans `largeur`. */
function ajuste(ctx: CanvasRenderingContext2D, texte: string, police: (t: number) => string, taille: number, largeur: number) {
  ctx.font = police(taille);
  const m = ctx.measureText(texte).width;
  return m > largeur ? Math.floor((taille * largeur) / m) : taille;
}

function peindreRose(plan: Plan, dpr: number, photo: HTMLImageElement | null) {
  const src = document.createElement("canvas");
  src.width = Math.round(plan.W * dpr);
  src.height = Math.round(plan.H * dpr);
  const ctx = src.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const { W, H } = plan;
  ctx.textBaseline = "alphabetic";

  // Le fond du faux site
  const fond = ctx.createLinearGradient(0, 0, W * 0.28, H);
  fond.addColorStop(0, "#f9add4"); fond.addColorStop(0.48, "#fecce9"); fond.addColorStop(1, "#f8b5dc");
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, W, H);

  // En-tête : « Fools » en Pacifico là où est le wordmark, la pastille là où est l'étiquette
  ctx.textAlign = "left";
  pacifico(ctx, "Fools", plan.logo.x - 1, plan.logo.y + plan.logo.h + 6, 24);
  ctx.font = `700 11.5px ${QS}`;
  const eti = TICKET.eyebrow;
  const ew = ctx.measureText(eti).width + 22, ex = plan.etiquette.x - 4, ey = plan.etiquette.y + plan.etiquette.h / 2 - 13;
  ctx.fillStyle = "rgba(255,255,255,0.7)"; pilule(ctx, ex, ey, ew, 26, 13); ctx.fill();
  ctx.fillStyle = FRAMBOISE; ctx.fillText(eti, ex + 11, ey + 17.5);

  // Le titre, centré, à la mignonne
  ctx.textAlign = "center";
  const t = plan.titre, cx = W / 2;
  pacifico(ctx, TICKET.title[0], cx, t.y + t.h * 0.5, 42);
  const st = ajuste(ctx, TICKET.title[1], (n) => `700 ${n}px ${QS}`, 15.5, W - 40);
  ctx.font = `700 ${st}px ${QS}`;
  ctx.fillStyle = FRAMBOISE;
  ctx.fillText(TICKET.title[1], cx, t.y + t.h + 3);

  // La zone à gratter : une vitrine blanche, le pot rose de l'intro à droite, « Gratte ici » en Pacifico
  const z = plan.lot;
  ctx.save();
  pilule(ctx, z.x, z.y, z.w, z.h, 18);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.fillRect(z.x, z.y, z.w, z.h);
  if (photo) {
    // Le pot rose, ses pivoines et son nœud (photo de l'intro), calé à droite, fondu vers la gauche
    const sw = 560, sh = 640, sx = 110, sy = 520;
    const dh = z.h * 1.08, dw = (dh * sw) / sh, dx = z.x + z.w - dw + 10, dy = z.y + z.h - dh + 4;
    ctx.drawImage(photo, sx, sy, sw, sh, dx, dy, dw, dh);
    const fondu = ctx.createLinearGradient(dx, 0, dx + dw * 0.34, 0);
    fondu.addColorStop(0, "rgba(253,214,236,1)"); fondu.addColorStop(1, "rgba(253,214,236,0)");
    ctx.fillStyle = fondu;
    ctx.fillRect(dx - 1, z.y, dw * 0.34 + 1, z.h);
    ctx.fillStyle = "rgba(253,214,236,1)";
    ctx.fillRect(z.x, z.y, dx - z.x, z.h);
  }
  ctx.restore();
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  pilule(ctx, z.x + 6, z.y + 6, z.w - 12, z.h - 12, 13);
  ctx.stroke();
  ctx.restore();
  const gx = z.x + (z.w - z.h * 0.92) / 2 + 8;
  pacifico(ctx, TICKET.scratch, gx, z.y + z.h * 0.52, ajuste(ctx, TICKET.scratch, (n) => `${n}px ${PAC}`, 38, z.w - z.h * 0.92 - 10));
  ctx.font = `700 11px ${QS}`;
  ctx.fillStyle = FRAMBOISE;
  ctx.fillText("tout doux, avec le doigt", gx, z.y + z.h * 0.52 + 30);

  // Les lots, en pilules blanches
  const ag = plan.aGagner;
  ctx.textAlign = "left";
  ctx.font = `700 11px ${QS}`;
  ctx.fillStyle = FRAMBOISE;
  ctx.fillText(TICKET.toWin, ag.x, ag.y + ag.h - 1);
  const lots: { big: string; small: string }[] = [PRIZES.p5, PRIZES.p20, PRIZES.pot];
  plan.puces.forEach((r, i) => {
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    pilule(ctx, r.x, r.y, r.w, r.h, 20);
    ctx.fill();
    let tx = r.x + r.w / 2;
    if (i === 2 && photo) {
      // Le gros lot : une vignette du pot rose, à la place du vrai pot
      ctx.save();
      pilule(ctx, r.x + 5, r.y + 5, r.h - 10, r.h - 10, 14); ctx.clip();
      ctx.drawImage(photo, 200, 560, 380, 560, r.x + 5, r.y + 5, ((r.h - 10) * 380) / 560 * 1.47, r.h - 10);
      ctx.restore();
      tx = r.x + r.h + (r.w - r.h) / 2 - 4;
    }
    ctx.textAlign = "center";
    ctx.fillStyle = FRAMBOISE;
    const room = i === 2 ? r.w - r.h - 4 : r.w - 8;
    const big = ajuste(ctx, lots[i].big, (n) => `700 ${n}px ${QS}`, i === 2 ? 14 : 21, room);
    ctx.font = `700 ${big}px ${QS}`;
    ctx.fillText(lots[i].big, tx, r.y + r.h / 2 + (i === 2 ? 2 : 3));
    const sm = ajuste(ctx, lots[i].small, (n) => `600 ${n}px ${QS}`, 10, room);
    ctx.font = `600 ${sm}px ${QS}`;
    ctx.fillText(lots[i].small, tx, r.y + r.h / 2 + (i === 2 ? 16 : 19));
  });
  return src;
}

/** Le fond de la page : le voile du vrai ticket (noir à 85 %) posé sur le hero du site. */
function Voile({ titre, action, children }: { titre: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="relative isolate grid min-h-[100svh] place-items-center overflow-hidden px-3 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element -- fond fixe */}
      <img src="/bouffon/hero-dechirure-mobile-780.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-black/85" />
      <div className="absolute inset-x-3 top-2.5 flex items-center justify-between gap-3">
        <p className="label !text-[0.6rem] text-white/55">{titre}</p>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Proposition() {
  const [n, setN] = useState(0);
  return (
    <div className="grid md:grid-cols-2">
      <Voile titre="Démo · gratte au doigt" action={<button type="button" onClick={() => setN((v) => v + 1)} className="label rounded-full border border-white/30 px-3 py-1 !text-[0.6rem] text-white/80 hover:border-rose hover:text-rose">Rejouer</button>}>
        <Fenetre key={n} />
      </Voile>
      <Voile titre="Gagné · état final">
        <Fenetre gagnee />
      </Voile>
    </div>
  );
}
