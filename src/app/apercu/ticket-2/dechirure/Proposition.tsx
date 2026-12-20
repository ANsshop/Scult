"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { Button } from "@/components/ui/Button";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./dechirure.module.css";

export const META = {
  nom: "La déchirure",
  idee: "Le ticket est une feuille du papier rose du faux site : on la déchire au doigt, et au gain elle part en lambeaux sur l'affiche noire du bouffon, le lot en énorme.",
};

/** L'affiche sous le papier : la photo du hero « La déchirure » (noir et blanc + rose), déjà sur le site. */
const PHOTO = "/bouffon/hero-dechirure-mobile-780.webp";
const POT = "/bouffon/pre-workout-fools-detoure-400.webp";
/** Le rose du papier du faux site, tel qu'il est dans l'affiche du hero (plus chaud que le rose de la marque) */
const PAPIER = "#ef3f98";
const FIBRE = "#ffe3f0";
/** La part de papier à arracher avant que le ticket ne parte tout seul */
const SEUIL = 0.48;
/** Le rayon des coins de l'affiche (1,1 rem), en px CSS */
const COIN = 17.6;
const LARGEUR = "w-[min(27rem,calc(100vw-1.5rem))]";

/**
 * Page de travail (2026-12-20, après le refus du fanzine) : la piste « La déchirure ». Une démo qu'on gratte
 * vraiment, puis l'état gagné, figé, avec le formulaire. Rien n'est branché : le vrai tirage et l'e-mail restent
 * dans components/site/ScratchTicket.tsx.
 */
export function Proposition() {
  const [partie, setPartie] = useState(0);
  return (
    <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-start lg:justify-center">
      <section aria-label="Démo à gratter" className="w-full lg:w-auto">
        <p className="label mb-2 text-center text-[#8d8a83]">1 · À gratter</p>
        <Voile>
          <Fenetre key={partie} lot="p20" />
        </Voile>
        <div className="mt-3 flex justify-center">
          <button type="button" onClick={() => setPartie((n) => n + 1)} className="label rounded-full border border-white/30 px-4 py-2 !text-[0.66rem] text-white hover:border-[#ff2e93] hover:text-[#ff2e93]">
            Rejouer
          </button>
        </div>
      </section>
      <section aria-label="État gagné" className="w-full lg:w-auto">
        <p className="label mb-2 text-center text-[#8d8a83]">2 · Gagné</p>
        <Voile>
          <Fenetre lot="p20" gagne />
        </Voile>
      </section>
    </div>
  );
}

