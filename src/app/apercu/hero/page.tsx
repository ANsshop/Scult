import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Wordmark } from "@/components/site/Wordmark";
import { HERO } from "@/lib/content/site";

export const metadata: Metadata = { title: "Propositions pour le hero", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : des propositions pour l'image du hero de l'accueil
 * (2026-12-20, « je suis plus du tout fan, il faut rendre le site plus dynamique, propose plusieurs propositions pour
 * l'image hero »). Le décor de chacune vient de GPT Image 2.6 (le bouffon d'après ses références) ; le pot qu'il y avait
 * dessiné est recouvert par le vrai modèle 3D, rendu dans la perspective et la lumière de la scène
 * (scripts/3d/pot_incruste.py, scripts/ads/pot-incruste.mjs --gamma), puis le tout passe en noir et blanc + rose
 * (scripts/ads/noir-rose.mjs). Chaque image est montrée comme sur un téléphone, sous le titre, la pastille et le bouton
 * du vrai hero (mêmes textes, mêmes proportions que Hero.tsx). Format téléphone d'abord ; l'ordinateur se fait pour
 * celle qu'il choisit.
 */
/** Les huit propositions, toutes finies. `ref` : idée tirée des images de référence qu'il a envoyées le 2026-12-20. */
const PROPOSITIONS = [
  { id: "impact", nom: "L'impact", idee: "Vu du sol : son poing frappe le sol, la poussière part en onde ; le pot juste devant lui.", ref: false },
  { id: "dechirure", nom: "La déchirure", idee: "Il traverse d'un coup de poing le papier rose (le faux site rose de l'intro) ; le pot posé devant.", ref: true },
  { id: "levitation", nom: "La lévitation", idee: "Il fait léviter le pot comme un sorcier ; débris en l'air, sol fendu à la lueur rose.", ref: true },
  { id: "lancer", nom: "Le lancer", idee: "Il vient de te lancer le pot : il vole vers l'objectif, figé au flash.", ref: false },
  { id: "vitre", nom: "La vitre", idee: "Il jaillit du miroir qui explose, les éclats volent vers toi ; le pot posé sur le banc.", ref: false },
  { id: "collage", nom: "Le collage", idee: "Affiche en papiers déchirés : son masque dessiné à l'encre, éclaboussures roses, le pot en autocollant.", ref: true },
  { id: "serie", nom: "La série", idee: "En plein soulevé de terre, la barre qui plie, la magnésie qui explose ; le pot au premier plan.", ref: false },
  { id: "explosion", nom: "L'explosion rose", idee: "Sans le bouffon : le pot au sol, la poudre rose qui explose derrière lui.", ref: false },
];

/**
 * Un écran de téléphone (390 × 844) avec le hero mobile posé sur l'image : en-tête, barre rose, titre en bas, pastille
 * et bouton. Les tailles sont en `cqw` (largeur du téléphone), d'après celles du site pour un écran de 390 px.
 * Les propositions sont des affiches déjà au format de l'écran (scripts/ads/affiche-telephone.mjs : le pot au-dessus
 * du titre, rien de coupé sur les côtés). Le hero d'aujourd'hui est cadré comme sur le site : `remonte` reprend le
 * décalage de `.hero-affiche` (globals.css) pour un écran de 390 × 844, soit 106 px.
 */
function Telephone({ src, alt, remonte = 0 }: { src: string; alt: string; remonte?: number }) {
  return (
    <div className="sombre relative isolate aspect-[390/844] w-full overflow-hidden rounded-[2rem] border bg-fond" style={{ containerType: "inline-size" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- image de travail, à voir telle quelle */}
      <img src={src} alt={alt} loading="lazy" className="absolute inset-x-0 -z-10 w-full object-cover object-top" style={{ top: `-${remonte}cqw`, height: `calc(100% + ${remonte}cqw)` }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[29cqw] bg-gradient-to-b from-black/75 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[82cqw] bg-gradient-to-t from-fond via-fond/80 via-45% to-transparent" />
      {/* L'en-tête : le logo à gauche, la place du panier et du menu à droite */}
      <div className="absolute inset-x-0 top-0 flex h-[22.6cqw] items-center justify-between px-[5cqw] text-texte">
        <Wordmark className="h-[6.5cqw] w-auto" />
        <span aria-hidden className="flex gap-[3cqw]">
          <span className="block size-[7cqw] rounded-full border border-white/40" />
          <span className="block size-[7cqw] rounded-full border border-white/40" />
        </span>
      </div>
      <span aria-hidden className="absolute left-0 top-[22.6cqw] h-[1.5cqw] w-[44cqw] bg-rose" />
      {/* Le titre, en bas, au-dessus de la pastille et du bouton */}
      <p className="affiche absolute inset-x-0 bottom-[39.4cqw] px-[5cqw] text-center text-[18.2cqw] text-texte">
        {HERO.title.main}<br /><span className="text-rose">{HERO.title.accent}</span>
      </p>
      <div className="absolute inset-x-0 bottom-[10.3cqw] flex flex-col items-center gap-[2.6cqw] px-[5cqw]">
        <span className="label rounded-full bg-rose px-[3.6cqw] py-[1.5cqw] !text-[3.3cqw] font-bold text-noir">{HERO.badge}</span>
        <ButtonLink variant="blanc" href="/produits/pre-workout" className="h-[13.3cqw] w-full !text-[3.5cqw]">{HERO.cta.label}</ButtonLink>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Le hero, en plus dynamique.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          Huit propositions pour l&apos;image du hero, vues comme sur ton téléphone, avec le titre, la pastille et le bouton du site posés dessus. Dans chacune, c&apos;est le vrai pot 3D, posé dans la scène. Le format ordinateur se fait pour celle que tu choisis. La première image est le hero d&apos;aujourd&apos;hui.
        </p>
        <div className="mt-10 grid items-start gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <figure className="mx-auto w-full max-w-[24rem]">
            <Telephone src="/bouffon/hero-dark-mobile-780.webp" alt="Le hero d'aujourd'hui : le bouffon tend le pot vers l'objectif" remonte={27.2} />
            <figcaption className="mt-3">
              <span className="label text-doux">Aujourd&apos;hui</span>
              <p className="mt-1 text-[0.95rem] leading-snug text-doux">Le bouffon tend le pot vers l&apos;objectif.</p>
            </figcaption>
          </figure>
          {PROPOSITIONS.map((p, i) => (
            <figure key={p.id} className="mx-auto w-full max-w-[24rem]">
              <Telephone src={`/apercu/hero/${p.id}.jpg`} alt={`Proposition ${i + 1}, ${p.nom} : ${p.idee}`} />
              <figcaption className="mt-3">
                <span className="label text-rose">Proposition {i + 1} · {p.nom}{p.ref ? " · d'après tes références" : ""}</span>
                <p className="mt-1 text-[0.95rem] leading-snug text-texte">{p.idee}</p>
                <a href={`/apercu/hero/${p.id}.jpg`} className="label mt-2 inline-block underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Image seule</a>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </main>
  );
}
