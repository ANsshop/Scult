// Les créas « le pot mis en scène » (2026-12-18 : six créas faites avec Soul, noir et blanc + rose) : la mise en page
// d'une image finie (photo Soul passée par noir-rose.mjs, pot incrusté, grain d'unification) dans les polices du site,
// à la façon de creas.mjs : une page HTML rendue par Chrome, les mêmes classes (.affiche, .rose, .pill, .label, .body).
//
// Deux garde-fous, parce que ces créas partent en pub :
//  - les textes : seulement les phrases permises du BRIEF (celles du site, mot pour mot), seules ou enchaînées par
//    « · », et la mention légale sur chaque format ;
//  - la zone sûre : chaque bloc est rendu seul par Chrome et sa boîte mesurée aux pixels visibles (l'italique qui
//    déborde, l'accent du É et la pastille comprises). En 9:16, entre 14 % et 80 % de la hauteur et à 60 px des bords
//    (TikTok et Reels posent leur interface au-dessus et en dessous) ; en 4:5 et 1:1, à 50 px des bords.
// Au moindre écart, le format n'est pas écrit et le script échoue en disant quel bloc dépasse, et de combien.
//
//   node scripts/ads/creas-soul.mjs <spec.json> [--zones]
//     --zones : écrit aussi <sortie>-zones.jpg (la zone sûre et la boîte mesurée de chaque bloc), même en cas d'échec.
// Le format de la spec est décrit plus bas (SPEC) ; les chemins y sont relatifs au fichier de la spec.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const url = (p) => pathToFileURL(p).href;

// Les textes permis (BRIEF « Les textes permis » : ceux du site, mot pour mot ; rien d'autre). Un bloc peut en enchaîner
// plusieurs, séparés par « · » ; la mention légale se garde entière.
const MENTION = "Complément alimentaire · Réservé aux adultes · Contient de la caféine";
const PERMIS = [
  "T'as cru quoi ?",
  "520 mg de caféine par dose",
  "Zéro paillettes.",
  "Citrulline 8 g · Bêta-alanine 3,2 g",
  "Caféine 520 mg",
  "Complexe Focus 3 g",
  "N°001 — PRE-WORKOUT",
  "Prends ta dose",
  "Sortie en janvier 2027",
  "Tirage au sort",
  "1 an de salle offert.",
  "Chaque pot acheté = 1 participation.",
  "Les clés de la salle.",
  "Règlement sur foolslabs.com",
  "foolslabs.com",
  MENTION,
];

// Les chiffres de la liste viennent de la formule : si elle change, la liste est périmée et on s'arrête.
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const court = (q) => { const mg = Number(String(q).replace(/\s/g, "").replace("mg", "")); return mg >= 1000 ? `${String(mg / 1000).replace(".", ",")} g` : `${mg} mg`; };
const dose = (nom) => court(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "?");
const perimes = [
  `${FORMULE.cafeineTotale} de caféine par dose`,
  `Citrulline ${dose("L-citrulline")} · Bêta-alanine ${dose("Bêta-alanine")}`,
  `Caféine ${FORMULE.cafeineTotale}`,
  `${FORMULE.complexe.nom} ${court(FORMULE.complexe.quantite)}`,
].filter((t) => !PERMIS.includes(t));
if (perimes.length) {
  console.error(`✗ la formule a changé (src/lib/content/cri-formule.json) : « ${perimes.join(" », « ")} » n'est pas dans la liste des textes permis. Mettre la liste à jour avec le BRIEF.`);
  process.exit(1);
}

const normaliser = (s) => String(s).replace(/[  ]/g, " ").replace(/[’ʼ]/g, "'").replace(/\s+/g, " ").trim();
const PERMIS_N = new Set(PERMIS.map(normaliser));
/** Vrai si le texte est une suite de phrases permises séparées par « · » (chaque phrase entière, mot pour mot). */
function permis(texte) {
  const m = normaliser(texte).split(" · ");
  const ok = [true];
  for (let j = 1; j <= m.length; j++) ok[j] = m.slice(0, j).some((_, i) => ok[i] && PERMIS_N.has(m.slice(i, j).join(" · ")));
  return m[0] !== "" && ok[m.length];
}