/** Le fond du vrai ticket : la page du site, sous un voile noir à 85 %. */
function Voile({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${s.voile} flex min-h-[100svh] items-center justify-center p-1.5 lg:min-h-[52rem] lg:w-[34rem] lg:rounded-[1.5rem]`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- décor de travail */}
      <img src="/bouffon/hero-dark-mobile-780.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      {children}
    </div>
  );
}

/** La fenêtre du ticket. `gagne` : figée à l'état gagné (lot visible, formulaire). */
function Fenetre({ lot, gagne = false }: { lot: Prize; gagne?: boolean }) {
  // boum : le papier vient de partir (anime le gain) ; ouvert : le lot est acquis (titre et formulaire changent)
  const [boum, setBoum] = useState(false);
  const [ouvert, setOuvert] = useState(gagne);
  const arracher = useRef<(() => void) | null>(null);

  const gain = useCallback(() => {
    setBoum(true);
    try { navigator.vibrate?.([30, 40, 90]); } catch { /* pas de vibreur */ }
    // Le titre et le formulaire changent une fois le coup encaissé, pas pendant
    window.setTimeout(() => setOuvert(true), 420);
  }, []);

  const titre = ouvert ? TICKET.titleWon : TICKET.title;
  const mien = ouvert ? lot : null;

  return (
    <div role="dialog" aria-labelledby={gagne ? "dechirure-titre-g" : "dechirure-titre"} className={`sombre ${s.fenetre} ${LARGEUR} ${boum ? s.boum : ""} px-4 pb-4 pt-3.5`}>
      <button type="button" aria-label={TICKET.close} className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center text-white hover:text-[#ff2e93]">
        <svg viewBox="0 0 24 24" className="h-[1.3rem] w-[1.3rem]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
          <path d="M5 5 19 19M19 5 5 19" />
        </svg>
      </button>
      <p className="label !text-[0.64rem] font-bold text-[#ff2e93]">{TICKET.eyebrow}</p>

      {/* Hauteur fixe : le ticket ne bouge pas quand le titre change */}
      <h2 id={gagne ? "dechirure-titre-g" : "dechirure-titre"} className="display mt-2 min-h-[5.55rem] pr-8">
        {ouvert ? (
          <>
            <span className="block text-[2.75rem]">{titre[0]}</span>
            <span className="mt-1 block text-[2.05rem] text-[#ff2e93]">{titre[1]}</span>
          </>
        ) : (
          <>
            <span className="block text-[2.75rem]">{titre[0]}</span>
            <span className="mt-1.5 block max-w-[14em] text-[1.42rem] !leading-[0.95] text-[#ff2e93]">{titre[1]}</span>
          </>
        )}
      </h2>

      <Lots mien={mien} />

      <div className={`${s.ticket} mt-3`}>
        <div className={s.affiche} aria-hidden={!ouvert && !boum}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe du site */}
          <img src={PHOTO} alt="" className={s.photo} decoding="async" />
          <span className={s.fondu} />
          <Wordmark className="absolute left-4 top-4 h-[0.62rem] w-auto text-white" />
          {/* Les barres passent sur la photo, jamais sur le lot (sinon le chiffre a l'air barré) */}
          <span className={`${s.barre} top-[17%] h-2.5`} />
          <span className={`${s.barre} top-[35%] h-6`} style={{ animationDelay: "70ms" }} />
          <Gain lot={lot} />
        </div>
        {!gagne && <Papier onGain={gain} arracher={arracher} />}
      </div>

      {/* Hauteur fixe aussi : « Tout gratter » laisse la place au formulaire sans que la fenêtre ne saute */}
      <div className="mt-3 flex min-h-[4.9rem] flex-col justify-center">
        {ouvert ? (
          <form onSubmit={(e) => e.preventDefault()}>
            <label htmlFor={gagne ? "dechirure-mail-g" : "dechirure-mail"} className="text-[0.88rem] font-semibold">{TICKET.emailLabel}</label>
            <div className="mt-1.5 flex gap-2">
              <input id={gagne ? "dechirure-mail-g" : "dechirure-mail"} type="email" autoComplete="email" inputMode="email" placeholder="toi@exemple.fr" className="input !h-12 min-w-0 flex-1 !rounded-full !px-3.5 !text-[1rem]" />
              <Button type="submit" className="!h-12 shrink-0 !px-3.5 !text-[0.68rem]">{TICKET.submit}</Button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => arracher.current?.()} className="label h-12 w-full rounded-full border border-white/40 px-5 !text-[0.7rem] font-bold text-white hover:border-[#ff2e93] hover:text-[#ff2e93]">
            {TICKET.skip}
          </button>
        )}
      </div>

      <p className="mt-2 text-[0.72rem] leading-snug text-[#8d8a83]">
        {TICKET.consent} <a href={TICKET.path} className="font-semibold text-white underline decoration-[#ff2e93] decoration-2 underline-offset-2">{TICKET.rules}</a>
      </p>
    </div>
  );
}

/** Les trois lots. Le gros lot a un filet rose ; gagné, le lot tiré passe en aplat rose et les autres pâlissent. */
function Lots({ mien }: { mien: Prize | null }) {
  const pale = (k: Prize) => (mien && mien !== k ? "opacity-35" : "");
  const plein = (k: Prize) => (mien === k ? "border-[#ff2e93] bg-[#ff2e93] text-[#070707]" : "border-white/15 bg-[#121212]");
  return (
    <div className="mt-2.5">
      <p id="dechirure-lots" className="label !text-[0.56rem] text-[#8d8a83]">{TICKET.toWin}</p>
      <ul aria-labelledby="dechirure-lots" className="mt-1 grid grid-cols-[1fr_1fr_1.75fr] gap-1.5">
        {(["p5", "p20"] as const).map((k) => (
          <li key={k} className={`grid content-center justify-items-center rounded-[var(--radius-chip)] border px-1 py-1.5 text-center transition-opacity ${plein(k)} ${pale(k)}`}>
            <span className="display text-[1.22rem] !leading-none">{PRIZES[k].big}</span>
            <span className="label mt-1 !text-[0.5rem] !tracking-[0.06em] leading-tight">{PRIZES[k].small}</span>
          </li>
        ))}
        <li className={`flex items-center gap-1 rounded-[var(--radius-chip)] border py-1 pl-1 pr-1.5 ${mien === "pot" ? plein("pot") : "border-[#ff2e93] bg-[#121212]"} ${pale("pot")}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- pot 3D détouré du site */}
          <img src={POT} alt="" className="h-[2.85rem] w-[1.95rem] shrink-0 object-contain" />
          <span className="grid min-w-0 leading-none">
            <span className={`label !text-[0.5rem] !tracking-[0.08em] ${mien === "pot" ? "" : "text-[#ff2e93]"}`}>{TICKET.jackpot}</span>
            <span className="display mt-0.5 text-[0.84rem] !leading-[0.92]">{PRIZES.pot.big}</span>
            <span className="mt-0.5 text-[0.6rem] font-medium leading-tight opacity-80">{PRIZES.pot.small}</span>
          </span>
        </li>
      </ul>
    </div>
  );
}

