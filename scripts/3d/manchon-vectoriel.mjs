#!/usr/bin/env node
// Les fichiers vectoriels du manchon rose, à envoyer au fournisseur d'emballage.
//
//   node scripts/3d/manchon-vectoriel.mjs [dossier de sortie]
//
// Écrit, dans docs/3d/manchon/fournisseur/ :
//   FOOLS-manchon-rose.svg             le film à plat, en millimètres, textes convertis en tracés
//   FOOLS-manchon-rose.pdf             le même en PDF, à l'échelle 1, sans aucune police
//   FOOLS-manchon-fiche-technique.pdf  le film coté (zones, repères, bande d'ouverture) et les points à valider
//
// Le dessin est celui de manchon-dessin.mjs, le même que sur les rendus 3D. Deux choses changent pour l'impression :
//   - les textes deviennent des tracés. Le navigateur compose le texte (position de chaque lettre), puis chaque
//     lettre est remplacée par son contour, lu dans la police (opentype.js). Le fichier ne dépend donc d'aucune
//     police installée chez l'imprimeur ;
//   - un fond perdu de 3 mm entoure le format : les fonds y débordent, rien d'autre.
//
// Ce que ces fichiers ne sont pas : un bon à tirer. Couleurs en RVB (pas de Pantone ni de CMJN choisis), cotes
// tirées du modèle 3D (lui-même relevé sur une photo, pas sur le vrai pot), aucune compensation de la
// rétraction du film. Le fournisseur donne son gabarit ; ces fichiers lui donnent le dessin.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { CX, H, HEART, PRUNE, ROSE_VIF, W, Y_BASE, Y_BODY, html, sheet } from "./manchon-dessin.mjs";

const OUT = resolve(process.argv[2] ?? "docs/3d/manchon/fournisseur");
mkdirSync(OUT, { recursive: true });
const BLEED = 3;
const WB = W + 2 * BLEED;
const HB = H + 2 * BLEED;
const b64 = (file) => readFileSync(resolve("scripts/3d/polices", file)).toString("base64");

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 2000, height: 1200 } });
await page.setContent(html(sheet("rose")));
await page.addScriptTag({ content: readFileSync(resolve("node_modules/opentype.js/dist/opentype.min.js"), "utf8") });
await page.evaluate(() => document.fonts.ready);

