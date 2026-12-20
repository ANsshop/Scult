import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHead } from "./Offre";
import { Mouvement } from "./Mouvement";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { lp, t, tr } from "@/lib/i18n/server";

/**
 * L'essentiel du produit, à la façon des fiches de BioTechUSA (demandé le 2026-11-29) : une carte claire, une
 * liste à puces de chiffres — ce qu'il y a dans une dose — et, à part, ce que contient le complexe Focus.
 * Sobre, lisible d'un coup d'œil ; elle remplace la grande section noire du complexe.
 *
 * Tout vient de cri-formule.json. Des quantités et des noms, aucune promesse d'effet (scripts/gate.sh).
 *
 * Langue (lib/i18n) : les listes ci-dessous restent en français ; chaque texte est traduit au moment de
 * l'afficher, et les recherches (clé de liste, glose d'un ingrédient) se font toujours sur le nom français.
 */
const amount = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");
const COUNT = FORMULE.complexe.ingredients.length;
/** Les chiffres d'une dose, dans l'ordre de la liste ; la mosaïque de la fiche en reprend quelques-uns (ProductMosaic.tsx). */
export const KEY_FIGURES: { value: string; label: string; focus?: boolean }[] = [
  { value: amount("L-citrulline"), label: "de L-citrulline" },
  { value: amount("Bêta-alanine"), label: "de bêta-alanine" },
  { value: amount("L-tyrosine"), label: "de L-tyrosine" },
  { value: FORMULE.cafeineTotale, label: "de caféine (caféine anhydre et guarana)" },
  { value: FORMULE.complexe.quantite, label: `de ${FORMULE.complexe.nom.replace(/^C/, "c")}`, focus: true },
  { value: `${FORMULE.doses} doses`, label: `par pot de ${FORMULE.poids}` },
];

/** « Mucuna pruriens (L-DOPA 99 %) » → le nom, et sa précision entre parenthèses. */
function split(nom: string): { name: string; detail: string | null } {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}

/** La carte « L'essentiel, par dose » : les chiffres clés en liste à puces ; la ligne du complexe Focus est mise en avant. */
export function KeyFacts({ className = "", link = false }: { className?: string; link?: boolean }) {
  return (
    <div className={`rounded-card bg-surface p-5 md:p-6 ${className}`}>
      <p className="text-[1.05rem] font-semibold">{t(KEY_FACTS.title)}</p>
      <ul className="mt-4 space-y-2.5">
        {KEY_FIGURES.map((f, i) => (
          <li key={f.label} data-reveal style={{ "--i": i } as React.CSSProperties} className="flex items-baseline gap-3 text-[0.95rem] leading-snug">
            <span aria-hidden className="relative top-[-0.1em] h-1.5 w-1.5 shrink-0 rounded-full bg-rose" />
            <span>
              <strong data-compte className="font-semibold tabular-nums">{t(f.value)}</strong> <span className={f.focus ? "font-semibold" : "text-doux"}>{t(f.label)}</span>
              {f.focus && <span className="ml-2 inline-block rounded-full bg-rose px-2 py-0.5 text-[0.72rem] font-semibold text-noir">{t(`${COUNT} ingrédients`)}</span>}
            </span>
          </li>
        ))}
      </ul>
      {link && <Link href="#focus" className="mt-4 inline-block text-[0.9rem] font-medium underline decoration-rose decoration-2 underline-offset-[5px] hover:text-rose">{t(KEY_FACTS.link)}</Link>}
    </div>
  );
}

/** Ce que contient le complexe Focus : son poids, puis un ingrédient par ligne — son nom, ce qu'il est. */
export function FocusContents() {
  const { quantite, ingredients } = FORMULE.complexe;
  return (
    <div>
      <p><strong className="font-semibold text-texte tabular-nums">{t(quantite)}</strong> {t(`par dose, en ${COUNT} ingrédients.`)} {t(FOCUS.note)}</p>
      <ul className="mt-3 divide-y border-y">
        {ingredients.map((ing) => {
          const { name, detail } = split(t(ing.nom));
          const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
          return (
            <li key={ing.nom} className="py-2.5">
              <span className="flex items-baseline justify-between gap-4">
                <span><span className="font-medium text-texte">{name}</span>{detail && <span className="text-doux"> · {detail}</span>}</span>
                {ing.quantite && <span className="shrink-0 font-medium text-texte tabular-nums">{t(ing.quantite)}</span>}
              </span>
              {gloss && <span className="mt-0.5 block text-[0.88rem] text-doux">{t(gloss)}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Sur l'accueil : l'essentiel à gauche, le complexe Focus à droite, et le lien vers la fiche. */
export function DoseSection() {
  const facts = tr(KEY_FACTS);
  const detail = t(FORMULE.cafeineDetail);
  return (
    <section id="dose" aria-labelledby="dose-titre" className="scroll-mt-(--entete) border-b bg-fond">
      <Container className="py-16 md:py-24">
        {/* Le mouvement au défilement de toute la page (apparitions, compteurs, profondeur) : posé ici, sur l'accueil seulement */}
        <Mouvement />
        <SectionHead eyebrow={facts.eyebrow} heading={facts.heading} id="dose-titre" />
        {/* Le total de caféine, en très grand (demandé le 2026-12-04) : un chiffre, d'où il vient, et l'avertissement du pot */}
        <div data-reveal className="sombre mt-8 grid items-center gap-x-10 gap-y-4 rounded-card bg-fond p-6 text-texte md:mt-10 md:grid-cols-[auto_minmax(0,1fr)] md:p-9">
          <p>
            <span className="label block text-discret">{facts.cafeine.eyebrow}</span>
            <strong data-compte className="display mt-2 block text-[clamp(4rem,13vw,8.5rem)] !leading-[0.82] text-rose tabular-nums">{t(FORMULE.cafeineTotale)}</strong>
            <span className="display mt-2 block text-[clamp(1.2rem,2.6vw,1.9rem)]">{facts.cafeine.label}</span>
          </p>
          <div className="text-[0.98rem] leading-relaxed text-doux md:border-l md:pl-10">
            <p className="text-texte">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
            <p className="mt-2">{t(FORMULE.avertissementCafeine)} {t(FORMULE.usageFort)}</p>
            {/* La fiche de la caféine existe dans les deux langues depuis le 2026-12-04 : `lp()` donne l'adresse de la langue */}
            <Link href={lp("/ingredients/cafeine")} className="mt-3 inline-block font-medium text-texte underline decoration-rose decoration-2 underline-offset-[5px] hover:text-rose">{t("Les repères pour la caféine")}</Link>
          </div>
        </div>
        <div className="mt-4 grid items-start gap-4 md:mt-6 md:grid-cols-2 md:gap-6">
          <div>
            <KeyFacts />
            <ButtonLink href={facts.cta.href} className="mt-6 md:h-14 md:px-10">{facts.cta.label}</ButtonLink>
          </div>
          <div data-reveal style={{ "--i": 2 } as React.CSSProperties} className="rounded-card border bg-white p-5 text-[0.95rem] leading-relaxed text-doux md:p-6">
            <p className="text-[1.05rem] font-semibold text-texte">{t(FOCUS.question)}</p>
            <div className="mt-3"><FocusContents /></div>
          </div>
        </div>
      </Container>
    </section>
  );
}