/*
 * SPEC (JSON). Les mesures sont en pixels du format (nombre) ou en % de sa hauteur / largeur (chaîne « "62%" »).
 * {
 *   "image": "flash-fini.jpg",            l'image finie (photo + pot)
 *   "sortie": "rendus/flash",             préfixe : rendus/flash-9x16.jpg, rendus/flash-4x5.jpg…
 *   "theme": "sombre",                    "sombre" (fond #070707, texte blanc cassé ; défaut) ou "clair"
 *   "formats": {
 *     "9x16": {                           "9x16" 1080 × 1920, "4x5" 1080 × 1350, "1x1" 1080 × 1080
 *       "cadrage": { "echelle": 0.9375, "x": 0, "y": 0 },   échelle de l'image source (ou "couvre"), position de son
 *                                                           coin haut gauche ; x ou y absent : centré
 *       "voiles": [                       dégradés sombres sous les textes, dans l'ordre (le dernier par-dessus)
 *         { "de": 760, "a": 0, "opacite": 0.8 },           transparent en « de », opacité pleine en « a » et au-delà
 *         { "centre": [540, 1400], "rayon": [520, 260], "opacite": 0.6 },   une tache sombre ovale
 *         "linear-gradient(…)"                             ou n'importe quel fond CSS
 *       ],
 *       "blocs": [
 *         { "type": "titre", "lignes": ["T'as cru", "quoi ?"], "rose": "quoi ?", "taille": 160, "haut": 300 },
 *         { "type": "pastille", "texte": "520 mg de caféine par dose", "haut": 1330 },
 *         { "type": "etiquette", "texte": "Sortie en janvier 2027", "haut": 1410 },
 *         { "type": "texte", "texte": "Chaque pot acheté = 1 participation.", "bas": 500, "gauche": 70 },
 *         { "type": "mention", "haut": 1490 }
 *       ],
 *       "sortie": "rendus/flash-9x16.jpg"   (facultatif : remplace le préfixe pour ce format)
 *     }
 *   }
 * }
 * Blocs : "titre" (Barlow Condensed 800 italique capitales, une ou deux lignes, « rose » = la partie en rose ; par
 * défaut la deuxième ligne), "pastille" (rose, texte noir), "etiquette" (JetBrains Mono capitales), "texte" (Inter),
 * "mention" (la mention légale ; son texte est mis d'office). Position : "haut" ou "bas" ; "gauche" ou "droite" (sinon
 * centré) ; "largeur" pour un texte qui passe à la ligne (sans largeur, il tient sur une ligne). Facultatifs : "taille"
 * (px), "opacite", "css" (style ajouté au texte, ex. "letter-spacing:.2em").
 */
const FORMATS = { "9x16": [1080, 1920], "4x5": [1080, 1350], "1x1": [1080, 1080] };
const TAILLES = {
  titre: { "9x16": 150, "4x5": 124, "1x1": 112 }, pastille: { "9x16": 30, "4x5": 26, "1x1": 24 },
  etiquette: { "9x16": 22, "4x5": 20, "1x1": 19 }, texte: { "9x16": 32, "4x5": 30, "1x1": 28 },
  mention: { "9x16": 15, "4x5": 14, "1x1": 14 },
};
const CLES = {
  spec: ["image", "sortie", "theme", "formats"],
  format: ["cadrage", "voiles", "blocs", "sortie", "theme"],
  cadrage: ["echelle", "x", "y"],
  voile: ["de", "a", "opacite", "couleur", "centre", "rayon"],
  bloc: ["type", "texte", "lignes", "rose", "taille", "haut", "bas", "gauche", "droite", "largeur", "opacite", "css"],
};
const THEMES = { sombre: { fond: "#070707", voile: "#070707" }, clair: { fond: "#f4f4f4", voile: "#f4f4f4" } };

