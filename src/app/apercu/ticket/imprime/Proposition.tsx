import { Wordmark } from "@/components/site/Wordmark";
import { PRIZES, TICKET, type Prize } from "@/lib/content/ticket";
import s from "./ticket-imprime.module.css";

export const META = {
  nom: "Le ticket imprimé",
  idee: "Un vrai ticket de jeu en carton : blanc cassé, encre noire et un seul ton direct rose, perforations, fond de sécurité, code-barres, et un film argent mat qu'on entame pour de vrai.",
};

type Etat = "intact" | "entame" | "gagne";

/* — Petits outils de dessin, calculés une fois — */

/** Un hasard reproductible : même graine, même dessin (le serveur et le navigateur tracent la même chose). */
function hasard(graine: number) {
  let v = graine >>> 0;
  return () => {
    v = (v * 1664525 + 1013904223) >>> 0;
    return v / 2 ** 32;
  };
}

/** Une guilloche : des sinusoïdes déphasées qui se croisent, comme le fond de sécurité d'un billet. */
function guilloche(w: number, h: number, n: number, amp: number, tours: number): string[] {
  return Array.from({ length: n }, (_, k) => {
    const ph = (k / n) * Math.PI * 2;
    let d = "";
    for (let x = 0; x <= w; x += 3) {
      const t = (x / w) * Math.PI * 2;
      const y = h / 2 + amp * Math.sin(t * tours + ph) * (0.55 + 0.45 * Math.cos(t * 1.5 - ph * 0.5));
      d += `${x === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`;
    }
    return d;
  });
}

const GUILLOCHE_LOT = [...guilloche(320, 160, 14, 74, 3), ...guilloche(320, 160, 10, 60, 5)];

/** Le code-barres de la souche : des barres de 1 à 3 modules, tirées une fois. */
const BARRES: [number, number][] = (() => {
  const r = hasard(4271);
  const out: [number, number][] = [[0, 1], [2, 1]];
  let x = 4;
  while (x < 112) {
    const w = 1 + Math.floor(r() * 3);
    out.push([x, w]);
    x += w + 1 + Math.floor(r() * 2);
  }
  out.push([x, 1], [x + 2, 1]);
  return out;
})();
const LARGEUR_BARRES = BARRES[BARRES.length - 1][0] + 1;

/** Le trajet du doigt sur le ticket entamé (repère du film : 320 × 148). */
const TRAJET = "M58 56 L150 44 L70 76 L204 54 L84 92 L248 68 L112 106 L258 88 L196 110";
const POINTS_TRAJET: [number, number][] = [[58, 56], [150, 44], [70, 76], [204, 54], [84, 92], [248, 68], [112, 106], [258, 88], [196, 110]];
const LARGEUR_TRAIT = 25;

/** Les éclats de latex arrachés au bord du trait, et les copeaux tombés sur le ticket. */
const ECLATS = (() => {
  const r = hasard(77);
  const out: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < POINTS_TRAJET.length - 1; i++) {
    const [ax, ay] = POINTS_TRAJET[i], [bx, by] = POINTS_TRAJET[i + 1];
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let k = 0; k < 7; k++) {
      const t = r(), side = r() < 0.5 ? -1 : 1, off = LARGEUR_TRAIT / 2 + 1 + r() * 5;
      out.push({ x: ax + (bx - ax) * t + nx * off * side, y: ay + (by - ay) * t + ny * off * side, r: 0.5 + r() * 1.3 });
    }
  }
  return out;
})();

function copeaux(graine: number, n: number, zone: [number, number, number, number]) {
  const r = hasard(graine);
  return Array.from({ length: n }, () => {
    const cx = zone[0] + r() * zone[2], cy = zone[1] + r() * zone[3], taille = 0.9 + r() * 2.2, cotes = 5 + Math.floor(r() * 3);
    const pts = Array.from({ length: cotes }, (_, k) => {
      const a = (k / cotes) * Math.PI * 2 + r() * 0.5, d = taille * (0.55 + r() * 0.6);
      return `${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}`;
    }).join(" ");
    return { pts, sombre: r() < 0.35 };
  });
}
const COPEAUX_ENTAME = copeaux(12, 22, [50, 34, 200, 90]);
const COPEAUX_GAGNE = copeaux(31, 9, [12, 10, 296, 128]);

const MICRO = "FOOLS · ".repeat(60);

/* — Le film à gratter — */

