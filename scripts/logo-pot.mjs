#!/usr/bin/env node
// Le logo « FOOLS » du site, tracé avec la police et les réglages du mot de l'étiquette du pot.
//
//   node scripts/logo-pot.mjs
//
// Demandé le 2026-12-22 : « le logo FOOLS dans le header et le footer […] il faut que ce soit la même [police] que
// celle du pot », puis « oui partout ». Jusque-là le logo était dessiné en rectangles. Écrit :
//   src/components/site/wordmark.json   { w, h, d } : le mot en un seul tracé, que lit Wordmark.tsx (en-tête, pied de page)
//   public/brand/logo.svg               le même tracé, à la couleur du texte (scripts/emails-images.mjs en tire le logo des e-mails)
//   public/brand/logo-black.png         le mot en noir sur blanc, 1280 × 400 : le logo donné aux moteurs (src/lib/seo.ts)
//
// Le mot du pot (scripts/3d/etiquette-vectoriel.mjs, « FOOLS_SIZE », « FOOLS_TRACKING », « FOOLS_SX ») : Barlow
// Condensed Black italique, 24,3 mm de hauteur de capitale, resserré pour tenir en 69 mm avec 0,9 mm de blanc entre
// les lettres. Les mêmes chiffres sont repris ici : si l'étiquette change, changer les deux.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import opentype from "opentype.js";
import sharp from "sharp";

const buffer = readFileSync(resolve("scripts/3d/polices/barlow-condensed-latin-900-italic.woff"));
const font = opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

const MOT = "FOOLS";
const CORPS = 24.3 / 0.7;   // mm : le corps qui donne 24,3 mm de capitale
const BLANC = 0.9;          // mm entre deux lettres
const LARGEUR = 69;         // mm, le mot entier
/** La hauteur du dessin, en unités du SVG (celle de l'ancien logo : les tailles du site restent lisibles). */
const HAUT = 120;

const glyphs = font.stringToGlyphs(MOT);
const avance = (i) => (glyphs[i].advanceWidth / font.unitsPerEm) * CORPS;
const crenage = (i) => (i < glyphs.length - 1 ? (font.getKerningValue(glyphs[i], glyphs[i + 1]) / font.unitsPerEm) * CORPS : 0);
const naturel = glyphs.reduce((w, _g, i) => w + avance(i) + crenage(i), 0);
// Les lettres sont resserrées en largeur pour que le mot, blancs compris, tienne dans LARGEUR
const etire = (LARGEUR - (glyphs.length - 1) * BLANC) / naturel;

// Chaque lettre à sa place, ses points déjà resserrés : un seul tracé, sans transformation à l'affichage
const points = [];
let x = 0;
glyphs.forEach((g, i) => {
  for (const c of g.getPath(0, 0, CORPS).commands) {
    const p = { type: c.type };
    for (const k of ["x", "x1", "x2"]) if (k in c) p[k] = c[k] * etire + x;
    for (const k of ["y", "y1", "y2"]) if (k in c) p[k] = c[k];
    points.push(p);
  }
  x += (avance(i) + crenage(i)) * etire + (i < glyphs.length - 1 ? BLANC : 0);
});

// La boîte réelle du mot (l'italique déborde de ses chasses) : le dessin commence et finit sur l'encre
const xs = points.flatMap((p) => ["x", "x1", "x2"].filter((k) => k in p).map((k) => p[k]));
const ys = points.flatMap((p) => ["y", "y1", "y2"].filter((k) => k in p).map((k) => p[k]));
const x0 = Math.min(...xs), y0 = Math.min(...ys), k = HAUT / (Math.max(...ys) - y0);
const n = (v) => +v.toFixed(1);
const X = (v) => n((v - x0) * k), Y = (v) => n((v - y0) * k);
const d = points.map((p) =>
  p.type === "M" ? `M${X(p.x)} ${Y(p.y)}`
  : p.type === "L" ? `L${X(p.x)} ${Y(p.y)}`
  : p.type === "C" ? `C${X(p.x1)} ${Y(p.y1)} ${X(p.x2)} ${Y(p.y2)} ${X(p.x)} ${Y(p.y)}`
  : p.type === "Q" ? `Q${X(p.x1)} ${Y(p.y1)} ${X(p.x)} ${Y(p.y)}`
  : "Z").join("");
const w = n((Math.max(...xs) - x0) * k);

writeFileSync(resolve("src/components/site/wordmark.json"), JSON.stringify({ w, h: HAUT, d }) + "\n");
console.log(`écrit src/components/site/wordmark.json — ${w} × ${HAUT} (lettres resserrées à ${(etire * 100).toFixed(1)} %)`);

const svg = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${HAUT}" role="img" aria-label="FOOLS"><title>FOOLS</title><path fill="${fill}" d="${d}"/></svg>`;
writeFileSync(resolve("public/brand/logo.svg"), svg("currentColor") + "\n");
console.log("écrit public/brand/logo.svg");

// Le logo des moteurs : noir sur blanc plein (pas de transparence : il doit se lire sur n'importe quel fond), le mot centré
const LARGE = 1280, HAUTEUR = 400, MOT_H = 280;
const mot = await sharp(Buffer.from(svg("#070707")), { density: 600 }).resize({ height: MOT_H }).png().toBuffer();
const pose = await sharp({ create: { width: LARGE, height: HAUTEUR, channels: 3, background: "#ffffff" } }).composite([{ input: mot, gravity: "centre" }]).png().toBuffer();
await sharp(pose).removeAlpha().png({ compressionLevel: 9 }).toFile(resolve("public/brand/logo-black.png"));
console.log(`écrit public/brand/logo-black.png — ${LARGE} × ${HAUTEUR}`);