// --- Lecture et contrôle de la spec (avant d'ouvrir Chrome : une faute de texte ne coûte rien).
const args = process.argv.slice(2);
const inconnues = args.filter((a) => a.startsWith("-") && a !== "--zones");
const fichiers = args.filter((a) => !a.startsWith("-"));
if (inconnues.length || fichiers.length !== 1) {
  console.error("usage : node scripts/ads/creas-soul.mjs <spec.json> [--zones]");
  process.exit(1);
}
const ZONES = args.includes("--zones");
const specFichier = resolve(fichiers[0]);
const ici = dirname(specFichier);
const chemin = (p) => resolve(ici, p);
let spec;
try { spec = JSON.parse(readFileSync(specFichier, "utf8")); } catch (e) { console.error(`✗ spec illisible : ${e.message}`); process.exit(1); }

const erreurs = [];
const cles = (obj, liste, ou) => {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) { erreurs.push(`${ou} : un objet est attendu`); return false; }
  for (const k of Object.keys(obj)) if (!liste.includes(k)) erreurs.push(`${ou} : clé inconnue « ${k} » (permises : ${liste.join(", ")})`);
  return true;
};
/** Une mesure : un nombre de pixels, ou « 62% » de `total`. */
const mesure = (v, total, ou) => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^-?\d+(\.\d+)?%$/.test(v.trim())) return (parseFloat(v) / 100) * total;
  erreurs.push(`${ou} : « ${v} » n'est ni un nombre de pixels ni un pourcentage`);
  return 0;
};

