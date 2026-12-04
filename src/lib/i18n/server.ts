import "server-only";
import { cache } from "react";
import { deep, formatMoney, localizePath, translate, type Lang } from "./core";
import { GUIDES_EN } from "./en/guides";

/**
 * La langue de la page en cours, côté serveur. Une page anglaise commence par `setLang("en")` ; tous les composants
 * serveur qu'elle affiche lisent ensuite cette langue avec `t`, `tr`, `lp`. Sans `setLang`, c'est le français.
 * La valeur est rangée par requête (`cache` de React) : deux pages rendues en même temps ne se mélangent pas.
 */
const store = cache(() => ({ lang: "fr" as Lang }));

export function setLang(lang: Lang) { store().lang = lang; }
export const getLang = (): Lang => store().lang;
/**
 * Un texte français dans une langue donnée, côté serveur : d'abord les pages de fond (guides, fiches d'ingrédients,
 * formule — lib/i18n/en/guides.ts, qui ne part jamais dans le navigateur), puis le dictionnaire commun.
 * Sert aussi là où il n'y a pas de page en cours : `generateMetadata`, le plan du site.
 */
export function tl(lang: Lang, text: string): string {
  if (lang === "en" && text) {
    const hit = GUIDES_EN[text];
    if (hit !== undefined) return hit;
  }
  return translate(lang, text);
}
/** Un texte français, dans la langue de la page. */
export const t = (text: string) => tl(getLang(), text);
/** Un objet de contenu, dans la langue de la page. */
export const tr = <T,>(value: T): T => deep(getLang(), value, tl);
/** Un lien interne, à l'adresse de la langue de la page. */
export const lp = (href: string) => localizePath(getLang(), href);
/** Un prix, au format de la langue de la page. */
export const money = (cents: number) => formatMoney(getLang(), cents);
