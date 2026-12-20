import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { FlavourOffer } from "@/lib/catalog/queries";
import FORMULE from "@/lib/content/cri-formule.json";
import { getFlavour } from "@/lib/content/flavours";
import { HERO, OFFRE } from "@/lib/content/site";
import type { Launch } from "@/lib/launch";
import { lp, money, t, tr } from "@/lib/i18n/server";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/shipping";

/**
 * Les briques de la « page de vente » reprise d'Arntreal (2026-12-03, voir OFFRE dans lib/content/site.ts) :
 * un titre de section (petit libellé + grande phrase), des étapes numérotées 01 · 02 · 03, et l'offre rappelée en bas
 * de page. Tous les boutons ramènent au bloc d'achat de la fiche. (L'offre expliquée en trois étapes, « Comment ça
 * marche. », a été retirée de l'accueil le 2026-12-17, à sa demande.)
 *
 * Aucun chiffre n'est écrit à la main : prix du pot et du pack (catalogue), seuil de livraison offerte et
 * délais (lib/shipping), poids et doses (cri-formule.json).
 *
 * Langue (lib/i18n) : `SectionHead` et `Steps` affichent ce qu'on leur donne — c'est à qui les appelle de
 * traduire. `OfferRecap` traduit ses propres phrases ; une phrase qui contient un chiffre
 * passe entière par `t()`, et une règle de lib/i18n/en/home.ts la remet dans l'ordre anglais.
 */

/** Le titre d'une section : un libellé discret, puis la phrase en grand. */
export function SectionHead({ eyebrow, heading, id, className = "" }: { eyebrow?: string; heading: string; id?: string; className?: string }) {
  return (
    <div className={className}>
      {eyebrow && <p data-reveal className="label text-discret">{eyebrow}</p>}
      <h2 id={id} data-reveal="titre" style={{ "--i": eyebrow ? 1 : 0 } as React.CSSProperties} className={`display text-[clamp(1.9rem,4.6vw,3.6rem)] ${eyebrow ? "mt-3" : ""}`}>{heading}</h2>
    </div>
  );
}

/**
 * Des étapes numérotées, côte à côte sur ordinateur, l'une sous l'autre sur téléphone. Le numéro est un grand
 * chiffre en contour rose, posé dans l'angle de la carte ; le titre est dans la police des titres.
 */
export function Steps({ items }: { items: { title: string; text: React.ReactNode }[] }) {
  return (
    <ol className={`grid gap-3 md:gap-5 ${items.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
      {items.map((s, i) => (
        <li key={s.title} className="carte-reflet relative overflow-hidden rounded-card border bg-white p-6 md:p-7">
          <span aria-hidden className="chiffre-contour display pointer-events-none absolute -right-1 -top-3 text-[5.5rem] leading-none tabular-nums md:text-[7rem]">{String(i + 1).padStart(2, "0")}</span>
          <p className="label relative text-rose">{String(i + 1).padStart(2, "0")}</p>
          <p className="display relative mt-4 max-w-[80%] text-[1.35rem] !leading-[1.02] md:text-[1.5rem]">{s.title}</p>
          <p className="relative mt-3 text-[0.95rem] leading-relaxed text-doux">{s.text}</p>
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
          <p data-reveal className="label text-discret">{recap.eyebrow}</p>
          <h2 id="rappel-titre" data-reveal="titre" style={{ "--i": 1 } as React.CSSProperties} className="display mt-3 text-[clamp(2.4rem,6vw,5rem)]">{t(HERO.cta.label)}<span className="text-rose">.</span></h2>
          <ul className="mt-8 divide-y border-y">
            {lines.map((l, i) => (
              <li key={l.title} data-reveal style={{ "--i": i + 2 } as React.CSSProperties} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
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
        <div aria-hidden data-reveal="zoom" style={{ "--i": 2 } as React.CSSProperties} className="relative mx-auto h-56 w-64 md:h-80 md:w-[22rem]">
          {/* eslint-disable-next-line @next/next/no-img-element -- petit fichier fixe, déjà à la bonne taille */}
          <img src={mini} alt="" loading="lazy" className="absolute bottom-0 left-[6%] h-[88%] w-auto -rotate-6" />
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src={mini} alt="" loading="lazy" className="absolute bottom-0 right-[6%] h-full w-auto rotate-3" />
        </div>
      </Container>
    </section>
  );
}
