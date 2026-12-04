import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { IntroRose } from "@/components/site/intro/IntroRose";
import { Hero } from "@/components/site/Hero";
import { Slider } from "@/components/site/Slider";
import { FaqPreview } from "@/components/site/FaqPreview";
import { GymDrawSection } from "@/components/site/GymDraw";
import { DoseSection } from "@/components/site/KeyFacts";
import { UgcSection } from "@/components/site/UgcSection";
import { OfferRecap, OfferSteps } from "@/components/site/Offre";
import { getLaunch } from "@/lib/launch";
import { JsonLd } from "@/components/site/JsonLd";
import { organizationJsonLd } from "@/lib/seo";
import { getFlavourOffer, getProductBySlug } from "@/lib/catalog/queries";

export const revalidate = 60;
export const metadata = { alternates: { canonical: "/", languages: { fr: "/", en: "/en", "x-default": "/" } } };

/**
 * Boutique mono-produit : toute la page d'accueil mène à la fiche de FOOLS
 * (le hero, puis le pot 3D du slider). Depuis le 2026-12-03, l'ordre suit celui d'une page de vente à la
 * façon d'Arntreal : le produit, l'offre en trois étapes, les vidéos, la dose, les questions, l'offre rappelée. La section « formule », avec son pot
 * qui tournait au défilement, a été retirée le 2026-11-26 : elle doublait le
 * slider ; la formule se lit sur la fiche (`/produits/pre-workout#formule`). La bande de
 * texte qui glissait sous le hero a été retirée le même jour.
 * Le vrai site est le site dark ; `IntroRose` est la couche décorative qui le
 * recouvre une seconde, une seule fois par visiteur, avant de glitcher.
 */
export default async function Home() {
  // Ce que le bouton d'ajout du slider met au panier : le pot du premier goût vendu, sinon la première variante du catalogue.
  const [cri, offer, launch] = await Promise.all([getProductBySlug("cri"), getFlavourOffer("cri"), getLaunch()]);
  const single = offer ? offer.singles[offer.flavours[0]] : null;
  const buy = single
    ? single
    : cri
      ? { item: { sku: cri.variant.sku, slug: cri.slug, name: cri.name, priceCents: cri.priceCents, image: cri.images[0]?.url ?? null }, inStock: cri.inStock, preorderEta: cri.preorderEta }
      : null;
  return (
    <>
      {/* La boutique, sa livraison, ses retours, le nom du site : Google les lit sur la page d'accueil */}
      <JsonLd data={organizationJsonLd()} />
      <IntroRose />
      <Header overlay />
      <main>
        <Hero />
        <Slider buy={buy} />
        {/* L'offre en trois étapes numérotées, juste sous le produit (architecture Arntreal, 2026-12-03) */}
        {offer && <OfferSteps offer={offer} launch={launch} base="/produits/pre-workout" />}
        {/* Le pot dans des mains, en vidéos verticales (2026-11-29) : des vidéos de la marque (fabriquées par IA ; mention retirée le 2026-12-03, voir lib/content/ugc.ts) */}
        <UgcSection />
        {/* Ce qu'il y a dans une dose, en liste claire, et le complexe Focus à côté (façon BioTechUSA, 2026-11-29) */}
        <DoseSection />
        {/* Le tirage au sort « 1 an de salle » : la créa du bouffon aux clés et l'encart du jeu (2026-12-04) */}
        <GymDrawSection launch={launch} />
        <FaqPreview />
        {/* L'offre rappelée avant le pied de page : le bouton mène au bloc d'achat de la fiche */}
        {offer && <OfferRecap offer={offer} launch={launch} base="/produits/pre-workout" />}
      </main>
      <Footer />
    </>
  );
}