// 1. Chaque lettre devient un tracé, là où le navigateur l'a posée.
const { svg, letters, missing } = await page.evaluate(({ fonts, heart, bleed, W, H, roseVif, yBody }) => {
  const NS = "http://www.w3.org/2000/svg";
  const buf = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
  const F = Object.fromEntries(Object.entries(fonts).map(([k, v]) => [k, window.opentype.parse(buf(v))]));
  const root = document.querySelector("svg");
  const inv = root.getScreenCTM().inverse();
  let letters = 0;
  const missing = [];
  for (const t of [...root.querySelectorAll("text")]) {
    const cs = getComputedStyle(t);
    const size = parseFloat(cs.fontSize);
    const font = /Pacifico/i.test(cs.fontFamily) ? F.pacifico : parseInt(cs.fontWeight, 10) >= 700 ? F.q700 : F.q600;
    const chars = Array.from(t.textContent.replace(/\s+/g, " ").trim());
    if (t.getNumberOfChars() !== chars.length) throw new Error(`texte « ${chars.join("").slice(0, 30)} » : ${t.getNumberOfChars()} lettres posées pour ${chars.length} écrites`);
    const m = inv.multiply(t.getScreenCTM());
    const g = document.createElementNS(NS, "g");
    g.setAttribute("transform", `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => +v.toFixed(5)).join(" ")})`);
    g.setAttribute("fill", cs.fill);
    if (cs.stroke && cs.stroke !== "none") {
      g.setAttribute("stroke", cs.stroke);
      g.setAttribute("stroke-width", parseFloat(cs.strokeWidth));
      g.setAttribute("stroke-linejoin", cs.strokeLinejoin);
    }
    if (t.getAttribute("opacity")) g.setAttribute("opacity", t.getAttribute("opacity"));
    // Un texte resserré lettres comprises (`lengthAdjust="spacingAndGlyphs"`, le « FOOLS » rond) : le navigateur
    // écrase chaque lettre dans la largeur demandée. Même rapport ici : largeur voulue ÷ largeur naturelle du mot.
    const natural = chars.reduce((sum, ch) => sum + ((font.charToGlyph(ch)?.advanceWidth ?? 0) / font.unitsPerEm) * size, 0);
    const squeeze = t.getAttribute("lengthAdjust") === "spacingAndGlyphs" && natural > 0 ? parseFloat(t.getAttribute("textLength")) / natural : 1;
    chars.forEach((ch, i) => {
      if (ch === " ") return;
      const p = t.getStartPositionOfChar(i);
      const rot = t.getRotationOfChar(i);
      const ext = t.getExtentOfChar(i);
      const glyph = font.charToGlyph(ch);
      const path = document.createElementNS(NS, "path");
      if (!glyph || glyph.index === 0) {
        // Un signe que la police n'a pas (le petit cœur de « tire ici ♡ ») : le cœur du dessin, à sa place.
        missing.push(ch);
        const k = size * 0.045;
        path.setAttribute("d", heart);
        path.setAttribute("transform", `translate(${(p.x + ext.width / 2).toFixed(3)} ${(p.y - size * 0.32).toFixed(3)}) scale(${k.toFixed(4)})`);
        path.setAttribute("stroke", "none");
      } else {
        const sx = squeeze;
        path.setAttribute("d", glyph.getPath(0, 0, size).toPathData(3));
        path.setAttribute("transform", `translate(${p.x.toFixed(3)} ${p.y.toFixed(3)})${rot ? ` rotate(${rot.toFixed(3)})` : ""}${sx !== 1 ? ` scale(${sx.toFixed(4)} 1)` : ""}`);
      }
      g.appendChild(path);
      letters++;
    });
    t.replaceWith(g);
  }
  // Pas de trou dans ce film : le masque du dessin ne sert pas, et il ferait pixelliser le PDF.
  root.querySelectorAll("[font-family], [text-anchor]").forEach((el) => { el.removeAttribute("font-family"); el.removeAttribute("text-anchor"); });
  root.querySelectorAll("[mask]").forEach((el) => el.removeAttribute("mask"));
  root.querySelector("mask")?.remove();
  // Le fond perdu : les trois fonds (rose, couvercle, pied blanc) débordent du format.
  const under = document.createElementNS(NS, "g");
  under.innerHTML = `<rect x="${-bleed}" y="${-bleed}" width="${W + 2 * bleed}" height="${H + 2 * bleed}" fill="url(#fond)"/>
    <rect x="${-bleed}" y="${-bleed}" width="${W + 2 * bleed}" height="${yBody - 1.4 + bleed}" fill="${roseVif}"/>
    <rect x="${-bleed}" y="136.4" width="${W + 2 * bleed}" height="${H - 136.4 + bleed}" fill="#fff"/>`;
  root.querySelector("defs").after(under);
  root.setAttribute("viewBox", `${-bleed} ${-bleed} ${W + 2 * bleed} ${H + 2 * bleed}`);
  root.setAttribute("width", `${(W + 2 * bleed).toFixed(2)}mm`);
  root.setAttribute("height", `${(H + 2 * bleed).toFixed(2)}mm`);
  return { svg: new XMLSerializer().serializeToString(root), letters, missing };
}, { fonts: { pacifico: b64("pacifico-latin-400-normal.woff"), q700: b64("quicksand-latin-700-normal.woff"), q600: b64("quicksand-latin-600-normal.woff") }, heart: HEART, bleed: BLEED, W, H, roseVif: ROSE_VIF, yBody: Y_BODY });