/**
 * Le film argent mat, en SVG pour la maquette. Sur le vrai ticket, ScratchLayer le peint sur son canvas ainsi
 * (en pixels CSS, multipliés par `dpr`) :
 * 1. Fond : aplat gris argent MAT #c3c2bc, sans dégradé ni reflet ; grain : pour chaque pixel, luminance × (0,9 à 1,05)
 *    au hasard (ImageData), c'est ce qui donne le latex ; puis des stries horizontales : par ligne de pixels, un
 *    facteur lent (bruit 1D sur y, ± 4 %) qui s'ajoute au grain — le métal brossé, mat, sans aucun reflet.
 * 2. Trame imprimée : un motif de 70 × 34 px tourné de −10°, répété : le sourire (public/brand/sourire.svg chargé en
 *    Image puis recoloré en #5e5d59 par `source-in` sur un petit canvas) en 26 × 11 px, et « GRATTE ICI » en
 *    JetBrains Mono 5 px, en quinconce ; le tout à 55 % d'opacité (createPattern + setTransform).
 * 3. Au centre, un bandeau uni du même gris entre deux filets noirs de 0,8 px, et TICKET.scratch en Archivo Black
 *    noir (hauteur × 0,21) : d'abord une copie rose #FF2E93 décalée de (−1,8 ; +1,6) px, puis le noir — le repérage raté.
 * 4. Bord : le film s'arrête à 3 px du cadre, sur un contour légèrement tremblé (lineTo tous les 6 px, ± 0,8 px).
 * 5. Gratter : pas de trait rond lisse. À chaque pas de 4 px du doigt, d'abord un anneau #84837e (rayon + 2 px,
 *    `source-atop`) pour le bord sombre du latex arraché, puis en `destination-out` un polygone de 14 sommets au rayon
 *    r × (0,8 à 1,1) au hasard (r = hauteur × 0,13), et 2 ou 3 éclats (disques de 0,5 à 1,8 px) jetés juste au-delà.
 * 6. `onFlake` : plus de paillettes dorées — des copeaux gris (polygones #b3b2ac / #8d8c87, 1 à 3 px) qui tombent et
 *    restent une seconde posés sur le ticket.
 * 7. Passé 48 % : le reste du film s'efface d'un coup, sauf une bordure de latex déchirée de 6 à 10 px (le même
 *    polygone irrégulier, à l'échelle du cadre) et quelques copeaux — pas de fondu, pas de halo, pas de confettis.
 */
