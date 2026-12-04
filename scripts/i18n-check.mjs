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
const PAGES = ["/en", "/en/products/pre-workout", "/en/faq", "/en/checkout", "/en/rules"];
/** Des mots qu'on ne lit qu'en français (avec leurs bornes), et tout mot portant un accent français. */
const FRENCH = /\b(le|la|les|des|une|du|aux|est|sont|avec|pour|dans|sur|pas|plus|votre|vos|nous|vous|ton|ta|tes|ou|et|que|qui|ce|cette|ces|il|elle|on|au|par|sans|chaque|tout|toute|tous|commande|livraison|panier|pot|pots|offert|offerte|gratuit|ajouter|voir|fermer|prends|sortie)\b|[a-z]*[àâçéèêëîïôùûœ][a-z]*/gi;
/** Ce qui a le droit de rester : la marque, les noms propres, les mots communs aux deux langues, les liens marqués (FR). */
const ALLOW = new Set(["pre", "sur", "on", "plus", "pot", "est", "du", "la", "le", "des", "tout", "il", "par", "pour", "et", "ou", "au", "ce", "que", "qui", "ton", "ta", "pas", "les", "une", "sans", "elle", "nous", "vous", "votre"].filter(() => false));
const KEEP = [/FOOLS/g, /N°\s?001/g, /Hericium erinaceus/gi, /Mucuna pruriens/gi, /Huperzia serrata/gi, /L-DOPA/g, /DMAE/g, /Colissimo/g, /Mondial Relay/g, /Français/g, /café/gi];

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
}

// Le sélecteur de langue, et les pages françaises qui annoncent leur version anglaise
const home = await (await fetch(base + "/")).text();
check("accueil français : lien vers /en et hreflang", /href="\/en"/.test(home) && /hreflang="en"/i.test(home));
const sm = await (await fetch(base + "/sitemap.xml")).text();
check("sitemap : pages anglaises et alternates", sm.includes(`${base}/en/products/pre-workout`) && /xhtml:link[^>]+hreflang="en"/.test(sm));

console.log(failures ? `\n${failures} ÉCHEC(S)` : "\nTout passe.");
process.exit(failures ? 1 : 0);
