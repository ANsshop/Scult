import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./ticket-tarot.module.css";

export const META = {
  nom: "Le Mat",
  idee: "FOOLS, c'est le fou : le ticket devient la carte du Mat, l'arcane 0 du tarot de Marseille, gravée à l'encre noire sur papier, et on gratte l'encre pour lire son sort.",
};

/* ------------------------------------------------------------------------------------------------------------------
 * LE FILM À GRATTER — à peindre tel quel sur le canvas de ScratchLayer (zone 2/1 ; W × H = taille du canvas, px × dpr ;
 *  les tailles en px ci-dessous valent pour une zone de 340 × 170, à multiplier par W / 340) :
 *  1. Fond : fillRect plein #0c0c0c (encre noire mate, pas de dégradé).
 *  2. Taille-douce : des lignes horizontales tous les 3,2 px, légèrement ondulées
 *     (y + sin(x/23 + y/9)·1,6 + sin(x/61 − y/27)·1,2), strokeStyle blanc à 30 %, lineWidth 0,6 px.
 *  3. Coins guillochés : dans chaque coin, 5 quarts de cercle concentriques (r = 10 à 26 px), blanc à 45 %.
 *  4. Perforations : un rectangle en pointillé à 7 px du bord (setLineDash([1, 3])), blanc à 55 %.
 *  5. La gloire : une ellipse noire pleine (rx = 0,39·W, ry = 0,37·H) efface les lignes au centre ; 96 rayons
 *     courts partent de son bord (longueur alternée 9 / 15 px), blanc à 60 % ; puis le cartouche, une ellipse
 *     rx = 0,33·W, ry = 0,28·H, en double filet (blanc 90 % puis 40 %, 4 px plus à l'intérieur).
 *  6. Au centre : « SÉRIE 001 · N° 000 417 » en JetBrains Mono 7,5 px blanc à 70 %, « GRATTE ICI » en Archivo Black
 *     (≈ 0,15·H) blanc, et le sourire (public/brand/sourire.svg, rose plein) dessiné dessous avec drawImage.
 *  7. Encre qui bave : une vingtaine de petites taches noires (r 1 à 3,5 px) semées au hasard sur les lignes,
 *     puis un grain fin (pixels blancs à 6 %, pas plus : l'encre doit rester mate et nette).
 * Le grattage : au lieu d'un trait lisse, tamponner le long du segment des petits disques de rayon aléatoire
 * (0,10 à 0,14·H) décalés de ±3 px, pour un bord qui s'émiette ; les éclats qui sautent (onFlake) deviennent
 * des copeaux noirs (#0c0c0c) au lieu des paillettes dorées, sans confettis au gain.
 * ---------------------------------------------------------------------------------------------------------------- */

/** Le film, en coordonnées de la vignette (même proportion que la vraie zone à gratter : 2/1) */
const W = 340, H = 170, CX = W / 2, CY = H / 2, RX = 112, RY = 48;

