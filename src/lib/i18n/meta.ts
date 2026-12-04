import "server-only";
import type { Metadata } from "next";
import { PUBLISHED, UPDATED } from "@/lib/content/guides";
import { localizePath, type Lang } from "./core";
import { tl } from "./server";

/**
 * Les balises d'une page de fond (guide, fiche d'ingrédient, sommaire, formule) dans une langue : titre et
 * description traduits, adresse canonique de la langue, et les deux versions annoncées l'une à l'autre (hreflang),
 * le français servant de version par défaut. `frPath` : l'adresse française ; l'anglaise s'en déduit (lib/i18n/core).
 * `article` : la page porte une date de publication et de mise à jour (guides et fiches).
 */
export function pageMeta(lang: Lang, frPath: string, text: { title: string; description: string }, article = true): Metadata {
  const en = localizePath("en", frPath);
  const path = lang === "en" ? en : frPath;
  const title = tl(lang, text.title), description = tl(lang, text.description);
  return {
    title,
    description,
    alternates: { canonical: path, ...(en !== frPath ? { languages: { fr: frPath, en, "x-default": frPath } } : {}) },
    ...(article
      ? { openGraph: { type: "article", ...(lang === "en" ? { locale: "en_GB" } : {}), url: path, title, description, publishedTime: PUBLISHED, modifiedTime: UPDATED, images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630 }] } }
      : lang === "en" ? { openGraph: { locale: "en_GB", url: path } } : {}),
  };
}
