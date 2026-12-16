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
  // Les pages de fond (guides, sommaire et fiches d'ingrédients) : datées du contenu, dans les deux langues.
  const editorial = [GUIDE.path, ...GUIDES.map((g) => `/guide/${g.slug}`), "/ingredients", ...INGREDIENTS.map((i) => `/ingredients/${i.slug}`)];
  const page = (fr: string, lang: "fr" | "en") => ({ url: `${origin}${lang === "en" ? localizePath("en", fr) : fr}`, lastModified: UPDATED, ...(both(fr) ? { alternates: both(fr)! } : {}) });
  return [
    { url: `${origin}/`, lastModified: catalogueDate, alternates: both("/")! },
    ...products.map((p) => ({ url: `${origin}${productPath(p.slug)}`, lastModified: catalogueDate, images: p.images.map((i) => abs(i.url)), ...(both(productPath(p.slug)) ? { alternates: both(productPath(p.slug))! } : {}) })),
    ...english,
    ...editorial.map((fr) => page(fr, "fr")),
    ...editorial.filter((fr) => both(fr)).map((fr) => page(fr, "en")),
    // Les pages légales (CGV, mentions légales, confidentialité) sont en `noindex` : elles ne sont pas dans le sitemap,
    // qui ne liste que ce qu'on demande à Google d'indexer (audit d'indexation du 2026-12-16 : trois fausses alertes).
    ...["/methode", "/faq", "/livraison-retours", "/b2b", "/affiliation"].map((path) => ({ url: `${origin}${path}`, ...(both(path) ? { alternates: both(path)! } : {}) })),
    // La formule en anglais : comme sa version française, sans date (on ne connaît pas celle de sa dernière modification).
    ...(both("/methode") ? [{ url: `${origin}${localizePath("en", "/methode")}`, alternates: both("/methode")! }] : []),
  ];
}
