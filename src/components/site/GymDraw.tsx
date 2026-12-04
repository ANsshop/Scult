import Link from "next/link";
import { GYM_DRAW, gymDrawEnd } from "@/lib/content/tirage";
import type { Launch } from "@/lib/launch";
import { formatPrice } from "@/lib/utils";

const DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/**
 * « 1 an de salle » : le tirage au sort, dans la colonne d'achat de la fiche produit (demandé le 2026-12-04).
 * Repris tel quel de l'encart « tirage au sort » des fiches d'Arntreal : un surtitre, la règle en une phrase, trois
 * cases (chez eux trois montres, ici trois enseignes de salles), le lien du règlement. Aucun effet, aucune image
 * fabriquée : les essais d'avant (bande rose, illustrations, carte de membre en image, encart noir à reflet) ont été
 * jugés trop flat, trop cheap, trop IA ou fades.
 * Les logos (public/marques/) sont ceux de Basic-Fit, Fitness Park et On Air, demandés par le fondateur. Ces
 * enseignes ne sont PAS partenaires du jeu : ce sont des exemples de « la salle de ton choix », et l'encart le dit —
 * sans cette phrase, on laisserait croire à un partenariat. Voir ASSUMPTIONS.md pour le risque (marques de tiers).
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
      <ul className="mt-4 grid grid-cols-3 gap-2">
        {GYM_DRAW.gyms.map((g) => (
          <li key={g.name} className="overflow-hidden rounded-lg border bg-white">
            <span className={`grid aspect-[4/3] place-items-center px-2.5 ${g.dark ? "bg-[#141414]" : "bg-white"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- petit logo vectoriel, fichier fixe */}
              <img src={g.logo} alt={`Logo ${g.name}`} loading="lazy" className="max-h-[58%] w-full object-contain" />
            </span>
            <span className="block border-t px-1 py-2">
              <span className="block whitespace-nowrap text-[0.62rem] font-bold uppercase tracking-[0.05em] sm:text-[0.74rem] sm:tracking-[0.1em]">{g.name}</span>
              <span className="mt-0.5 block text-[0.72rem] text-doux">{GYM_DRAW.tile}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.88rem]">{GYM_DRAW.other} · jusqu&apos;à {formatPrice(GYM_DRAW.capCents)}</p>
      <p className="mt-3 border-t pt-3 text-[0.76rem] leading-relaxed text-doux">
        {when} <Link href={GYM_DRAW.rulesPath} className="underline underline-offset-4 hover:text-rose">{GYM_DRAW.rules}</Link><br />
        {GYM_DRAW.disclaimer}
      </p>
    </section>
  );
}
