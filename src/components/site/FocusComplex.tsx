import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import FORMULE from "@/lib/content/cri-formule.json";
import { FOCUS } from "@/lib/content/site";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * « Complexe Focus » d'une étiquette : « Mucuna pruriens (L-DOPA 99 %) » → le
 * nom, et sa précision entre parenthèses, affichée à part.
 */
function split(nom: string): { name: string; detail: string | null } {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}

/**
 * Le complexe Focus mis en avant : un bloc noir, son poids par dose en très
 * grand, une carte par ingrédient. Sur la fiche produit, juste sous le bloc
 * d'achat ; sur l'accueil, après le pot 3D, avec un lien vers la fiche (`cta`).
 * Les ingrédients et la quantité viennent de cri-formule.json — la source de
 * la fiche produit et de l'étiquette — ; les textes sont dans site.ts (FOCUS).
 * Aucune promesse d'effet : le nom de chaque ingrédient, ce qu'il est, et le
 * poids du complexe par dose (le détail par ingrédient n'est pas communiqué).
 */
export function FocusComplex({ cta = false }: { cta?: boolean }) {
  const { nom, quantite, ingredients } = FORMULE.complexe;
  const [first, ...rest] = nom.split(" ");
  return (
    <section id="focus" aria-labelledby="focus-titre" className="sombre scroll-mt-(--entete) bg-fond">
      <Container className="py-20 md:py-28">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between md:gap-16">
          <div>
            <p className="label text-discret">{FOCUS.eyebrow}</p>
            <h2 id="focus-titre" className="display mt-4 text-[clamp(2.6rem,7.4vw,6.25rem)]">
              {first} <span className="text-rose">{rest.join(" ")}</span>
            </h2>
          </div>
          {/* Le chiffre du complexe : c'est lui qu'on met en avant, plus qu'une phrase */}
          <div className="md:pb-2 md:text-right">
            <p className="display text-[clamp(3rem,9vw,7rem)] leading-[0.85] text-rose tabular-nums">{quantite}</p>
            <p className="label mt-3 text-texte">{FOCUS.per} · {ingredients.length} ingrédients</p>
          </div>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-3 md:mt-14 md:grid-cols-4 md:gap-4">
          {ingredients.map((ing, i) => {
            const { name, detail } = split(ing.nom);
            const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
            return (
              <li key={ing.nom} className="carte-reflet flex min-h-[9.5rem] flex-col rounded-card border bg-surface p-4 md:min-h-[12.5rem] md:p-6">
                <span className="label text-rose tabular-nums">{pad(i + 1)}</span>
                <span className="display mt-auto pt-6 text-[0.875rem] leading-[0.95] md:text-[1.45rem]">{name}</span>
                {detail && <span className="label mt-2 text-texte">{detail}</span>}
                {gloss && <span className="mt-2 text-[0.8rem] leading-snug text-doux md:text-[0.88rem]">{gloss}</span>}
              </li>
            );
          })}
          {/* La dernière case, en rose : le reste de la formule (le poids du complexe est déjà en tête de section) */}
          <li className="min-h-[9.5rem] md:min-h-[12.5rem]">
            <Link href={FOCUS.rest.href} className="group flex h-full flex-col rounded-card bg-rose p-4 text-noir transition-[scale] duration-200 ease-(--ease-scult) hover:scale-[1.03] md:p-6">
              <span className="label font-bold">{FOCUS.rest.eyebrow}</span>
              <span className="display mt-auto pt-6 text-[1.25rem] leading-[0.9] md:text-[2rem]">{FOCUS.rest.title} <span aria-hidden className="inline-block transition-[translate] duration-200 group-hover:translate-x-1">→</span></span>
              <span className="mt-2 text-[0.8rem] font-medium leading-snug md:text-[0.88rem]">{FOCUS.rest.text}</span>
            </Link>
          </li>
        </ul>
        <p className="mt-8 max-w-2xl text-[0.95rem] leading-relaxed text-doux md:mt-10">{FOCUS.text(ingredients.length, quantite)}</p>
        {cta && <ButtonLink href={FOCUS.cta.href} className="mt-7 md:h-14 md:px-10">{FOCUS.cta.label}</ButtonLink>}
      </Container>
    </section>
  );
}

/**
 * Le rappel du complexe, sur la fiche produit, près du bouton d'achat : une bande noire d'une ligne, qui mène à la
 * section (#focus). Le nom, le poids par dose, le nombre d'ingrédients — rien d'autre.
 */
export function FocusTeaser({ className = "" }: { className?: string }) {
  const { nom, quantite, ingredients } = FORMULE.complexe;
  return (
    <Link href="#focus" className={`sombre carte-reflet group flex items-center justify-between gap-4 rounded-card bg-fond px-5 py-4 ${className}`}>
      <span className="min-w-0">
        <span className="label block text-discret">{FOCUS.eyebrow}</span>
        <span className="display mt-1.5 block text-[1.35rem] leading-none">{nom}</span>
        <span className="mt-1.5 block text-[0.82rem] text-doux underline-offset-4 group-hover:underline">{FOCUS.teaser(ingredients.length)}</span>
      </span>
      <span className="display shrink-0 text-[1.9rem] leading-none text-rose tabular-nums">{quantite}</span>
    </Link>
  );
}
