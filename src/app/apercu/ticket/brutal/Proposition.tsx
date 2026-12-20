import Link from "next/link";
import { PRIZES, TICKET } from "@/lib/content/ticket";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./ticket-brutal.module.css";

export const META = {
  nom: "L'affiche brutale",
  idee: "Une affiche de concert collée sur un pylône : aplats noir et rose, typo énorme, un ticket en papier dont le film rose tramé se déchire en bandes, comme le glitch du site.",
};

/*
 * LE FILM À GRATTER, SUR LE CANVAS DE ScratchLayer (à la place du dégradé doré et des étoiles) :
 *  1. Aplat : fillRect plein en #FF2E93, rien d'autre comme couleur.
 *  2. Trame : des points noirs (#070707) sur une grille tournée à 45°, pas de 7 px CSS (× dpr). Le rayon de chaque
 *     point suit la diagonale : ~0,6 px en haut à gauche, ~3,2 px en bas à droite (les points se touchent presque).
 *     Une boucle de arc() + un seul fill(), c'est instantané.
 *  3. Le mot : TICKET.scratch en capitales, Archivo Black (police de .display, attendre document.fonts.ready),
 *     sur deux lignes « GRATTE » / « ICI », calées à 92 % de la largeur du film. On trace d'abord un strokeText rose
 *     de 7 px (la réserve qui le détache de la trame), puis le fillText noir.
 *  4. Deux croix de repérage (cercle r 4 px + croix 16 px, trait noir 1,2 px, posées sur un carré rose) dans les coins
 *     haut gauche et bas droite : un détail d'imprimeur, sans texte (le numéro est déjà sur le talon).
 *  5. Grain : drawImage de /noise.svg en motif (createPattern), globalCompositeOperation "multiply", alpha 0,35 —
 *     l'aplat a l'air photocopié, pas numérique.
 * LE GRATTAGE QUI DÉCHIRE EN BANDES : on découpe la hauteur en 6 bandes. Quand le doigt passe dans une bande, on
 * efface (destination-out) cette bande du bord d'où vient le doigt jusqu'à sa position, avec un bord en dents de scie
 * (un zigzag serré : une dent tous les ~4 px de haut, ±5 px en X, un peu de hasard) au lieu du trait rond ; les bandes
 * se chevauchent d'1 px pour ne laisser aucun liseré ; la partie qui reste de la bande est
 * redessinée décalée de ±4 à 8 px en X (getImageData / putImageData de la bande). Pas de paillettes qui volent.
 * AU GAIN (à la place des confettis) : 700 ms de glitch, comme l'intro — la fenêtre dupliquée en 6 tranches
 * (clip-path inset), chaque tranche saute en X par pas francs (steps), deux barres roses pleines traversent l'écran
 * en 240 ms, puis tout se fige net. Le « −20 % » reste ensuite figé en trois tranches à l'encre noire (classe .glitch : le haut des chiffres saute de
 * 12 px à gauche, le tiret du « − » reste entier). Mouvement
 * réduit : rien de tout ça, le lot apparaît d'un coup.
 */

type Etat = 1 | 2 | 3;

/** Un code-barres : des barres de largeur variable, tirées d'une suite fixe (le même à chaque rendu). */
const BARRES = [2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2];
function CodeBarres({ className = "" }: { className?: string }) {
  let x = 0;
  const rects = BARRES.map((w, i) => {
    const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w} height={20} /> : null;
    x += w;
    return r;
  });
  return (
    <svg viewBox={`0 0 ${x} 20`} preserveAspectRatio="none" className={className} fill="currentColor" aria-hidden>
      {rects}
    </svg>
  );
}

/** La trame de points, sans image : des points flous seuillés par contraste (taille qui grossit vers le bas à droite). */
function Trame() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-multiply">
      <span
        className="absolute -inset-1/2 rotate-45 [filter:contrast(30)]"
        style={{
          backgroundImage: "radial-gradient(closest-side, #000 0%, #7a7a7a 100%, #fff 100%), linear-gradient(90deg, #8a8a8a 18%, #6a6a6a 45%, #080808 100%)",
          backgroundSize: "7px 7px, 100% 100%",
          backgroundBlendMode: "screen",
        }}
      />
    </span>
  );
}

/** Une croix de repérage d'imprimeur, à l'encre noire sur le film. */
function Cible({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`absolute z-[1] h-4 w-4 bg-[#ff2e93] p-[1px] ${className}`} fill="none" stroke="#070707" strokeWidth="1.2">
      <circle cx="8" cy="8" r="4.2" />
      <path d="M8 0v16M0 8h16" />
    </svg>
  );
}

