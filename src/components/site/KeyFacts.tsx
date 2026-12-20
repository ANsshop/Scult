import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "./Mouvement";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { lp, t, tr } from "@/lib/i18n/server";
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

const num = (i: number) => String(i).padStart(2, "0");

/** Un chiffre géant. Son double (le saut de couleur à la fin du compte) est un ::after du nombre lui-même : il part
 *  quand CE nombre a fini de compter, pas quand sa ligne entre (les deux n'entrent pas au même moment). */
function Geant({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`affiche ${s.geant} ${className}`}>
      <span data-compte data-texte={value} className={s.nombre}>{value}</span>
    </span>
  );
}

/** Une ligne de l'affiche : le rang, le chiffre géant, puis le nom en titre, dans l'autre couleur (comme le hero). */
function Ligne({ rang, value, label, rose = false, droite = false, className = "" }: { rang: string; value: string; label: string; rose?: boolean; droite?: boolean; className?: string }) {
  return (
    <div className={`${s.grille} ${droite ? s.droite : ""} ${className}`}>
      <Geant value={value} className={rose ? s.rose : ""} />
      <span className={s.legende}>
        <span className={`label text-discret ${s.rang}`}>{rang}</span>
        <span className={`affiche ${s.nom} ${rose ? "" : "text-rose"}`}>{label}</span>
      </span>
    </div>
  );
}

/**
 * La section de l'accueil, « Ce qu'il y a dans une dose » (refaite le 2026-12-20, piste « Les chiffres géants » :
 * voir dose-chiffres.module.css). 520 MG en rose ouvre la section, avec d'où ils viennent et l'avertissement ; puis
 * chaque chiffre clé tient une ligne pleine largeur, son chiffre énorme, qui entre comme un coup au défilement ; le
 * complexe Focus passe en bande rose ; la fin : 20 doses, le bouton et le vrai pot. Tout vient de cri-formule.json,
 * KEY_FACTS et FOCUS : des quantités et des noms, aucune promesse d'effet.
 */
export function DoseSection() {
  const facts = tr(KEY_FACTS);
  const detail = t(FORMULE.cafeineDetail);
  const total = KEY_FIGURES.length - 1;
  return (
    <section id="dose" aria-labelledby="dose-titre" className={`sombre relative scroll-mt-(--entete) overflow-hidden bg-fond ${s.section}`}>
      <Mouvement />

      {/* L'ouverture : 520 MG, géant, en rose */}
      <Container className="pt-14 md:pt-24">
        <div className="label flex items-baseline justify-between gap-4 text-discret">
          <span>{facts.eyebrow}</span>
          <span className="text-rose">{facts.cafeine.eyebrow}</span>
        </div>
        <div data-reveal="coup" className={`${s.ligne} ${s.ouverture}`}>
          <span aria-hidden className={s.filet} />
          <p className="pt-3 md:pt-5">
            <Geant value={t(FORMULE.cafeineTotale)} className={`${s.rose} ${s.geantOuverture}`} />
            <span className={`affiche block text-[clamp(1.9rem,8.6vw,4.6rem)] ${s.sous}`}>{facts.cafeine.label}</span>
          </p>
        </div>
        <div data-reveal style={{ "--i": 2 } as React.CSSProperties} className="mt-7 grid gap-x-10 gap-y-4 border-t pt-5 md:mt-10 md:grid-cols-2 md:pt-6">
          <p className="text-[1.05rem] font-medium leading-snug text-texte md:text-[1.2rem]">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
          <div className="text-[1rem] leading-relaxed text-texte">
            <p>{t(FORMULE.avertissementCafeine)}</p>
            <p className="mt-2 font-semibold text-texte">{t(FORMULE.usageFort)}</p>
            <Link href={lp("/ingredients/cafeine")} className="mt-3 inline-block font-medium text-texte underline decoration-rose decoration-2 underline-offset-[5px] hover:text-rose">{t("Les repères pour la caféine")}</Link>
          </div>
        </div>
      </Container>

      {/* Le titre, en deux couleurs, comme le hero */}
      <Container className="pt-20 md:pt-32">
        <h2 id="dose-titre" data-reveal="titre" className="affiche text-[clamp(3.1rem,14vw,8.5rem)] !leading-[0.86]">
          {(() => {
            // « Ce qu'il y a dans une dose. » : la fin en rose
            const h = facts.heading;
            const cut = h.lastIndexOf(" ", h.lastIndexOf(" ") - 1);
            return (
              <>
                <span className="block">{h.slice(0, cut)}</span>
                <span className="block text-rose">{h.slice(cut + 1)}</span>
              </>
            );
          })()}
        </h2>
      </Container>

      {/* Les chiffres : une ligne pleine largeur chacun, blanc puis rose */}
      <Container className="pt-10 md:pt-16">
        <ul>
          {ACTIFS.map((f, i) => (
            <li key={f.label} data-reveal="coup" className={s.ligne}>
              <span aria-hidden className={s.filet} />
              {/* Blanc à gauche, rose à droite : la ligne alterne de côté */}
              <Ligne rang={`${num(i + 1)}/${num(total)}`} value={t(f.value)} label={t(f.label)} rose={i % 2 === 1} droite={i % 2 === 1} />
            </li>
          ))}
        </ul>
      </Container>

      {/* Le complexe Focus : la bande rose pleine, texte noir */}
      <div data-reveal="coup" className={`${s.focus} mt-14 md:mt-20`}>
        <span aria-hidden className={s.bande} />
        <Container className="relative py-14 text-noir md:py-20">
          <div className="label flex items-baseline justify-between gap-4">
            <span>{num(ACTIFS.length + 1)}/{num(total)}</span>
            <span className="rounded-full bg-noir px-2.5 py-1 font-bold text-rose">{t(`${COUNT} ingrédients`)}</span>
          </div>
          <div className="mt-3 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-start md:gap-12">
            <p>
              <Geant value={t(COMPLEXE.value)} className={s.geantFocus} />
              <span className="affiche block text-[clamp(1.9rem,8.6vw,4.4rem)]">{t(COMPLEXE.label)}</span>
            </p>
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

      {/* La dernière ligne : 20 doses, le vrai pot, et le bouton */}
      <Container className="pt-14 pb-10 md:pt-20 md:pb-24">
        <div className={s.fin}>
          <div data-reveal="coup" className={`${s.ligne} ${s.finLigne}`}>
            <span aria-hidden className={s.filet} />
            <Ligne rang={`${num(total)}/${num(total)}`} value={t(DOSES.value)} label={t(DOSES.label)} className={s.grilleDoses} />
          </div>
          <div className={s.finBouton}>
            <ButtonLink href={facts.cta.href} className="whitespace-nowrap md:h-14 md:px-10">{facts.cta.label}</ButtonLink>
          </div>
          <div data-reveal="zoom" aria-hidden className={s.pot}>
            <img
              src="/bouffon/pre-workout-fools-detoure-400.webp"
              srcSet="/bouffon/pre-workout-fools-detoure-400.webp 400w, /bouffon/pre-workout-fools-detoure-800.webp 800w"
              sizes="(min-width: 768px) 300px, 40vw"
              width={400}
              height={690}
              loading="lazy"
              decoding="async"
              alt="" /* décoratif : tout ce qu'il porte est écrit à côté */
              className="h-auto w-full"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
