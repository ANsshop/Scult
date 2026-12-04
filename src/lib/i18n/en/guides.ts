import "server-only";
import { GUIDE, GUIDES, INGREDIENTS } from "@/lib/content/guides";
import { FORMULA_PAGE, INGREDIENTS_INDEX } from "@/lib/content/guides-pages";
import { DICT } from "./index";
import { GUIDE_EN, GUIDES_EN_CONTENT } from "./articles";
import { CAFFEINE, FORMULE, SERVING, dose } from "./doses";
import { INGREDIENTS_EN } from "./ingredients";

/**
 * Dictionnaire anglais — les pages de fond : le guide du pré-workout, les trois autres guides, les onze fiches
 * d'ingrédients, leur sommaire et la page de la formule (demandé le 2026-12-04 : « améliore l'anglais »).
 *
 * Comme les autres dictionnaires, la clé est le texte français exact. Deux différences, voulues :
 *  1. Il ne sert qu'au serveur (lib/i18n/server.ts le consulte avant le dictionnaire commun). Ces pages sont rendues
 *     par le serveur ; leurs dizaines de Ko de texte n'ont rien à faire dans le navigateur.
 *  2. Les textes longs ne sont pas recopiés en clé : l'anglais est écrit dans la même forme que le français
 *     (ingredients.ts, articles.ts) et les deux sont appariés ici, texte par texte. Une clé ne peut donc pas
 *     différer du français d'une virgule ou d'une espace, et une dose n'est jamais recopiée : français et anglais
 *     la lisent dans cri-formule.json.
 * Si le français gagne un paragraphe que l'anglais n'a pas, le bloc n'est pas apparié : le français s'affiche,
 * `problems()` le dit et `npm run test:i18n` le signale. Rien ne casse.
 * Le dictionnaire commun l'emporte : un texte déjà traduit ailleurs (« Caféine », une question de la FAQ) garde
 * sa traduction, pour qu'une phrase ne se lise pas de deux façons sur le site.
 * Mêmes règles que le français : aucune promesse d'effet (scripts/gate.sh lit ces fichiers).
 */
export const GUIDES_EN: Record<string, string> = {};
const issues: string[] = [];
/** Ce qui n'a pas pu être apparié (pour le débogage et les contrôles). */
export const problems = () => [...issues];

function add(fr: string, en: string, where: string) {
  if (!fr) return;
  if (DICT[fr] !== undefined) return; // déjà traduit dans le dictionnaire commun : il l'emporte
  if (GUIDES_EN[fr] !== undefined && GUIDES_EN[fr] !== en) { issues.push(`${where} : deux traductions pour « ${fr.slice(0, 60)} »`); return; }
  GUIDES_EN[fr] = en;
}

/** Apparie deux valeurs de même forme : textes, listes (même longueur exigée), objets (les clés de l'anglais). */
function pair(fr: unknown, en: unknown, where: string) {
  if (typeof en === "string") {
    if (typeof fr === "string") add(fr, en, where); else issues.push(`${where} : texte attendu`);
  } else if (Array.isArray(en)) {
    if (!Array.isArray(fr) || fr.length !== en.length) { issues.push(`${where} : ${Array.isArray(fr) ? fr.length : 0} élément(s) en français, ${en.length} en anglais`); return; }
    en.forEach((v, i) => pair(fr[i], v, `${where}[${i}]`));
  } else if (en && typeof en === "object") {
    if (!fr || typeof fr !== "object") { issues.push(`${where} : objet attendu`); return; }
    for (const [k, v] of Object.entries(en)) pair((fr as Record<string, unknown>)[k], v, `${where}.${k}`);
  }
}

/** Une liste française plus longue que l'anglaise (un paragraphe ajouté) ne se voit pas depuis l'anglais : on compte. */
function sameShape(fr: { sections: { paragraphs: string[] }[]; questions: unknown[]; summary?: unknown[]; facts?: unknown[] }, en: { sections: { paragraphs: string[] }[]; questions: unknown[]; summary?: unknown[]; facts?: unknown[] }, where: string) {
  const count = (x: typeof fr) => [x.sections.length, x.questions.length, x.summary?.length ?? 0, x.facts?.length ?? 0, ...x.sections.map((s) => s.paragraphs.length)].join(",");
  if (count(fr) !== count(en)) issues.push(`${where} : le français et l'anglais n'ont pas la même forme (${count(fr)} / ${count(en)})`);
}

