#!/usr/bin/env node
// Le manchon plastique scellé du pot (idée d'emballage, 2026-11-26) : un film
// rétractable imprimé comme le faux site rose de l'intro, qui cache le vrai pot.
// On le déchire, et la blague tombe : dessous, le bouffon.
//
//   node scripts/3d/manchon-textures.mjs [dossier de sortie]
//
// Écrit quatre films déroulés (PNG avec transparence), que
// scripts/3d/render_manchon.py pose sur le pot :
//   manchon-rose.png     le film entier, opaque
//   manchon-dechire.png  le même, déchiré par le milieu (le trou est transparent)
//   manchon-coeur.png    opaque, avec une fenêtre en cœur sur le masque du bouffon
//   manchon-givre.png    film rose translucide : seules les impressions blanches sont opaques
//   manchon-fente.png    pour l'animation : la ligne de déchirure (blanc = le film se fend)
//
// Le dessin est en millimètres. Largeur = le tour du pot (271,4 mm ; le centre
// de la face est au milieu, la soudure au dos). Hauteur = le film de bas en
// haut, 151,5 mm : dessus du couvercle (7) · bord (5,5) · flanc du couvercle
// (17,5) · gorge (2,8) · corps (112,4) · arrondi du fond (6,3). Ces mesures
// sont celles de render_manchon.py : les changer aux deux endroits.
//
// Textes : ceux du faux site (INTRO, src/lib/content/site.ts). Aucun poids,
// aucun dosage : le film n'affirme rien. Les mentions obligatoires, que le
// film recouvre, ont leur emplacement au dos (à reprendre de l'étiquette).
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { H, PX, W, html, sheet, slit } from "./manchon-dessin.mjs";

const OUT = resolve(process.argv[2] ?? "docs/3d/manchon/textures");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: PX, height: Math.round(PX * H / W) } });
for (const kind of ["rose", "dechire", "coeur", "givre"]) {
  await page.setContent(html(sheet(kind)));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(OUT, `manchon-${kind}.png`), omitBackground: true });
  console.log("écrit", `manchon-${kind}.png`);
}
await page.setContent(html(slit()));
await page.screenshot({ path: resolve(OUT, "manchon-fente.png") });
console.log("écrit", "manchon-fente.png");
await browser.close();
