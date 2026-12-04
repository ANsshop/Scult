import "server-only";
import { cache } from "react";
import { deep, formatMoney, localizePath, translate, type Lang } from "./core";

/**
 * La langue de la page en cours, côté serveur. Une page anglaise commence par `setLang("en")` ; tous les composants
 * serveur qu'elle affiche lisent ensuite cette langue avec `t`, `tr`, `lp`. Sans `setLang`, c'est le français.
 * La valeur est rangée par requête (`cache` de React) : deux pages rendues en même temps ne se mélangent pas.
 */
const store = cache(() => ({ lang: "fr" as Lang }));

export function setLang(lang: Lang) { store().lang = lang; }
export const getLang = (): Lang => store().lang;
/** Un texte français, dans la langue de la page. */
export const t = (text: string) => translate(getLang(), text);
/** Un objet de contenu, dans la langue de la page. */
export const tr = <T,>(value: T): T => deep(getLang(), value);
/** Un lien interne, à l'adresse de la langue de la page. */
export const lp = (href: string) => localizePath(getLang(), href);
/** Un prix, au format de la langue de la page. */
export const money = (cents: number) => formatMoney(getLang(), cents);
