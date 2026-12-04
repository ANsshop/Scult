import Link from "next/link";
import { GYM_DRAW, gymDrawEnd } from "@/lib/content/tirage";
import type { Launch } from "@/lib/launch";
import { formatPrice } from "@/lib/utils";

const DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/**
 * « 1 an de salle » : le tirage au sort, dans la colonne d'achat de la fiche produit (demandé le 2026-12-04).
 * Repris de l'encart « tirage au sort » des fiches d'Arntreal, comme le fondateur l'a demandé après avoir trouvé une
 * première version, pleine largeur et très illustrée, « trop cheap » : une carte sobre — un surtitre, la règle en
 * une phrase, la photo du lot sur fond noir, son nom, le lien du règlement. Rien d'autre.
 * La photo : une carte de membre posée contre un haltère, sur le sol d'une salle. Fabriquée par IA (Higgsfield,
 * Nano Banana) le 2026-12-04, en rendu « vraie photo » : une première version, une carte en métal brillant sur fond
 * noir, « faisait trop IA ». C'est un symbole du lot, pas un objet remis au gagnant.
 * Source : docs/visuels/tirage-carte-salle-source.png.
 * Avant la sortie, l'encart annonce le jeu ; boutique ouverte, il donne la date de fin ; le jeu fini, il disparaît.
 * Chiffres et textes : lib/content/tirage.ts.
 */
export function GymDraw({ launch, className = "" }: { launch: Launch; className?: string }) {
  const end = gymDrawEnd(launch.openedAt);
  if (launch.open && end && end.getTime() < Date.now()) return null;
  const when = launch.open && end ? `Jusqu'au ${DATE.format(end)}.` : `Pendant les ${GYM_DRAW.days} jours qui suivent la sortie${launch.open ? "" : ` (${launch.when})`}.`;
  return (
    <section id={GYM_DRAW.id} aria-labelledby="tirage-titre" className={`scroll-mt-(--entete) rounded-card border bg-surface p-4 text-center md:p-5 ${className}`}>
      <p className="label !text-[0.66rem] text-discret">{GYM_DRAW.eyebrow}</p>
      <h2 id="tirage-titre" className="mt-3 text-[1.08rem] leading-snug">
        <strong className="font-bold">{GYM_DRAW.rule}</strong><br />
        <span className="text-doux">{GYM_DRAW.prize}</span>
      </h2>
      <figure className="mt-4 overflow-hidden rounded-xl border bg-white">
        <picture>
          <source type="image/avif" srcSet="/bouffon/tirage-carte-salle-640.avif 640w, /bouffon/tirage-carte-salle-1200.avif 1200w" sizes="(min-width: 1024px) 30rem, 92vw" />
          <img
            src="/bouffon/tirage-carte-salle-1200.webp"
            srcSet="/bouffon/tirage-carte-salle-640.webp 640w, /bouffon/tirage-carte-salle-1200.webp 1200w"
            sizes="(min-width: 1024px) 30rem, 92vw"
            width={1200}
            height={670}
            loading="lazy"
            alt="Une carte de membre noire marquée « 1 AN » en rose, posée contre un haltère sur le sol d'une salle de sport."
            className="block aspect-[16/9] w-full bg-black object-cover"
          />
        </picture>
        <figcaption className="px-3 py-3">
          <span className="block text-[0.95rem] font-bold uppercase tracking-[0.12em]">{GYM_DRAW.name}</span>
          <span className="mt-0.5 block text-[0.88rem] text-doux">{GYM_DRAW.detail} · jusqu&apos;à {formatPrice(GYM_DRAW.capCents)}</span>
        </figcaption>
      </figure>
      <p className="mt-3 border-t pt-3 text-[0.8rem] text-doux">
        {when} <Link href={GYM_DRAW.rulesPath} className="underline underline-offset-4 hover:text-rose">{GYM_DRAW.rules}</Link>
      </p>
    </section>
  );
}