/** Un hasard fixe, pour que le dessin soit le même à chaque rendu */
function hasard(graine: number) {
  let a = graine;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const LIGNES = (() => {
  const d: string[] = [];
  for (let y = 3; y < H; y += 3.2) {
    let p = `M0 ${y.toFixed(1)}`;
    for (let x = 6; x <= W + 6; x += 6) p += `L${x} ${(y + Math.sin(x / 23 + y / 9) * 1.6 + Math.sin(x / 61 - y / 27) * 1.2).toFixed(1)}`;
    d.push(p);
  }
  return d.join("");
})();

const RAYONS = Array.from({ length: 96 }, (_, k) => {
  const a = (k * Math.PI * 2) / 96, l = k % 2 ? 9 : 15;
  const x1 = CX + (RX + 3) * Math.cos(a), y1 = CY + (RY + 3) * Math.sin(a);
  const x2 = CX + (RX + 3 + l) * Math.cos(a), y2 = CY + (RY + 3 + l * 0.7) * Math.sin(a);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}).join("");

const COINS = [[0, 0, 0], [W, 0, 90], [W, H, 180], [0, H, 270]].map(([x, y, r]) =>
  [10, 14, 18, 22, 26].map((rr) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M${rr} 0A${rr} ${rr} 0 0 1 0 ${rr}" />`).join(""),
).join("");

const TACHES = (() => {
  const r = hasard(417);
  return Array.from({ length: 22 }, () => ({ x: r() * W, y: r() * H, r: 1 + r() * 2.5, k: r() }));
})();

/** Le film d'encre gravée. `entame` : un ticket à moitié gratté (le masque arrache l'encre en traits irréguliers). */
function Film({ uid, entame = false }: { uid: string; entame?: boolean }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <filter id={`${uid}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.42" />
        </filter>
        {entame && (
          <>
            {/* Le bord du grattage s'émiette : le masque est tordu par un bruit */}
            <filter id={`${uid}-emiette`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" seed="9" />
              <feDisplacementMap in="SourceGraphic" scale="6" />
            </filter>
            <mask id={`${uid}-gratte`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <rect width={W} height={H} fill="#fff" />
              <g filter={`url(#${uid}-emiette)`} fill="none" stroke="#000" strokeLinecap="round" strokeLinejoin="round">
                <path strokeWidth="24" d="M58 64 L 262 56 L 66 80 L 284 74 L 72 98 L 276 94 L 118 110" />
                <path strokeWidth="13" d="M204 128 L 246 134" />
              </g>
            </mask>
          </>
        )}
      </defs>
      <g mask={entame ? `url(#${uid}-gratte)` : undefined}>
        <rect width={W} height={H} fill="#0c0c0c" />
        <path d={LIGNES} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="0.6" />
        <g fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="0.7" dangerouslySetInnerHTML={{ __html: COINS }} />
        <rect x="7" y="7" width={W - 14} height={H - 14} fill="none" stroke="#fff" strokeOpacity="0.55" strokeDasharray="1 3" />
        {/* L'encre qui bave, sur les lignes seulement */}
        {TACHES.map((t, i) => <circle key={i} cx={t.x} cy={t.y} r={t.r} fill="#0c0c0c" />)}
        {/* La gloire gravée autour du cartouche */}
        <ellipse cx={CX} cy={CY} rx={RX + 22} ry={RY + 15} fill="#0c0c0c" />
        <path d={RAYONS} stroke="#fff" strokeOpacity="0.6" strokeWidth="0.8" />
        <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="#0c0c0c" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.2" />
        <ellipse cx={CX} cy={CY} rx={RX - 4} ry={RY - 4} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="0.6" />
        <text x={CX} y={CY - 22} textAnchor="middle" fill="#fff" fillOpacity="0.7" fontSize="7.5" letterSpacing="1.4" style={{ fontFamily: "var(--font-mono)" }}>SÉRIE 001 · N° 000 417</text>
        <text x={CX} y={CY + 8} textAnchor="middle" fill="#fff" fontSize="26" letterSpacing="-0.6" style={{ fontFamily: "var(--font-display)" }}>{TICKET.scratch.toUpperCase()}</text>
        <image href="/brand/sourire.svg" x={CX - 26} y={CY + 14} width="52" height="22" />
        <rect width={W} height={H} filter={`url(#${uid}-grain)`} opacity="0.32" />
      </g>
    </svg>
  );
}

/** Un petit losange d'ornement */
function Losange({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 10 10" className={`h-2 w-2 ${className}`} aria-hidden><path d="M5 0 10 5 5 10 0 5Z" fill="currentColor" /></svg>;
}

/** Ce que cache le film : le lot, gros, avec ses deux bandes roses décalées */
function Lot({ prize }: { prize: Prize }) {
  const p = PRIZES[prize];
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center text-center">
      <span className="label !text-[0.66rem] font-bold !tracking-[0.18em] text-noir">{TICKET.won}</span>
      <strong className="display relative isolate mt-1.5 block whitespace-nowrap text-[clamp(3.2rem,16vw,4rem)] font-normal text-noir">
        <span aria-hidden className={`${s.bandeRose} ${s.bandeHaut}`} />
        <span aria-hidden className={`${s.bandeRose} ${s.bandeBas}`} />
        {p.big}
      </strong>
      <span className="mt-1.5 text-[0.92rem] font-semibold">{p.small}</span>
      {/* Les quatre coins de la vignette, en losanges */}
      <Losange className="absolute left-2 top-2" />
      <Losange className="absolute right-2 top-2" />
      <Losange className="absolute bottom-2 left-2" />
      <Losange className="absolute bottom-2 right-2" />
    </div>
  );
}

type Etat = "ouvert" | "entame" | "gagne";

/** La fenêtre du ticket, dans l'un de ses trois états */
function Carte({ etat }: { etat: Etat }) {
  const gagne = etat === "gagne";
  const titre = gagne ? TICKET.titleWon : TICKET.title;
  return (
    <div className={`${s.papier} w-[min(27rem,calc(100vw-1.5rem))]`}>
      <div className={s.cadre}>
        <div className={`${s.cadreInterieur} px-3.5 pb-2.5 pt-2.5`}>
          {/* En tête de carte : l'étiquette, l'arcane 0, la croix */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <p className="label !text-[0.62rem] font-bold leading-tight !tracking-[0.12em]">{TICKET.eyebrow}</p>
            <div className={`${s.cadre} !rounded-[3px] !p-[2px]`}>
              <div className="display grid h-9 w-12 place-items-center rounded-[1px] border border-noir text-[1.6rem] !leading-none">0</div>
            </div>
            {/* La croix : 44 px de cible, le carré dessiné reste à 34 px */}
            <button type="button" aria-label={TICKET.close} className="-m-1.5 grid h-11 w-11 place-items-center justify-self-end text-noir">
              <span className="grid h-[34px] w-[34px] place-items-center rounded-[3px] border-[1.5px] border-noir">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 3l10 10M13 3 3 13" /></svg>
              </span>
            </button>
          </div>

          <div className={`${s.filetDouble} mt-2`} />

          <h2 className="display mt-3 text-center text-[clamp(1.6rem,7.4vw,2.15rem)] !leading-[0.92]">
            {titre[0]} <span className="block whitespace-pre-line text-rose">{/* « à tous les coups » sur sa propre ligne */ titre[1].replace(" à ", "\nà ")}</span>
          </h2>

          {/* À gagner : les trois lots, en petites lames */}
          <ul aria-label={TICKET.toWin} className="mt-3 grid grid-cols-[1fr_1fr_1.55fr] gap-1.5">
            {(["p5", "p20"] as Prize[]).map((k) => {
              const mien = gagne && k === "p20";
              return (
                <li key={k} className={`grid content-center justify-items-center gap-1 rounded-[3px] border-[1.5px] border-noir px-1 py-1.5 text-center ${mien ? "bg-rose" : ""} ${gagne && !mien ? "opacity-35" : ""}`}>
                  <span className="display text-[1.3rem] !leading-none">{PRIZES[k].big}</span>
                  <span className="label !text-[0.56rem] !tracking-[0.06em] leading-tight">{PRIZES[k].small}</span>
                </li>
              );
            })}
            <li className={`relative flex items-center gap-1.5 rounded-[3px] border-[1.5px] border-noir py-1.5 pl-1 pr-2 ${gagne ? "opacity-35" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- le vrai pot, petit fichier fixe */}
              <img src="/bouffon/pre-workout-fools-detoure-400.webp" alt="" className="h-12 w-10 shrink-0 object-contain" />
              <span className="grid gap-0.5">
                <span className="label !text-[0.56rem] font-bold !tracking-[0.06em] text-rose">{TICKET.jackpot}</span>
                <span className="display text-[0.92rem] !leading-[0.9]">{PRIZES.pot.big}</span>
                <span className="text-[0.66rem] leading-tight text-noir/75">{PRIZES.pot.small}</span>
              </span>
            </li>
          </ul>

          {/* La vignette de la carte : la bande hachurée, le lot dessous, le film d'encre dessus */}
          <div className={`${s.bandeHachee} mt-3`}>
            <div className={`${s.vignette} aspect-[2/1]`}>
              <Lot prize="p20" />
              {etat === "ouvert" && <Film uid="film-ouvert" />}
              {etat === "entame" && (
                <>
                  <Film uid="film-entame" entame />
                  {/* Copeaux d'encre tombés sur le papier */}
                  {[[17, 50, 5, 3], [22, 63, 3, 2], [66, 30, 4, 3], [71, 52, 3, 2], [36, 74, 2, 2], [58, 80, 5, 2]].map(([x, y, w, h], i) => (
                    <span key={i} aria-hidden className={s.poussiere} style={{ left: `${x}%`, top: `${y}%`, width: w, height: h }} />
                  ))}
                </>
              )}
            </div>
          </div>

          {gagne ? (
            <form className="mt-3">
              <label htmlFor="ticket-email-tarot" className="text-[0.9rem] font-semibold">{TICKET.emailLabel}</label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input id="ticket-email-tarot" type="email" placeholder="toi@exemple.fr" className="h-12 w-full min-w-0 rounded-[3px] border-[1.5px] border-noir bg-white px-3.5 text-[1rem] text-noir placeholder:text-noir/40 focus:border-rose focus:outline-none sm:flex-1" />
                <button type="button" className="label h-12 shrink-0 rounded-[3px] bg-noir px-5 !text-[0.76rem] font-bold text-white">{TICKET.submit}</button>
              </div>
            </form>
          ) : (
            <p className="mt-1.5 text-center">
              <button type="button" className="px-2 py-2 text-[0.82rem] text-noir underline underline-offset-4">{TICKET.skip}</button>
            </p>
          )}

          <p className={`${gagne ? "mt-2.5" : "mt-0.5"} text-balance text-center text-[0.72rem] leading-relaxed text-noir/75`}>
            {TICKET.consent} <a href={TICKET.path} className="text-noir underline underline-offset-2">{TICKET.rules}</a>
          </p>

          {/* En pied de carte : le nom de l'arcane */}
          <div className={`${s.filetDouble} mt-2.5`} />
          <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Wordmark className="h-2.5 w-auto justify-self-start" />
            <p className="display flex items-center gap-2.5 text-[1.45rem] !leading-none !tracking-[0.22em]">
              <Losange className="text-rose" />
              <span className="-mr-[0.22em]">Le Mat</span>
              <Losange className="text-rose" />
            </p>
            <span className="label justify-self-end !text-[0.58rem] text-noir/70">N° 000 417</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const ETATS: { etat: Etat; legende: string }[] = [
  { etat: "ouvert", legende: "1 · À l'ouverture" },
  { etat: "entame", legende: "2 · À moitié gratté" },
  { etat: "gagne", legende: "3 · Gagné" },
];

/** Les trois états côte à côte ; sur téléphone, les uns sous les autres */
export function Proposition() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-10">
      {ETATS.map(({ etat, legende }) => (
        <figure key={etat} className="grid gap-3">
          <figcaption className="label text-white/60">{legende}</figcaption>
          <Carte etat={etat} />
        </figure>
      ))}
    </div>
  );
}