/** Le film à gratter, tel que le canvas le dessinera (voir le commentaire en tête). */
function Film() {
  return (
    <div className={s.film} aria-hidden>
      <Trame />
      <Cible className="left-1.5 top-1.5" />
      <Cible className="bottom-1.5 right-1.5" />
      <span className={`${s.reserve} display absolute inset-0 z-[1] grid place-content-center text-center !leading-[0.8] !tracking-[-0.05em]`}>
        <span className="block text-[20.5cqw]">Gratte</span>
        <span className="block text-[20.5cqw]">ici</span>
      </span>
    </div>
  );
}

/**
 * Le film à moitié gratté : six bandes arrachées depuis la gauche, plus ou moins loin (le geste du doigt fait une
 * diagonale), le bord en dents de scie ; le reste de chaque bande a sauté de quelques pixels en X.
 */
const BANDES: { coupe: number; dx: number }[] = [
  { coupe: 30, dx: 0 },
  { coupe: 61, dx: 7 },
  { coupe: 83, dx: -5 },
  { coupe: 79, dx: 9 },
  { coupe: 56, dx: -6 },
  { coupe: 24, dx: 3 },
];
/** Une bande du film, en % du film entier : du bord arraché (zigzag serré, dents de ±1,6 %, irrégulier) au bord droit. */
function bande(i: number, coupe: number) {
  const h = 100 / BANDES.length;
  const haut = i * h - 0.3; // les bandes se chevauchent d'un poil : pas de liseré blanc entre elles
  const bas = (i + 1) * h + 0.3;
  const bruit = [0.5, -0.3, 0.9, -0.8, 0.2, -0.1, 0.7, -0.6, 0.3, -0.4, 1, -0.2, 0.4];
  const n = 13;
  const pts = Array.from({ length: n }, (_, k) => {
    const x = coupe + (k % 2 === 0 ? -1.6 : 1.6) + bruit[(k + i * 3) % bruit.length];
    return `${x.toFixed(1)}% ${(haut + ((bas - haut) * k) / (n - 1)).toFixed(2)}%`;
  });
  return `polygon(${pts.join(", ")}, 100% ${bas.toFixed(2)}%, 100% ${haut.toFixed(2)}%)`;
}
function FilmDechire() {
  return (
    <div aria-hidden className="absolute inset-0">
      {BANDES.map((b, i) => (
        <div key={i} className="absolute inset-0" style={{ clipPath: bande(i, b.coupe), translate: `${b.dx}px 0` }}>
          <Film />
        </div>
      ))}
    </div>
  );
}

/** Le lot sous le film : sur le papier blanc, à l'encre noire. */
function Lot({ glitch }: { glitch: boolean }) {
  const lot = PRIZES.p20;
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-1.5 text-center">
      <span className="label bg-[#070707] px-2 py-1 !text-[0.62rem] font-bold text-white">{TICKET.won}</span>
      <strong className={`display block !text-nowrap text-[clamp(4rem,20vw,5.4rem)] !leading-[0.82] ${glitch ? s.glitch : ""}`}>
        {glitch ? (
          <>
            <span className="text-transparent">{lot.big}</span>
            {[0, 1, 2].map((k) => <span key={k} data-bande={k} aria-hidden>{lot.big}</span>)}
          </>
        ) : lot.big}
      </strong>
      <span className="text-[0.95rem] font-bold">{lot.small}</span>
    </div>
  );
}

/** Le ticket en papier : talon (marque, série, code-barres), perforations, zone à gratter. */
function Papier({ etat }: { etat: Etat }) {
  return (
    <div className={`${s.papier} mt-4`}>
      {(["hg", "hd", "bg", "bd"] as const).map((c) => <span key={c} data-c={c} className={s.repere} />)}
      <div className="flex items-center justify-between gap-3 px-3 pb-1.5 pt-2.5">
        <Wordmark className="h-[0.7rem] w-auto shrink-0" />
        <span className="label !text-[0.55rem] !tracking-[0.16em]">Série 001 · N° 000417</span>
        <CodeBarres className="h-4 w-16 shrink-0" />
      </div>
      <div className={s.perfo} />
      <div className="p-2.5 pt-2">
        <div className={`relative overflow-hidden bg-white ${etat === 3 ? "aspect-[2/1]" : "aspect-[16/8.5]"}`}>
          {etat !== 1 && <Lot glitch={etat === 3} />}
          {etat === 1 && <Film />}
          {etat === 2 && <FilmDechire />}
        </div>
      </div>
    </div>
  );
}