/** Le lot imprimé sur l'affiche, en énorme. Deux tranches roses du chiffre font le glitch du gain. */
function Gain({ lot }: { lot: Prize }) {
  const p = PRIZES[lot];
  const etiquette = <span className="label inline-block rounded-full bg-[#ff2e93] px-2.5 py-1 !text-[0.58rem] font-bold text-[#070707]">{TICKET.won}</span>;
  if (lot === "pot") {
    return (
      <div className="absolute inset-x-4 bottom-3.5 z-[2]">
        {/* eslint-disable-next-line @next/next/no-img-element -- pot 3D détouré du site */}
        <img src={POT} alt="" className="absolute -top-[7.2rem] right-0 h-[9rem] w-auto" />
        <div className={s.lot}>
          {etiquette}
          <Chiffre texte={p.big} className="mt-2 max-w-[7em] text-[2.9rem] !leading-[0.84]" />
          <span className="label mt-1.5 block !text-[0.66rem] text-white">{p.small}</span>
        </div>
      </div>
    );
  }
  // « −20 % » : le nombre en blanc, le « % » en rose, comme les titres du site
  const [, nombre, reste] = /^(.*?)\s?(%)$/.exec(p.big) ?? [p.big, p.big, ""];
  return (
    <div className="absolute inset-x-4 bottom-3 z-[2]">
      <div className={s.lot}>
        {etiquette}
        <Chiffre texte={nombre} reste={reste} className="mt-1 text-[5.2rem] !leading-[0.8] tracking-[-0.05em]" />
        <span className="label mt-1.5 block !text-[0.68rem] text-white">{p.small}</span>
      </div>
    </div>
  );
}