if (/<text[\s>]/.test(svg)) throw new Error("il reste du texte non converti en tracés");
const header = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- FOOLS · manchon rétractable « tout rose » · format ${W.toFixed(2)} × ${H.toFixed(1)} mm + fond perdu ${BLEED} mm · textes en tracés · couleurs RVB · dessin, pas bon à tirer -->\n`;
writeFileSync(resolve(OUT, "FOOLS-manchon-rose.svg"), header + svg);
console.log(`écrit FOOLS-manchon-rose.svg — ${letters} lettres converties en tracés${missing.length ? `, ${missing.length} signe(s) hors police remplacé(s) par le cœur du dessin` : ""}`);

// 2. Le PDF à l'échelle 1 : une page au format du film, fond perdu compris.
const pdf = await browser.newPage();
await pdf.setContent(`<!doctype html><meta charset="utf-8"><style>@page { size: ${WB}mm ${HB}mm; margin: 0 } html, body { margin: 0 } svg { display: block; width: ${WB}mm; height: ${HB}mm }</style>${svg}`);
await pdf.pdf({ path: resolve(OUT, "FOOLS-manchon-rose.pdf"), width: `${WB}mm`, height: `${HB}mm`, printBackground: true, preferCSSPageSize: true });
console.log("écrit FOOLS-manchon-rose.pdf");

// 3. La fiche technique : le film coté, puis ce que le fournisseur doit savoir et ce qui reste à valider.
const ZONES = [
  ["Dessus du couvercle (le film y revient de 7 mm)", 0, 7],
  ["Bord arrondi du couvercle", 7, 12.5],
  ["Flanc du couvercle", 12.5, 30],
  ["Gorge entre couvercle et corps (film tendu par-dessus)", 30, Y_BODY],
  ["Corps du pot", Y_BODY, Y_BASE],
  ["Arrondi du fond", Y_BASE, H],
];
const strip = CX + 49;
const overlay = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-BLEED} ${-BLEED} ${WB} ${HB}" style="position:absolute;inset:0;width:100%;height:100%" font-family="Helvetica, Arial, sans-serif">
  <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#00a0e0" stroke-width="0.25"/>
  ${ZONES.map(([name, y0, y1]) => `<line x1="0" x2="${W}" y1="${y1}" y2="${y1}" stroke="#00a0e0" stroke-width="0.18" stroke-dasharray="1.2 0.8"/>
    <rect x="1.5" y="${(y0 + y1) / 2 - 1.9}" width="${name.length * 1.02 + 16}" height="3.8" rx="1.9" fill="#0b0b0b" opacity="0.82"/>
    <text x="3.2" y="${(y0 + y1) / 2 + 0.85}" font-size="2.3" fill="#fff">${name} · ${(y1 - y0).toFixed(1).replace(".", ",")} mm</text>`).join("")}
  ${[[CX, "Centre de la face"], [CX - W / 4, "Côté gauche (quart de tour)"], [CX + W / 4, "Côté droit (quart de tour)"]].map(([x, name]) => `<line x1="${x}" x2="${x}" y1="${-BLEED}" y2="${HB - BLEED}" stroke="#00a0e0" stroke-width="0.18" stroke-dasharray="0.6 0.9"/>
    <rect x="${x - name.length * 0.52 - 2}" y="${H - 9.4}" width="${name.length * 1.04 + 4}" height="3.8" rx="1.9" fill="#0b0b0b" opacity="0.82"/>
    <text x="${x}" y="${H - 6.65}" font-size="2.3" fill="#fff" text-anchor="middle">${name}</text>`).join("")}
  <rect x="${strip}" y="0" width="6.4" height="${H}" fill="none" stroke="#e00070" stroke-width="0.25"/>
  <rect x="${strip - 39}" y="${H - 15.4}" width="37" height="3.8" rx="1.9" fill="#e00070"/>
  <text x="${strip - 20.5}" y="${H - 12.65}" font-size="2.3" fill="#fff" text-anchor="middle">Bande d'ouverture, 6,4 mm →</text>
</svg>`;
const fiche = await browser.newPage();
await fiche.setContent(`<!doctype html><meta charset="utf-8"><style>
  @page { size: A4 landscape; margin: 0 }
  html, body { margin: 0; font-family: Helvetica, Arial, sans-serif; color: #111; }
  .page { width: 297mm; height: 210mm; box-sizing: border-box; padding: 9mm 9.8mm; page-break-after: always; position: relative; }
  h1 { font-size: 15pt; margin: 0; } h2 { font-size: 11pt; margin: 6mm 0 2mm; }
  .sous { font-size: 8.5pt; color: #555; margin: 1.2mm 0 3mm; }
  .plat { position: relative; width: ${WB}mm; height: ${HB}mm; } .plat > svg:first-child { display: block; width: 100%; height: 100%; }
  .cotes { font-size: 8.5pt; color: #333; margin-top: 2.5mm; display: flex; gap: 8mm; flex-wrap: wrap; }
  li, p { font-size: 9.5pt; line-height: 1.45; } ul { margin: 0; padding-left: 5mm; } li { margin-bottom: 1.2mm; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12mm; }
  .pastille { display: inline-block; width: 4mm; height: 4mm; border-radius: 1mm; border: 0.2mm solid #999; vertical-align: -0.8mm; margin-right: 1.5mm; }
  table { border-collapse: collapse; font-size: 9.5pt; } td { padding: 1mm 5mm 1mm 0; }
</style>
<div class="page">
  <h1>FOOLS · manchon rétractable « tout rose » · film à plat, échelle 1</h1>
  <p class="sous">Trait bleu : format fini. Au-delà : fond perdu de ${BLEED} mm. Cadre magenta : bande d'ouverture prédécoupée. Les étiquettes noires nomment les zones du pot, elles ne s'impriment pas.</p>
  <div class="plat">${svg}${overlay}</div>
  <div class="cotes"><span><strong>Format fini :</strong> ${W.toFixed(1).replace(".", ",")} × ${H.toFixed(1).replace(".", ",")} mm (tour du pot × hauteur du film)</span><span><strong>Avec fond perdu :</strong> ${WB.toFixed(1).replace(".", ",")} × ${HB.toFixed(1).replace(".", ",")} mm</span><span><strong>Raccord :</strong> les bords gauche et droit se rejoignent au dos du pot</span></div>
</div>
<div class="page">
  <h1>FOOLS · manchon rétractable · ce qu'il faut savoir avant de chiffrer</h1>
  <p class="sous">Document de travail du ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}. Ce n'est pas un bon à tirer.</p>
  <div class="cols">
    <div>
      <h2>Le produit</h2>
      <ul>
        <li>Manchon thermorétractable intégral sur un pot cylindrique à couvercle : il couvre le fond arrondi, le corps, la gorge, le flanc du couvercle et revient de 7 mm sur le dessus.</li>
        <li>Pot (cotes du modèle 3D, à vérifier sur le pot réel) : diamètre du corps 86,4 mm, couvercle 88,0 mm, hauteur totale 140 mm.</li>
        <li>Ouverture : une bande verticale prédécoupée de 6,4 mm, sur toute la hauteur, à 49 mm à droite du centre de la face.</li>
        <li>Le film est opaque : il doit cacher entièrement le pot noir qu'il recouvre.</li>
      </ul>
      <h2>Les fichiers</h2>
      <ul>
        <li><strong>FOOLS-manchon-rose.pdf</strong> et <strong>.svg</strong> : le dessin à l'échelle 1, fond perdu compris. Tous les textes sont convertis en tracés : aucune police à fournir.</li>
        <li>Polices d'origine, pour mémoire : Quicksand et Pacifico (licence libre OFL).</li>
        <li>Le dessin est entièrement vectoriel : aucune image.</li>
      </ul>
      <h2>Les couleurs (valeurs écran, RVB)</h2>
      <table>
        <tr><td><span class="pastille" style="background:#ff7fbc"></span>Fond, haut du dégradé</td><td>#FF7FBC</td></tr>
        <tr><td><span class="pastille" style="background:#ffa6d2"></span>Fond, bas du dégradé</td><td>#FFA6D2</td></tr>
        <tr><td><span class="pastille" style="background:${ROSE_VIF}"></span>Couvercle</td><td>${ROSE_VIF.toUpperCase()}</td></tr>
        <tr><td><span class="pastille" style="background:${PRUNE}"></span>Petits textes</td><td>${PRUNE.toUpperCase()}</td></tr>
        <tr><td><span class="pastille" style="background:#fff"></span>Lettres, cœurs, pied</td><td>Blanc</td></tr>
      </table>
    </div>
    <div>
      <h2>À valider avec le fournisseur</h2>
      <ul>
        <li><strong>Son gabarit.</strong> Largeur à plat, recouvrement de la soudure et zone sans impression : c'est lui qui les fixe. Le dessin se recale dessus.</li>
        <li><strong>La rétraction.</strong> Le film se resserre sur la gorge, le bord du couvercle et le fond : le dessin n'est pas déformé pour le compenser.</li>
        <li><strong>Les teintes.</strong> Aucune référence Pantone ni CMJN n'est choisie : à définir sur nuancier, avec une épreuve.</li>
        <li><strong>Le blanc.</strong> Sur un film transparent, le blanc s'imprime : blanc de soutien sous tout le dessin, et blanc couvrant pour les lettres.</li>
        <li><strong>L'opacité.</strong> Le pot dessous est noir ; un rose clair posé dessus sans sous-couche opaque sortira sombre.</li>
        <li><strong>La prédécoupe.</strong> Position, largeur et type de perforation de la bande d'ouverture.</li>
      </ul>
      <h2>Ce qui manque encore au dessin</h2>
      <ul>
        <li><strong>Les mentions obligatoires.</strong> Le film cache l'étiquette : dénomination, ingrédients, composition, précautions, mention caféine, poids net, lot, date et responsable doivent être repris dans le cadre blanc du dos, vide pour l'instant.</li>
        <li><strong>« Saveur fraise bonbon ».</strong> C'est le texte de la blague, pas le goût vendu : à faire valider avant impression.</li>
        <li><strong>Code-barres et marquage de tri</strong>, s'ils doivent rester lisibles sous film.</li>
      </ul>
    </div>
  </div>
</div>`);
await fiche.pdf({ path: resolve(OUT, "FOOLS-manchon-fiche-technique.pdf"), format: "A4", landscape: true, printBackground: true, preferCSSPageSize: true });
console.log("écrit FOOLS-manchon-fiche-technique.pdf");
if (process.env.CONTROLE) {
  // Contrôle à l'œil de la fiche (le PDF ne se relit pas partout) : chaque page, en image.
  await fiche.setViewportSize({ width: 1123, height: 794 });
  const pages = fiche.locator(".page");
  for (let i = 0; i < (await pages.count()); i++) await pages.nth(i).screenshot({ path: resolve(process.env.CONTROLE, `fiche-controle-${i + 1}.png`) });
}

// Un aperçu du fichier vectoriel, pour contrôler qu'il ressemble au dessin d'origine.
await page.setViewportSize({ width: 1663, height: 945 });
await page.setContent(`<style>html,body{margin:0}svg{display:block;width:1663px;height:945px}</style>${svg}`);
await page.screenshot({ path: resolve(OUT, "apercu-controle.png") });
await browser.close();