function Film({ etat, id }: { etat: Etat; id: string }) {
  const label = TICKET.scratch.toUpperCase();
  return (
    <svg viewBox="0 0 320 148" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
      <defs>
        {/* Le grain du latex : un bruit fin multiplié sur le gris */}
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="fin" />
          {/* des stries horizontales très étirées : le latex métallisé, mat, sans reflet */}
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.9" numOctaves="2" seed="3" result="stries" />
          <feComposite in="fin" in2="stries" operator="arithmetic" k2="0.55" k3="0.45" result="bruit" />
          <feColorMatrix in="bruit" type="saturate" values="0" result="gris" />
          <feComponentTransfer in="gris" result="doux">
            <feFuncR type="linear" slope="0.5" intercept="0.7" />
            <feFuncG type="linear" slope="0.5" intercept="0.7" />
            <feFuncB type="linear" slope="0.5" intercept="0.7" />
            <feFuncA type="linear" slope="0" intercept="1" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="doux" mode="multiply" />
        </filter>
        {/* Le sourire de la trame, recoloré en gris d'encre */}
        <filter id={`${id}-encre`}>
          <feColorMatrix type="matrix" values="0 0 0 0 0.37  0 0 0 0 0.365  0 0 0 0 0.35  0 0 0 1 0" />
        </filter>
        {/* Le bord du film, à peine tremblé */}
        <filter id={`${id}-bord`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="1" seed="2" result="t" />
          <feDisplacementMap in="SourceGraphic" in2="t" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* Le bord du latex arraché : grosses dents, puis petites */}
        <filter id={`${id}-dechire`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="11" result="t1" />
          <feDisplacementMap in="SourceGraphic" in2="t1" scale="11" xChannelSelector="R" yChannelSelector="G" result="d1" />
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="1" seed="5" result="t2" />
          <feDisplacementMap in="d1" in2="t2" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id={`${id}-trame`} width="84" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(-10)">
          <image href="/brand/sourire.svg" x="3" y="3" width="26" height="10.7" filter={`url(#${id}-encre)`} />
          <text x="40" y="11" fontSize="5.2" letterSpacing="0.6" fill="#5e5d59" style={{ fontFamily: "var(--font-mono)" }}>{label}</text>
          <image href="/brand/sourire.svg" x="46" y="20" width="26" height="10.7" filter={`url(#${id}-encre)`} />
          <text x="2" y="28" fontSize="5.2" letterSpacing="0.6" fill="#5e5d59" style={{ fontFamily: "var(--font-mono)" }}>{label}</text>
        </pattern>
        <mask id={`${id}-masque`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="340" height="180">
          <rect x="3" y="3" width="314" height="142" fill="#fff" filter={`url(#${id}-bord)`} />
          {etat === "entame" && (
            <>
              <path d={TRAJET} fill="none" stroke="#000" strokeWidth={LARGEUR_TRAIT} strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-dechire)`} />
              <path d="M270 30 L292 26" fill="none" stroke="#000" strokeWidth="12" strokeLinecap="round" filter={`url(#${id}-dechire)`} />
              {ECLATS.map((e, i) => <circle key={i} cx={e.x} cy={e.y} r={e.r} fill="#000" />)}
            </>
          )}
          {etat === "gagne" && <rect x="11" y="11" width="298" height="126" fill="#000" filter={`url(#${id}-dechire)`} />}
        </mask>
      </defs>

      <g mask={`url(#${id}-masque)`}>
        <rect width="320" height="148" fill="#c3c2bc" filter={`url(#${id}-grain)`} />
        <rect width="320" height="148" fill={`url(#${id}-trame)`} opacity="0.55" />
        {/* Le bandeau du centre et son mot */}
        <rect x="0" y="52" width="320" height="44" fill="#c3c2bc" filter={`url(#${id}-grain)`} />
        <rect x="0" y="52" width="320" height="0.8" fill="#0b0b0b" />
        <rect x="0" y="95.2" width="320" height="0.8" fill="#0b0b0b" />
        <text x="158.2" y="87.6" textAnchor="middle" fontSize="33" letterSpacing="-1.2" fill="#ff2e93" style={{ fontFamily: "var(--font-display)" }}>{label}</text>
        <text x="160" y="86" textAnchor="middle" fontSize="33" letterSpacing="-1.2" fill="#0b0b0b" style={{ fontFamily: "var(--font-display)" }}>{label}</text>
        {/* Le bord sombre du latex arraché */}
        {etat === "entame" && (
          <g fill="none" stroke="#97968f" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-dechire)`}>
            <path d={TRAJET} strokeWidth={LARGEUR_TRAIT + 3} />
            <path d="M270 30 L292 26" strokeWidth="15" />
          </g>
        )}
        {etat === "gagne" && <rect x="9" y="9" width="302" height="130" fill="none" stroke="#97968f" strokeWidth="3" filter={`url(#${id}-dechire)`} />}
        {/* Les rayures de la pièce, là où elle a glissé sans arracher */}
        {etat === "entame" && (
          <g fill="none" strokeLinecap="round">
            <path d="M246 118 Q270 110 296 122" stroke="#6f6e69" strokeWidth="0.6" opacity="0.7" />
            <path d="M30 40 Q52 30 70 38" stroke="#6f6e69" strokeWidth="0.5" opacity="0.6" />
            <path d="M252 122 Q276 115 300 126" stroke="#efeee9" strokeWidth="0.5" opacity="0.6" />
            <path d="M24 126 L58 112" stroke="#6f6e69" strokeWidth="0.5" opacity="0.5" />
          </g>
        )}
      </g>

      {/* Les copeaux de latex tombés sur le ticket */}
      {(etat === "entame" ? COPEAUX_ENTAME : etat === "gagne" ? COPEAUX_GAGNE : []).map((c, i) => (
        <polygon key={i} points={c.pts} fill={c.sombre ? "#8d8c87" : "#b3b2ac"} stroke="#6f6e69" strokeWidth="0.25" />
      ))}
    </svg>
  );
}

/* — Ce qui est imprimé sous le film — */

function Lot({ prize, id }: { prize: Prize; id: string }) {
  return (
    <div className={`${s.aplat} absolute inset-[4px] grid place-content-center text-center text-[#0b0b0b]`}>
      <svg viewBox="0 0 320 160" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
        <g fill="none" stroke="#0b0b0b" strokeWidth="0.3" opacity="0.13">
          {GUILLOCHE_LOT.map((d, i) => <path key={`${id}-${i}`} d={d} />)}
        </g>
      </svg>
      <span className="label relative z-[1] !text-[0.62rem] font-bold">{TICKET.won}</span>
      <strong className="display relative z-[1] mt-1 block whitespace-nowrap text-[4.1rem] !leading-[0.86]">{PRIZES[prize].big}</strong>
      <span className="label relative z-[1] mt-1.5 !text-[0.62rem] font-bold">{PRIZES[prize].small}</span>
    </div>
  );
}

/* — Les pièces du ticket — */

function Croix() {
  return (
    <button type="button" aria-label={TICKET.close} className="grid h-10 w-10 place-items-center border-[1.5px] border-[#0b0b0b] text-[#0b0b0b] hover:bg-[#0b0b0b] hover:text-[#ff2e93]">
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 3l10 10M13 3 3 13" /></svg>
    </button>
  );
}

/** La table des lots, imprimée en filets fins. */
function Lots() {
  return (
    <div className="relative mt-3.5">
      <div className="flex items-baseline justify-between border-b-[1.5px] border-[#0b0b0b] pb-1">
        <span className="label !text-[0.58rem] font-bold">{TICKET.toWin}</span>
        <span className="label !text-[0.5rem] text-[#0b0b0b]/55">Lots · série 001</span>
      </div>
      <ul>
        {(["p5", "p20"] as Prize[]).map((k) => (
          <li key={k} className="grid grid-cols-[4.9rem_1fr] items-baseline border-b border-[#0b0b0b]/75 py-[3px]">
            <span className="display text-[1.15rem]">{PRIZES[k].big}</span>
            <span className="text-[0.8rem]">{PRIZES[k].small}</span>
          </li>
        ))}
        <li className={`${s.aplat} relative mt-[3px] min-h-[4rem] py-1 pl-2.5 pr-[4.6rem]`}>
          <span className="label relative z-[1] block !text-[0.52rem] font-bold">{TICKET.jackpot}</span>
          <span className="relative z-[1] mt-0.5 flex flex-wrap items-baseline gap-x-2">
            <span className="display text-[1.15rem]">{PRIZES.pot.big}</span>
            <span className="text-[0.8rem]">{PRIZES.pot.small}</span>
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element -- le vrai pot, fichier fixe */}
          <img src="/bouffon/pre-workout-fools-detoure-400.webp" alt="" className={`${s.bichromie} absolute bottom-0 right-2 h-[calc(100%-0.25rem)] w-auto`} />
        </li>
      </ul>
    </div>
  );
}

/** Les petites équerres de coupe autour de la zone de jeu */
function Equerres() {
  const c = "absolute h-2 w-2 border-[#0b0b0b]";
  return (
    <>
      <span aria-hidden className={`${c} -left-2 -top-2 border-b border-r`} />
      <span aria-hidden className={`${c} -right-2 -top-2 border-b border-l`} />
      <span aria-hidden className={`${c} -bottom-2 -left-2 border-r border-t`} />
      <span aria-hidden className={`${c} -bottom-2 -right-2 border-l border-t`} />
    </>
  );
}

/** La souche, détachée du ticket par la rangée de trous : code-barres, numéro, marques de l'imprimeur. */
function Souche() {
  return (
    <div className={`${s.papier} ${s.souche} flex items-center gap-3 px-4 pb-3 pt-3.5`}>
      <div className="shrink-0">
        <svg viewBox={`0 0 ${LARGEUR_BARRES} 30`} className="block h-6 w-[7rem]" preserveAspectRatio="none" aria-hidden>
          {BARRES.map(([x, w], i) => <rect key={i} x={x} y="0" width={w} height="30" fill="#0b0b0b" />)}
        </svg>
        <p className="mt-0.5 font-mono text-[0.48rem] tracking-[0.3em] text-[#0b0b0b]">001 004271 7</p>
      </div>
      <p className="label !text-[0.48rem] !leading-[1.55] text-[#0b0b0b]/70">Série 001<br />Souche</p>
      <div className="ml-auto flex items-center gap-2.5" aria-hidden>
        {/* La gamme de contrôle de l'imprimeur : noir, rose, rose tramé */}
        <span className="flex">
          <span className="h-2 w-2 bg-[#0b0b0b]" />
          <span className="h-2 w-2 bg-[#ff2e93]" />
          <span className="h-2 w-2 bg-[#ff2e93]/45" />
        </span>
        {/* La croix de repérage, rose et noire pas tout à fait l'une sur l'autre */}
        <svg viewBox="0 0 20 20" className="h-5 w-5">
          <g fill="none" stroke="#ff2e93" strokeWidth="0.8" transform="translate(0.7 0.6)"><circle cx="10" cy="10" r="5.5" /><path d="M10 1v18M1 10h18" /></g>
          <g fill="none" stroke="#0b0b0b" strokeWidth="0.8"><circle cx="10" cy="10" r="5.5" /><path d="M10 1v18M1 10h18" /></g>
        </svg>
      </div>
    </div>
  );
}

/** La fenêtre du ticket, figée dans un de ses trois états. Gagné, la table des lots s'efface : le lot est dans la zone de jeu. */
function Ticket({ etat }: { etat: Etat }) {
  const prize: Prize = "p20";
  const gagne = etat === "gagne";
  const titre = gagne ? TICKET.titleWon : TICKET.title;
  return (
    <div className="text-[#0b0b0b]">
      <div className={`${s.papier} ${s.securite} ${s.corps}`}>
        {/* Le bandeau rose du haut : le wordmark, l'étiquette, la croix */}
        <div className={`${s.aplat} relative flex items-center justify-between py-2 pl-4 pr-2`}>
          <div className="relative z-[1] flex items-center gap-3">
            <Wordmark className="h-[0.8rem] w-auto text-[#0b0b0b]" />
            <span className="label !text-[0.62rem] font-bold">{TICKET.eyebrow}</span>
          </div>
          <div className="relative z-[1]"><Croix /></div>
        </div>

        <div className="px-4 pb-4 pt-2">
          {/* Le micro-texte de sécurité et le numéro du ticket */}
          <div className="flex items-center gap-2.5" aria-hidden>
            <div className={`${s.micro} min-w-0 flex-1`}>{MICRO}</div>
            <span className="shrink-0 font-mono text-[0.56rem] tracking-[0.16em]">N° 001-004271</span>
          </div>

          {/* Le titre */}
          <div className="relative mt-2.5">
            <h2 className="relative">
              <span className="display block text-[clamp(2.4rem,11vw,3.2rem)] !leading-[0.84]">{titre[0]}</span>
              <span className="display mt-2 block text-[1.35rem] !leading-[1.2]"><span className={s.surligne}>{titre[1].replace(/ à /g, " à\u00a0")}</span></span>
            </h2>
          </div>

          {!gagne && <Lots />}

          {/* La zone de jeu : le lot imprimé, le film par-dessus */}
          <div className="mt-5">
            <div className="relative border-[1.5px] border-[#0b0b0b] p-[5px]">
              <Equerres />
              {/* La légende posée sur le filet du cadre */}
              <span className="label absolute -top-[0.42rem] left-3 z-[2] bg-[#f1ede3] px-1 !text-[0.48rem] !leading-none text-[#0b0b0b]/70">Zone de jeu</span>
              <span className="label absolute -top-[0.42rem] right-3 z-[2] bg-[#f1ede3] px-1 !text-[0.48rem] !leading-none text-[#0b0b0b]/70">1 / 1</span>
              <div className="relative aspect-[320/148] overflow-hidden">
                <Lot prize={prize} id={etat} />
                <Film etat={etat} id={`film-${etat}`} />
              </div>
            </div>
          </div>

          {gagne ? (
            <form className="mt-4" action="#">
              <label htmlFor={`email-${etat}`} className="text-[0.9rem] font-semibold">{TICKET.emailLabel}</label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input id={`email-${etat}`} type="email" placeholder="toi@exemple.fr" autoComplete="email" className={`${s.champ} sm:flex-1`} />
                <button type="submit" className={`${s.bouton} label shrink-0 px-5 !text-[0.78rem] font-bold`}>{TICKET.submit}</button>
              </div>
            </form>
          ) : (
            <button type="button" className="mt-3 text-[0.8rem] font-medium underline decoration-[1.5px] underline-offset-4">{TICKET.skip}</button>
          )}

          <p className="mt-3 text-[0.72rem] leading-relaxed text-[#0b0b0b]/70">
            {TICKET.consent} <a href={TICKET.path} className="underline underline-offset-2">{TICKET.rules}</a>
          </p>
        </div>
      </div>
      <Souche />
    </div>
  );
}

const ETATS: { etat: Etat; titre: string }[] = [
  { etat: "intact", titre: "1 — À l'ouverture" },
  { etat: "entame", titre: "2 — À moitié gratté" },
  { etat: "gagne", titre: "3 — Gagné" },
];

export function Proposition() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-14">
      {ETATS.map(({ etat, titre }) => (
        <section key={etat} className="w-[min(27rem,calc(100vw-1.5rem))]">
          <p className="label mb-3 !text-[0.66rem] text-white/60">{titre}</p>
          <Ticket etat={etat} />
        </section>
      ))}
    </div>
  );
}