function Chiffre({ texte, reste = "", className }: { texte: string; reste?: string; className: string }) {
  const tranches = ["inset(14% 0 58% 0)", "inset(60% 0 14% 0)"];
  return (
    <strong className={`display relative block whitespace-nowrap text-white ${className}`}>
      {texte}{reste && <span className="ml-[0.08em] text-[#ff2e93]">{reste}</span>}
      {tranches.map((clip) => (
        <span key={clip} aria-hidden className={s.tranche} style={{ clipPath: clip }}>{texte}{reste && <span className="ml-[0.08em]">{reste}</span>}</span>
      ))}
    </strong>
  );
}

/* ——— Le papier ——— */

type Pt = [number, number];
const hasard = (a: number, b: number) => a + Math.random() * (b - a);

/** Un polygone déchiré autour de (x, y) : un bord qui ondule, des fibres qui accrochent, jamais un rond. */
function dechire(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const n = 26, p1 = hasard(0, 6.3), p2 = hasard(0, 6.3);
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    let d = 0.9 + 0.13 * Math.sin(a * 2 + p1) + 0.07 * Math.sin(a * 5 + p2) + hasard(-0.07, 0.07);
    if (Math.random() < 0.12) d *= hasard(1.12, 1.3);
    ctx.lineTo(x + Math.cos(a) * r * d, y + Math.sin(a) * r * d);
  }
  ctx.closePath();
  ctx.fill();
}

/** Le chemin des coins arrondis de l'affiche, pour que le papier ait la même forme */
function arrondi(ctx: CanvasRenderingContext2D, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, h, r); ctx.arcTo(w, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
}

/** Un petit cœur au trait, comme ceux du faux site */
function coeur(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + t * 0.35);
  ctx.bezierCurveTo(x, y, x - t * 0.5, y - t * 0.05, x - t * 0.5, y + t * 0.3);
  ctx.bezierCurveTo(x - t * 0.5, y + t * 0.6, x - t * 0.1, y + t * 0.8, x, y + t);
  ctx.bezierCurveTo(x + t * 0.1, y + t * 0.8, x + t * 0.5, y + t * 0.6, x + t * 0.5, y + t * 0.3);
  ctx.bezierCurveTo(x + t * 0.5, y - t * 0.05, x, y, x, y + t * 0.35);
  ctx.fill();
}

/**
 * Le papier lui-même : un morceau du papier froissé de l'affiche du hero « La déchirure » (le bord droit,
 * sans bouffon ni pot), couché à l'horizontale. C'est le même papier que celui que le bouffon crève sur l'accueil.
 */
const TEXTURE = { src: "/bouffon/hero-dechirure-desktop-2688.webp", x: 2405, y: 730, w: 283, h: 500 };
let texture: HTMLImageElement | null = null;
function chargerTexture(): Promise<HTMLImageElement> {
  if (!texture) { texture = new Image(); texture.src = TEXTURE.src; }
  const img = texture;
  return img.complete && img.naturalWidth ? Promise.resolve(img) : img.decode().then(() => img);
}

