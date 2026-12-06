// Les créas fixes pour Meta (fil, Stories, Reels) et TikTok (2026-12-05 : « j'ai besoin de créas pour Meta Ads »,
// puis « on va lancer le compte TikTok aujourd'hui pour lancer la FOMO »).
//
// Ce sont des assemblages, pas des générations : chaque créa reprend un visuel déjà validé sur le site (le vrai pot 3D
// reposé dessus, scripts/3d/bouffon-pot-pose.mjs) et y pose un titre dans les polices du site. Les textes sont ceux du
// site (src/lib/content/site.ts) : aucune allégation, aucun avis, aucun chiffre de ventes. Les dosages viennent de
// cri-formule.json.
//
// Trois formats par créa : 9:16 (1080 × 1920 : TikTok, Stories, Reels), 4:5 (1080 × 1350 : fil), 1:1 (1080 × 1080).
// En 9:16 les textes restent entre 14 % et 80 % de la hauteur : au-dessus et en dessous, les applis posent leur
// interface (nom du compte, légende, boutons).
//
//   node scripts/ads/creas.mjs [identifiant…]     → public/ads/fools-<créa>-<format>.jpg
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const OUT = resolve(ROOT, "public/ads");
mkdirSync(OUT, { recursive: true });
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const short = (q) => { const mg = Number(q.replace(/\s/g, "").replace("mg", "")); return mg >= 1000 ? `${String(mg / 1000).replace(".", ",")} g` : `${mg} mg`; };
const dose = (nom) => short(FORMULE.actifs.find((a) => a.nom === nom).quantite);

// Les textes : ceux du site, mot pour mot.
const T = {
  cru: ["T'as cru", "quoi ?"],                                  // HERO.title
  cafeine: `${FORMULE.cafeineTotale} de caféine par dose`,       // HERO.badge
  salle: ["1 an de salle", "offert."],                           // HERO_TIRAGE.title
  tirage: "Tirage au sort",                                      // HERO_TIRAGE.badge
  participation: "Chaque pot acheté = 1 participation.",         // HERO_TIRAGE.text
  sortie: "Sortie en janvier 2027",                              // la bande d'annonce du site
  dosages: `Citrulline ${dose("L-citrulline")} · Bêta-alanine ${dose("Bêta-alanine")}`, // HERO.text
  legal: "Complément alimentaire · Réservé aux adultes · Contient de la caféine", // HERO.legal
  site: "foolslabs.com",
};

const FORMATS = { "9x16": [1080, 1920], "4x5": [1080, 1350], "1x1": [1080, 1080] };
const IMG = {
  cru: { src: "docs/refonte-bouffon/sources/hero-dark-mobile.jpg", w: 1520, h: 2688 },
  salle: { src: "docs/refonte-bouffon/sources/hero-tirage-blanc-mobile.jpg", w: 1400, h: 2688 },
  // Le plan serré 4:5 de la page d'essai, repris avec le bouffon net (« la tête du fou est floue, règle ça ») :
  // docs/3d/mascotte/pot-avant/serre-net-photo.jpg, le pot reposé avec serre-pot.png.
  dose: { src: "docs/refonte-bouffon/sources/pot-avant-serre-net.jpg", w: 1792, h: 2240 },
};

/**
 * Une créa : `img` = [échelle, x, y] de l'image dans le cadre (px) ; `fade` = fondu des bords de l'image dans le fond
 * (px : gauche-droite, haut, bas) ; `mirror` = l'image posée plus bas que le haut du cadre se prolonge au-dessus par
 * son reflet (un mur uni) ; `veil` = un voile sous les textes ; `blocks` = les textes, chacun posé en absolu.
 */
const title = (lines, size, extra = "") => `<h1 class="affiche" style="font-size:${size}px;${extra}">${lines[0]}${lines[1] ? `<br><span class="rose">${lines[1]}</span>` : ""}</h1>`;
const titleLine = (lines, size, extra = "") => `<h1 class="affiche" style="font-size:${size}px;white-space:nowrap;${extra}">${lines[0]} <span class="rose">${lines[1]}</span></h1>`;
const pill = (text, size = 30) => `<p class="pill" style="font-size:${size}px">${text}</p>`;
const label = (text, size = 22, extra = "") => `<p class="label" style="font-size:${size}px;${extra}">${text}</p>`;
const body = (text, size = 34, extra = "") => `<p class="body" style="font-size:${size}px;${extra}">${text}</p>`;
const at = (css, html) => `<div class="bloc" style="${css}">${html}</div>`;