cles(spec, CLES.spec, "spec");
if (typeof spec.image !== "string") erreurs.push("spec : « image » (le chemin de l'image finie) manque");
else if (!existsSync(chemin(spec.image))) erreurs.push(`spec : image introuvable (${chemin(spec.image)})`);
if (spec.theme != null && !THEMES[spec.theme]) erreurs.push(`spec : thème « ${spec.theme} » inconnu (sombre ou clair)`);
const ids = spec.formats && typeof spec.formats === "object" ? Object.keys(spec.formats) : [];
if (!ids.length) erreurs.push("spec : « formats » doit contenir au moins un format (9x16, 4x5, 1x1)");
for (const id of ids) {
  const f = spec.formats[id], ou = `formats.${id}`;
  if (!FORMATS[id]) { erreurs.push(`${ou} : format inconnu (9x16, 4x5 ou 1x1)`); continue; }
  if (!cles(f, CLES.format, ou)) continue;
  const [W, H] = FORMATS[id];
  if (f.theme != null && !THEMES[f.theme]) erreurs.push(`${ou} : thème « ${f.theme} » inconnu`);
  if (f.sortie == null && typeof spec.sortie !== "string") erreurs.push(`${ou} : pas de sortie (« sortie » dans la spec ou dans le format)`);
  if (f.cadrage != null && cles(f.cadrage, CLES.cadrage, `${ou}.cadrage`)) {
    const e = f.cadrage.echelle;
    if (e != null && e !== "couvre" && !(typeof e === "number" && e > 0)) erreurs.push(`${ou}.cadrage.echelle : un nombre positif ou "couvre"`);
    for (const k of ["x", "y"]) if (f.cadrage[k] != null) mesure(f.cadrage[k], k === "x" ? W : H, `${ou}.cadrage.${k}`);
  }
  (f.voiles ?? []).forEach((v, k) => {
    if (typeof v === "string") { if (/url\(|[<>"]/.test(v)) erreurs.push(`${ou}.voiles[${k}] : pas d'image, de guillemet ni de balise dans un voile`); return; }
    if (!cles(v, CLES.voile, `${ou}.voiles[${k}]`)) return;
    const paire = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n));
    if (v.centre != null) {
      if (!paire(v.centre) || (v.rayon != null && !paire(v.rayon))) erreurs.push(`${ou}.voiles[${k}] : « centre » et « rayon » sont des paires [x, y] en pixels`);
    } else if (v.de == null || v.a == null) erreurs.push(`${ou}.voiles[${k}] : « de » et « a » (ou « centre ») manquent`);
    else { mesure(v.de, H, `${ou}.voiles[${k}].de`); mesure(v.a, H, `${ou}.voiles[${k}].a`); }
    if (v.opacite != null && !(v.opacite >= 0 && v.opacite <= 1)) erreurs.push(`${ou}.voiles[${k}].opacite : entre 0 et 1`);
    if (v.couleur != null && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.couleur)) erreurs.push(`${ou}.voiles[${k}].couleur : #rgb ou #rrggbb`);
  });
  if (!Array.isArray(f.blocs) || !f.blocs.length) { erreurs.push(`${ou} : « blocs » doit être une liste non vide`); continue; }
  let mention = false;
  f.blocs.forEach((b, k) => {
    const oub = `${ou}.blocs[${k}]`;
    if (!cles(b, CLES.bloc, oub)) return;
    if (!TAILLES[b.type]) { erreurs.push(`${oub} : type « ${b.type} » inconnu (titre, pastille, etiquette, texte, mention)`); return; }
    if (b.type === "mention") b.texte ??= MENTION;
    if (b.type === "titre") {
      const lignes = b.lignes ?? (b.texte != null ? [b.texte] : null);
      if (!Array.isArray(lignes) || lignes.length < 1 || lignes.length > 2 || lignes.some((l) => typeof l !== "string" || !normaliser(l))) {
        erreurs.push(`${oub} : un titre a une ou deux lignes (« lignes »)`); return;
      }
      b.lignes = lignes.map(normaliser);
      b.texte = b.lignes.join(" ");
      b.rose = b.rose != null ? normaliser(b.rose) : b.lignes.length === 2 ? b.lignes[1] : null;
      if (!b.rose) erreurs.push(`${oub} : le titre n'a pas de partie en rose (« rose »)`);
      else if (!b.texte.includes(b.rose)) erreurs.push(`${oub} : « ${b.rose} » (la partie en rose) n'est pas dans le titre`);
    } else if (b.lignes != null || b.rose != null) erreurs.push(`${oub} : « lignes » et « rose » sont réservés au titre`);
    if (typeof b.texte !== "string" || !normaliser(b.texte)) { erreurs.push(`${oub} : « texte » manque`); return; }
    if (!permis(b.texte)) erreurs.push(`${oub} : texte refusé, « ${normaliser(b.texte)} » n'est pas une phrase permise du BRIEF (ni une suite de phrases permises séparées par « · »)`);
    if (normaliser(b.texte).includes(MENTION)) mention = true;
    if ((b.haut == null) === (b.bas == null)) erreurs.push(`${oub} : il faut « haut » ou « bas » (l'un des deux)`);
    if (b.gauche != null && b.droite != null) erreurs.push(`${oub} : « gauche » ou « droite », pas les deux`);
    for (const [k2, tot] of [["haut", H], ["bas", H], ["gauche", W], ["droite", W], ["largeur", W]]) if (b[k2] != null) b[k2] = mesure(b[k2], tot, `${oub}.${k2}`);
    if (b.taille != null && !(typeof b.taille === "number" && b.taille >= 8 && b.taille <= 400)) erreurs.push(`${oub}.taille : entre 8 et 400 px`);
    if (b.opacite != null && !(b.opacite > 0 && b.opacite <= 1)) erreurs.push(`${oub}.opacite : entre 0 et 1`);
    if (b.css != null && (typeof b.css !== "string" || /url\(|content\s*:|[<>"]/i.test(b.css))) erreurs.push(`${oub}.css : style simple seulement (ni image, ni « content », ni guillemet, ni balise)`);
  });
  if (!mention) erreurs.push(`${ou} : la mention légale manque (« ${MENTION} » : un bloc { "type": "mention" })`);
}
if (erreurs.length) {
  console.error(`✗ ${basename(specFichier)} : ${erreurs.length} erreur${erreurs.length > 1 ? "s" : ""}\n${erreurs.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}

// --- La page.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Typographie française : la ponctuation haute ne part jamais seule à la ligne.
const typo = (s) => esc(normaliser(s)).replace(/ ([?!:;»])/g, " $1").replace(/« /g, "« ");
const rgb = (hex) => { const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join("") : hex.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" "); };

/** Un voile : un dégradé adouci (12 paliers en courbe en S : pas de bord visible). */
function voileCss(v, H, couleur) {
  if (typeof v === "string") return v;
  const c = rgb(v.couleur ?? couleur), op = v.opacite ?? 0.85;
  const lisse = (t) => t * t * (3 - 2 * t);
  const paliers = Array.from({ length: 13 }, (_, k) => k / 12);
  if (v.centre) {
    const [cx, cy] = v.centre, [rx, ry] = v.rayon ?? [420, 260];
    return `radial-gradient(${rx}px ${ry}px at ${cx}px ${cy}px,${paliers.map((t) => `rgb(${c} / ${(op * (1 - lisse(t))).toFixed(3)}) ${(t * 100).toFixed(1)}%`).join(",")})`;
  }
  const de = mesure(v.de, H, "voile"), a = mesure(v.a, H, "voile");
  const arrets = paliers.map((t) => ({ y: de + (a - de) * t, al: op * lisse(t) }));
  if (de > a) arrets.reverse();
  return `linear-gradient(180deg,${arrets.map((s) => `rgb(${c} / ${s.al.toFixed(3)}) ${s.y.toFixed(1)}px`).join(",")})`;
}

function titreHtml(b) {
  const debut = b.texte.indexOf(b.rose), fin = debut + b.rose.length;
  let pos = 0;
  return b.lignes.map((l) => {
    const d = pos;
    pos += l.length + 1;
    const i = Math.max(debut, d) - d, j = Math.min(fin, d + l.length) - d;
    return i >= j ? typo(l) : `${typo(l.slice(0, i))}<span class="rose">${typo(l.slice(i, j))}</span>${typo(l.slice(j))}`;
  }).join("<br>");
}

function blocHtml(b, k, id) {
  const taille = b.taille ?? TAILLES[b.type][id];
  const pos = [b.haut != null ? `top:${b.haut}px` : `bottom:${b.bas}px`];
  if (b.gauche != null) pos.push(`left:${b.gauche}px`, "text-align:left", b.largeur != null ? `width:${b.largeur}px` : "");
  else if (b.droite != null) pos.push(`right:${b.droite}px`, "text-align:right", b.largeur != null ? `width:${b.largeur}px` : "");
  else if (b.largeur != null) pos.push(`left:calc(50% - ${b.largeur / 2}px)`, `width:${b.largeur}px`, "text-align:center");
  else pos.push("left:0", "right:0", "text-align:center");
  const style = `font-size:${taille}px;${b.largeur == null ? "white-space:nowrap;" : ""}${b.opacite != null ? `opacity:${b.opacite};` : b.type === "mention" ? "opacity:.6;" : ""}${b.css ?? ""}`;
  const html = {
    titre: () => `<h1 class="affiche" style="${style}">${titreHtml(b)}</h1>`,
    pastille: () => `<p class="pill" style="${style}">${typo(b.texte)}</p>`,
    etiquette: () => `<p class="label" style="${style}">${typo(b.texte)}</p>`,
    mention: () => `<p class="label" style="${style}">${typo(b.texte)}</p>`,
    texte: () => `<p class="body" style="${style}">${typo(b.texte)}</p>`,
  }[b.type]();
  return `<div class="bloc" data-bloc="${k}" style="${pos.filter(Boolean).join(";")}">${html}</div>`;
}

const police = (p) => url(resolve(ROOT, p));
const CSS = `
@font-face{font-family:Affiche;src:url(${police("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${police("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
@font-face{font-family:Texte;src:url(${police("src/fonts/inter-latin-wght-normal.woff2")});font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{overflow:hidden}
.cadre{position:relative;overflow:hidden}
.sombre{background:#070707;color:#f2f0ea}
.clair{background:#f4f4f4;color:#0b0b0b}
.cadre>img{position:absolute;max-width:none}
.voile{position:absolute;inset:0}
.bloc{position:absolute}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.9}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
.body{font-family:Texte;font-weight:500;line-height:1.3}
.mesure .cadre{background:transparent!important}
.mesure .cadre>img,.mesure .voile{visibility:hidden!important}
.zone{position:absolute;background:rgb(255 0 0/.28)}
.boite{position:absolute;outline:3px solid #22e06b;outline-offset:0}
.boite.ko{outline-color:#ff2020}
`;

async function cadrageImage(f, W, H) {
  const meta = await sharp(chemin(spec.image)).metadata();
  const [sw, sh] = (meta.orientation ?? 1) >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
  const c = f.cadrage ?? {};
  const s = c.echelle == null || c.echelle === "couvre" ? Math.max(W / sw, H / sh) : c.echelle;
  const iw = Math.round(sw * s), ih = Math.round(sh * s);
  const x = c.x != null ? mesure(c.x, W, "x") : Math.round((W - iw) / 2), y = c.y != null ? mesure(c.y, H, "y") : Math.round((H - ih) / 2);
  return { x, y, iw, ih };
}

function pageHtml(f, id, im) {
  const [W, H] = FORMATS[id];
  const theme = f.theme ?? spec.theme ?? "sombre";
  return `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div class="cadre ${theme}" style="width:${W}px;height:${H}px">
<img src="${url(chemin(spec.image))}" style="left:${im.x}px;top:${im.y}px;width:${im.iw}px;height:${im.ih}px">
${(f.voiles ?? []).map((v) => `<div class="voile" style="background:${voileCss(v, H, THEMES[theme].voile)}"></div>`).join("\n")}
${f.blocs.map((b, k) => blocHtml(b, k, id)).join("\n")}</div>`;
}

/** La boîte visible d'un bloc : on le rend seul sur fond transparent et on cherche ses pixels (alpha > 40). */
async function boiteEncre(page, k) {
  await page.evaluate((k) => {
    document.documentElement.classList.add("mesure");
    document.querySelectorAll(".bloc").forEach((b) => { b.style.visibility = b.dataset.bloc === String(k) ? "visible" : "hidden"; });
  }, k);
  const png = await page.screenshot({ type: "png", omitBackground: true });
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] <= 40) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

const pct = (v) => `${(v * 100).toFixed(1).replace(".", ",")} %`;
const court40 = (t) => (t.length > 34 ? `${t.slice(0, 33)}…` : t);

let browser;
try { browser = await chromium.launch({ channel: "chrome" }); } catch (e) { console.error(`✗ Chrome ne démarre pas : ${e.message.split("\n")[0]}`); process.exit(1); }
let echecs = 0, panne = false;
try {
  for (const id of ids) {
    const f = spec.formats[id];
    const [W, H] = FORMATS[id];
    const sortie = f.sortie != null ? chemin(f.sortie) : chemin(`${spec.sortie}-${id}.jpg`);
    const im = await cadrageImage(f, W, H);
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    // Une page chargée depuis un fichier : une page vide n'a pas le droit de lire les images et les polices du disque.
    const html = resolve(tmpdir(), `fools-crea-soul-${process.pid}-${id}.html`);
    writeFileSync(html, pageHtml(f, id, im));
    await page.goto(url(html), { waitUntil: "load" });
    rmSync(html);
    // Les polices chargées pour de bon avant de mesurer : une police de secours fausserait toutes les boîtes.
    const pret = await page.evaluate(async () => {
      const ko = [];
      await Promise.all([...document.fonts].map((p) => p.load().catch(() => ko.push(p.family))));
      await document.fonts.ready;
      const img = document.querySelector(".cadre>img");
      let image = true;
      try { await img.decode(); } catch { image = false; }
      return { ko, image: image && img.naturalWidth > 0 };
    });
    if (pret.ko.length || !pret.image) throw new Error(pret.image ? `police introuvable : ${pret.ko.join(", ")}` : `image illisible : ${chemin(spec.image)}`);

    const zone = id === "9x16" ? { x0: 60, x1: W - 60, y0: 0.14 * H, y1: 0.8 * H } : { x0: 50, x1: W - 50, y0: 50, y1: H - 50 };
    const lignes = [], boites = [];
    let ko = 0;
    for (let k = 0; k < f.blocs.length; k++) {
      const b = f.blocs[k], bo = await boiteEncre(page, k);
      const pb = [];
      if (!bo) pb.push("invisible (aucun pixel)");
      else {
        if (bo.x0 < zone.x0) pb.push(`à ${bo.x0} px du bord gauche (minimum ${zone.x0})`);
        if (bo.x1 > zone.x1) pb.push(`à ${W - bo.x1} px du bord droit (minimum ${W - zone.x1})`);
        if (bo.y0 < zone.y0) pb.push(id === "9x16" ? `commence à ${pct(bo.y0 / H)} de la hauteur (minimum 14 %)` : `à ${bo.y0} px du haut (minimum 50)`);
        if (bo.y1 > zone.y1) pb.push(id === "9x16" ? `finit à ${pct(bo.y1 / H)} de la hauteur (maximum 80 %)` : `à ${H - bo.y1} px du bas (minimum 50)`);
      }
      if (pb.length) ko++;
      boites.push({ ...(bo ?? { x0: 0, y0: 0, x1: 0, y1: 0 }), ko: pb.length > 0 });
      const ou = bo ? `x ${bo.x0}–${bo.x1} · y ${bo.y0}–${bo.y1} (${pct(bo.y0 / H)}–${pct(bo.y1 / H)})` : "";
      lignes.push(`    ${pb.length ? "✗" : "✓"} ${b.type.padEnd(9)} « ${court40(normaliser(b.texte))} »  ${ou}${pb.length ? `  → ${pb.join(" ; ")}` : ""}`);
    }
    // Deux blocs qui se chevauchent : pas interdit (un voile, un effet voulu), mais à voir.
    const avis = [];
    for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++) {
      const a = boites[i], c = boites[j];
      if (a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1) avis.push(`blocs ${i} et ${j} se chevauchent`);
    }
    if (im.x > 0 || im.y > 0 || im.x + im.iw < W || im.y + im.ih < H) avis.push(`l'image ne couvre pas tout le cadre (x ${im.x}, y ${im.y}, ${im.iw} × ${im.ih}) : le fond uni se voit`);
    await page.evaluate(() => {
      document.documentElement.classList.remove("mesure");
      document.querySelectorAll(".bloc").forEach((b) => { b.style.visibility = ""; });
    });

    mkdirSync(dirname(sortie), { recursive: true });
    // 4:4:4 : sans sous-échantillonnage, le rose des titres ne bave pas sur le noir.
    const jpeg = (png, fichier) => (/\.png$/i.test(fichier) ? sharp(png).png() : sharp(png).jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })).toFile(fichier);
    if (!ko) await jpeg(await page.screenshot({ type: "png" }), sortie);
    const zonesFichier = sortie.replace(/\.(jpe?g|png|webp)$/i, "") + "-zones.jpg";
    if (ZONES) {
      await page.evaluate(({ zone, boites, W, H }) => {
        const c = document.querySelector(".cadre");
        const r = (x, y, w, h, cls = "zone") => `<div class="${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`;
        c.insertAdjacentHTML("beforeend", r(0, 0, W, zone.y0) + r(0, zone.y1, W, H - zone.y1) + r(0, zone.y0, zone.x0, zone.y1 - zone.y0) + r(zone.x1, zone.y0, W - zone.x1, zone.y1 - zone.y0)
          + boites.map((b) => r(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, `boite${b.ko ? " ko" : ""}`)).join(""));
      }, { zone, boites, W, H });
      await jpeg(await page.screenshot({ type: "png" }), zonesFichier);
    }
    await ctx.close();
    console.log(`  ${ko ? "✗" : "✓"} ${basename(sortie)}  ${W} × ${H}${ko ? `  NON ÉCRITE : ${ko} bloc${ko > 1 ? "s" : ""} hors de la zone sûre` : ""}`);
    console.log(lignes.join("\n"));
    for (const a of avis) console.log(`    ! ${a}`);
    if (ZONES) console.log(`    zones : ${zonesFichier}`);
    if (ko) echecs++;
  }
} catch (e) {
  console.error(`✗ ${e.message}`);
  panne = true;
} finally {
  await browser.close();
}
if (panne) process.exit(1);
if (echecs) { console.error(`✗ ${echecs} format${echecs > 1 ? "s" : ""} en échec : déplacer ou réduire les blocs marqués ✗.`); process.exit(1); }