/** Peint la feuille rose du faux site, une fois, à la taille du canvas. */
function peindre(canvas: HTMLCanvasElement, dpr: number, texte: string) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  arrondi(ctx, w, h, COIN * dpr);
  ctx.clip();
  ctx.fillStyle = PAPIER;
  ctx.fillRect(0, 0, w, h);

  // Le froissé : la photo du papier, couchée, deux fois (la seconde en miroir) pour ne pas trop l'agrandir.
  // La couture tombe au milieu, sous « Gratte ici ». En attendant la photo : l'aplat.
  if (texture?.complete && texture.naturalWidth) {
    const k = w / TEXTURE.h; // la longueur de la bande couvre la largeur du ticket
    const bande = Math.min(TEXTURE.w * k, h); // épaisseur d'une bande à l'écran
    for (const miroir of [false, true]) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      if (miroir) ctx.scale(1, -1);
      ctx.rotate(-Math.PI / 2);
      // Après le quart de tour : x va vers le haut de l'écran, y vers la droite. La bande va du milieu vers le bas.
      ctx.drawImage(texture, TEXTURE.x + TEXTURE.w - bande / k, TEXTURE.y, bande / k, TEXTURE.h, -bande, -w / 2, bande, w);
      ctx.restore();
    }
  }
  // Un grain fin, à la résolution de l'écran : la texture agrandie reste nette
  const tuile = document.createElement("canvas");
  tuile.width = tuile.height = 96;
  const tc = tuile.getContext("2d");
  if (tc) {
    const img = tc.createImageData(96, 96);
    for (let p = 0; p < img.data.length; p += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      img.data[p] = img.data[p + 1] = img.data[p + 2] = v;
      img.data[p + 3] = Math.random() * 34;
    }
    tc.putImageData(img, 0, 0);
    const motif = ctx.createPattern(tuile, "repeat");
    if (motif) { ctx.fillStyle = motif; ctx.fillRect(0, 0, w, h); }
  }

  // Le faux site : son logo et « Gratte ici » en Pacifico blanc, l'ombre dure rose foncé, deux cœurs
  ctx.textBaseline = "middle";
  ctx.font = `${Math.round(19 * dpr)}px Pacifico, cursive`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Fools", 16 * dpr, 24 * dpr);
  ctx.save();
  ctx.translate(w / 2, h * 0.5);
  ctx.rotate((-6 * Math.PI) / 180);
  let taille = h * 0.21;
  ctx.font = `${Math.round(taille)}px Pacifico, cursive`;
  const place = w * 0.74, mesure = ctx.measureText(texte).width;
  if (mesure > place) { taille *= place / mesure; ctx.font = `${Math.round(taille)}px Pacifico, cursive`; }
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(150,16,82,0.55)";
  ctx.fillText(texte, 0, taille * 0.07);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(texte, 0, 0);
  const demi = Math.min(ctx.measureText(texte).width, place) / 2;
  coeur(ctx, demi + taille * 0.32, -taille * 0.55, taille * 0.3);
  coeur(ctx, -demi - taille * 0.2, taille * 0.35, taille * 0.2);
  ctx.restore();
  ctx.restore();
}

type Lambeau = { el: HTMLCanvasElement; ox: number; oy: number; dx: number; dy: number; rot: number; delai: number; duree: number };

/**
 * Le papier qui couvre l'affiche. On le déchire au doigt ; passé le seuil (ou sur « Tout gratter »), ce qu'il en
 * reste est découpé en lambeaux, en étoile depuis le centre comme sous un coup de poing, et ils s'envolent.
 */
