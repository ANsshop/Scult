import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "./Mouvement";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { t, tr } from "@/lib/i18n/server";
import s from "./dose-chiffres.module.css";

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
const ACTIFS = KEY_FIGURES.filter((f) => !f.focus && f.value !== FORMULE.cafeineTotale && !f.value.endsWith("doses"));
const COMPLEXE = KEY_FIGURES.find((f) => f.focus)!;
const DOSES = KEY_FIGURES[KEY_FIGURES.length - 1];

/**
 * Les mêmes chiffres, un par un, pour le pot de l'accueil qui les montre au défilement (Slider.tsx) : la caféine
 * d'abord, puis les actifs, le complexe Focus, et les doses du pot pour finir. Déjà dans la langue de la page.
 */
export function doseScenes(): { value: string; label: string }[] {
  return [
    { value: FORMULE.cafeineTotale, label: KEY_FACTS.cafeine.label },
    ...ACTIFS,
    { value: shortAmount(COMPLEXE.value), label: COMPLEXE.label },
    DOSES,
  ].map((f) => ({ value: t(f.value), label: t(f.label) }));
}

/** Un chiffre géant. Son double (le saut de couleur à la fin du compte) est un ::after du nombre lui-même : il part
 *  quand CE nombre a fini de compter, pas quand sa ligne entre (les deux n'entrent pas au même moment). */
function Geant({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`affiche ${s.geant} ${className}`}>
      <span data-compte data-texte={value} className={s.nombre}>{value}</span>
    </span>
  );
}

/**
 * Sur l'accueil, sous le pot : la bande rose du complexe Focus, seule. Jusqu'au 2026-12-22 c'était toute une section
 * noire, « Ce qu'il y a dans une dose » (520 MG en ouverture, une ligne géante par chiffre, la bande rose, puis 20
 * doses, un pot et un bouton — piste « Les chiffres géants » du 2026-12-20). Le pot 3D juste au-dessus (DosePot.tsx)
 * annonce désormais ces mêmes chiffres un par un : « la section après le pot ne sert plus à grand-chose », « garde la
 * bande rose du complexe Focus ». Reste donc ce que le pot ne dit pas : ce que contient le complexe, ingrédient par
 * ingrédient, avec les doses. L'ancienne section entière est dans l'historique git.
 * Fond blanc depuis le même jour (« la section du complexe Focus, mets le fond en blanc ») : la bande rose est
 * posée sur le blanc de la page, plus sur une section noire.
 * Tout vient de cri-formule.json et de FOCUS : des quantités et des noms, aucune promesse d'effet.
 */
export function DoseSection() {
  return (
    <section id="dose" aria-labelledby="dose-titre" className={`relative scroll-mt-(--entete) overflow-hidden bg-fond py-12 md:py-24 ${s.section}`}>
      <Mouvement />

      {/* Le complexe Focus : la bande rose pleine, texte noir */}
      <div data-reveal="coup" className={s.focus}>
        <span aria-hidden className={s.bande} />
        <Container className="relative py-14 text-noir md:py-20">
          <div className="label flex items-baseline justify-end">
            <span className="rounded-full bg-noir px-2.5 py-1 font-bold text-rose">{t(`${COUNT} ingrédients`)}</span>
          </div>
          <div className="mt-3 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-start md:gap-12">
            <h2 id="dose-titre">
              <Geant value={t(COMPLEXE.value)} className={s.geantFocus} />
              <span className="affiche block text-[clamp(1.9rem,8.6vw,4.4rem)]">{t(COMPLEXE.label)}</span>
            </h2>
            <div className="mt-8 md:mt-0">
              <h3 className="label font-bold">{t(FOCUS.question)}</h3>
              <ul className="mt-3 border-t-2 border-noir">
                {FORMULE.complexe.ingredients.map((ing, i) => {
                  const { name, detail: precision } = split(t(ing.nom));
                  const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
                  return (
                    <li key={ing.nom} data-reveal style={{ "--i": i } as React.CSSProperties} className="border-b border-noir/25 py-3">
                      <span className="flex items-baseline justify-between gap-4">
                        <span className="text-[1rem] font-semibold leading-snug">
                          {name}
                          {precision && <span className="font-normal"> · {precision}</span>}
                        </span>
                        {ing.quantite && <span className="affiche shrink-0 text-[1.9rem] !leading-none tabular-nums">{t(ing.quantite)}</span>}
                      </span>
                      {gloss && <span className="mt-0.5 block text-[0.88rem] leading-snug text-noir/70">{t(gloss)}</span>}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[0.88rem] font-medium">{t(FOCUS.note)}</p>
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
