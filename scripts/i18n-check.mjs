/**
 * Contrôle de la version anglaise : y reste-t-il du français ?
 *   npm run test:i18n -- http://localhost:3010
 *
 * Charge chaque page anglaise, garde le texte que lit un visiteur (balises, scripts et styles retirés, attributs
 * alt / aria-label / title / placeholder compris) et y cherche des mots qui n'existent qu'en français.
 * Ce n'est pas une preuve de traduction parfaite : c'est un filet. Un mot signalé à tort s'ajoute à `ALLOW`.
 * Vérifie aussi ce que les moteurs lisent : balises hreflang, adresse canonique, langue du bloc.
 */
const base = (process.argv[2] ?? "http://localhost:3010").replace(/\/$/, "");
/** Les pages de fond en anglais (2026-12-04) : guides, sommaire et fiches d'ingrédients, formule. Adresses : lib/i18n/core.ts. */
const GUIDES = ["/en/guide/pre-workout", "/en/guide/pre-workout-side-effects", "/en/guide/dmaa", "/en/guide/how-to-choose-a-pre-workout"];
const INGREDIENTS = ["citrulline", "beta-alanine", "caffeine", "l-theanine", "tyrosine", "guarana", "lions-mane", "capsaicin", "mucuna-pruriens", "dmae", "huperzine-a"].map((s) => `/en/ingredients/${s}`);
const PAGES = ["/en", "/en/products/pre-workout", "/en/faq", "/en/checkout", "/en/rules", ...GUIDES, "/en/ingredients", ...INGREDIENTS, "/en/formula"];
/** Des mots qu'on ne lit qu'en français (avec leurs bornes), et tout mot portant un accent français. */
const FRENCH = /\b(le|la|les|des|une|du|aux|est|sont|avec|pour|dans|sur|pas|plus|votre|vos|nous|vous|ton|ta|tes|ou|et|que|qui|ce|cette|ces|il|elle|on|au|par|sans|chaque|tout|toute|tous|commande|livraison|panier|pot|pots|offert|offerte|gratuit|ajouter|voir|fermer|prends|sortie)\b|[a-z]*[àâçéèêëîïôùûœ][a-z]*/gi;
/** Ce qui a le droit de rester : la marque, les noms propres, les mots communs aux deux langues, les liens marqués (FR). */
const ALLOW = new Set(["pre", "sur", "on", "plus", "pot", "est", "du", "la", "le", "des", "tout", "il", "par", "pour", "et", "ou", "au", "ce", "que", "qui", "ton", "ta", "pas", "les", "une", "sans", "elle", "nous", "vous", "votre"].filter(() => false));
const KEEP = [/FOOLS/g, /N°\s?001/g, /Hericium erinaceus/gi, /Mucuna pruriens/gi, /Huperzia serrata/gi, /L-DOPA/g, /DMAE/g, /Colissimo/g, /Mondial Relay/g, /Français/g, /café/gi, /Paullinia cupana/gi, /Camellia sinensis/gi, /Citrullus lanatus/gi];

