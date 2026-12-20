"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./noir-chrome.module.css";

export const META = {
  nom: "La carte noire",
  idee: "Une carte en métal noir chromé, comme l'onglet « Ton ticket » : on gratte sa bande, et au gain elle se retourne, claque son dos rose plein avec le lot, et se découpe en bandes comme le glitch de l'intro.",
};

const POT = "/bouffon/pre-workout-fools-detoure-200.webp";
const SEUIL = 0.48;
/** Le film s'efface, puis la carte tourne ; le formulaire arrive une fois le glitch fini (voir le CSS). */
const FILM_MS = 260;
const GAIN_MS = 920;

/**
 * Les tranches du glitch, comme celles de l'intro : hauteur (en % de la carte) et décalage en X à chaque pas de 40 ms.
 * Le dernier pas est toujours 0 : la carte se recolle.
 */
const TRANCHES: { h: number; x: number[] }[] = [
  { h: 14, x: [-10, 6, 0, -4, 0, 0, 0] },
  { h: 9, x: [26, -34, 12, 0, 8, -3, 0] },
  { h: 20, x: [0, 14, -22, 6, 0, 0, 0] },
  { h: 7, x: [-38, 0, 30, -12, 4, 0, 0] },
  { h: 16, x: [12, -8, 0, 18, -6, 0, 0] },
  { h: 11, x: [-20, 28, -6, 0, 0, 2, 0] },
  { h: 23, x: [6, 0, -14, 4, -2, 0, 0] },
];

/** pret : on gratte · parti : le film s'efface · retourne : la carte tourne · gagne : posée, formulaire ouvert */
type Etape = "pret" | "parti" | "retourne" | "gagne";

export function Proposition() {
  const [partie, setPartie] = useState(0);
  return (
    <div className="mx-auto grid max-w-[60rem] justify-items-center gap-12 lg:grid-cols-2 lg:items-start">
      <div className="grid w-full justify-items-center gap-3">
        <p className="label w-[min(27rem,calc(100vw-1.5rem))] text-white/60">Démo vivante — gratte la bande</p>
        <Fenetre key={partie} lot="p20" />
        <button type="button" onClick={() => setPartie((n) => n + 1)} className="label mt-1 rounded-full border border-white/30 px-4 py-2 text-white hover:border-rose hover:text-rose">
          Rejouer
        </button>
      </div>
      <div className="grid w-full justify-items-center gap-3">
        <p className="label w-[min(27rem,calc(100vw-1.5rem))] text-white/60">État gagné</p>
        <Fenetre lot="p20" statique />
      </div>
    </div>
  );
}

