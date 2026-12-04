import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalogueSlug, productPath, publicSlug } from "@/lib/catalog/paths";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ProductPage } from "@/components/site/ProductPage";
import { JsonLd } from "@/components/site/JsonLd";
import { getFlavourOffer, getProductBySlug, getProducts } from "@/lib/catalog/queries";
import { PRODUCT_INFO } from "@/lib/content/product-info";
import { getLaunch } from "@/lib/launch";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { formatPrice } from "@/lib/utils";

export const revalidate = 60;

/** Fiches prégénérées depuis le catalogue ; un slug absent de l'API → 404. */
/** Les chiffres d'une dose, pour les données structurées : la portion, les doses par pot, la caféine totale, chaque actif, le complexe. */
function doseProperties(slug: string): [string, string][] | undefined {
  const info = PRODUCT_INFO[slug];
  if (!info) return undefined;
  return [
    ["Portion", info.serving.replace(/^.*1 dose = ([^)]+)\).*$/, "$1")],
    ["Doses par pot", String(info.servings)],
    ...(info.caffeineWarning ? ([["Caféine totale par dose", info.caffeineWarning.replace(/^.*\((?:environ )?([^)]*?) par dose\).*$/, "$1")]] as [string, string][]) : []),
    ...info.nutrition.map((n) => [`${n.name} par dose`, n.amount] as [string, string]),
    ...(info.blend ? ([[`${info.blend.name} par dose`, info.blend.amount]] as [string, string][]) : []),
  ];
}

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: publicSlug(p.slug) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(catalogueSlug(slug));
  if (!p) return {};
  const price = formatPrice(p.priceCents);
  return {
    title: p.seoTitle ?? `${p.name} ${price}`,
    description: p.seoDescription ?? p.description.slice(0, 155),
    alternates: { canonical: productPath(p.slug) },
    // Un openGraph défini ici remplace celui du layout, image comprise : on redonne le visuel de partage du site.
    // L'image de partage : la photo du produit (assez grande pour un grand aperçu), sinon celle du site.
    openGraph: {
      type: "website", url: productPath(p.slug), title: p.seoTitle ?? `${p.name} — ${price}`, description: p.seoDescription ?? undefined,
      images: p.images[0] ? [{ url: p.images[0].url, width: p.images[0].width, height: p.images[0].height, alt: p.images[0].alt }] : [{ url: "/opengraph-image.jpg", width: 1200, height: 630 }],
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(catalogueSlug(slug));
  if (!product) notFound();
  const launch = await getLaunch();
  return (
    <>
      <JsonLd data={productJsonLd(product, { label: PRODUCT_INFO[product.slug]?.label, netGrams: PRODUCT_INFO[product.slug]?.netGrams, sold: launch.open, properties: doseProperties(product.slug) })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Accueil", path: "/" }, { name: product.name, path: productPath(product.slug) }])} />
      <Header />
      <main><ProductPage product={product} offer={await getFlavourOffer(product.slug)} launch={launch} /></main>
      <Footer />
      {/* La place de la barre collée en bas de l'écran (BuyButton, ou WaitlistBar avant la sortie) : elle ne cache pas la fin du pied de page */}
      <div aria-hidden className="sombre h-[4.75rem] bg-fond" />
    </>
  );
}
