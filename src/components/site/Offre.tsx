import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { FlavourOffer } from "@/lib/catalog/queries";
import FORMULE from "@/lib/content/cri-formule.json";
import { getFlavour } from "@/lib/content/flavours";
import { HERO, OFFRE } from "@/lib/content/site";
import type { Launch } from "@/lib/launch";
import { lp, money, t, tr } from "@/lib/i18n/server";
import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_ZONES } from "@/lib/shipping";

/**
 * Les briques de la « page de vente » reprise d'Arntreal (2026-12-03, voir OFFRE dans lib/content/site.ts) :
 * un titre de section (petit libellé + grande phrase), des étapes numérotées 01 · 02 · 03, l'offre expliquée
 * en trois étapes, et l'offre rappelée en bas de page. Tous les boutons ramènent au bloc d'achat de la fiche.
 *
 * Aucun chiffre n'est écrit à la main : prix du pot et du pack (catalogue), seuil de livraison offerte et
 * délais (lib/shipping), poids et doses (cri-formule.json).
 *
 * Langue (lib/i18n) : `SectionHead` et `Steps` affichent ce qu'on leur donne — c'est à qui les appelle de
 * traduire. `OfferSteps` et `OfferRecap` traduisent leurs propres phrases ; une phrase qui contient un chiffre
 * passe entière par `t()`, et une règle de lib/i18n/en/home.ts la remet dans l'ordre anglais.
 */

/** Le titre d'une section : un libellé discret, puis la phrase en grand. */
export function SectionHead({ eyebrow, heading, id, className = "" }: { eyebrow?: string; heading: string; id?: string; className?: string }) {
  return (
    <div className={className}>
      {eyebrow && <p className="label text-discret">{eyebrow}</p>}
      <h2 id={id} className={`display text-[clamp(1.9rem,4.6vw,3.6rem)] ${eyebrow ? "mt-3" : ""}`}>{heading}</h2>
    </div>
  );
}