const CREAS = {
  // 1. « T'as cru quoi ? » : le pot poussé vers l'objectif, dans le sous-sol.
  "cru-9x16": { theme: "sombre", image: "cru", img: [0.7105, 0, 150], fade: [0, 200, 260],
    blocks: [
      at("top:228px;left:0;right:0;text-align:center", title(T.cru, 156)),
      at("top:1508px;left:0;right:0;text-align:center", pill(T.sortie, 32)),
    ] },
  "cru-4x5": { theme: "sombre", image: "cru", img: [0.7105, 0, -345], fade: [0, 0, 420],
    blocks: [
      at("top:1010px;left:0;right:0;text-align:center", titleLine(T.cru, 132)),
      at("top:1150px;left:0;right:0;text-align:center", pill(T.sortie, 30)),
      at("top:1262px;left:0;right:0;text-align:center", label(`${T.cafeine} · ${T.site}`, 21)),
      at("top:1302px;left:0;right:0;text-align:center", label(T.legal, 15, "opacity:.6")),
    ] },
  "cru-1x1": { theme: "sombre", image: "cru", img: [0.553, 120, -272], fade: [150, 0, 80],
    blocks: [
      at("top:792px;left:0;right:0;text-align:center", titleLine(T.cru, 118)),
      at("top:920px;left:0;right:0;text-align:center", pill(T.sortie, 28)),
      at("top:1018px;left:0;right:0;text-align:center", label(T.legal, 15, "opacity:.6")),
    ] },
  // 2. « 1 an de salle offert. » : le pot et les clés, dans la pièce blanche.
  "salle-9x16": { theme: "clair", image: "salle", img: [0.7714, 0, 110], fade: [0, 0, 0], mirror: true,
    blocks: [
      at("top:206px;left:0;right:0;text-align:center", pill(T.tirage, 26)),
      at("top:270px;left:0;right:0;text-align:center", title(T.salle, 104)),
      at("top:472px;left:0;right:0;text-align:center", body(T.participation, 30)),
    ] },
  "salle-4x5": { theme: "clair", image: "salle", img: [0.62, 106, -325], fade: [130, 0, 0],
    veil: "linear-gradient(180deg,rgb(244 244 244/0) 880px,rgb(244 244 244) 950px)",
    blocks: [
      at("top:962px;left:0;right:0;text-align:center", titleLine(T.salle, 122)),
      at("top:1092px;left:0;right:0;text-align:center", body(T.participation, 33)),
      at("top:1160px;left:0;right:0;text-align:center", pill(`${T.tirage} · ${T.sortie}`, 24)),
      at("top:1262px;left:0;right:0;text-align:center", label(`Règlement sur ${T.site}`, 16, "opacity:.7")),
      at("top:1296px;left:0;right:0;text-align:center", label(T.legal, 14, "opacity:.6")),
    ] },
  "salle-1x1": { theme: "clair", image: "salle", img: [0.47, 211, -240], fade: [130, 0, 0],
    veil: "linear-gradient(180deg,rgb(244 244 244/0) 690px,rgb(244 244 244) 750px)",
    blocks: [
      at("top:758px;left:0;right:0;text-align:center", titleLine(T.salle, 106)),
      at("top:872px;left:0;right:0;text-align:center", body(T.participation, 30)),
      at("top:932px;left:0;right:0;text-align:center", pill(`${T.tirage} · ${T.sortie}`, 22)),
      at("top:1010px;left:0;right:0;text-align:center", label(`Règlement sur ${T.site} · ${T.legal}`, 13, "opacity:.6")),
    ] },
  // 3. « 520 mg de caféine par dose » : le pot en contre-plongée sous la lampe.
  "dose-9x16": { theme: "sombre", image: "dose", img: [0.857, -360, 0], fade: [0, 0, 0],
    blocks: [
      at("top:1330px;left:70px;width:760px", `${title([`${FORMULE.cafeineTotale} de caféine`, "par dose."], 104)}`),
      at("top:1545px;left:70px", label(`${T.dosages} · ${T.sortie}`, 20)),
    ], veil: "linear-gradient(180deg,transparent 58%,rgb(0 0 0/.82) 78%,rgb(0 0 0/.92) 100%)" },
  "dose-4x5": { theme: "sombre", image: "dose", img: [0.6027, 0, 0], fade: [0, 0, 0],
    blocks: [
      at("top:1068px;left:56px;width:700px", `${title([`${FORMULE.cafeineTotale} de caféine`, "par dose."], 92)}`),
      at("top:1258px;left:56px", label(`${T.dosages} · ${T.sortie}`, 19)),
      at("top:1298px;left:56px", label(T.legal, 14, "opacity:.6")),
    ], veil: "linear-gradient(180deg,transparent 62%,rgb(0 0 0/.85) 84%,rgb(0 0 0/.95) 100%)" },
  "dose-1x1": { theme: "sombre", image: "dose", img: [0.6027, 70, -215], fade: [90, 0, 0],
    blocks: [
      at("top:60px;left:56px;width:520px", `${title([`${FORMULE.cafeineTotale}`, "de caféine."], 90)}`),
      at("top:968px;left:56px", pill(T.sortie, 26)),
      at("top:1030px;left:56px", label(T.legal, 14, "opacity:.6")),
    ], veil: "linear-gradient(180deg,rgb(0 0 0/.55) 0%,transparent 30%,transparent 78%,rgb(0 0 0/.8) 100%)" },
};

