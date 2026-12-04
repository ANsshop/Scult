import { productPath } from "@/lib/catalog/paths";
import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/pp/client";
import { getProducts } from "@/lib/catalog/queries";
import { GUIDE, GUIDES, INGREDIENTS, UPDATED } from "@/lib/content/guides";
import { localizePath } from "@/lib/i18n/core";
import { siteOrigin } from "@/lib/seo";

/**
 * Le plan du site. Deux choix, conformes à ce que Google en dit :
 *  - `lastmod` n'est donné que s'il est vrai : la date du catalogue pour
 *    l'accueil et les fiches produit, celle du contenu pour le guide et les
 *    ingrédients. Les pages dont on ne connaît pas la date de dernière
 *    modification n'en portent pas — une date fausse fait ignorer toutes les autres ;
 *  - ni `priority` ni `changefreq` : Google et Bing les ignorent.
 * Les photos de chaque produit sont déclarées avec sa fiche (sitemap d'images).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteOrigin();
  const [products, catalogue] = await Promise.all([getProducts(), getCatalogue()]);
  const catalogueDate = new Date(catalogue.updatedAt);
  const abs = (url: string) => (url.startsWith("http") ? url : `${origin}${url}`);
  // Les pages qui existent aussi en anglais (lib/i18n) : chaque langue est une adresse du sitemap, et dit où est l'autre.
  const both = (fr: string) => { const en = localizePath("en", fr); return en === fr ? null : { languages: { fr: `${origin}${fr}`, en: `${origin}${en}` } }; };
  const english = ["/", ...products.map((p) => productPath(p.slug)), "/faq"].filter((fr) => both(fr)).map((fr) => ({ url: `${origin}${localizePath("en", fr)}`, lastModified: catalogueDate, alternates: both(fr)! }));
  return [
    { url: `${origin}/`, lastModified: catalogueDate, alternates: both("/")! },
    ...products.map((p) => ({ url: `${origin}${productPath(p.slug)}`, lastModified: catalogueDate, images: p.images.map((i) => abs(i.url)), ...(both(productPath(p.slug)) ? { alternates: both(productPath(p.slug))! } : {}) })),
    ...english,
    { url: `${origin}${GUIDE.path}`, lastModified: UPDATED },
    ...GUIDES.map((g) => ({ url: `${origin}/guide/${g.slug}`, lastModified: UPDATED })),
    { url: `${origin}/ingredients`, lastModified: UPDATED },
    ...INGREDIENTS.map((i) => ({ url: `${origin}/ingredients/${i.slug}`, lastModified: UPDATED })),
    ...["/methode", "/faq", "/livraison-retours", "/cgv", "/mentions-legales", "/confidentialite"].map((path) => ({ url: `${origin}${path}`, ...(both(path) ? { alternates: both(path)! } : {}) })),
  ];
}
