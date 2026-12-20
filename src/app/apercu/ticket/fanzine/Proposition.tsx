import type { CSSProperties, ReactNode } from "react";
import { PRIZES, TICKET } from "@/lib/content/ticket";
import { Wordmark } from "@/components/site/Wordmark";
import s from "./ticket-fanzine.module.css";

export const META = {
  nom: "Le fanzine",
  idee: "Une page de fanzine photocopiée et scotchée à la main : titre en lettres découpées, lot caché sous un gros coup de marqueur noir qu'on gratte, tampon « GAGNÉ » rose qui bave.",
};

/* Hasard fixe (même rendu serveur et navigateur) : mulberry32. */
function hasard(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PAPIER = "#f1efe9";
const ROSE = "#ff2e93";

/* Les filtres, posés une fois pour les trois états. */
function Filtres() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        {/* Bord de marqueur : le trait mord le papier, rien n'est lisse */}
        <filter id="fz-feutre" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="5" />
        </filter>
        {/* Bord gratté : la pièce arrache le feutre par éclats, le bord est déchiqueté */}
        <filter id="fz-eclats" filterUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="240">
          <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="5" />
          <feDisplacementMap in="SourceGraphic" scale="9" />
        </filter>
        {/* Encre qui bave : flou puis seuil (les angles gonflent), et des manques là où le tampon n'a pas pris */}
        <filter id="fz-bave" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9" result="ondes" />
          <feDisplacementMap in="SourceGraphic" in2="ondes" scale="3" result="bouge" />
          <feGaussianBlur in="bouge" stdDeviation="0.6" result="flou" />
          <feComponentTransfer in="flou" result="gras">
            <feFuncA type="discrete" tableValues="0 0 1 1 1" />
          </feComponentTransfer>
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="2" result="trous" />
          <feColorMatrix in="trous" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 11" result="manques" />
          <feComposite in="gras" in2="manques" operator="in" />
        </filter>
        {/* Les points de toner semés sur la page */}
        <filter id="fz-toner" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.04  0 0 0 0 0.04  0 0 0 0 0.04  0 0 0 14 -10.2" />
        </filter>
        {/* Les taches de toner plus grosses, sur les bords */}
        <filter id="fz-taches" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="12" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.04  0 0 0 0 0.04  0 0 0 0 0.04  0 0 0 26 -18.4" />
        </filter>
      </defs>
    </svg>
  );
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

/* Le gribouillis du marqueur : des allers-retours de gauche à droite qui descendent (repère 400 × 200).
   Les virages restent dans la zone : les bouts ronds du feutre festonnent les côtés, le papier se voit entre eux. */
