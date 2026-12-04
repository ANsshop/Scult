import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalogueSlug, productPath, publicSlug } from "@/lib/catalog/paths";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ProductPage } from "@/components/site/ProductPage";
import { JsonLd } from "@/components/site/JsonLd";
import { getFlavourOffer, getProductBySlug, getProducts } from "@/lib/catalog/queries";
import { PRODUCT_INFO } from "@/lib/content/product-info";
import { localizePath } from "@/lib/i18n/core";
import { getLang, lp, t } from "@/lib/i18n/server";
import { getLaunch } from "@/lib/launch";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { formatPrice } from "@/lib/utils";

export const revalidate = 60;

/** Fiches prégénérées depuis le catalogue ; un slug absent de l'API → 404. */
/** Les chiffres d'une dose, pour les données structurées : la portion, les doses par pot, la caféine totale, chaque actif, le complexe. */
function doseProperties(slug: string): [string, string][] | undefined {
  const info = PRODUCT_INFO[slug];
  if (!info) return undefined;
  // En anglais : « Citrulline per serving », quantités au format anglais (« 8,000 mg »).
  const perDose = (name: string) => (getLang() === "en" ? `${t(name)} per serving` : `${name} par dose`);
  return [
    [t("Portion"), t(info.serving.replace(/^.*1 dose = ([^)]+)\).*$/, "$1"))],
    [t("Doses par pot"), String(info.servings)],
    ...(info.caffeineWarning ? ([[t("Caféine totale par dose"), t(info.caffeineWarning.replace(/^.*\((?:environ )?([^)]*?) par dose\).*$/, "$1"))]] as [string, string][]) : []),
    ...info.nutrition.map((n) => [perDose(n.name), t(n.amount)] as [string, string]),
    ...(info.blend ? ([[perDose(info.blend.name), t(info.blend.amount)]] as [string, string][]) : []),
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
    // Seul le pré-workout a une fiche en anglais (app/en/products).
    alternates: { canonical: productPath(p.slug), ...(localizePath("en", productPath(p.slug)) !== productPath(p.slug) ? { languages: { fr: productPath(p.slug), en: localizePath("en", productPath(p.slug)), "x-default": productPath(p.slug) } } : {}) },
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
      {/* Les données structurées sont dans la langue de la page : nom, description et adresse de la fiche anglaise sous /en */}
      <JsonLd data={productJsonLd({ ...product, name: t(product.name), description: t(product.description) }, { label: PRODUCT_INFO[product.slug]?.label ? t(PRODUCT_INFO[product.slug].label) : undefined, netGrams: PRODUCT_INFO[product.slug]?.netGrams, sold: launch.open, properties: doseProperties(product.slug), path: lp(productPath(product.slug)), lang: getLang() })} />
      <JsonLd data={breadcrumbJsonLd([{ name: t("Accueil"), path: lp("/") }, { name: t(product.name), path: lp(productPath(product.slug)) }])} />
      <Header />
      <main><ProductPage product={product} offer={await getFlavourOffer(product.slug)} launch={launch} /></main>
      <Footer />
      {/* La place de la barre collée en bas de l'écran (BuyButton, ou WaitlistBar avant la sortie) : elle ne cache pas la fin du pied de page */}
      <div aria-hidden className="sombre h-[4.75rem] bg-fond" />
    </>
  );
}