for (const i of INGREDIENTS) {
  const en = INGREDIENTS_EN[i.slug];
  if (!en) { issues.push(`ingredients/${i.slug} : pas de version anglaise`); continue; }
  sameShape(i, en, `ingredients/${i.slug}`);
  pair(i, en, `ingredients/${i.slug}`);
}
sameShape(GUIDE, GUIDE_EN, "guide/pre-workout");
pair(GUIDE, GUIDE_EN, "guide/pre-workout");
for (const g of GUIDES) {
  const en = GUIDES_EN_CONTENT[g.slug];
  if (!en) { issues.push(`guide/${g.slug} : pas de version anglaise`); continue; }
  sameShape(g, en, `guide/${g.slug}`);
  pair(g, en, `guide/${g.slug}`);
}

/**
 * Les sources : l'intitulé anglais officiel, et l'adresse de la version anglaise quand elle existe. Clé : l'adresse
 * française (lib/content/guides.ts). EUR-Lex sert chaque texte dans une langue avec le suffixe /eng (vérifié le
 * 2026-12-04) ; l'EFSA et la FDA sont déjà en anglais ; le portail de signalement français n'existe qu'en français.
 * L'adresse anglaise de l'AMA n'a pas pu être vérifiée par un robot (le site répond par une page d'attente, en
 * français comme en anglais) : à ouvrir une fois à la main.
 */
const SOURCES_EN: Record<string, { label: string; url: string }> = {
  "https://eur-lex.europa.eu/eli/reg/2012/432/oj": { label: "Commission Regulation (EU) No 432/2012: the list of permitted health claims made on foods", url: "https://eur-lex.europa.eu/eli/reg/2012/432/oj/eng" },
  "https://eur-lex.europa.eu/eli/reg/2006/1924/oj": { label: "Regulation (EC) No 1924/2006 on nutrition and health claims made on foods", url: "https://eur-lex.europa.eu/eli/reg/2006/1924/oj/eng" },
  "https://ec.europa.eu/food/food-feed-portal/screen/health-claims/eu-register": { label: "EU Register of health claims (European Commission)", url: "https://ec.europa.eu/food/food-feed-portal/screen/health-claims/eu-register" },
  "https://www.efsa.europa.eu/en/efsajournal/pub/4102": { label: "EFSA, Scientific Opinion on the safety of caffeine, EFSA Journal 2015;13(5):4102", url: "https://www.efsa.europa.eu/en/efsajournal/pub/4102" },
  "https://eur-lex.europa.eu/eli/reg/2011/1169/oj": { label: "Regulation (EU) No 1169/2011 on the provision of food information to consumers (Annex III: caffeine statement)", url: "https://eur-lex.europa.eu/eli/reg/2011/1169/oj/eng" },
  "https://eur-lex.europa.eu/eli/dir/2002/46/oj": { label: "Directive 2002/46/EC on food supplements", url: "https://eur-lex.europa.eu/eli/dir/2002/46/oj/eng" },
  "https://www.wada-ama.org/fr/liste-des-interdictions": { label: "World Anti-Doping Agency: the Prohibited List", url: "https://www.wada-ama.org/en/prohibited-list" },
  "https://www.fda.gov/food/information-select-dietary-supplement-ingredients-and-other-substances/dmaa-products-marketed-dietary-supplements": { label: "FDA (United States): DMAA in Products Marketed as Dietary Supplements", url: "https://www.fda.gov/food/information-select-dietary-supplement-ingredients-and-other-substances/dmaa-products-marketed-dietary-supplements" },
  "https://signalement.social-sante.gouv.fr/": { label: "Adverse health event reporting portal (French Ministry of Health; site in French)", url: "https://signalement.social-sante.gouv.fr/" },
};
for (const s of [...INGREDIENTS, GUIDE, ...GUIDES].flatMap((p) => p.sources)) {
  const en = SOURCES_EN[s.url];
  if (!en) { issues.push(`source sans version anglaise : ${s.url}`); continue; }
  GUIDES_EN[s.label] = en.label;
  GUIDES_EN[s.url] = en.url;
}

/**
 * Le sommaire des ingrédients et la page de la formule (lib/content/guides-pages.ts) : appariés comme le reste.
 * `path` n'est pas un texte : il n'est pas apparié.
 */
