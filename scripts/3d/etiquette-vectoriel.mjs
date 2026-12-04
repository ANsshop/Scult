#!/usr/bin/env node
// L'étiquette du pot FOOLS (le pot noir, « bouffon ») redessinée en tracés, pour le fournisseur.
//
//   node scripts/3d/etiquette-vectoriel.mjs [dossier de sortie]
//
// Écrit, dans docs/3d/bouffon/fournisseur/ :
//   FOOLS-etiquette-pot.svg / .pdf   l'étiquette à plat, échelle 1 (tour du pot × hauteur du corps), fond perdu 3 mm
//   FOOLS-couvercle.svg / .pdf       le dessus du couvercle : le sourire
//   FOOLS-pot-fiche-technique.pdf    l'étiquette cotée, les finitions, ce qui a été corrigé et ce qui reste à valider
//
// Pourquoi « redessinée » : jusqu'ici l'étiquette n'existait qu'en images (une photo de maquette, déroulée pour le
// modèle 3D : docs/3d/bouffon/textures/wrap.jpg). Ce script la recompose à la même place, élément par élément :
//   - les lettres sont des tracés, lus dans la police (Barlow Condensed, licence libre OFL) ;
//   - le bouffon reste une photo — on ne vectorise pas une photo — détourée et posée en image à 400 points par pouce ;
//   - les chiffres viennent de src/lib/content/cri-formule.json, la source du site. La maquette portait
//     « BÊTA-ALANINE 4 G », « CAFÉINE 150 MG » et « 400 G », qui ne sont plus la formule : ils sont corrigés ici.
//
// Ce n'est pas un bon à tirer : couleurs en RVB, cotes du modèle 3D, lettrage « FOOLS » approché avec une police
// (la maquette n'en donnait qu'une image), mentions obligatoires incomplètes. Voir la fiche technique.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import opentype from "opentype.js";
import { chromium } from "playwright-core";

const OUT = resolve(process.argv[2] ?? "docs/3d/bouffon/fournisseur");
mkdirSync(OUT, { recursive: true });
const F = JSON.parse(readFileSync("src/lib/content/cri-formule.json", "utf8"));
const GOUT = Object.values(F.gouts)[0];

// — Le format : le tour du corps du pot × sa hauteur (scripts/3d/build_pot_bouffon.py : rayon 43,2 mm, corps 117,8 mm) —
const W = 271.43, H = 117.8, BLEED = 3, CX = W / 2;
const NOIR = "#0a0a0a", ROSE = "#ff2e93", BLANC = "#f2f0ea", GRIS = "#b9b6af", FILET = "#3a3a3a";

