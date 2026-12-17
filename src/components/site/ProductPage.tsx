import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { PurchaseOptions } from "@/components/cart/PurchaseOptions";
import { BuyButton } from "@/components/cart/BuyButton";
import { WaitlistBar } from "./WaitlistBar";
import { WaitlistForm } from "./WaitlistForm";
import type { Launch } from "@/lib/launch";
import { ProductGallery } from "./ProductGallery";
import { FlavourGallery, FlavourIngredients, FlavourProvider, FlavourSku } from "./FlavourContext";
import { Reassurance } from "./Reassurance";
import { ProductFaq, frOnly, rich } from "./ProductFaq";
import { UgcSection } from "./UgcSection";
import { FocusContents, KeyFacts } from "./KeyFacts";
import { GymDraw } from "./GymDraw";
import { OfferRecap, SectionHead, Steps } from "./Offre";
import { PaymentMarks } from "./PaymentMarks";
import { ProductMosaic } from "./ProductMosaic";
import FORMULE from "@/lib/content/cri-formule.json";
import { DEFAULT_FLAVOUR, getFlavour } from "@/lib/content/flavours";
import { POCHONS, pochonsImage } from "@/lib/content/pochons";
import { FICHE, FOCUS, HERO } from "@/lib/content/site";
import { CLAIMS } from "@/lib/content/methode";
import { FAQ_ITEMS } from "@/lib/content/faq";
import { PRODUCT_INFO } from "@/lib/content/product-info";
import type { FlavourOffer, Product } from "@/lib/catalog/queries";
import type { FlavourId } from "@/lib/content/flavours";
import { lp, money, t } from "@/lib/i18n/server";
import { pricePerKg } from "@/lib/seo";

const answer = (q: string) => FAQ_ITEMS.find((i) => i.question === q)?.answer ?? "";
/** Une section visée par la barre d'onglets s'arrête sous l'en-tête — et sous la barre elle-même, collante sur ordinateur. */
const ANCHOR = "scroll-mt-(--entete) md:scroll-mt-[calc(var(--entete)+3.25rem)]";
const PAGE_LINK = "underline underline-offset-4 hover:text-rose";
/** Les pages liées sous le tableau, dans l'ordre de la phrase : les fiches d'ingrédients, puis les deux guides. */
const PAGES = ["/ingredients/citrulline", "/ingredients/beta-alanine", "/ingredients/cafeine", "/ingredients/l-theanine", "/ingredients/tyrosine", "/ingredients/guarana", "/ingredients/lions-mane", "/ingredients/capsaicine", "/ingredients/mucuna-pruriens", "/ingredients/dmae", "/ingredients/huperzine-a", "/guide/pre-workout", "/guide/pre-workout-danger"];

/**
 * La fiche produit : faite pour vendre. Pas de bandeau : on arrive sur le
 * produit (le pot en 3D, qu'on fait tourner) et le bloc d'achat.
 *
 * `offer` : le produit décliné en goûts (un pot par goût, packs de deux). Le
 * goût choisi commande la galerie, la référence, le bloc d'achat et la liste
 * d'ingrédients. Sans offre par goût, la fiche vend la première variante du
 * catalogue, telle quelle.
 *
 * `launch` : avant la sortie (`open: false`), le bloc d'achat laisse la place à
 * la date et à la liste d'attente (ancre #liste) ; rien ne peut être mis au panier.
 *
 * L'architecture est celle d'une page de vente, reprise d'Arntreal (2026-12-03) : en haut, la galerie et le
 * bloc d'achat, rien d'autre (nom, prix, un pot ou le pack, l'essentiel, les garanties) ; dessous, la page se
 * déroule en sections pleine largeur — la phrase, la formule, le mode d'emploi, les vidéos, le service, l'autre
 * produit, puis l'offre rappelée. La description et les questions d'avant achat sont des cases à déplier sous
 * le bloc d'achat (ProductFaq), comme sur la fiche d'Arntreal. Une barre d'onglets mène à
 * chaque section. Le bouton d'achat reste à l'écran pendant toute la lecture (BuyButton).
 *
 * Version anglaise (lib/i18n) : les textes restent écrits ici en français et passent par `t()` à l'affichage —
 * le nom et la description du catalogue aussi. Les recherches (réponses de la FAQ, filtres) se font sur le français.
 */