/** Des étapes numérotées, côte à côte sur ordinateur, l'une sous l'autre sur téléphone. */
export function Steps({ items }: { items: { title: string; text: React.ReactNode }[] }) {
  return (
    <ol className={`grid gap-3 md:gap-5 ${items.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
      {items.map((s, i) => (
        <li key={s.title} className="flex gap-4 rounded-card border bg-white p-5 md:block md:p-7">
          <span aria-hidden className="display shrink-0 text-[2.2rem] leading-none text-rose tabular-nums md:block md:text-[3rem]">{String(i + 1).padStart(2, "0")}</span>
          <div className="md:mt-5">
            <p className="text-[1.1rem] font-semibold leading-snug">{s.title}</p>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-doux">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Le bouton qui ramène au bloc d'achat : l'achat quand la boutique est ouverte, la date de sortie sinon. */
function offerCta(launch: Launch, base: string) {
  return launch.open
    ? { href: lp(`${base}#commander`), label: t(OFFRE.cta) }
    : { href: lp(`${base}#liste`), label: t(launch.waitlist ? `Être prévenu · ${launch.when}` : `Sortie · ${launch.when}`) };
}

const DAYS = [Math.min(...SHIPPING_ZONES.map((z) => z.delayDays[0])), Math.max(...SHIPPING_ZONES.map((z) => z.delayDays[1]))];

/**
 * « Comment ça marche. » : l'offre en trois étapes — un pot, le deuxième moins cher, la livraison.
 * `base` : l'adresse de la fiche quand on est ailleurs (l'accueil), vide quand on y est déjà.
 */
export function OfferSteps({ offer, launch, base = "", className = "" }: { offer: FlavourOffer; launch: Launch; base?: string; className?: string }) {
  const { pack } = offer;
  const texts: (React.ReactNode | null)[] = [
    <>{t(`Un pot de ${FORMULE.poids}, ${FORMULE.doses} doses :`)} <strong className="font-semibold text-texte tabular-nums">{money(offer.unitPriceCents)}</strong>.</>,
    pack && (
      <>
        {t(`Le pack de ${pack.units} :`)} <strong className="font-semibold text-texte tabular-nums">{money(pack.priceCents)}</strong> {t("au lieu de")} <span className="tabular-nums line-through">{money(pack.fullPriceCents)}</span>.
        {offer.flavours.length > 1 && ` ${t("Le deuxième pot peut être d'un autre goût.")}`}
      </>
    ),
    <>{t("Livraison offerte dès")} <strong className="font-semibold text-texte tabular-nums">{money(FREE_SHIPPING_THRESHOLD_CENTS)}</strong>. {t(`En Europe, sous ${DAYS[0]} à ${DAYS[1]} jours ouvrés.`)}</>,
  ];
  const offre = tr(OFFRE);
  const items = offre.steps.map((s, i) => ({ title: s.title, text: texts[i] })).filter((s) => s.text);
  const cta = offerCta(launch, base);
  return (
    <section id="offre" aria-labelledby="offre-titre" className={`scroll-mt-(--entete) border-b bg-surface ${className}`}>
      <Container className="py-16 md:py-24">
        <SectionHead eyebrow={offre.eyebrow} heading={offre.heading} id="offre-titre" />
        <div className="mt-8 md:mt-12"><Steps items={items} /></div>
        <ButtonLink href={cta.href} className="mt-8 w-full sm:w-auto md:mt-10 md:h-14 md:px-10">{cta.label}</ButtonLink>
      </Container>
    </section>
  );
}

/**
 * L'offre, rappelée tout en bas : les deux prix côte à côte et le bouton qui remonte au bloc d'achat.
 * Bande noire, la dernière chose qu'on voit avant le pied de page.
 */
export function OfferRecap({ offer, launch, base = "" }: { offer: FlavourOffer; launch: Launch; base?: string }) {
  const { pack } = offer;
  // Le pot détouré, en grand (800 px) : à 400 px il était flou une fois agrandi dans cette bande.
  const mini = getFlavour(offer.flavours[0]).mini.replace(/-400\.(webp|avif)$/, "-800.$1");
  const perDose = (cents: number, units: number) => money(Math.round(cents / (FORMULE.doses * units)));
  const recap = tr(OFFRE.recap);
  const lines = [
    { title: recap.single, priceCents: offer.unitPriceCents, fullCents: 0, units: 1 },
    ...(pack ? [{ title: recap.pack, priceCents: pack.priceCents, fullCents: pack.fullPriceCents, units: pack.units }] : []),
  ];
  const cta = offerCta(launch, base);
  return (
    <section aria-labelledby="rappel-titre" className="sombre overflow-hidden bg-fond text-texte">
      <Container className="grid items-center gap-10 py-16 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-16 md:py-24">
        <div>
          <p className="label text-discret">{recap.eyebrow}</p>
          <h2 id="rappel-titre" className="display mt-3 text-[clamp(2.4rem,6vw,5rem)]">{t(HERO.cta.label)}<span className="text-rose">.</span></h2>
          <ul className="mt-8 divide-y border-y">
            {lines.map((l) => (
              <li key={l.title} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                <span className="text-[1.15rem] font-semibold">{l.title}</span>
                <span className="flex items-baseline gap-2.5 tabular-nums">
                  {l.fullCents > l.priceCents && <span className="text-discret line-through">{money(l.fullCents)}</span>}
                  <span className="text-[1.5rem] font-semibold">{money(l.priceCents)}</span>
                </span>
                <span className="w-full text-[0.9rem] text-doux tabular-nums">
                  {t(`${FORMULE.doses * l.units} doses · ${perDose(l.priceCents, l.units)} la dose`)}
                  {l.priceCents >= FREE_SHIPPING_THRESHOLD_CENTS && <span className="font-medium text-rose"> · {t("Livraison offerte")}</span>}
                </span>
              </li>
            ))}
          </ul>
          <ButtonLink href={cta.href} className="mt-8 w-full sm:w-auto md:h-14 md:px-10">{cta.label}</ButtonLink>
        </div>
        {/* Deux pots, l'un devant l'autre : le pack. Décor : le texte à côté dit déjà tout. */}
        <div aria-hidden className="relative mx-auto h-56 w-64 md:h-80 md:w-[22rem]">
          {/* eslint-disable-next-line @next/next/no-img-element -- petit fichier fixe, déjà à la bonne taille */}
          <img src={mini} alt="" loading="lazy" className="absolute bottom-0 left-[6%] h-[88%] w-auto -rotate-6" />
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src={mini} alt="" loading="lazy" className="absolute bottom-0 right-[6%] h-full w-auto rotate-3" />
        </div>
      </Container>
    </section>
  );
}
