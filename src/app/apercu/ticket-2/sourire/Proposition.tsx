"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import s from "./sourire.module.css";

export const META = {
  nom: "Le sourire",
  idee: "Le sourire chromé de la marque, en très grand sur un ticket noir, la bouche ouverte : on gratte la bande blanche coincée entre les dents ; au gain, la bouche mord d'un coup sec, se découpe en bandes comme l'intro, trois barres roses la traversent, et elle se rouvre plus grand sur le lot.",
};

const SOURIRE = "/brand/sourire-chrome.webp";
const POT = "/bouffon/pre-workout-fools-detoure-200.webp";

/* Repère de l'image du sourire : 921 × 370. La scène ajoute 125 unités au-dessus et au-dessous (921 × 620). */
const W = 921, H = 370, MARGE = 125, SCENE_H = 620;
/** Ouverture pendant le grattage (unités de l'image) ; gagnée, elle passe à 250 (sourire.module.css). */
const OUVERT = 200;
/** La ligne où les dents du haut rencontrent celles du bas, relevée sur l'image. */
const MORSURE: [number, number][] = [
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
/* Les deux mâchoires : la même image, découpée le long de la morsure */
const CLIP_HAUT = `polygon(0% 0%, 100% 0%, ${[...MORSURE].reverse().map(([x, y]) => pct(x, y)).join(", ")})`;
const CLIP_BAS = `polygon(${MORSURE.map(([x, y]) => pct(x, y)).join(", ")}, 100% 100%, 0% 100%)`;

/** Les bandes de la bouche fermée pendant la morsure : haut et bas (en % de la bouche) et leurs sauts en X, par pas. */
const TRANCHES: { de: number; a: number; x: [number, number, number, number] }[] = [
  { de: 0, a: 19, x: [-5, 3, -1.5, 1] },
  { de: 19, a: 36, x: [4, -6, 2.5, -1] },
  { de: 36, a: 49, x: [-8, 5, -3, 0] },
  { de: 49, a: 61, x: [7, -3, 4, -1.5] },
  { de: 61, a: 78, x: [-3, 7, -2, 1] },
  { de: 78, a: 100, x: [5, -4, 1.5, 0] },
];

/** Les cases de la bande où l'on compte le grattage (repère de la scène), sans les bouts cachés hors du ticket. */
const PAS = 12;
const CASES: [number, number][] = [];
for (let x = 70; x <= W - 70; x += PAS)
  for (let y = 0; y <= SCENE_H; y += PAS) if (Math.abs(y - MARGE - yMorsure(x)) < OUVERT / 2 - 12) CASES.push([x, y]);
/** Gratté à ce point, le lot sort. */
const SEUIL = 0.48;

type Etat = "jeu" | "gagne";

/** Le ticket. `initial="gagne"` : l'état gagné, fixe (sans animation). */
function Ticket({ initial = "jeu", prize = "p20" }: { initial?: Etat; prize?: Prize }) {
  const [etat, setEtat] = useState<Etat>(initial);
  const [anim, setAnim] = useState(false);
  const [titreGagne, setTitreGagne] = useState(initial === "gagne");
  const [film, setFilm] = useState(initial === "jeu");
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fini = useRef(initial === "gagne");

  const gagner = useCallback(() => {
    if (fini.current) return;
    fini.current = true;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { navigator.vibrate?.([30, 50, 70]); } catch { /* pas de vibreur */ }
    if (calme) { setEtat("gagne"); setTitreGagne(true); setFilm(false); return; }
    // D'abord la morsure seule (une classe, rien à remettre en page) ; quand les dents se touchent, la fenêtre passe
    // à l'état gagné en un seul rendu (titre, lots, formulaire) ; le film part une fois la morsure jouée.
    setAnim(true);
    window.setTimeout(() => { setEtat("gagne"); setTitreGagne(true); }, 90);
    window.setTimeout(() => setFilm(false), 700);
  }, []);

  // Le film blanc entre les dents, peint une fois à la taille de la scène
  useEffect(() => {
    const el = canvas.current;
    if (!el || !film) return;
    let peint = 0;
    const peindre = () => {
      const { width, height } = el.getBoundingClientRect();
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
      // « GRATTE ICI » posé lettre par lettre sur la courbe du sourire
      const texte = TICKET.scratch.toUpperCase();
      const taille = 104 * sx;
      ctx.font = `italic 800 ${taille}px ${getComputedStyle(el).fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const espace = 0.01 * taille;
      const largeurs = [...texte].map((c) => ctx.measureText(c).width + espace);
      const total = largeurs.reduce((a, b) => a + b, 0);
      let x = W / 2 * sx - total / 2;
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
    document.fonts?.ready.then(() => { peint = 0; peindre(); });
    return () => veille.disconnect();
  }, [film]);

  // Le grattage au doigt ou à la souris, sur toute la scène
  useEffect(() => {
    const zone = scene.current, el = canvas.current;
    if (!zone || !el || !film) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let dernier: { x: number; y: number } | null = null;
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
    const gratte = () => n / CASES.length;
    const bas = (e: PointerEvent) => {
      if (fini.current) return;
      el.dataset.touche = "1";
      zone.setPointerCapture(e.pointerId);
      dernier = point(e);
      trait(dernier, dernier);
    };
    const bouge = (e: PointerEvent) => {
      if (!dernier || fini.current) return;
      const p = point(e);
      trait(dernier, p);
      dernier = p;
      if (gratte() > SEUIL) gagner();
    };
    const haut = () => { if (!dernier) return; dernier = null; if (gratte() > SEUIL) gagner(); };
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
  }, [film, gagner]);

  const gagne = etat === "gagne";
  const titre = titreGagne ? TICKET.titleWon : TICKET.title;

  return (
    <div
      data-etat={etat}
      className={`relative w-[min(27rem,calc(100vw-1.5rem))] overflow-hidden rounded-[var(--radius-card)] border border-white/15 bg-[#070707] text-[#f2f0ea] ${initial === "jeu" ? s.jeu : ""} ${anim ? s.anim : ""}`}
    >
      <span aria-hidden className={s.grain} />
      <div className="relative px-4 pb-4 pt-3 sm:px-5">
        <div className="flex items-center justify-between">
          <p className="label font-bold text-rose">{TICKET.eyebrow}</p>
          <button type="button" aria-label={TICKET.close} className="-mr-2 grid h-10 w-10 place-items-center text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>

        {/* Le titre comme celui du hero : condensé italique, blanc puis rose */}
        <h2 data-titre className="affiche relative z-10 -mt-1">
          <span className={`block text-white ${titreGagne ? "text-[2.5rem]" : "text-[3.6rem] !leading-[0.86]"}`}>{titre[0]}</span>
          <span data-rose className={`block text-rose ${titreGagne ? "text-[2.5rem]" : "mt-0.5 text-[2.05rem] !leading-[0.9]"}`}>{titre[1]}</span>
        </h2>

        {/* La scène : le lot, le film à gratter, les deux mâchoires par-dessus */}
        <div ref={scene} className={`${s.scene} ${gagne ? "mt-1" : "-mt-1.5"} ${film && !gagne ? "cursor-grab active:cursor-grabbing" : ""}`}>
          <div className={s.lot} aria-hidden={!gagne}>
            <Lot prize={prize} />
          </div>
          {film && <canvas ref={canvas} aria-hidden className={`affiche ${s.film}`} />}
          <div aria-hidden className={s.bouche}>
            <div className={s.machoires}>
              {/* eslint-disable-next-line @next/next/no-img-element -- image fixe de la marque */}
              <img src={SOURIRE} alt="" draggable={false} className={`${s.machoire} ${s.haut}`} style={{ clipPath: CLIP_HAUT }} />
              {/* eslint-disable-next-line @next/next/no-img-element -- la même, l'autre moitié */}
              <img src={SOURIRE} alt="" draggable={false} className={`${s.machoire} ${s.bas}`} style={{ clipPath: CLIP_BAS }} />
            </div>
            {/* La bouche fermée en bandes, le temps de la morsure (posées d'avance, invisibles : rien à monter au gain) */}
            {initial === "jeu" &&
              TRANCHES.map((t) => (
                // eslint-disable-next-line @next/next/no-img-element -- la même image, en bandes
                <img
                  key={t.de}
                  src={SOURIRE}
                  alt=""
                  draggable={false}
                  className={s.tranche}
                  style={{
                    clipPath: `inset(${t.de}% -10% ${100 - t.a}% -10%)`,
                    ...Object.fromEntries(t.x.map((v, i) => [`--x${i + 1}`, `${v}%`])),
                  }}
                />
              ))}
          </div>
          {anim && (
            <>
              <span aria-hidden className={s.barre} style={{ top: "24%", height: "5%" }} />
              <span aria-hidden className={s.barre} style={{ top: "52%", height: "11%" }} />
              <span aria-hidden className={s.barre} style={{ top: "78%", height: "3.5%" }} />
            </>
          )}
        </div>

        <Lots gagne={gagne ? prize : null} />

        {!gagne ? (
          <div className="mt-1.5 flex justify-center">
            <button type="button" onClick={gagner} className="label h-11 font-bold text-white underline decoration-rose decoration-2 underline-offset-[6px]">
              {TICKET.skip}
            </button>
          </div>
        ) : (
          <form data-apres onSubmit={(e) => e.preventDefault()} className="mt-3">
            <label htmlFor={`sourire-email-${initial}`} className="text-[0.9rem] font-semibold">{TICKET.emailLabel}</label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id={`sourire-email-${initial}`}
                type="email"
                placeholder="toi@exemple.fr"
                autoComplete="email"
                className="h-12 w-full min-w-0 rounded-[var(--radius-chip)] border border-white/25 bg-[#121212] px-3.5 text-[1rem] text-white outline-none placeholder:text-white/35 focus:border-rose sm:flex-1"
              />
              <button type="submit" className="btn-shine label inline-flex h-12 shrink-0 items-center justify-center rounded-[var(--radius-btn)] bg-rose px-6 !text-[0.75rem] font-bold text-[#070707]">
                {TICKET.submit}
              </button>
            </div>
          </form>
        )}

        <p className={`${gagne ? "mt-2.5" : "mt-0.5"} text-[0.72rem] leading-snug text-[#8d8a83]`}>
          {TICKET.consent} <a href={TICKET.path} className="font-semibold text-white underline decoration-rose decoration-2 underline-offset-2">{TICKET.rules}</a>
        </p>
      </div>
    </div>
  );
}

/** Le lot, entre les dents */
function Lot({ prize }: { prize: Prize }) {
  const p = PRIZES[prize];
  return (
    <div className="grid justify-items-center whitespace-nowrap text-center">
      <span className="label !text-[0.66rem] font-bold text-rose">{TICKET.won}</span>
      <strong className={`affiche mt-1 block pr-1 text-white ${prize === "pot" ? "text-[2.5rem] !leading-[0.85]" : "text-[4.1rem] !leading-[0.78]"}`}>{p.big}</strong>
      <span className="label mt-1.5 !text-[0.66rem] font-bold text-white">{p.small}</span>
    </div>
  );
}

/** Les trois lots, en pastilles ; le gros lot en rose. Gagné : le lot tiré passe en rose, les autres pâlissent. */
function Lots({ gagne }: { gagne: Prize | null }) {
  const plein = (k: Prize) => (gagne ? gagne === k : k === "pot");
  const pale = (k: Prize) => (gagne && gagne !== k ? "opacity-35" : "");
  const pastille = (k: Prize) => `rounded-[var(--radius-chip)] ${plein(k) ? "bg-rose text-[#070707]" : "border border-white/25 text-white"} ${pale(k)}`;
  return (
    <div className={gagne ? "mt-1.5" : ""}>
      {/* Gagné, le lot tiré se lit seul : l'étiquette « À gagner » laisse sa place au formulaire */}
      <p id="sourire-lots" className={`label !text-[0.62rem] text-[#8d8a83] ${gagne ? "sr-only" : ""}`}>{TICKET.toWin}</p>
      <ul aria-labelledby="sourire-lots" className={`${gagne ? "" : "mt-1.5"} grid grid-cols-[1fr_1fr_2.1fr] gap-1.5`}>
        {(["p5", "p20"] as const).map((k) => (
          <li key={k} className={`grid place-items-center py-2 ${pastille(k)}`}>
            <span className="affiche pr-0.5 text-[1.6rem] !leading-none">{PRIZES[k].big}</span>
          </li>
        ))}
        <li className={`flex items-center gap-1.5 py-1 pl-1 pr-2 ${pastille("pot")}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- le vrai pot, déjà détouré */}
          <img src={POT} alt="" className="h-10 w-7 shrink-0 object-contain" />
          <span className="grid min-w-0 leading-none">
            <span className="label !text-[0.56rem] !tracking-[0.08em] font-bold">{TICKET.jackpot}</span>
            <span className="affiche mt-0.5 text-[1.12rem] !leading-none">{PRIZES.pot.big}</span>
            <span className="mt-0.5 text-[0.62rem] font-semibold leading-tight">{PRIZES.pot.small}</span>
          </span>
        </li>
      </ul>
    </div>
  );
}

/** La démo vivante (on gratte, ça mord) et l'état gagné fixe, sur le voile noir du vrai ticket. */
export function Proposition() {
  const [partie, setPartie] = useState(0);
  return (
    <div className="relative overflow-hidden bg-[#070707]">
      {/* La page derrière, sous le voile à 85 % */}
      {/* eslint-disable-next-line @next/next/no-img-element -- fond de démonstration */}
      <img src="/bouffon/hero-dechirure-mobile-780.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-black/85" />
      <div className="relative flex flex-col items-center gap-10 px-3 py-6 lg:flex-row lg:items-start lg:justify-center">
        <div className="grid justify-items-center gap-3" data-demo="vivante">
          <Ticket key={partie} />
          <button type="button" onClick={() => setPartie((n) => n + 1)} className="label rounded-full border border-white/30 px-4 py-2 text-white hover:border-rose hover:text-rose">
            Rejouer
          </button>
        </div>
        <div className="grid justify-items-center gap-3" data-demo="gagne">
          <Ticket initial="gagne" />
          <p className="label text-[#8d8a83]">État gagné, avec le formulaire</p>
        </div>
      </div>
    </div>
  );
}