/** La fenêtre du ticket, à sa taille réelle. `statique` : déjà gagnée, sans animation. */
function Fenetre({ lot, statique = false }: { lot: Prize; statique?: boolean }) {
  const [etape, setEtape] = useState<Etape>(statique ? "gagne" : "pret");
  const minuteurs = useRef<number[]>([]);
  useEffect(() => () => minuteurs.current.forEach(clearTimeout), []);

  const revele = () => {
    if (etape !== "pret") return;
    // Mouvement réduit : le lot apparaît d'un coup
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setEtape("gagne"); return; }
    setEtape("parti");
    minuteurs.current.push(window.setTimeout(() => setEtape("retourne"), FILM_MS));
    minuteurs.current.push(window.setTimeout(() => setEtape("gagne"), FILM_MS + GAIN_MS));
  };

  const tourne = etape === "retourne" || etape === "gagne";
  const titre = tourne ? TICKET.titleWon : TICKET.title;
  const id = statique ? "titre-gagne" : "titre-demo";

  return (
    <div className={`${s.fenetre} w-[min(27rem,calc(100vw-1.5rem))] text-[#f2f0ea] ${etape === "retourne" ? s.secousse : ""}`} role="group" aria-labelledby={id}>
      <span aria-hidden className={s.grain} />
      <div className="relative px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
        <div className="flex items-center justify-between">
          <p className="label !text-[0.66rem] font-bold text-rose">{TICKET.eyebrow}</p>
          <button type="button" aria-label={TICKET.close} className="-mr-2 grid h-10 w-10 place-items-center text-white/85 hover:text-rose">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" aria-hidden>
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>

        {/* Le titre en deux couleurs, comme le hero. Hauteur fixe, calé en bas : la carte ne bouge pas quand il change. */}
        <h2 id={id} className="display -mt-1 flex h-[5.6rem] flex-col justify-end">
          {tourne ? (
            <>
              <span className="block text-[2.55rem]">{titre[0]}</span>
              <span className="mt-1 block text-[2.55rem] text-rose">{titre[1]}</span>
            </>
          ) : (
            <>
              <span className="block text-[2.85rem]">{titre[0]}</span>
              <span className="mt-1.5 block max-w-[13em] text-[1.42rem] !leading-[0.95] text-rose">{titre[1]}</span>
            </>
          )}
        </h2>

        <Lots gagne={etape === "gagne" ? lot : null} anime={!statique} />

        <div className={`${s.carte} mt-3.5 ${etape === "retourne" ? s.retourne : etape === "gagne" ? s.gagne : ""}`}>
          <Recto lot={lot} etape={etape} onDone={revele} />
          {/* Le dos : le pivot fait le demi-tour, la face s'efface pendant le glitch (deux animations, deux éléments) */}
          <div className={s.pivot} aria-hidden={!tourne}>
            <div className={`${s.face} ${s.verso}`}>
              <VersoContenu lot={lot} frappe />
            </div>
          </div>
          {/* Le glitch de l'impact : la carte rose recopiée en tranches, montées pendant que le film s'efface */}
          {(etape === "parti" || etape === "retourne") && (
            <div aria-hidden className={s.tranches}>
              {TRANCHES.map((t, i) => {
                const haut = TRANCHES.slice(0, i).reduce((n, b) => n + b.h, 0);
                const style = { clipPath: `inset(${haut}% -20% ${Math.max(0, 100 - haut - t.h)}% -20%)`, ...Object.fromEntries(t.x.map((v, k) => [`--x${k + 1}`, `${v}px`])) } as CSSProperties;
                return (
                  <div key={i} className={`${s.face} ${s.tranche}`} style={style}>
                    <VersoContenu lot={lot} />
                  </div>
                );
              })}
              {/* Les barres pleines de l'intro : une rose qui déborde de la carte, une noire, un trait blanc */}
              <span className={`${s.barre} ${s.barreRose}`} />
              <span className={`${s.barre} ${s.barreNoire}`} />
              <span className={`${s.barre} ${s.barreBlanche}`} />
            </div>
          )}
        </div>

        {etape === "gagne" ? (
          <form onSubmit={(e) => e.preventDefault()} className={`mt-3.5 ${statique ? "" : s.arrive}`}>
            <label htmlFor={`${id}-email`} className="text-[0.9rem] font-semibold">{TICKET.emailLabel}</label>
            <div className="mt-2 flex flex-col gap-2">
              <input id={`${id}-email`} type="email" inputMode="email" autoComplete="email" placeholder="toi@exemple.fr" className="h-11 w-full rounded-chip border border-white/30 bg-[#121212] px-3.5 text-[1rem] text-white placeholder:text-white/35 focus:border-rose focus:outline-none" />
              <button type="submit" className="btn-shine label h-12 rounded-btn bg-rose px-7 !text-[0.75rem] font-bold text-noir active:scale-[0.97]">{TICKET.submit}</button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={revele} disabled={etape !== "pret"} className="mt-3.5 block text-[0.9rem] font-semibold text-white underline decoration-rose decoration-2 underline-offset-[5px] disabled:opacity-40">
            {TICKET.skip}
          </button>
        )}

        <p className="mt-3 text-[0.72rem] leading-snug text-white/55">
          {TICKET.consent} <a href={TICKET.path} className="font-semibold text-white underline decoration-white/50 underline-offset-2">{TICKET.rules}</a>
        </p>
      </div>
    </div>
  );
}