function Papier({ onGain, arracher }: { onGain: () => void; arracher: React.RefObject<(() => void) | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const vol = useRef<HTMLDivElement>(null);
  const fini = useRef(false);

  const partir = useCallback(() => {
    const canvas = ref.current, boite = vol.current;
    if (!canvas || !boite || fini.current) return;
    fini.current = true;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calme) {
      for (const l of lambeaux(canvas)) {
        boite.appendChild(l.el);
        l.el.animate(
          [
            // Arrachés vers nous : ils grossissent en partant, comme sous le poing du hero
            { transform: "translate3d(0,0,0) rotate(0deg) scale(1)", opacity: 1 },
            { transform: `translate3d(${l.dx * 0.42}px,${l.dy * 0.42}px,0) rotate(${l.rot * 0.4}deg) scale(1.14)`, opacity: 1, offset: 0.22 },
            { transform: `translate3d(${l.dx}px,${l.dy + 70}px,0) rotate(${l.rot}deg) scale(1.32)`, opacity: 1, offset: 0.7 },
            { transform: `translate3d(${l.dx * 1.15}px,${l.dy * 1.15 + 110}px,0) rotate(${l.rot * 1.15}deg) scale(1.38)`, opacity: 0 },
          ],
          { duration: l.duree, delay: l.delai, easing: "cubic-bezier(0.12, 0.7, 0.3, 1)", fill: "both" },
        ).finished.then(() => l.el.remove(), () => l.el.remove());
      }
    }
    canvas.style.visibility = "hidden";
    onGain();
  }, [onGain]);

  useEffect(() => { arracher.current = partir; }, [arracher, partir]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let peint = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const peinture = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 2 || peint === Math.round(width) || canvas.dataset.touche) return;
      peint = Math.round(width);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      peindre(canvas, dpr, TICKET.scratch);
    };
    const suivi = new ResizeObserver(peinture);
    suivi.observe(canvas);
    // Pacifico doit être chargée avant d'écrire sur le papier (on repeint tant que personne n'a gratté)
    document.fonts?.load("40px Pacifico").then(() => { peint = 0; peinture(); }, () => {});
    // Et la photo du papier, dès qu'elle est là (tant que personne n'a gratté)
    chargerTexture().then(() => { peint = 0; peinture(); }, () => {});

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return () => suivi.disconnect();
    let dernier: Pt | null = null, vu = 0, base = -1;
    const at = (e: PointerEvent): Pt => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
    };
    // Un coup de doigt : l'ombre du bord soulevé, la fibre blanche du papier, puis le trou
    const coup = ([x, y]: Pt) => {
      const r = canvas.height * 0.1;
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "rgba(60,0,30,0.09)"; dechire(ctx, x, y, r * 1.42);
      ctx.fillStyle = FIBRE; dechire(ctx, x, y, r * 1.14);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000"; dechire(ctx, x, y, r);
      ctx.globalCompositeOperation = "source-over";
    };
    const trait = (a: Pt, b: Pt) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (canvas.height * 0.045)));
      for (let i = 1; i <= n; i++) coup([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
    };
    const part = () => {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let vide = 0, tout = 0;
      for (let i = 3; i < d.length; i += 4 * 23) { tout++; if (d[i] < 40) vide++; }
      return vide / tout;
    };
    const arrache = () => (base >= 1 ? 1 : (part() - base) / (1 - base));
    const down = (e: PointerEvent) => {
      if (fini.current) return;
      if (base < 0) base = part();
      canvas.dataset.touche = "1";
      canvas.setPointerCapture(e.pointerId);
      dernier = at(e);
      coup(dernier);
    };
    const move = (e: PointerEvent) => {
      if (!dernier || fini.current) return;
      const p = at(e);
      trait(dernier, p);
      dernier = p;
      const now = performance.now();
      if (now - vu > 140) { vu = now; if (arrache() > SEUIL) partir(); }
    };
    const up = () => { dernier = null; if (base >= 0 && !fini.current && arrache() > SEUIL) partir(); };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      suivi.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [partir]);

  return (
    <>
      <canvas ref={ref} aria-hidden data-papier className={`${s.papier} cursor-grab active:cursor-grabbing`} />
      <div ref={vol} aria-hidden className={s.lambeaux} />
    </>
  );
}

