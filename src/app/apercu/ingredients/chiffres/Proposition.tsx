import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "@/components/site/Mouvement";
import { KEY_FIGURES } from "@/components/site/KeyFacts";
import FORMULE from "@/lib/content/cri-formule.json";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { lp, t, tr } from "@/lib/i18n/server";
import s from "./chiffres.module.css";

export const META = {
  nom: "Les chiffres géants",
  idee: "Une affiche de combat : 520 MG en rose ouvre la section, puis chaque ingrédient tient une ligne pleine largeur, son chiffre énorme en blanc puis rose, qui entre comme un coup au défilement ; le complexe Focus passe en bande rose, texte noir.",
};

/*
 * Tout vient de cri-formule.json, de KEY_FACTS / FOCUS (site.ts) et des chiffres de KeyFacts.tsx : rien n'est ressaisi.
 * Le mouvement : <Mouvement /> (déjà celui de l'accueil) retire `data-attente` à l'entrée et fait compter `data-compte` ;
 * le « coup » lui-même est en CSS (chiffres.module.css). Sans JS ou en mouvement réduit : tout est là, immobile.
 */
const COUNT = FORMULE.complexe.ingredients.length;
const ACTIFS = KEY_FIGURES.filter((f) => !f.focus && f.value !== FORMULE.cafeineTotale && !f.value.endsWith("doses"));
const COMPLEXE = KEY_FIGURES.find((f) => f.focus)!;
const DOSES = KEY_FIGURES[KEY_FIGURES.length - 1];

/** « Mucuna pruriens (L-DOPA 99 %) » → le nom, et sa précision entre parenthèses. */
function split(nom: string) {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}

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

export function Proposition() {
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