/** Les lots, en trois plaques. Avant le gain, le gros lot est cerclé de rose ; après, le lot gagné passe en rose plein. */
function Lots({ gagne, anime }: { gagne: Prize | null; anime: boolean }) {
  const plaque = (k: Prize) =>
    gagne === k ? `bg-rose text-noir ring-0 ${anime ? s.arrive : ""}` : `bg-[#121212] ${gagne ? "opacity-40" : ""} ${!gagne && k === "pot" ? "ring-2 ring-rose" : "ring-1 ring-white/14"}`;
  return (
    <div className="mt-3">
      <p className="label !text-[0.6rem] font-bold text-white/55">{TICKET.toWin}</p>
      <ul className="mt-1.5 grid grid-cols-[1fr_1fr_1.55fr] gap-2">
        {(["p5", "p20"] as const).map((k) => (
          <li key={k} className={`grid content-center justify-items-center rounded-chip px-1 py-2 text-center ring-inset ${plaque(k)}`}>
            <span className="display text-[1.3rem] !leading-none">{PRIZES[k].big}</span>
            <span className="label mt-1 !text-[0.54rem] !tracking-[0.06em] opacity-75">{PRIZES[k].small}</span>
          </li>
        ))}
        <li className={`flex items-center gap-1 rounded-chip py-1.5 pl-1 pr-2 ring-inset ${plaque("pot")}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- image fixe, déjà détourée */}
          <img src={POT} alt="" className="h-[3.1rem] w-[2.3rem] shrink-0 object-contain" />
          <span className="grid min-w-0 leading-none">
            <span className={`label whitespace-nowrap !text-[0.54rem] !tracking-[0.06em] font-bold ${gagne === "pot" ? "" : "text-rose"}`}>{TICKET.jackpot}</span>
            <span className="display mt-1 text-[0.84rem] !leading-[0.92]">{PRIZES.pot.big}</span>
            <span className="mt-0.5 text-[0.6rem] font-semibold leading-tight opacity-75">{PRIZES.pot.small}</span>
          </span>
        </li>
      </ul>
    </div>
  );
}

/** Le logo, gravé dans le métal */
function Grave({ className }: { className: string }) {
  return (
    <span aria-hidden className={`${s.grave} ${className}`}>
      <Wordmark className="h-full w-auto" />
      <Wordmark className="h-full w-auto" />
      <Wordmark className="h-full w-auto" />
    </span>
  );
}

/** Le recto : métal noir chromé, logo gravé, la bouche rose en emblème, la bande à gratter. */
function Recto({ lot, etape, onDone }: { lot: Prize; etape: Etape; onDone: () => void }) {
  const p = PRIZES[lot];
  return (
    <div className={`${s.face} ${s.recto}`} aria-hidden={etape !== "pret"}>
      <Grave className="absolute left-[6%] top-[11%] h-[0.95rem]" />
      {/* eslint-disable-next-line @next/next/no-img-element -- l'emblème, fichier fixe */}
      <img src="/brand/bouche/fools-bouche-rose.svg" alt="" className="absolute right-[5%] top-[6%] w-[30%]" />
      <div className={`${s.bande} inset-x-[5%] bottom-[8%] top-[40%]`}>
        {/* Le lot, sous le film : le rose du dos de la carte, qui perce à chaque coup de doigt */}
        <div className="absolute inset-0 flex items-center justify-between gap-3 bg-rose px-[6%] text-noir">
          <span className="label max-w-[6em] !text-[0.62rem] font-bold !leading-tight">{TICKET.won}</span>
          <span className="display whitespace-nowrap text-[15cqw] !leading-none tracking-[-0.05em]">{p.big}</span>
        </div>
        <Film label={TICKET.scratch} parti={etape !== "pret"} onDone={onDone} />
      </div>
    </div>
  );
}

/** Le dos rose : le lot en très grand, en noir. `frappe` : c'est lui qui frappe comme un tampon (pas les tranches). */
function VersoContenu({ lot, frappe = false }: { lot: Prize; frappe?: boolean }) {
  const p = PRIZES[lot];
  const long = p.big.length > 7;
  return (
    <div className="absolute inset-0 flex flex-col justify-between px-[6%] pb-[5.5%] pt-[6%]">
      <div className="flex items-start justify-between">
        <span className="label !text-[0.7rem] font-bold">{TICKET.won}</span>
        {/* eslint-disable-next-line @next/next/no-img-element -- l'emblème, fichier fixe */}
        <img src="/brand/bouche/fools-bouche-noir.svg" alt="" className="-mr-[1%] -mt-[2%] w-[26%]" />
      </div>
      <span className={`${frappe ? s.chiffre : ""} display block whitespace-nowrap ${long ? "text-[13cqw]" : "text-[27cqw]"} !leading-[0.8] tracking-[-0.055em]`}>{p.big}</span>
      <div className="flex items-end justify-between">
        <span className="label !text-[0.7rem] font-bold">{p.small}</span>
        <Wordmark className="h-[0.8rem] w-auto" />
      </div>
    </div>
  );
}

/**
 * Le film à gratter : du chrome sombre brossé, peint une fois sur un <canvas>, avec sa pastille blanche « Gratte ici »
 * (la pilule du bouton du hero). On l'efface au doigt ou à la souris ; passé 48 %, il disparaît et la carte se retourne.
 */
function Film({ label, parti, onDone }: { label: string; parti: boolean; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fini = useRef(onDone);
  useEffect(() => { fini.current = onDone; }, [onDone]);

  // La peinture du film
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let peint = 0;
    const peindre = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width < 2 || height < 2 || peint === Math.round(width) || canvas.dataset.touche) return;
      peint = Math.round(width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width, h = canvas.height;
      // Le métal : des bandes claires et sombres en travers, comme le chrome de l'onglet, en plus sourd
      const g = ctx.createLinearGradient(0, 0, w, h * 0.35);
      [[0, "#1a1a1a"], [0.18, "#2e2e2e"], [0.27, "#626262"], [0.34, "#212121"], [0.55, "#161616"], [0.7, "#343434"], [0.78, "#747474"], [0.86, "#2a2a2a"], [1, "#141414"]].forEach(([o, c]) => g.addColorStop(o as number, c as string));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Le brossé : des filets horizontaux fins, clairs et sombres
      for (let y = 0; y < h; y += Math.max(1, dpr * 0.5)) {
        const clair = Math.random() < 0.5;
        ctx.fillStyle = clair ? `rgba(255,255,255,${0.02 + Math.random() * 0.07})` : `rgba(0,0,0,${0.05 + Math.random() * 0.16})`;
        const x = Math.random() * w * 0.3;
        ctx.fillRect(x, y, w * (0.4 + Math.random() * 0.6), Math.max(1, dpr * 0.5));
      }
      // Le filet gravé autour
      const m = 6 * dpr;
      ctx.lineWidth = dpr;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(m + dpr, m + dpr, w - 2 * m, h - 2 * m);
      // La pastille « GRATTE ICI » : pilule blanche, capitales mono noires espacées, comme le bouton du hero
      const texte = label.toUpperCase();
      const police = getComputedStyle(canvas).fontFamily;
      const taille = Math.round(h * 0.15);
      ctx.font = `800 ${taille}px ${police}`;
      const espace = taille * 0.2;
      const largeur = [...texte].reduce((n, c) => n + ctx.measureText(c).width + espace, -espace);
      const ph = h * 0.36, pw = largeur + ph * 1.1;
      const px = (w - pw) / 2, py = (h - ph) / 2;
      ctx.fillStyle = "#f2f0ea";
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, ph / 2);
      ctx.fill();
      ctx.fillStyle = "#070707";
      ctx.textBaseline = "middle";
      let x = px + (pw - largeur) / 2;
      for (const c of texte) { ctx.fillText(c, x, h / 2 + dpr * 0.5); x += ctx.measureText(c).width + espace; }
      // De part et d'autre, deux flèches gravées : on balaie de gauche à droite
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = Math.max(1.5, dpr * 1.4);
      ctx.lineCap = "square";
      const f = ph * 0.2, cy = h / 2;
      for (const [cx, sens] of [[px - ph * 0.55, -1], [px + pw + ph * 0.55, 1]] as const) {
        ctx.beginPath();
        ctx.moveTo(cx - (f * sens) / 2, cy - f);
        ctx.lineTo(cx + (f * sens) / 2, cy);
        ctx.lineTo(cx - (f * sens) / 2, cy + f);
        ctx.stroke();
      }
    };
    const veille = new ResizeObserver(peindre);
    veille.observe(canvas);
    document.fonts?.ready.then(() => { peint = 0; peindre(); });
    return () => veille.disconnect();
  }, [label]);

  // Le grattage
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    let dernier: { x: number; y: number } | null = null;
    let mesure = 0;
    let fait = false;
    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
    };
    // Un trait plein, et deux plus fins décalés au hasard : le bord du grattage est irrégulier, comme une pièce
    const gratter = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const lw = canvas.height * 0.36;
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "#000";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [epaisseur, ecart] of [[1, 0], [0.32, 0.5], [0.3, -0.48]] as const) {
        const d = ecart * lw * (0.7 + Math.random() * 0.6);
        ctx.lineWidth = lw * epaisseur;
        ctx.beginPath();
        ctx.moveTo(a.x + d * 0.3, a.y + d);
        ctx.lineTo(b.x + 0.01 + d * 0.3, b.y + d);
        ctx.stroke();
      }
    };
    const part = () => {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let vide = 0, n = 0;
      for (let i = 3; i < d.length; i += 4 * 23) { n++; if (d[i] < 40) vide++; }
      return vide / n;
    };
    const finir = () => { if (fait) return; fait = true; fini.current(); };
    const bas = (e: PointerEvent) => {
      if (fait) return;
      canvas.dataset.touche = "1";
      canvas.setPointerCapture(e.pointerId);
      dernier = point(e);
      gratter(dernier, dernier);
    };
    const bouge = (e: PointerEvent) => {
      if (!dernier || fait) return;
      const p = point(e);
      gratter(dernier, p);
      dernier = p;
      const t = performance.now();
      if (t - mesure > 120) { mesure = t; if (part() > SEUIL) finir(); }
    };
    const haut = () => { if (dernier && part() > SEUIL) finir(); dernier = null; };
    canvas.addEventListener("pointerdown", bas);
    canvas.addEventListener("pointermove", bouge);
    canvas.addEventListener("pointerup", haut);
    canvas.addEventListener("pointercancel", haut);
    return () => {
      canvas.removeEventListener("pointerdown", bas);
      canvas.removeEventListener("pointermove", bouge);
      canvas.removeEventListener("pointerup", haut);
      canvas.removeEventListener("pointercancel", haut);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      data-parti={parti ? "" : undefined}
      className={`${s.film} label absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] cursor-grab touch-none select-none active:cursor-grabbing`}
    />
  );
}