let failures = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`); if (!ok) failures++; };

function visibleText(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<template[\s\S]*?<\/template>/gi, " ");
  const attrs = [...body.matchAll(/\s(?:alt|aria-label|title|placeholder)="([^"]*)"/gi)].map((m) => m[1]);
  // Les liens vers une page restée en français sont suivis de « (FR) » : leur libellé ne compte pas.
  const noFrLinks = body.replace(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?\(FR\)[\s\S]*?<\/a>/gi, " ");
  const text = noFrLinks.replace(/<[^>]+>/g, " ");
  return [text, ...attrs].join(" ").replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ");
}

for (const path of PAGES) {
  const res = await fetch(base + path, { redirect: "manual" });
  const html = await res.text();
  check(`${path} : répond 200`, res.status === 200, String(res.status));
  if (res.status !== 200) continue;
  let text = visibleText(html);
  for (const k of KEEP) text = text.replace(k, " ");
  const counts = new Map();
  for (const m of text.matchAll(FRENCH)) {
    const w = m[0].toLowerCase();
    if (ALLOW.has(w)) continue;
    // Le contexte : quelques mots autour, pour retrouver la phrase dans le code.
    const at = m.index, around = text.slice(Math.max(0, at - 40), at + 50).trim();
    if (!counts.has(w)) counts.set(w, { n: 0, around });
    counts.get(w).n++;
  }
  // Les mots à double sens (« on », « pot », « sur »…) ne comptent que s'ils sont nombreux ou accompagnés.
  const strong = [...counts].filter(([w]) => /[àâçéèêëîïôùûœ]/.test(w) || !["on", "pot", "pots", "sur", "plus", "est", "pour", "par", "tout", "sans", "commande", "sortie", "il", "ce", "que", "qui", "la", "le", "les", "des", "du", "et", "ou", "au", "ton", "ta", "pas", "une", "dans", "avec"].includes(w));
  const weak = [...counts].filter(([w]) => !strong.some(([s]) => s === w) && ["le", "la", "les", "des", "une", "du", "et", "dans", "avec", "pour", "est", "que", "qui", "ton", "ta"].includes(w));
  const found = [...strong, ...weak];
  check(`${path} : plus de français visible`, found.length === 0, found.slice(0, 12).map(([w, v]) => `« ${w} » ×${v.n} (…${v.around}…)`).join(" | "));
  if (!/\/checkout|\/rules/.test(path)) {
    check(`${path} : hreflang fr et en, canonique anglaise`, /hrefLang="fr"|hreflang="fr"/i.test(html) && /hrefLang="en"|hreflang="en"/i.test(html) && new RegExp(`<link rel="canonical" href="${base}${path}"`).test(html));
  }
  check(`${path} : bloc lang="en"`, /<div lang="en"/.test(html));
  // Un guide ou une fiche : l'article se déclare en anglais aux moteurs, et aucun lien interne ne ramène au français sans le dire.
  if (GUIDES.includes(path) || INGREDIENTS.includes(path)) {
    const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
    const article = ld.find((d) => d["@type"] === "Article");
    check(`${path} : Article en anglais (inLanguage, adresse anglaise), questions`, article?.inLanguage === "en" && article.mainEntityOfPage === `${base}${path}` && ld.some((d) => d["@type"] === "FAQPage"));
    // Un seul lien français a le droit d'y être : celui du sélecteur de langue, vers la version française de cette page.
    const own = html.match(/<link rel="alternate" hrefLang="fr" href="([^"]+)"/i)?.[1]?.replace(base, "");
    const french = [...html.matchAll(/<a\b[^>]*href="(\/(?:guide|ingredients|methode)[^"]*)"/g)].map((m) => m[1]).filter((href) => href !== own);
    check(`${path} : les liens vers les guides et les ingrédients restent en anglais`, french.length === 0, [...new Set(french)].slice(0, 5).join(", "));
  }
}

// Une adresse anglaise inconnue, ou un slug français sous /en, rend une vraie 404.
for (const path of ["/en/guide/nexiste-pas", "/en/ingredients/nexiste-pas", "/en/ingredients/cafeine", "/en/guide/choisir-pre-workout"]) {
  check(`${path} : vraie 404`, (await fetch(base + path, { redirect: "manual" })).status === 404);
}
// Les pages de fond françaises annoncent leur version anglaise, à la bonne adresse.
for (const [fr, en] of [["/guide/pre-workout", "/en/guide/pre-workout"], ["/guide/pre-workout-danger", "/en/guide/pre-workout-side-effects"], ["/ingredients/cafeine", "/en/ingredients/caffeine"], ["/ingredients", "/en/ingredients"], ["/methode", "/en/formula"]]) {
  const html = await (await fetch(base + fr)).text();
  check(`${fr} : annonce ${en} (hreflang), reste canonique en français`, new RegExp(`<link rel="alternate" hrefLang="en" href="${base}${en}"`, "i").test(html) && html.includes(`<link rel="canonical" href="${base}${fr}"`));
}

// Le sélecteur de langue, et les pages françaises qui annoncent leur version anglaise
const home = await (await fetch(base + "/")).text();
check("accueil français : lien vers /en et hreflang", /href="\/en"/.test(home) && /hreflang="en"/i.test(home));
const sm = await (await fetch(base + "/sitemap.xml")).text();
check("sitemap : pages anglaises et alternates", sm.includes(`${base}/en/products/pre-workout`) && /xhtml:link[^>]+hreflang="en"/.test(sm));
const missing = [...GUIDES, "/en/ingredients", ...INGREDIENTS, "/en/formula"].filter((p) => !sm.includes(`<loc>${base}${p}</loc>`));
check("sitemap : les 4 guides, le sommaire, les 11 fiches et la formule en anglais", missing.length === 0, missing.join(", "));

console.log(failures ? `\n${failures} ÉCHEC(S)` : "\nTout passe.");
process.exit(failures ? 1 : 0);