/** Découpe ce qui reste du papier en lambeaux : des rayons déchirés depuis un point près du centre. */
function lambeaux(src: HTMLCanvasElement): Lambeau[] {
  const W = src.width, H = src.height;
  const dpr = W / src.getBoundingClientRect().width || 1;
  const C: Pt = [W * hasard(0.42, 0.58), H * hasard(0.42, 0.58)];
  const K = 9;
  const depart = hasard(0, Math.PI * 2);
  const angles = Array.from({ length: K }, (_, i) => depart + ((i + hasard(-0.25, 0.25)) * Math.PI * 2) / K);
  // Où le rayon sort du rectangle
  const bord = (a: number): Pt => {
    const cx = Math.cos(a), cy = Math.sin(a);
    const t = Math.min(cx > 0 ? (W - C[0]) / cx : cx < 0 ? -C[0] / cx : Infinity, cy > 0 ? (H - C[1]) / cy : cy < 0 ? -C[1] / cy : Infinity);
    return [C[0] + cx * t, C[1] + cy * t];
  };
  // Chaque rayon est une ligne déchirée, partagée par les deux lambeaux voisins
  const rayons: Pt[][] = angles.map((a) => {
    const fin = bord(a), long = Math.hypot(fin[0] - C[0], fin[1] - C[1]);
    const px = -Math.sin(a), py = Math.cos(a);
    const pts: Pt[] = [C];
    // Le bord dévie au hasard, sans jamais revenir en dents de scie régulières
    let ecart = 0;
    for (let d = hasard(5, 12) * dpr; d < long - 4 * dpr; d += hasard(4, 13) * dpr) {
      ecart = Math.max(-9 * dpr, Math.min(9 * dpr, ecart + hasard(-3.2, 3.2) * dpr));
      const pointe = Math.random() < 0.1 ? hasard(-4, 4) * dpr : 0;
      const t = d / long;
      pts.push([C[0] + (fin[0] - C[0]) * t + px * (ecart + pointe), C[1] + (fin[1] - C[1]) * t + py * (ecart + pointe)]);
    }
    pts.push(fin);
    return pts;
  });
  const coins: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]];
  const rel = (p: Pt, a0: number) => { let a = Math.atan2(p[1] - C[1], p[0] - C[0]) - a0; while (a < 0) a += Math.PI * 2; while (a >= Math.PI * 2) a -= Math.PI * 2; return a; };

  return angles.map((a0, i) => {
    const a1 = angles[(i + 1) % K];
    const ouverture = rel(bord(a1), a0);
    const entre = coins.filter((c) => rel(c, a0) > 0 && rel(c, a0) < ouverture).sort((p, q) => rel(p, a0) - rel(q, a0));
    const poly: Pt[] = [...rayons[i], ...entre, ...[...rayons[(i + 1) % K]].reverse()];
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const bx = Math.max(0, Math.floor(Math.min(...xs)) - 4), by = Math.max(0, Math.floor(Math.min(...ys)) - 4);
    const bw = Math.min(W, Math.ceil(Math.max(...xs)) + 4) - bx, bh = Math.min(H, Math.ceil(Math.max(...ys)) + 4) - by;
    const el = document.createElement("canvas");
    el.width = Math.max(1, bw); el.height = Math.max(1, bh);
    el.style.left = `${bx / dpr}px`; el.style.top = `${by / dpr}px`;
    el.style.width = `${bw / dpr}px`; el.style.height = `${bh / dpr}px`;
    const ctx = el.getContext("2d");
    if (ctx) {
      ctx.translate(-bx, -by);
      ctx.beginPath(); poly.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath();
      ctx.clip();
      ctx.drawImage(src, 0, 0);
      // La fibre blanche le long des nouvelles déchirures, seulement là où il reste du papier
      ctx.globalCompositeOperation = "source-atop";
      ctx.strokeStyle = FIBRE; ctx.lineWidth = 3.2 * dpr; ctx.lineJoin = "miter";
      for (const r of [rayons[i], rayons[(i + 1) % K]]) { ctx.beginPath(); r.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); }
    }
    // Le lambeau part dans l'axe de son milieu, tourne et tombe un peu
    const mx = xs.reduce((t, x) => t + x, 0) / xs.length, my = ys.reduce((t, y) => t + y, 0) / ys.length;
    let ux = mx - C[0], uy = my - C[1];
    const nu = Math.hypot(ux, uy) || 1; ux /= nu; uy /= nu;
    const loin = hasard(150, 260);
    el.style.transformOrigin = `${(mx - bx) / dpr}px ${(my - by) / dpr}px`;
    return { el, ox: mx, oy: my, dx: ux * loin, dy: uy * loin, rot: (Math.random() < 0.5 ? -1 : 1) * hasard(24, 70), delai: 50 + i * 16, duree: hasard(620, 820) };
  });
}
