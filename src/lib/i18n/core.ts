/**
 * La version anglaise du site (demandée le 2026-12-04 : « sélectionner la langue, anglais ou français, français par
 * défaut »). Seules les pages de vente sont traduites : accueil, fiche produit, panier, paiement, ticket à gratter,
 * tirage au sort, FAQ, règlement des jeux. Les guides, les fiches d'ingrédients et les pages légales restent en
 * français, à leur adresse.
 *
 * Comment ça marche — une seule règle : **le français est la source, l'anglais est un dictionnaire**.
 *  - Les textes restent écrits en français dans les composants et dans lib/content. On ne les déplace pas.
 *  - À l'affichage, `t("Texte français")` rend le texte dans la langue de la page : en français lui-même, en
 *    anglais sa traduction (lib/i18n/en/*.ts). Sans traduction, le français s'affiche : rien ne casse, et
 *    `npm run test:i18n` le signale.
 *  - `tr(objet)` fait la même chose sur un objet de contenu entier (HERO, OFFRE…) : chaque texte est traduit,
 *    chaque lien interne (« /produits/pre-workout ») prend l'adresse de la langue, le reste n'est pas touché.
 *  - Un texte qui contient une valeur calculée (« Sortie · janvier 2027 ») passe par une règle (`RULES`) :
 *    une expression régulière et sa forme anglaise.
 *
 * Côté serveur : `t`, `tr`, `lp` de lib/i18n/server (la langue est celle que la page a annoncée avec `setLang`).
 * Côté navigateur : `useI18n()` de lib/i18n/client (la langue se lit dans l'adresse : `/en…`).
 * Ce fichier-ci ne dépend ni de l'un ni de l'autre.
 */
import { DICT, RULES } from "./en";

export type Lang = "fr" | "en";
export const LANGS: Lang[] = ["fr", "en"];
export const LANG_LABEL: Record<Lang, string> = { fr: "FR", en: "EN" };

/** Les pages qui existent dans les deux langues : adresse française → adresse anglaise. */
const ROUTES: [string, string][] = [
  ["/", "/en"],
  ["/produits/pre-workout", "/en/products/pre-workout"],
  ["/faq", "/en/faq"],
  ["/panier", "/en/cart"],
  ["/checkout/merci", "/en/checkout/thanks"],
  ["/checkout", "/en/checkout"],
  ["/jeu", "/en/rules"],
];

const split = (href: string): [string, string] => {
  const i = href.search(/[?#]/);
  return i < 0 ? [href, ""] : [href.slice(0, i), href.slice(i)];
};

/** L'adresse d'un lien interne dans une langue. Une page qui n'existe qu'en français garde son adresse. */
export function localizePath(lang: Lang, href: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [path, rest] = split(href);
  const clean = path.length > 1 ? path.replace(/\/$/, "") : path;
  const hit = ROUTES.find(([fr, en]) => (lang === "en" ? fr : en) === clean);
  if (hit) return (lang === "en" ? hit[1] : hit[0]) + rest;
  return href;
}

/** La langue d'une adresse : tout ce qui est sous /en est en anglais. */
export const langOfPath = (pathname: string): Lang => (pathname === "/en" || pathname.startsWith("/en/") ? "en" : "fr");

/** La même page dans l'autre langue ; l'accueil de cette langue si la page n'y existe pas. */
export function alternatePath(pathname: string, to: Lang): string {
  const from = langOfPath(pathname);
  if (from === to) return pathname;
  const [path, rest] = split(pathname);
  const clean = path.length > 1 ? path.replace(/\/$/, "") : path;
  const hit = ROUTES.find(([fr, en]) => (from === "fr" ? fr : en) === clean);
  if (hit) return (to === "en" ? hit[1] : hit[0]) + rest;
  return to === "en" ? "/en" : "/";
}

/** Les nombres à l'anglaise : « 8 000 mg » → « 8,000 mg », « 3,2 g » → « 3.2 g », « 22 % » → « 22% ». */
export function enNumbers(s: string): string {
  return s
    .replace(/(\d)[   ](\d{3})(?!\d)/g, "$1,$2")
    .replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2")
    .replace(/(\d)[   ]%/g, "$1%");
}

const missing = new Set<string>();
/** Les textes restés sans traduction depuis le démarrage (pour `npm run test:i18n` et le débogage). */
export const untranslated = () => [...missing];

/** Un texte dans la langue demandée. */
export function translate(lang: Lang, text: string): string {
  if (lang === "fr" || !text) return text;
  const hit = DICT[text];
  if (hit !== undefined) return hit;
  for (const [pattern, to] of RULES) {
    if (pattern.test(text)) return typeof to === "string" ? text.replace(pattern, to) : text.replace(pattern, to as (...m: string[]) => string);
  }
  // Rien que des chiffres, des unités, de la ponctuation : il n'y a que le format à changer.
  if (!/[a-zà-ÿ]{3}/i.test(text.replace(/\b(mg|kg|ml|cm|min)\b/gi, ""))) return enNumbers(text);
  if (!missing.has(text)) {
    missing.add(text);
    if (process.env.I18N_DEBUG === "1") console.warn("[i18n] sans traduction :", JSON.stringify(text));
  }
  return text;
}

/** Les clés d'un objet de contenu qui ne sont pas des textes : on n'y touche pas. */
const SKIP = new Set(["id", "key", "image", "orbit", "sku", "slug", "logo", "file", "src", "icon"]);

/** Un objet de contenu dans la langue demandée : textes traduits, liens internes à l'adresse de la langue. */
export function deep<T>(lang: Lang, value: T): T {
  if (lang === "fr") return value;
  if (typeof value === "string") return (value.startsWith("/") ? localizePath(lang, value) : translate(lang, value)) as T;
  if (Array.isArray(value)) return value.map((v) => deep(lang, v)) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SKIP.has(k) ? v : deep(lang, v)])) as T;
  }
  return value;
}

/** Le prix dans la langue : « 83,30 € » en français, « €83.30 » en anglais. */
export function formatMoney(lang: Lang, cents: number): string {
  return new Intl.NumberFormat(lang === "en" ? "en-IE" : "fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(cents / 100);
}
