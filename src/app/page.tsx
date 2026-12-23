import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { IntroRose } from "@/components/site/intro/IntroRose";
import { Hero } from "@/components/site/Hero";
import { DosePot } from "@/components/site/DosePot";
import { FaqPreview } from "@/components/site/FaqPreview";
import { GymDrawSection } from "@/components/site/GymDraw";
import { DoseSection, doseScenes } from "@/components/site/KeyFacts";
import { OfferRecap } from "@/components/site/Offre";
import { getLaunch } from "@/lib/launch";
import { JsonLd } from "@/components/site/JsonLd";
import { organizationJsonLd } from "@/lib/seo";
import { getFlavourOffer, getProductBySlug } from "@/lib/catalog/queries";

export const revalidate = 60;
export const metadata = { alternates: { canonical: "/", languages: { fr: "/", en: "/en", "x-default": "/" } } };

/**
 * Boutique mono-produit : toute la page d'accueil mène à la fiche de FOOLS
 * (le hero, puis le pot 3D qui montre la dose au défilement — DosePot, 2026-12-22). Depuis le 2026-12-03, l'ordre suit celui d'une page de vente à la
 * façon d'Arntreal : le produit, les vidéos, la dose, les questions, l'offre rappelée (l'offre en trois étapes, « Comment ça marche. », a été retirée le 2026-12-17). La section « formule », avec son pot
 * qui tournait au défilement, a été retirée le 2026-11-26 : elle doublait le
 * slider ; la formule se lit sur la fiche (`/produits/pre-workout#formule`). La bande de
 * texte qui glissait sous le hero a été retirée le même jour.
 * Le vrai site est le site dark ; `IntroRose` est la couche décorative qui le
 * recouvre une seconde, une seule fois par visiteur, avant de glitcher.
 */
export default async function Home() {
  // Ce que les boutons d'achat du pot mettent au panier : le pot du premier goût vendu, sinon la première variante du catalogue.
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
        {/* Section blanche, refaite de zéro le 2026-12-22 (plus d'affiche) : le pot 3D reste à l'écran pendant qu'on
            défile et montre la dose, chiffre par chiffre. Elle remplace le slider « T'as cru quoi ? ». Sous le chiffre :
            « Acheter » et « Ajouter au panier » quand la boutique vend ; avant la sortie, le formulaire de la liste
            d'attente (un e-mail, « Préviens-moi ») et, dessous, le bouton « Voir le produit ». */}
        <DosePot doses={doseScenes()} buy={buy} />
        {/* La section « Comment ça marche. » (l'offre en trois étapes) a été retirée le 2026-12-17, à sa demande. */}
        {/* La section des vidéos UGC (« Le pot, partout. ») a été retirée le 2026-12-20 : « pour un produit comme celui-là, y en a pas besoin ». */}
        {/* Le complexe Focus, en bande rose : le détail que le pot ne donne pas. Le reste de la section « Ce qu'il y a
            dans une dose » a été retiré le 2026-12-22 — le pot au-dessus annonce déjà ces chiffres. */}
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