const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
@font-face{font-family:Texte;src:url(${url("src/fonts/inter-latin-wght-normal.woff2")});font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{overflow:hidden}
.cadre{position:relative;overflow:hidden}
.sombre{background:#070707;color:#f2f0ea}
.clair{background:#f4f4f4;color:#0b0b0b}
.cadre img{position:absolute;max-width:none}
.voile{position:absolute;inset:0}
.bloc{position:absolute}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.9}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
.body{font-family:Texte;font-weight:500;line-height:1.3}
`;

function page(id) {
  const c = CREAS[id];
  const [w, h] = FORMATS[id.split("-").pop()];
  const im = IMG[c.image];
  const [s, x, y] = c.img;
  const iw = Math.round(im.w * s), ih = Math.round(im.h * s);
  const bg = c.theme === "sombre" ? "7 7 7" : "244 244 244";
  const [fx, ft, fb] = c.fade;
  // Les fondus : les bords de l'image se perdent dans le fond du cadre (elle est plus étroite ou plus courte que lui).
  const fades = [
    fx && `linear-gradient(90deg,rgb(${bg}) ${x}px,rgb(${bg}/0) ${x + fx}px,rgb(${bg}/0) ${x + iw - fx}px,rgb(${bg}) ${x + iw}px)`,
    ft && `linear-gradient(180deg,rgb(${bg}) ${Math.max(0, y)}px,rgb(${bg}/0) ${Math.max(0, y) + ft}px)`,
    fb && `linear-gradient(0deg,rgb(${bg}) ${Math.max(0, h - (y + ih))}px,rgb(${bg}/0) ${Math.max(0, h - (y + ih)) + fb}px)`,
  ].filter(Boolean);
  return `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre ${c.theme}" style="width:${w}px;height:${h}px">
<img src="${url(im.src)}" style="left:${x}px;top:${y}px;width:${iw}px;height:${ih}px">
${c.mirror && y > 0 ? `<img src="${url(im.src)}" style="left:${x}px;top:${y - ih}px;width:${iw}px;height:${ih}px;transform:scaleY(-1)">` : ""}
${fades.map((f) => `<div class="voile" style="background:${f}"></div>`).join("")}
${c.veil ? `<div class="voile" style="background:${c.veil}"></div>` : ""}
${c.blocks.join("\n")}</div>`;
}

const only = process.argv.slice(2);
const ids = Object.keys(CREAS).filter((id) => !only.length || only.some((o) => id.startsWith(o)));
const browser = await chromium.launch({ channel: "chrome" });
for (const id of ids) {
  const [w, h] = FORMATS[id.split("-").pop()];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  // Une page chargée depuis un fichier : une page vide n'a pas le droit de lire les images et les polices du disque.
  const html = resolve(tmpdir(), `fools-crea-${id}.html`);
  writeFileSync(html, page(id));
  await p.goto(pathToFileURL(html).href, { waitUntil: "load" });
  rmSync(html);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(150);
  const png = await p.screenshot({ type: "png" });
  await sharp(png).jpeg({ quality: 92, mozjpeg: true }).toFile(resolve(OUT, `fools-${id}.jpg`));
  console.log(`  fools-${id}.jpg  ${w} × ${h}`);
  await ctx.close();
}
await browser.close();