const load = (file) => { const b = readFileSync(resolve("scripts/3d/polices", file)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const B500 = load("barlow-condensed-latin-500-normal.woff"), B600 = load("barlow-condensed-latin-600-normal.woff"), B700 = load("barlow-condensed-latin-700-normal.woff"),
  B800 = load("barlow-condensed-latin-800-normal.woff"), B900I = load("barlow-condensed-latin-900-italic.woff");

/** La largeur d'un texte, en mm (crénage et interlettrage compris). */
function measure(f, str, size, tracking = 0) {
  const glyphs = f.stringToGlyphs(str);
  let w = 0;
  glyphs.forEach((g, i) => { w += (g.advanceWidth / f.unitsPerEm) * size; if (i < glyphs.length - 1) w += (f.getKerningValue(g, glyphs[i + 1]) / f.unitsPerEm) * size + tracking; });
  return w;
}

/** Un texte en tracés. `anchor` : start, middle, end ; `sx` : étire les lettres en largeur. */
function T(f, str, x, y, size, { anchor = "start", fill = BLANC, tracking = 0, sx = 1 } = {}) {
  const w = measure(f, str, size, tracking) * sx;
  let cur = anchor === "middle" ? -w / 2 : anchor === "end" ? -w : 0;
  const glyphs = f.stringToGlyphs(str);
  const parts = [];
  glyphs.forEach((g, i) => {
    const d = g.getPath(0, 0, size).toPathData(3);
    if (d) parts.push(`<path d="${d}" transform="translate(${(x + cur).toFixed(3)} ${y.toFixed(3)})${sx !== 1 ? ` scale(${sx.toFixed(4)} 1)` : ""}"/>`);
    cur += ((g.advanceWidth / f.unitsPerEm) * size + (i < glyphs.length - 1 ? (f.getKerningValue(g, glyphs[i + 1]) / f.unitsPerEm) * size + tracking : 0)) * sx;
  });
  return `<g fill="${fill}">${parts.join("")}</g>`;
}

/** Coupe un texte en lignes qui tiennent dans `width`. */
function wrap(f, str, size, width) {
  const lines = [];
  let line = "";
  for (const word of str.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(f, next, size) > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Un paragraphe en tracés ; rend le dessin et la hauteur du bas. */
function P(f, str, x, y, size, width, { fill = BLANC, leading = 1.2 } = {}) {
  const lines = wrap(f, str, size, width);
  return { svg: lines.map((l, i) => T(f, l, x, y + size * 0.78 + i * size * leading, size, { fill })).join(""), bottom: y + lines.length * size * leading };
}

/** « 3 200 mg » → « 3,2 G » ; « 390 mg » → « 390 MG » : les étiquettes de la face. */
function shortDose(q) {
  const mg = Number(q.replace(/[^\d,.]/g, "").replace(",", "."));
  return mg >= 1000 ? `${String(mg / 1000).replace(".", ",")} G` : `${mg} MG`;
}
const dose = (name) => shortDose(F.actifs.find((a) => a.nom === name).quantite);

// ——— L'étiquette ———
const layers = { dorure: [], photo: [], blanc: [], noirSurRose: [], texteRose: [] };

// Le cœur N°001 et le nom
const HEART = "M0 -3.2 C-2.6 -8.6 -10 -6.4 -10 -0.6 C-10 4.2 -4.6 7.4 0 11.4 C4.6 7.4 10 4.2 10 -0.6 C10 -6.4 2.6 -8.6 0 -3.2Z";
layers.dorure.push(`<path d="${HEART}" transform="translate(92.4 8.4) scale(0.86)" fill="${ROSE}"/>`);
layers.noirSurRose.push(T(B800, "N°001", 92.4, 10.2, 4.3, { anchor: "middle", fill: NOIR }));
// « FOOLS » : hauteur de capitale de la maquette (24,3 mm), élargi pour tenir ses 69 mm.
const FOOLS_SIZE = 24.3 / 0.7;
// Le mot tient dans les 69 mm de la maquette, avec un blanc de 0,9 mm entre les lettres : les deux « O » sont larges,
// les lettres sont donc resserrées d'autant (au lieu d'être élargies comme l'était « SCULT »).
const FOOLS_TRACKING = 0.9;
const FOOLS_SX = (69 - 4 * FOOLS_TRACKING) / measure(B900I, "FOOLS", FOOLS_SIZE);
layers.dorure.push(T(B900I, "FOOLS", 139, 27.7, FOOLS_SIZE, { anchor: "middle", fill: ROSE, sx: FOOLS_SX, tracking: FOOLS_TRACKING / FOOLS_SX }));

// Les traits roses, posés comme sur la maquette
for (const [x1, y1, x2, y2] of [
  [85.5, 23.9, 98.1, 23.5], [173.6, 19.1, 187.5, 19.6], [96.0, 37.5, 106.9, 36.9], [161.9, 36.1, 173.2, 36.4], [85.5, 60.3, 99.6, 59.8], [172.8, 58.9, 185.4, 59.4],
  [66.0, 31.0, 76.5, 30.6], [196.0, 30.4, 206.5, 30.8], [62.0, 70.6, 73.0, 70.2], [199.0, 72.0, 210.0, 72.4],
]) layers.dorure.push(`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${ROSE}" stroke-width="0.75" fill="none"/>`);

// Le bouffon : la photo détourée (voir docs/3d/bouffon/fournisseur/sources/), par-dessus le bas des lettres
const photo = readFileSync(resolve(OUT, "sources/bouffon-detoure.png")).toString("base64");
layers.photo.push(`<image href="data:image/png;base64,${photo}" x="102.6" y="19.6" width="70.24" height="87.8" preserveAspectRatio="none"/>`);

// Les trois étiquettes de dosage, leur trait et leur point
function callout(text, x, y, w, h, from, to, plein = false) {
  const trait = `<path d="M${from[0]} ${from[1]}L${to[0]} ${to[1]}" stroke="${BLANC}" stroke-width="0.25" fill="none"/><circle cx="${to[0]}" cy="${to[1]}" r="0.55" fill="${NOIR}" stroke="${BLANC}" stroke-width="0.25"/>`;
  // `plein` : le total de caféine, mis en évidence — cartouche rose (dorure), texte noir en gras
  if (plein) {
    layers.blanc.push(trait);
    layers.dorure.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.1" fill="${ROSE}"/>`);
    layers.noirSurRose.push(T(B800, text, x + w / 2, y + h / 2 + 1.75, 4.9, { anchor: "middle", fill: NOIR, tracking: 0.08 }));
    return;
  }
  layers.blanc.push(`${trait}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="0.9" fill="${NOIR}" stroke="${BLANC}" stroke-width="0.3"/>${T(B600, text, x + w / 2, y + h / 2 + 1.28, 3.6, { anchor: "middle", tracking: 0.14 })}`);
}
callout(`CITRULLINE ${dose("L-citrulline")}`, 82.6, 43.5, 28.5, 5.3, [105.6, 48.8], [113.8, 57.3]);
callout(`BÊTA-ALANINE ${dose("Bêta-alanine")}`, 156.0, 42.4, 34.4, 5.7, [156.0, 47.0], [143.8, 56.4]);
callout(`CAFÉINE ${shortDose(F.cafeineTotale)}`, 154.5, 68.9, 32.5, 7.4, [154.5, 74.6], [143.8, 79.2], true);

// Le bandeau du bas : tout le tour, le type de produit et le poids net en noir
layers.dorure.push(`<rect x="${-BLEED}" y="101.4" width="${W + 2 * BLEED}" height="10.9" fill="${ROSE}"/>`);
layers.noirSurRose.push(T(B800, "PRE-WORKOUT", 88.8, 110.0, 9.3, { fill: NOIR, tracking: 0.1 }));
layers.noirSurRose.push(T(B800, F.poids.toUpperCase(), 182.4, 110.0, 9.3, { anchor: "end", fill: NOIR, tracking: 0.1 }));

// Le dos, à cheval sur le raccord : la composition à droite du plat, les ingrédients et précautions à gauche
const COL = 53.8, X1 = 215.5, X2 = 2.1, TOP = 7.7;
const put = (layer, block) => { layers[layer].push(block.svg ?? block); return block.bottom; };
const title = (text, x, y) => {
  layers.texteRose.push(T(B700, text.toUpperCase(), x, y + 2.05, 2.6, { fill: ROSE, tracking: 0.04 }) + `<rect x="${x}" y="${y + 3.0}" width="${COL}" height="0.2" fill="${ROSE}"/>`);
  return y + 4.6;
};
let y = TOP;
layers.blanc.push(T(B700, "COMPLÉMENT ALIMENTAIRE", X1, y + 3.1, 4.0));
y = put("blanc", P(B500, F.denomination, X1, y + 4.5, 2.35, COL, { fill: GRIS }));
y = title(`Par dose journalière (1 dose = ${F.dose})`, X1, y + 2.6);
for (const a of F.actifs) {
  layers.blanc.push(T(B500, a.nom, X1, y + 2.15, 2.75) + T(B700, a.quantite, X1 + COL, y + 2.15, 2.75, { anchor: "end" }) + `<rect x="${X1}" y="${y + 3.15}" width="${COL}" height="0.13" fill="${FILET}"/>`);
  y += 3.95;
}
layers.texteRose.push(T(B700, F.complexe.nom, X1, y + 2.4, 2.75, { fill: ROSE }) + T(B700, F.complexe.quantite, X1 + COL, y + 2.4, 2.75, { anchor: "end", fill: ROSE }));
y = put("blanc", P(B500, F.complexe.ingredients.map((i) => (i.quantite ? `${i.nom} ${i.quantite}` : i.nom)).join(", ") + ".", X1, y + 3.6, 2.25, COL, { fill: GRIS }));
y = put("blanc", P(B700, `Poids net : ${F.poids} · ${F.doses} doses · Saveur ${GOUT.nom.toLowerCase()}`, X1, y + 2.4, 2.5, COL));
const bottom1 = y;

y = title("Ingrédients", X2, TOP);
y = put("blanc", P(B500, F.ingredients.replace("{AROME}", GOUT.arome).replace("{COLORANT}", GOUT.colorant), X2, y, 2.25, COL));
y = title("Conseils d'utilisation", X2, y + 2.4);
y = put("blanc", P(B500, `${F.usage} ${F.usageFort} ${F.usageFin}`, X2, y, 2.25, COL));
y = put("texteRose", P(B700, F.avertissementCafeine, X2, y + 2.0, 2.5, COL, { fill: ROSE }));
y = title("Précautions d'emploi", X2, y + 2.4);
y = put("blanc", P(B500, F.precautions, X2, y, 2.1, COL, { fill: GRIS }));
if (Math.max(bottom1, y) > 100.4) throw new Error(`le dos déborde sur le bandeau rose : bas à ${Math.max(bottom1, y).toFixed(1)} mm, bandeau à 101,4 mm`);

const WB = W + 2 * BLEED, HB = H + 2 * BLEED;
const group = (id, title, content) => `<g id="${id}"><title>${title}</title>${content.join("")}</g>`;
const label = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-BLEED} ${-BLEED} ${WB} ${HB}" width="${WB.toFixed(2)}mm" height="${HB.toFixed(2)}mm">
  <g id="fond"><title>Fond noir, fond perdu compris</title><rect x="${-BLEED}" y="${-BLEED}" width="${WB}" height="${HB}" fill="${NOIR}"/></g>
  ${group("rose-metallise-1", "Rose métallisé : cœur, nom, traits", layers.dorure.filter((s) => !s.startsWith("<rect")))}
  ${group("photo", "Le bouffon : photo détourée, noir et blanc", layers.photo)}
  ${group("blanc", "Blanc : dosages de la face, textes du dos", layers.blanc)}
  ${group("rose-metallise-2", "Rose métallisé : bandeau du bas", layers.dorure.filter((s) => s.startsWith("<rect")))}
  ${group("noir-sur-rose", "Noir sur le rose : N°001, PRE-WORKOUT, poids net", layers.noirSurRose)}
  ${group("rose-texte", "Rose : titres et mention caféine du dos", layers.texteRose)}
</svg>`;
if (/<text[\s>]/.test(label)) throw new Error("il reste du texte non converti en tracés");
const stamp = (what, size) => `<?xml version="1.0" encoding="UTF-8"?>\n<!-- FOOLS · ${what} · ${size} + fond perdu ${BLEED} mm · textes en tracés · couleurs RVB · dessin, pas bon à tirer -->\n`;
writeFileSync(resolve(OUT, "FOOLS-etiquette-pot.svg"), stamp("étiquette du pot pré-workout", `${W.toFixed(2)} × ${H.toFixed(1)} mm`) + label);
console.log(`écrit FOOLS-etiquette-pot.svg — dos : bas du texte à ${Math.max(bottom1, y).toFixed(1)} mm (bandeau à 101,4)`);

// ——— Le dessus du couvercle : le sourire ———
const D = 88, smile = readFileSync("public/brand/sourire.svg", "utf8");
const smileD = smile.match(/<path[^>]* d="([^"]+)"/)[1];
const [, , , sw, sh] = smile.match(/viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/).map(Number);
const SW = 60, k = SW / sw;
const lid = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-BLEED} ${-BLEED} ${D + 2 * BLEED} ${D + 2 * BLEED}" width="${D + 2 * BLEED}mm" height="${D + 2 * BLEED}mm">
  <g id="fond"><title>Fond noir, fond perdu compris</title><circle cx="${D / 2}" cy="${D / 2}" r="${D / 2 + BLEED}" fill="${NOIR}"/></g>
  <g id="rose-metallise"><title>Rose métallisé : le sourire</title><path fill="${ROSE}" fill-rule="evenodd" d="${smileD}" transform="translate(${(D - SW) / 2} ${(D - sh * k) / 2}) scale(${k.toFixed(5)})"/></g>
</svg>`;
writeFileSync(resolve(OUT, "FOOLS-couvercle.svg"), stamp("dessus du couvercle", `diamètre ${D} mm`) + lid);
console.log("écrit FOOLS-couvercle.svg");
// La bouche seule, sans le disque : le logo à poser où l'on veut (60 mm de large ici, mais c'est un tracé : il s'agrandit sans perte).
const SH = sh * k;
const mouth = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH.toFixed(3)}" width="${SW}mm" height="${SH.toFixed(2)}mm"><g id="rose-metallise"><title>Rose métallisé : le sourire</title><path fill="${ROSE}" fill-rule="evenodd" d="${smileD}" transform="scale(${k.toFixed(5)})"/></g></svg>`;
writeFileSync(resolve(OUT, "FOOLS-sourire.svg"), `<?xml version="1.0" encoding="UTF-8"?>\n<!-- FOOLS · le sourire du couvercle, seul · tracé · couleur RVB -->\n` + mouth);
console.log("écrit FOOLS-sourire.svg");

// ——— Les PDF ———
const browser = await chromium.launch({ channel: "chrome", headless: true });
const toPdf = async (svg, w, h, name) => {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>@page { size: ${w}mm ${h}mm; margin: 0 } html, body { margin: 0 } svg { display: block; width: ${w}mm; height: ${h}mm }</style>${svg}`);
  await page.pdf({ path: resolve(OUT, name), width: `${w}mm`, height: `${h}mm`, printBackground: true, preferCSSPageSize: true });
  await page.close();
  console.log("écrit", name);
};
await toPdf(label, WB, HB, "FOOLS-etiquette-pot.pdf");
await toPdf(lid, D + 2 * BLEED, D + 2 * BLEED, "FOOLS-couvercle.pdf");
await toPdf(mouth, SW, SH, "FOOLS-sourire.pdf");

// ——— La fiche technique ———
const ZONES = [["Dos, côté gauche : ingrédients, conseils, précautions", 0, 58], ["Face", 76, 196], ["Dos, côté droit : composition par dose", 213.5, W]];
const overlay = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-BLEED} ${-BLEED} ${WB} ${HB}" style="position:absolute;inset:0;width:100%;height:100%" font-family="Helvetica, Arial, sans-serif">
  <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#00b4ff" stroke-width="0.25"/>
  ${ZONES.map(([name, x0, x1]) => `<path d="M${x0} ${H + 1.2}H${x1}" stroke="#00b4ff" stroke-width="0.3"/><path d="M${x0} ${H + 0.4}V${H + 2}M${x1} ${H + 0.4}V${H + 2}" stroke="#00b4ff" stroke-width="0.3"/>
    <rect x="${(x0 + x1) / 2 - name.length * 0.56 - 1.5}" y="${H - 4.6}" width="${name.length * 1.12 + 3}" height="3.8" rx="1.9" fill="#00b4ff"/><text x="${(x0 + x1) / 2}" y="${H - 1.85}" font-size="2.3" fill="#001a26" text-anchor="middle">${name}</text>`).join("")}
  <line x1="${CX}" x2="${CX}" y1="${-BLEED}" y2="${H + BLEED}" stroke="#00b4ff" stroke-width="0.18" stroke-dasharray="0.6 0.9"/>
</svg>`;
const fiche = await browser.newPage();
const today = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
await fiche.setContent(`<!doctype html><meta charset="utf-8"><style>
  @page { size: A4 landscape; margin: 0 }
  html, body { margin: 0; font-family: Helvetica, Arial, sans-serif; color: #111; }
  .page { width: 297mm; height: 210mm; box-sizing: border-box; padding: 9mm 9.8mm; page-break-after: always; position: relative; }
  h1 { font-size: 15pt; margin: 0; } h2 { font-size: 11pt; margin: 5mm 0 2mm; }
  .sous { font-size: 8.5pt; color: #555; margin: 1.2mm 0 3mm; }
  .plat { position: relative; width: ${WB}mm; height: ${HB}mm; } .plat > svg:first-child { display: block; width: 100%; height: 100%; }
  .bas { display: flex; gap: 10mm; margin-top: 4mm; align-items: flex-start; } .bas svg { width: 40mm; height: 40mm; display: block; }
  .cotes { font-size: 8.5pt; color: #333; line-height: 1.5; }
  li, p { font-size: 9.5pt; line-height: 1.42; } ul { margin: 0; padding-left: 5mm; } li { margin-bottom: 1.1mm; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12mm; }
  .pastille { display: inline-block; width: 4mm; height: 4mm; border-radius: 1mm; border: 0.2mm solid #999; vertical-align: -0.8mm; margin-right: 1.5mm; }
  table { border-collapse: collapse; font-size: 9.5pt; } td { padding: 1mm 5mm 1mm 0; vertical-align: top; }
</style>
<div class="page">
  <h1>FOOLS · étiquette du pot pré-workout · à plat, échelle 1</h1>
  <p class="sous">Trait bleu : format fini (le tour du pot × la hauteur du corps). Au-delà : fond perdu de ${BLEED} mm. Pointillé : centre de la face. Les étiquettes bleues nomment les zones, elles ne s'impriment pas.</p>
  <div class="plat">${label}${overlay}</div>
  <div class="bas">
    <div>${lid}</div>
    <div class="cotes"><strong>Étiquette :</strong> ${W.toFixed(1).replace(".", ",")} × ${H.toFixed(1).replace(".", ",")} mm fini, ${WB.toFixed(1).replace(".", ",")} × ${HB.toFixed(1).replace(".", ",")} mm avec fond perdu. Les bords gauche et droit se rejoignent au dos du pot.<br>
    <strong>Dessus du couvercle :</strong> disque de ${D} mm, sourire de ${SW} mm de large, centré (ci-contre, réduit).<br>
    <strong>Pot</strong> (cotes du modèle 3D, à vérifier sur le pot réel) : corps ⌀ 86,4 mm × 117,8 mm, couvercle ⌀ 88 mm, hauteur totale 140 mm.</div>
  </div>
</div>
<div class="page">
  <h1>FOOLS · étiquette du pot · ce qu'il faut savoir avant de chiffrer</h1>
  <p class="sous">Document de travail du ${today}. Ce n'est pas un bon à tirer.</p>
  <div class="cols">
    <div>
      <h2>Les fichiers</h2>
      <ul>
        <li><strong>FOOLS-etiquette-pot.pdf</strong> et <strong>.svg</strong> : l'étiquette à l'échelle 1. Tous les textes sont en tracés : aucune police à fournir.</li>
        <li><strong>FOOLS-couvercle.pdf</strong> et <strong>.svg</strong> : le dessus du couvercle, avec le sourire. <strong>FOOLS-sourire</strong> : le sourire seul, sans fond.</li>
        <li>Une seule image : le bouffon, photo détourée en noir et blanc, à 400 points par pouce à la taille imprimée. Tout le reste est vectoriel.</li>
        <li>Les éléments sont rangés par groupes nommés (fond, rose métallisé, photo, blanc, noir sur rose, rose texte) pour séparer les passes.</li>
      </ul>
      <h2>Les finitions voulues</h2>
      <table>
        <tr><td><span class="pastille" style="background:${NOIR}"></span>Fond</td><td>Noir profond, mat</td></tr>
        <tr><td><span class="pastille" style="background:${ROSE}"></span>Rose métallisé</td><td>Nom, cœur, traits, bandeau, sourire du couvercle : effet miroir (dorure à chaud ou encre métallique). Écran : ${ROSE.toUpperCase()}</td></tr>
        <tr><td><span class="pastille" style="background:${BLANC}"></span>Blanc</td><td>Dosages de la face, textes du dos</td></tr>
        <tr><td><span class="pastille" style="background:${GRIS}"></span>Gris clair</td><td>Textes secondaires du dos</td></tr>
        <tr><td><span class="pastille" style="background:#888"></span>Photo</td><td>Noir et blanc, sur le fond noir</td></tr>
      </table>
      <h2>Corrigé par rapport à la maquette</h2>
      <ul>
        <li>La maquette (les images du site) portait « BÊTA-ALANINE 4 G », « CAFÉINE 150 MG » et « 400 G ». Ce fichier porte la formule actuelle : <strong>${dose("Bêta-alanine").toLowerCase()} de bêta-alanine, ${F.cafeineTotale} de caféine, pot de ${F.poids}</strong>.</li>
        <li>Le lettrage « FOOLS » est recomposé avec une police proche (Barlow Condensed) : la maquette n'en donnait qu'une image.</li>
      </ul>
    </div>
    <div>
      <h2>À valider avec le fournisseur</h2>
      <ul>
        <li><strong>Le support.</strong> Étiquette adhésive, manchon ou impression directe sur le pot : le format et le raccord en dépendent.</li>
        <li><strong>Les cotes.</strong> Elles viennent du modèle 3D, relevé sur une photo. À reprendre sur le pot réel et sur son gabarit.</li>
        <li><strong>Le rose métallisé.</strong> Procédé, référence du film ou de l'encre, et finesse possible pour les traits (0,75 mm).</li>
        <li><strong>Les teintes.</strong> Aucun Pantone ni CMJN n'est choisi : à définir sur nuancier, avec une épreuve.</li>
        <li><strong>Le noir.</strong> Noir soutenu, pour qu'il reste profond autour de la photo.</li>
      </ul>
      <h2>Ce qui manque encore à l'étiquette</h2>
      <ul>
        <li><strong>Mentions obligatoires :</strong> nom et adresse du responsable, numéro de lot, date de durabilité, conditions de conservation, code-barres, marquage de tri.</li>
        <li><strong>Taille des textes du dos :</strong> ils font ${"2,1"} à 2,75 mm de corps. La hauteur minimale légale des mentions (1,2 mm de hauteur d'x) est à vérifier une fois la police et le support arrêtés.</li>
        <li><strong>La mention caféine</strong> doit aussi figurer dans le même champ visuel que le nom du produit : elle n'est qu'au dos pour l'instant.</li>
        <li><strong>La formule n'est pas figée :</strong> les doses du complexe ne sont pas connues, et la liste d'ingrédients est une estimation à remplacer par celle du fabricant.</li>
      </ul>
    </div>
  </div>
</div>`);
await fiche.pdf({ path: resolve(OUT, "FOOLS-pot-fiche-technique.pdf"), format: "A4", landscape: true, printBackground: true, preferCSSPageSize: true });
console.log("écrit FOOLS-pot-fiche-technique.pdf");

// Aperçus de contrôle
const view = await browser.newPage({ viewport: { width: 1800, height: 820 } });
await view.setContent(`<style>html,body{margin:0;background:#444}svg{display:block;width:1800px;height:${Math.round(1800 * HB / WB)}px}</style>${label}`);
await view.screenshot({ path: resolve(OUT, "apercu-etiquette.png"), clip: { x: 0, y: 0, width: 1800, height: Math.round(1800 * HB / WB) } });
await view.setContent(`<style>html,body{margin:0;background:#444}svg{display:block;width:600px;height:600px}</style>${lid}`);
await view.screenshot({ path: resolve(OUT, "apercu-couvercle.png"), clip: { x: 0, y: 0, width: 600, height: 600 } });
if (process.env.CONTROLE) {
  await fiche.setViewportSize({ width: 1123, height: 794 });
  const pages = fiche.locator(".page");
  for (let i = 0; i < (await pages.count()); i++) await pages.nth(i).screenshot({ path: resolve(process.env.CONTROLE, `fiche-pot-${i + 1}.png`) });
}
await browser.close();