const RESUME = `${dose("L-citrulline")} of citrulline, ${dose("Bêta-alanine")} of beta-alanine, ${dose("L-tyrosine")} of tyrosine, ${CAFFEINE} of caffeine`;
pair(INGREDIENTS_INDEX, {
  title: "Pre-workout ingredients, one by one",
  description: `Citrulline, beta-alanine, caffeine, guarana, tyrosine, L-theanine, lion's mane, capsaicin, mucuna, DMAE, huperzine A: what each ingredient is, and its amount in one ${SERVING} serving of FOOLS.`,
  intro: `One page per ingredient: what it is, how to read its amount on a label, what the rules allow anyone to say about it. No promise of any effect. The amounts shown are those in one ${SERVING} serving of FOOLS.`,
}, "sommaire des ingrédients");
pair(FORMULA_PAGE, {
  title: "The FOOLS formula, line by line",
  description: `${RESUME.charAt(0).toUpperCase()}${RESUME.slice(1)}: the FOOLS formula, line by line, with every amount.`,
  eyebrow: `The formula · per ${SERVING} serving`,
  intro: `${RESUME}. The FOOLS formula, line by line, with every amount. None of these ingredients carries a health claim authorised in the European Union: we give amounts, not promises.`,
  composition: `${FORMULE.actifs.length} active ingredients in the table, each with its amount per serving, and a Focus complex of ${FORMULE.complexe.ingredients.length} ingredients, each with its own.`,
}, "page de la formule");

/**
 * Les mots des gabarits, écrits en français dans les composants (Article.tsx, les pages app/guide, app/ingredients,
 * app/methode) : clé = le texte français exact, comme dans les autres dictionnaires.
 */
const UI: Record<string, string> = {
  // le gabarit d'article
  "Fil d'Ariane": "Breadcrumb",
  "Guide": "Guide",
  "Ingrédient": "Ingredient",
  "En bref": "At a glance",
  "L'essentiel": "The essentials",
  "Sources": "Sources",
  "Rédigé par l'équipe FOOLS. Mis à jour le": "Written by the FOOLS team. Updated on",
  "Cette page informe, elle ne remplace pas l'avis d'un professionnel de santé. Une erreur ? Écrivez-nous :": "This page is for information; it is no substitute for the advice of a healthcare professional. Spotted a mistake? Email us:",
  "FOOLS, les doses": "FOOLS: the amounts,",
  "écrites sur le pot.": "written on the tub.",
  "Voir le pré-workout": "See the pre-workout",
  // les liens entre pages
  "À lire aussi": "Read next",
  "Le guide du pré-workout": "The pre-workout guide",
  "Les ingrédients, un par un": "The ingredients, one by one",
  "Les autres ingrédients": "The other ingredients",
  "Les fiches": "The pages",
  "Les guides": "The guides",
  // la page de la formule
  "Ligne par ligne.": "Line by line.",
  "Source :": "Source:",
  [`La formule · par dose journalière (1 dose = ${FORMULE.dose})`]: `The formula · per daily serving (1 serving = ${SERVING})`,
  "Voir FOOLS · la fiche complète": "See FOOLS · the full product page",
  "Gros plan sur le dos du pot FOOLS : le tableau de composition par dose, les ingrédients et les conseils d'utilisation": "Close-up of the back of the FOOLS tub: the per-serving composition table, the ingredients and the directions for use",
  "Transparence": "Transparency",
  "Le tableau au dos. Le lot sur le pot.": "The table on the back. The batch on the tub.",
  "Composition": "Composition",
  "Traçabilité": "Traceability",
  "Numéro de lot imprimé sur chaque pot. Sur demande, la fiche d'analyse du lot.": "Batch number printed on every tub. On request, the batch's certificate of analysis.",
  "Façonnage chez un fabricant certifié, lots numérotés.": "Made under contract by a certified manufacturer, numbered batches.",
  "Mention": "Statement",
  "Les compléments alimentaires ne remplacent pas une alimentation variée et équilibrée ni un mode de vie sain.": "Food supplements are not a substitute for a varied, balanced diet and a healthy lifestyle.",
};
for (const [fr, en] of Object.entries(UI)) add(fr, en, "gabarits");

if (issues.length) console.warn(`[i18n] pages de fond, ${issues.length} bloc(s) non apparié(s) :\n  ${issues.join("\n  ")}`);