function zigzag(graine: number, pas: number, depart: number, fin: number) {
  const r = hasard(graine);
  const pts: string[] = [];
  for (let y = depart, gauche = true; y < fin; y += pas, gauche = !gauche) {
    pts.push(`${(gauche ? 22 + r() * 12 : 378 - r() * 12).toFixed(1)},${(y + (r() - 0.5) * 6).toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}
const PASSE_1 = zigzag(3, 19, 20, 190);
const PASSE_2 = zigzag(11, 25, 30, 180);
/* Les coups de pièce de l'état « à moitié gratté » : ils ouvrent le lot au milieu ; le haut à droite et le bas
   restent sous le feutre (le mot « GRATTE ICI », pris dans la zone grattée, a disparu avec lui). */
const GRATTES: [string, number][] = [
  ["M34,46 C80,38 120,52 170,42 S220,48 236,44", 32],
  ["M22,76 C80,66 150,86 230,72 S300,80 338,70", 38],
  ["M26,108 C90,98 170,116 250,102 S318,110 364,104", 38],
];
/* Les restes de feutre dans la zone grattée : la pièce n'enlève jamais tout. */
const RESTES = (() => {
  const r = hasard(31);
  return Array.from({ length: 40 }, () => [36 + r() * 290, 36 + r() * 84, 0.6 + r() * 1.8] as const);
})();

/**
 * Le film à gratter : un gros aplat de marqueur noir posé à la main sur le lot, et « GRATTE ICI » repassé au
 * correcteur blanc. Dans ScratchLayer (canvas), il se dessine ainsi :
 *  1. fond transparent (le papier blanc du ticket se voit) ; deux passes de traits noirs #0b0b0b en allers-retours
 *     gauche-droite qui descendent (pas ≈ 0,1 × hauteur, lineWidth ≈ 0,23 × hauteur, lineCap/lineJoin « round ») :
 *     la première en #191919 OPAQUE (le lot ne doit jamais transparaître), la seconde en #050505 à globalAlpha 0,8
 *     pour que les recouvrements foncent ; virages tirés au hasard à 5-9 % des bords : les bouts ronds du feutre
 *     festonnent les côtés et laissent voir le papier aux coins (le lot est imprimé en retrait, hors de ces coins) ;
 *  2. sur chaque passe, deux traits fins #3a3a3a (1 px, alpha 0,4) décalés de ±0,06 × hauteur : les stries du feutre ;
 *  3. les bords qui mordent : 300 petits disques noirs (1 à 4 px) semés le long du tracé, côté papier ;
 *  4. les manques de toner : 1 200 points de 1 px effacés au hasard (globalCompositeOperation « destination-out ») ;
 *  5. « GRATTE ICI » en Archivo Black blanc #f1efe9, penché de −4°, souligné d'un trait de correcteur (4 px, round),
 *     puis quelques points effacés dedans.
 * Au grattage : pinceau non pas rond mais en éclats (un polygone de 7 points tiré au hasard à chaque appel, posé en
 * « destination-out »), et les éclats qui sautent sont des petits bouts de marqueur NOIRS, plus de paillettes dorées.
 */
function Film({ entame = false }: { entame?: boolean }) {
  const r = hasard(entame ? 5 : 6);
  const masque = entame ? "fz-masque-gratte" : undefined;
  return (
    <svg aria-hidden viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
      {entame && (
        <defs>
          <mask id="fz-masque-gratte" maskUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="240">
            <rect x="-20" y="-20" width="440" height="240" fill="#fff" />
            <g filter="url(#fz-eclats)" stroke="#000" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {GRATTES.map(([d, w], i) => <path key={i} d={d} strokeWidth={w} />)}
            </g>
            {/* Les stries laissées par la tranche de la pièce, et les restes de feutre */}
            <g stroke="#fff" fill="none" strokeLinecap="round" opacity="0.5">
              <path d="M40,74 C120,68 200,80 290,70" strokeWidth="0.9" />
              <path d="M60,128 C130,122 200,130 300,124" strokeWidth="0.7" />
            </g>
            {RESTES.map(([x, y, rr], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={rr.toFixed(2)} fill="#fff" />)}
          </mask>
        </defs>
      )}
      <g mask={masque ? `url(#${masque})` : undefined}>
        <g filter="url(#fz-feutre)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Première passe opaque (rien ne transparaît du lot), la seconde fonce là où elle repasse */}
          <path d={PASSE_1} stroke="#191919" strokeWidth="46" />
          <path d={PASSE_2} stroke="#050505" strokeWidth="38" opacity="0.8" />
          {/* Les stries du feutre : la pointe sèche laisse des filets plus clairs dans le sens du trait */}
          <path d={PASSE_1} stroke="#444" strokeWidth="1.1" opacity="0.45" transform="translate(0 11)" />
          <path d={PASSE_1} stroke="#3a3a3a" strokeWidth="0.8" opacity="0.4" transform="translate(0 -13)" />
          <path d={PASSE_2} stroke="#333" strokeWidth="0.9" opacity="0.4" transform="translate(0 -8)" />
        </g>
        {/* Les manques de toner dans le noir */}
        {Array.from({ length: 70 }, (_, i) => (
          <circle key={i} cx={(r() * 400).toFixed(1)} cy={(r() * 200).toFixed(1)} r={(0.5 + r() * 1.1).toFixed(2)} fill="#5a5a5a" opacity="0.6" />
        ))}
        {/* « Gratte ici » au correcteur blanc */}
        <g filter="url(#fz-feutre)" transform="rotate(-4 200 100)">
          <text x="200" y="117" textAnchor="middle" fill={PAPIER} style={{ fontFamily: "var(--font-display)", fontSize: 46, letterSpacing: "-0.02em" }}>
            {TICKET.scratch.toUpperCase()}
          </text>
          {/* Le soulignement au correcteur, d'un seul geste */}
          <path d="M92,132 C150,126 230,134 312,124" fill="none" stroke={PAPIER} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

/* Un trait de marqueur rose fait main autour d'un lot (ouvert, il dépasse). */
function Entoure({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 120" preserveAspectRatio="none" className={`pointer-events-none absolute ${className}`}>
      <path d="M118,8 C60,2 8,20 6,58 C4,98 70,116 120,112 C176,108 198,80 192,48 C186,18 140,6 88,12" fill="none" stroke={ROSE} strokeWidth="4.5" strokeLinecap="round" filter="url(#fz-feutre)" vectorEffect="non-scaling-stroke" />
    </svg>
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
    <svg aria-hidden viewBox="0 0 96 20" className={className}>
      {BARRES.map(([x, w], i) => <rect key={i} x={x} y="0" width={w} height="20" fill="#0b0b0b" />)}
    </svg>
  );
}

function Ruban({ className, style }: { className: string; style?: CSSProperties }) {
  return <span aria-hidden className={`${s.ruban} ${className}`} style={style} />;
}

/* La croix pour fermer, tracée au marqueur. */
function Croix() {
  return (
    <button type="button" aria-label={TICKET.close} className="-m-1.5 grid h-10 w-10 shrink-0 place-items-center">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#0b0b0b" strokeWidth="3.2" strokeLinecap="round" aria-hidden filter="url(#fz-feutre)">
        <path d="M4.5 5 C9 9.5 14 14.5 19.5 19.2" />
        <path d="M19 4.2 C14 9 9.5 14.2 4.8 19.5" />
      </svg>
    </button>
  );
}

type Etat = "ouvert" | "entame" | "gagne";

/** Les trois lots, découpés et collés. Le gagné est entouré au marqueur rose, les autres pâlissent. */
function Lots({ etat }: { etat: Etat }) {
  const gagne = etat === "gagne";
  const pale = gagne ? "opacity-40" : "";
  return (
    <div className="relative mt-5">
      <p className="label !text-[0.62rem] font-bold">{TICKET.toWin}</p>
      <ul aria-label={TICKET.toWin} className="mt-1.5 grid grid-cols-[1fr_1fr_1.45fr] items-stretch gap-2.5">
        {(["p5", "p20"] as const).map((k, i) => (
          <li key={k} className="relative grid" style={{ transform: `rotate(${i ? 1.6 : -1.8}deg)` }}>
            <span className={`grid content-center justify-items-center px-1 py-2.5 text-center ${s.coupon} ${gagne && k !== "p20" ? "opacity-40" : ""}`} style={{ background: i ? "#ffffff" : "#d6d3cb" }}>
              <span className="display text-[1.55rem]">{PRIZES[k].big}</span>
              <span className="label mt-1 !text-[0.56rem] !tracking-[0.06em] font-bold leading-tight">{PRIZES[k].small}</span>
            </span>
            {gagne && k === "p20" && <Entoure className="-left-3 -top-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)]" />}
          </li>
        ))}
        <li className={`relative flex items-center gap-1 bg-white py-1 pl-0.5 pr-1.5 ${s.coupon} ${pale}`} style={{ transform: "rotate(-1deg)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
          <img src="/bouffon/pre-workout-fools-detoure-400.webp" alt="" className={`h-[4.6rem] w-[3.3rem] shrink-0 object-contain ${s.potCopie}`} />
          <span className="grid min-w-0 leading-none">
            <span className="label whitespace-nowrap !text-[0.56rem] !tracking-[0.02em] font-bold">{TICKET.jackpot}</span>
            <span className="display mt-1 text-[0.98rem] !leading-[0.9]">{PRIZES.pot.big}</span>
            <span className="mt-1 max-w-[5.5rem] text-[0.68rem] font-semibold leading-tight">{PRIZES.pot.small}</span>
          </span>
        </li>
      </ul>
      {/* Le gros lot entouré au marqueur, tant qu'on n'a pas gratté */}
      {!gagne && <Entoure className="-right-2 -top-0.5 h-[calc(100%+0.6rem)] w-[44%]" />}
    </div>
  );
}

/** Le tampon rond « GAGNÉ », encre rose qui bave, frappé un peu de travers sur le bord du lot. */
function Tampon() {
  return (
    <div aria-hidden className={`pointer-events-none absolute -right-3 top-[38%] rotate-[-14deg] ${s.tampon}`}>
      <svg viewBox="0 0 100 100" className="h-[6rem] w-[6rem]" filter="url(#fz-bave)">
        <defs><path id="fz-anneau" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
        <circle cx="50" cy="50" r="47" fill="none" stroke={ROSE} strokeWidth="3.5" />
        <circle cx="50" cy="50" r="31" fill="none" stroke={ROSE} strokeWidth="1.6" />
        <text fill={ROSE} style={{ fontFamily: "var(--font-mono)", fontSize: 9.4, fontWeight: 800, letterSpacing: "0.1em" }}>
          <textPath href="#fz-anneau">FOOLS · SÉRIE 001 · N° 000 001 ·</textPath>
        </text>
        <text x="50" y="57" textAnchor="middle" fill={ROSE} style={{ fontFamily: "var(--font-display)", fontSize: 18 }}>GAGNÉ</text>
      </svg>
    </div>
  );
}

/** Le ticket : souche numérotée, ligne de perforation, la zone à gratter, et la mention de fabrication. */
function Ticket({ etat }: { etat: Etat }) {
  return (
    <div className="relative mt-5 border-2 border-[#0b0b0b] bg-white" style={{ transform: "rotate(-0.6deg)" }}>
      <Ruban className="-left-4 -top-2.5 h-5 w-16 -rotate-[28deg]" />
      <Ruban className="-right-4 -bottom-2 h-5 w-16 -rotate-[24deg]" />
      <div className="flex items-center justify-between bg-[#0b0b0b] px-3 py-1.5 text-[#f1efe9]">
        <Wordmark className="h-[0.62rem] w-auto" />
        <span className="label !text-[0.56rem]">Série 001 · N° 000 001</span>
      </div>
      <div className={`${s.perfo} bg-[#0b0b0b]`} />
      <div className="relative m-2.5 aspect-[2/1] overflow-hidden">
        {/* Le lot, imprimé sous le film */}
        <div className="absolute inset-0 grid content-center justify-items-start pl-7">
          <span className="label bg-[#0b0b0b] px-1.5 py-0.5 !text-[0.6rem] font-bold text-[#f1efe9]">{TICKET.won}</span>
          <strong className="display mt-1.5 block text-[3.7rem] !leading-[0.82] tracking-[-0.06em]">{PRIZES.p20.big}</strong>
          <span className="mt-2 text-[0.95rem] font-semibold">{PRIZES.p20.small}</span>
        </div>
        {etat !== "gagne" && <Film entame={etat === "entame"} />}
      </div>
      {etat === "gagne" && <Tampon />}
      {/* Des éclats de feutre tombés pendant le grattage */}
      {etat === "entame" && (
        <svg aria-hidden viewBox="0 0 120 20" className="pointer-events-none absolute -bottom-6 right-[16%] h-5 w-28">
          {[[8, 4, 0], [24, 11, 40], [41, 3, 80], [58, 13, 20], [77, 6, 60], [99, 12, 10], [112, 5, 30]].map(([x, y, a], i) => (
            <polygon key={i} points="0,0 4,1 3,4 -1,3" fill="#0b0b0b" transform={`translate(${x} ${y}) rotate(${a})`} />
          ))}
        </svg>
      )}
      <div className="flex items-end justify-between gap-3 border-t-2 border-dashed border-[#0b0b0b] px-3 pb-1.5 pt-1.5">
        <span className="label !text-[0.54rem] leading-snug text-[#3b3a37]">Tiré à la photocopieuse<br />Collé main · série 001</span>
        <CodeBarres className="h-5 w-[5.5rem]" />
      </div>
    </div>
  );
}

/** Une fenêtre du ticket, dans l'un des trois états. */
function Fenetre({ etat }: { etat: Etat }) {
  const gagne = etat === "gagne";
  const titre = gagne ? TICKET.titleWon : TICKET.title;
  return (
    <div className="relative w-[min(27rem,calc(100vw-1.5rem))]">
      <div className={`relative overflow-hidden px-5 pb-6 pt-5 ${s.feuille}`}>
        {/* La matière de la photocopie : bord de vitre, traces, taches et points de toner, grain */}
        <span aria-hidden className={s.bordToner} style={{ filter: "url(#fz-feutre)" }} />
        <span aria-hidden className={s.trace} style={{ top: "31%" }} />
        <span aria-hidden className={s.trace} style={{ top: "77%", opacity: 0.08 }} />
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply">
          <rect width="100%" height="100%" filter="url(#fz-toner)" opacity="0.55" />
          <rect x="95%" width="5%" height="100%" filter="url(#fz-taches)" opacity="0.75" />
          <rect y="97.5%" width="100%" height="2.5%" filter="url(#fz-taches)" opacity="0.4" />
        </svg>

        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            {/* L'étiquette, sur un bout de scotch */}
            <p className="relative -ml-1 mt-1 -rotate-[2.5deg]">
              <span aria-hidden className={`${s.ruban} absolute -inset-x-3 -inset-y-1.5`} />
              <span className="label relative !text-[0.66rem] font-bold">{TICKET.eyebrow}</span>
            </p>
            <Croix />
          </div>

          <h2 className="mt-4">
            <span className="sr-only">{titre[0]} {titre[1]}</span>
            <span aria-hidden className="block">
              {gagne
                ? <Rancon texte={titre[0]} graine={8} taille="2.2rem" ordre={[0, 3, 1, 4, 2, 5, 1, 0, 3]} />
                : <Rancon texte={titre[0]} graine={2} taille="2.7rem" ordre={[0, 1, 2, 3, 5, 4]} />}
            </span>
            <span aria-hidden className="display mt-2.5 block text-[1.42rem] !leading-[1.12] tracking-[-0.03em]">
              <span className={s.surligneur}>{titre[1].replace(/ à /, " à\u00a0")}</span>
            </span>
          </h2>

          <Lots etat={etat} />
          <Ticket etat={etat} />

          {!gagne && (
            <p className="mt-5">
              <span className="relative inline-block text-[0.9rem] font-semibold">
                {TICKET.skip}
                <svg aria-hidden viewBox="0 0 200 8" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2 w-full">
                  <path d="M2,5 C30,1 50,7 80,4 S140,2 198,5" fill="none" stroke={ROSE} strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
              </span>
            </p>
          )}

          {gagne && <Formulaire />}

          <p className="mt-4 text-[0.76rem] leading-relaxed text-[#3b3a37]">
            {TICKET.consent} <a href={TICKET.path} className="font-semibold text-[#0b0b0b] underline decoration-[#0b0b0b] decoration-2 underline-offset-2">{TICKET.rules}</a>
          </p>
        </div>
      </div>
      {/* Le scotch qui tient la feuille, posé par-dessus son bord */}
      <Ruban className="-top-2 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[3deg]" />
    </div>
  );
}

/** L'e-mail et le bouton : une case tracée au feutre, un aplat rose. */
function Formulaire() {
  return (
    <form className="mt-5" action="#">
      <label htmlFor="fz-email" className="text-[0.95rem] font-semibold">{TICKET.emailLabel}</label>
      <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
        <input id="fz-email" type="email" placeholder="toi@exemple.fr" className="h-12 w-full min-w-0 border-2 border-[#0b0b0b] bg-white px-4 text-[1rem] text-[#0b0b0b] placeholder:text-[#0b0b0b]/40 focus:outline-none sm:flex-1" />
        <button type="button" className="label relative h-12 shrink-0 border-2 border-[#0b0b0b] px-6 !text-[0.78rem] font-bold text-[#0b0b0b]" style={{ background: ROSE }}>
          {TICKET.submit}
        </button>
      </div>
    </form>
  );
}

function Etat({ n, titre, children }: { n: number; titre: string; children: ReactNode }) {
  return (
    <figure className="grid justify-items-center gap-4">
      <figcaption className="label !text-[0.66rem] text-[#9a978f]">{n} · {titre}</figcaption>
      {children}
    </figure>
  );
}

export function Proposition() {
  return (
    <div className="relative">
      <Filtres />
      <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-14">
        <Etat n={1} titre="À l'ouverture"><Fenetre etat="ouvert" /></Etat>
        <Etat n={2} titre="À moitié gratté"><Fenetre etat="entame" /></Etat>
        <Etat n={3} titre="Gagné"><Fenetre etat="gagne" /></Etat>
      </div>
    </div>
  );
}