export function ProductPage({ product, offer, launch }: { product: Product; offer?: FlavourOffer | null; launch: Launch }) {
  const claims = CLAIMS.filter((c) => c.slug === product.slug);
  const info = PRODUCT_INFO[product.slug];
  const hasNrv = Boolean(info?.nutrition.some((n) => n.nrv));
  const isCri = product.slug === "cri";
  // Trois faits sous la phrase : le poids, les doses, le goût (le premier vendu).
  const gout = getFlavour(offer?.flavours[0] ?? DEFAULT_FLAVOUR).label.toLowerCase();
  const tags = info ? FICHE.pitch.tags.map((tag) => tag.replace("{poids}", `${info.netGrams} g`).replace("{doses}", String(info.servings)).replace("{gout}", gout)).filter((tag) => isCri || !tag.startsWith("Goût")) : [];
  const tabs = [info && FICHE.formule, info && FICHE.usage, isCri && FICHE.videos, FICHE.service].filter((tab): tab is { id: string; tab: string } & Record<string, unknown> => Boolean(tab));
  const skus = Object.fromEntries((offer?.flavours ?? []).map((id) => [id, offer!.singles[id]!.item.sku])) as Partial<Record<FlavourId, string>>;
  return (
    <FlavourProvider flavours={offer?.flavours ?? []}>
      {/* La grille du haut (2026-12-17, à la façon de la fiche de Kosmetik) : à gauche la galerie puis la mosaïque de
          photos et de chiffres, à droite le bloc d'achat. Sur téléphone : la galerie, le bloc d'achat, puis la mosaïque. */}
      <Container className="grid gap-7 pb-20 pt-4 md:grid-cols-[1.15fr_1fr] md:grid-rows-[auto_1fr] md:gap-x-16 md:gap-y-3 md:pb-28 md:pt-12">
        <div className="min-w-0 md:col-start-1 md:row-start-1">
          {offer ? <FlavourGallery fallback={product.images} /> : <ProductGallery images={product.images} />}
        </div>
        <div id="commander" className="scroll-mt-28 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start">
          <p className="label text-discret">{t(product.categorySlug === "packs" ? "Pack" : "Poudre")} · <FlavourSku skus={skus} fallback={product.variant.sku} /></p>
          {/* Le nom, et ce que c'est : les deux dans le titre de la page, pour les lecteurs comme pour les moteurs */}
          <h1 className="mt-4">
            <span className="display block text-[clamp(2.6rem,6vw,5rem)]">{t(product.name)}</span>
            {info?.label && <span className="display mt-2 block text-[clamp(1.1rem,2.2vw,1.6rem)] text-doux">{t(info.label)}</span>}
          </h1>
          {/* Trois faits en pastilles, sous le titre : le poids, les doses, le goût — et d'où vient le pot */}
          {isCri && tags.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {[...tags, "Fabriqué aux États-Unis"].map((tag) => <li key={tag} className="label rounded-full border border-texte/25 bg-white/70 px-3 py-1.5 !text-[0.66rem]">{t(tag)}</li>)}
            </ul>
          )}
          <p className="mt-6 flex items-baseline gap-3">
            <span className="text-2xl tabular-nums">{money(product.priceCents)}</span>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <>
                <span className="text-discret line-through tabular-nums">{money(product.compareAtCents)}</span>
                <span className="label rounded-full bg-rose px-2.5 py-0.5 text-noir">{t(`−${Math.round((1 - product.priceCents / product.compareAtCents) * 100)} %`)}</span>
              </>
            )}
          </p>
          {info && product.categorySlug !== "packs" && (
            <p className="mt-2 text-sm text-discret tabular-nums">{t("Soit")} {money(Math.round(pricePerKg(product.priceCents, info.netGrams) * 100))} {t("le kilo")} · {money(Math.round(product.priceCents / info.servings))} {t("la dose")} · {t(`pot de ${info.netGrams} g, ${info.servings} doses`)}</p>
          )}
          {!launch.open ? (
            // Avant la sortie : pas d'achat. La date, et la liste d'attente si la base est là pour la tenir.
            <div id="liste" className="mt-8 scroll-mt-28">
              <p className="label inline-block rounded-full bg-rose px-3 py-1.5 font-bold text-noir">{t(`Sortie · ${launch.when}`)}</p>
              {launch.waitlist
                ? <WaitlistForm when={launch.when} className="mt-5" />
                : <p className="mt-4 text-[0.95rem] leading-relaxed text-doux">{t("Pas encore en vente. Les inscriptions pour être prévenu ouvrent bientôt.")}</p>}
              {launch.waitlist && <WaitlistBar title={t(product.name)} when={launch.when} />}
            </div>
          ) : offer ? (
            <PurchaseOptions offer={offer} />
          ) : (
            <BuyButton
              item={{ sku: product.variant.sku, slug: product.slug, name: product.name, priceCents: product.priceCents, image: product.images[0]?.url ?? null }}
              inStock={product.inStock}
              preorderEta={product.preorderEta}
              title={t(product.name)}
              detail={info?.label ? t(info.label) : undefined}
              className="mt-8"
            />
          )}
          {/* La mention caféine reste collée au bouton d'achat : on la lit avant de commander */}
          {info?.caffeineWarning && (
            <p className="mt-4 rounded-chip border border-rose px-4 py-3 text-sm">{t(info.caffeineWarning)}</p>
          )}
          {/* Le paiement sécurisé, tout de suite sous le bouton (comme sur la fiche de Kosmetik) : on le voit avant de payer */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <span className="flex items-center gap-1.5 text-[0.8rem] text-doux">
              <svg aria-hidden viewBox="0 0 22 22" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5.5 10.5h11v9h-11zM8 10.5V7.5a3 3 0 016 0v3" /></svg>
              {t("Paiement sécurisé")}
            </span>
            <PaymentMarks />
          </div>
          <Reassurance className="mt-5" />
          {/* Le tirage au sort « 1 an de salle », en encart sous le bouton d'achat, à la façon des fiches d'Arntreal (2026-12-04) */}
          {isCri && <GymDraw launch={launch} className="mt-5" />}
          {/* Les doses sont sur le pot : une ligne qui mène au tableau de la formule */}
          {isCri && (
            <a href="#formule" className="group mt-5 flex items-center gap-3.5 rounded-card border bg-white p-4 transition-colors hover:border-rose">
              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose text-noir">
                <svg viewBox="0 0 22 22" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11.5l4 4 8-9" /></svg>
              </span>
              <span className="min-w-0 flex-1 text-[0.92rem] leading-snug">
                <strong className="block font-semibold">{t("Chaque dosage est écrit sur le pot.")}</strong>
                <span className="text-doux">{t("Voir ce qu'il y a dans une dose")} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span></span>
              </span>
            </a>
          )}
          {/* L'essentiel en une liste, comme sur les fiches de BioTechUSA : les chiffres d'une dose, le complexe Focus en tête d'affiche */}
          {product.slug === "cri" && <KeyFacts link className="mt-5" />}
          {/* La description et les questions d'avant achat, en cases à déplier, sous le bloc d'achat : la pile d'Arntreal */}
          {isCri && <ProductFaq description={product.description} offer={offer} launch={launch} flavour={gout} className="mt-8" />}
        </div>
        {isCri && <ProductMosaic unitPriceCents={product.priceCents} className="md:col-start-1 md:row-start-2 md:self-start" />}
      </Container>

      {/* ── Sous le bloc d'achat : la page de vente, déroulée en sections (architecture Arntreal, 2026-12-03) ── */}
      <nav aria-label={t("Sections de la fiche")} className="border-y bg-fond/95 backdrop-blur md:sticky md:top-(--entete) md:z-30">
        <Container>
          <ul className="-mx-5 flex gap-1 overflow-x-auto px-5 no-scrollbar md:mx-0 md:px-0">
            {tabs.map((tab) => (
              <li key={tab.id} className="shrink-0"><a href={`#${tab.id}`} className="label block px-3 py-4 hover:text-rose md:px-4">{t(tab.tab)}</a></li>
            ))}
          </ul>
        </Container>
      </nav>

      {/* 1. La phrase, ce que c'est, trois faits */}
      <section aria-label={t("Le produit en bref")} className="sombre bg-fond text-texte">
        <Container className="py-16 md:py-24">
          {isCri && <p className="display text-[clamp(2.6rem,8vw,6.5rem)] leading-[0.95]">{t(HERO.title.main)} <span className="text-rose">{t(HERO.title.accent)}</span></p>}
          <p className={`max-w-2xl text-[1.05rem] leading-relaxed text-doux md:text-[1.2rem] ${isCri ? "mt-6 md:mt-8" : ""}`}>{t(product.description)}</p>
          {tags.length > 0 && (
            <ul className="mt-7 flex flex-wrap gap-2">
              {tags.map((tag) => <li key={tag} className="label rounded-full border border-texte/30 px-3.5 py-2">{t(tag)}</li>)}
            </ul>
          )}
        </Container>
      </section>

      {/* 2. La formule : le tableau d'une dose, et le complexe à côté */}
      {info && (
        <section id={FICHE.formule.id} aria-labelledby="formule-titre" className={`${ANCHOR} border-b bg-fond`}>
          <Container className="py-16 md:py-24">
            <SectionHead eyebrow={t(FICHE.formule.eyebrow)} heading={t(FICHE.formule.heading)} id="formule-titre" />
            <div className="mt-8 grid items-start gap-4 md:mt-12 md:grid-cols-2 md:gap-6">
              <div className="rounded-card border bg-white p-5 text-[0.95rem] leading-relaxed text-doux md:p-7">
                <p className="text-texte">{t(info.denomination)}</p>
                <table className="mt-4 w-full text-left tabular-nums">
                  <thead>
                    <tr className="label border-b border-texte text-texte"><th className="py-2 font-normal">{t(info.serving)}</th><th className="py-2 text-right font-normal">{t("Quantité")}</th>{hasNrv && <th className="py-2 text-right font-normal">{t("% VNR*")}</th>}</tr>
                  </thead>
                  <tbody>
                    {info.nutrition.map((n) => (
                      <tr key={n.name} className="border-b"><td className="py-2 text-texte">{t(n.name)}</td><td className="whitespace-nowrap py-2 pl-3 text-right">{t(n.amount)}</td>{hasNrv && <td className="py-2 text-right">{n.nrv ?? "—"}</td>}</tr>
                    ))}
                    {info.blend && <tr className="border-b font-semibold text-texte"><td className="py-2">{t(info.blend.name)}</td><td className="whitespace-nowrap py-2 pl-3 text-right">{t(info.blend.amount)}</td>{hasNrv && <td />}</tr>}
                  </tbody>
                </table>
                {hasNrv && <p className="mt-2 text-sm">{t("*VNR : valeurs nutritionnelles de référence. — : pas de valeur de référence établie.")}</p>}
              </div>
              <div className="space-y-4 md:space-y-6">
                {isCri && (
                  <div id="focus" className={`${ANCHOR} rounded-card bg-surface p-5 text-[0.95rem] leading-relaxed text-doux md:p-7`}>
                    <p className="text-[1.05rem] font-semibold text-texte">{t(FOCUS.question)}</p>
                    <div className="mt-3"><FocusContents /></div>
                  </div>
                )}
                {claims.length > 0 && (
                  <div className="rounded-card border bg-white p-5 text-[0.95rem] leading-relaxed text-doux md:p-7">
                    <p className="text-[1.05rem] font-semibold text-texte">{t("Performance")}</p>
                    {claims.map((c) => (
                      <div key={c.id} className="mt-3">
                        <p className="text-texte">{t(c.claim)}</p>
                        <p className="mt-1">{t(c.condition)}</p>
                      </div>
                    ))}
                    <p className="mt-3 text-sm">{rich(t("Source : [Règlement (UE) n° 432/2012, annexe.]"), (label) => <a href={claims[0].url} className="underline" rel="noopener" target="_blank">{label}</a>)}</p>
                  </div>
                )}
              </div>
            </div>
            {isCri && (
              // Les fiches d'ingrédients et les guides existent dans les deux langues (2026-12-04) : `lp()` donne l'adresse de la langue.
              <p className="mt-6 max-w-3xl text-sm leading-relaxed text-doux">{rich(t("Chaque ingrédient a sa fiche : [citrulline], [bêta-alanine], [caféine], [L-théanine], [tyrosine], [guarana], [lion's mane], [capsaïcine], [mucuna pruriens], [DMAE], [huperzine A]. Le [guide du pré-workout] explique comment lire l'étiquette, et celui sur les [dangers et effets secondaires] dit à qui il est déconseillé."), (label, i) => <Link href={lp(PAGES[i])} className={PAGE_LINK}>{label}</Link>)}</p>
            )}
          </Container>
        </section>
      )}

      {/* 3. Le mode d'emploi, en trois étapes ; puis les précautions et la liste d'ingrédients, en clair */}
      {info && (
        <section id={FICHE.usage.id} aria-labelledby="utilisation-titre" className={`${ANCHOR} border-b bg-surface`}>
          <Container className="py-16 md:py-24">
            <SectionHead eyebrow={t(FICHE.usage.eyebrow)} heading={t(FICHE.usage.heading)} id="utilisation-titre" />
            <div className="mt-8 md:mt-12">
              {isCri
                ? <Steps items={[FORMULE.usage, FORMULE.usageFort, FORMULE.usageFin].map((text, i) => ({ title: t(FICHE.usage.steps[i]), text: t(text) }))} />
                : <p className="max-w-2xl leading-relaxed text-doux">{t(info.usage)}</p>}
            </div>
            <div className="mt-4 grid items-start gap-4 md:mt-6 md:grid-cols-2 md:gap-6">
              <div className="rounded-card border bg-white p-5 text-[0.95rem] leading-relaxed text-doux md:p-7">
                <p className="text-[1.05rem] font-semibold text-texte">{t(FICHE.usage.precautions)}</p>
                {info.caffeineWarning && <p className="mt-3 text-texte">{t(info.caffeineWarning)}</p>}
                <p className="mt-3">{t(info.warnings)}</p>
              </div>
              <div className="rounded-card border bg-white p-5 text-[0.95rem] leading-relaxed text-doux md:p-7">
                <p className="text-[1.05rem] font-semibold text-texte">{t(FICHE.usage.ingredients)}</p>
                <div className="mt-3">{offer ? <FlavourIngredients /> : <p>{t(info.ingredients)}</p>}</div>
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* 4. Le pot dans des mains */}
      {isCri && <UgcSection />}

      {/* 5. Livraison, retours, fabrication : trois cartes, les réponses de la FAQ */}
      <section id={FICHE.service.id} aria-labelledby="service-titre" className={`${ANCHOR} border-b bg-fond`}>
        <Container className="py-16 md:py-24">
          <SectionHead eyebrow={t(FICHE.service.eyebrow)} heading={t(FICHE.service.heading)} id="service-titre" />
          <ul className="mt-8 grid gap-3 md:mt-12 md:grid-cols-3 md:gap-5">
            {FICHE.service.cards.map((c) => (
              <li key={c.title} className="rounded-card bg-surface p-5 md:p-7">
                <p className="text-[1.1rem] font-semibold">{t(c.title)}</p>
                {/* La réponse se cherche par sa question française ; elle se traduit à l'affichage (lib/i18n/en/home.ts) */}
                <p className="mt-2 text-[0.95rem] leading-relaxed text-doux">{t(answer(c.question))}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 6. L'autre produit de la boutique */}
      {isCri && (
        <section aria-label={t(FICHE.autre.eyebrow)} className="border-b bg-surface">
          <Container className="py-16 md:py-20">
            <Link href={lp(POCHONS.path)} className="group grid items-center gap-6 rounded-card bg-white p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-12 md:p-8">
              {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà aux deux largeurs */}
              <img src={pochonsImage("face", 600)} srcSet={`${pochonsImage("face", 600)} 600w, ${pochonsImage("face", 1100)} 1100w`} sizes="(min-width: 768px) 30vw, 90vw" alt={t("La boîte de pochons de caféine FOOLS, vue de face")} loading="lazy" className="mx-auto h-auto w-full max-w-[22rem] rounded-chip transition-transform duration-500 ease-(--ease-scult) group-hover:scale-[1.03]" />
              <div>
                <p className="flex flex-wrap items-center gap-3">
                  <span className="label text-discret">{t(FICHE.autre.eyebrow)}</span>
                  <span className="label rounded-full bg-rose px-2.5 py-0.5 font-bold text-noir">{t(POCHONS.badge)}</span>
                </p>
                <p className="display mt-3 text-[clamp(1.8rem,3.6vw,3rem)]">{rich(t(`${POCHONS.name.main} [${POCHONS.name.accent}]`), (label) => <span className="text-rose">{label}</span>)}</p>
                <p className="mt-3 max-w-md leading-relaxed text-doux">{t(POCHONS.text)}</p>
                <p className="label mt-5 underline decoration-rose decoration-2 underline-offset-[6px] group-hover:text-rose">{t(FICHE.autre.cta)}{frOnly(POCHONS.path)} →</p>
              </div>
            </Link>
          </Container>
        </section>
      )}

      {/* 7. L'offre, rappelée : le bouton remonte au bloc d'achat */}
      {offer && <OfferRecap offer={offer} launch={launch} />}
    </FlavourProvider>
  );
}