/** Les trois lots, dans une grille à filets blancs. Le gagné est rempli de rose, les autres s'éteignent. */
function Lots({ etat }: { etat: Etat }) {
  const fini = etat === 3;
  const cellule = (gagne: boolean) =>
    `relative grid min-w-0 content-center px-2 py-2 ${gagne ? "bg-[#ff2e93] text-[#070707]" : fini ? "text-white/30" : "text-white"}`;
  return (
    <ul aria-label={TICKET.toWin} className="mt-4 grid grid-cols-[1fr_1fr_1.3fr] gap-[2px] border-2 border-white bg-white">
      {(["p5", "p20"] as const).map((k) => (
        <li key={k} className={`${cellule(fini && k === "p20")} bg-[#070707] ${fini && k === "p20" ? "!bg-[#ff2e93]" : ""}`}>
          <span className="display block !text-nowrap text-[1.45rem] !leading-none">{PRIZES[k].big}</span>
          <span className="label mt-1.5 block whitespace-nowrap !text-[0.56rem] !tracking-normal">{PRIZES[k].small}</span>
        </li>
      ))}
      <li className={`${cellule(false)} bg-[#070707]`}>
        <span className={`label block !text-[0.57rem] font-bold ${fini ? "" : "text-[#ff2e93]"}`}>{TICKET.jackpot}</span>
        <span className="display mt-1 block text-[1.05rem] !leading-[0.92]">{PRIZES.pot.big}</span>
        <span className="label mt-1 block !text-[0.56rem] !tracking-normal">{PRIZES.pot.small}</span>
      </li>
    </ul>
  );
}

/** Une fenêtre du ticket, à l'un de ses trois états. */
function Fenetre({ etat }: { etat: Etat }) {
  const titre = etat === 3 ? TICKET.titleWon : TICKET.title;
  return (
    <div className={`${s.fenetre} w-[min(27rem,calc(100vw-1.5rem))] text-white`}>
      {/* Le bandeau rose : le nom du ticket et la croix */}
      <div className="flex h-11 items-center justify-between bg-[#ff2e93] pl-3.5 text-[#070707]">
        <p className="label flex items-center gap-2 !text-[0.68rem] font-bold">
          <span className={`${s.sourire} h-[0.95rem]`} aria-hidden />
          {TICKET.eyebrow}
        </p>
        <button type="button" aria-label={TICKET.close} className="grid h-11 w-11 place-items-center bg-[#070707] text-white">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" aria-hidden><path d="M3 3l10 10M13 3 3 13" /></svg>
        </button>
      </div>

      <div className="relative px-4 pb-4 pt-4 sm:px-5">
        <h2 className="display">
          <span className={`block ${etat === 3 ? "text-[clamp(2.7rem,13vw,3.5rem)]" : "text-[clamp(3.2rem,16.5vw,4.4rem)]"} !leading-[0.84]`}>{titre[0]}</span>
          <span className="mt-1 block text-[clamp(1.45rem,7.2vw,1.95rem)] text-[#ff2e93] !leading-[0.9]">{titre[1].replace(/ à /i, (m) => ` ${m.trim()}\u00a0`)}</span>
        </h2>

        {/* Gagné : la grille des lots s'efface, le ticket dit déjà tout (et la fenêtre tient sur un iPhone) */}
        {etat !== 3 && <Lots etat={etat} />}
        <Papier etat={etat} />

        {etat !== 3 && (
          <button type="button" className="label mt-1.5 py-2 !text-[0.68rem] font-bold text-white underline decoration-[#ff2e93] decoration-2 underline-offset-[5px]">
            {TICKET.skip} →
          </button>
        )}

        {etat === 3 && (
          <form className="mt-5">
            <label htmlFor="ticket-brutal-email" className="label block !text-[0.64rem] font-bold">{TICKET.emailLabel}</label>
            <input id="ticket-brutal-email" type="email" placeholder="toi@exemple.fr" className="mt-2 h-12 w-full border-2 border-white bg-white px-3.5 text-[1rem] text-[#070707] placeholder:text-[#070707]/45 focus:border-[#ff2e93] focus:outline-none" />
            <button type="button" className={`${s.bouton} display mt-2 h-[3.25rem] w-full text-[1.15rem] !tracking-[-0.02em]`}>{TICKET.submit}</button>
          </form>
        )}

        <p className="mt-3.5 border-t-2 border-white/90 pt-2.5 text-[0.75rem] leading-relaxed text-white/80">
          {TICKET.consent} <Link href={TICKET.path} className="font-semibold text-white underline decoration-[#ff2e93] decoration-2 underline-offset-2">{TICKET.rules}</Link>
        </p>
      </div>
    </div>
  );
}

const ETATS: { etat: Etat; nom: string }[] = [
  { etat: 1, nom: "1 — À l'ouverture" },
  { etat: 2, nom: "2 — À moitié gratté" },
  { etat: 3, nom: "3 — Gagné" },
];

/** La fenêtre du ticket en statique, à ses trois états côte à côte (les uns sous les autres sur téléphone). */
export function Proposition() {
  return (
    <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-start lg:justify-center lg:gap-8">
      {ETATS.map(({ etat, nom }) => (
        <figure key={etat} className="grid gap-3">
          <figcaption className="label !text-[0.66rem] font-bold text-[#070707]/70">{nom}</figcaption>
          <Fenetre etat={etat} />
        </figure>
      ))}
    </div>
  );
}
