import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page from "../../../produits/[slug]/page";
import { catalogueSlug, productPath } from "@/lib/catalog/paths";
import { getProductBySlug } from "@/lib/catalog/queries";
import { formatMoney, localizePath } from "@/lib/i18n/core";
import { setLang } from "@/lib/i18n/server";

export const revalidate = 60;

/** Seul le pré-workout a sa fiche en anglais ; les pochons restent en français. */
const SLUGS = ["pre-workout"];
export function generateStaticParams() {
  return SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!SLUGS.includes(slug)) return {};
  const p = await getProductBySlug(catalogueSlug(slug));
  if (!p) return {};
  const fr = productPath(p.slug), en = localizePath("en", fr);
  const title = `FOOLS Pre-Workout: creatine-free pre-workout, 520 mg caffeine, 20 servings`;
  const description = `FOOLS Pre-Workout, a powder pre-workout with a spicy strawberry flavour. Per 20 g serving: 8 g citrulline, 3.2 g beta-alanine, 1 g tyrosine, about 520 mg caffeine. No creatine. 400 g tub, 20 servings, ${formatMoney("en", p.priceCents)}.`;
  return {
    title, description,
    alternates: { canonical: en, languages: { fr, en, "x-default": fr } },
    openGraph: {
      type: "website", locale: "en_GB", url: en, title, description,
      images: p.images[0] ? [{ url: p.images[0].url, width: p.images[0].width, height: p.images[0].height }] : [{ url: "/opengraph-image.jpg", width: 1200, height: 630 }],
    },
  };
}

/** La fiche produit en anglais : la page française, dans l'autre langue. */
export default async function EnglishProduct({ params }: { params: Promise<{ slug: string }> }) {
  if (!SLUGS.includes((await params).slug)) notFound();
  setLang("en");
  return <Page params={params} />;
}
