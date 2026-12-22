// Les images du gabarit des e-mails (src/lib/notify/templates.ts, 2026-12-08 : « il faut qu'on travaille le pattern
// de mail », puis « je pense que tu peux mieux faire »). Une messagerie n'affiche que des images servies par le site,
// en PNG ou en JPEG, et Gmail comme Outlook ne chargent pas les polices : les bannières portent donc leur titre
// DESSINÉ dans la police de la marque (Barlow Condensed italique), pour qu'il soit le même partout. Le texte de
// remplacement de chaque bannière redit son titre (images bloquées, lecteurs d'écran).
// Toutes les images sont en double définition : le gabarit les affiche à la moitié de leur taille.
//
//   node scripts/emails-images.mjs <dossier des images du pot (rendu scripts/3d/pot_video.py : f0192.png)>
//     → public/emails/ : fools-logo.png, fools-bouche.png, pot.png, hero-bouffon.jpg (campagnes),
//       titre-<e-mail>.jpg (une bannière par e-mail automatique), tirage.jpg, et la police (Apple Mail la charge)
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const OUT = resolve(ROOT, "public/emails");
const POT = resolve(process.argv[2]);
const TMP = resolve(tmpdir(), "fools-emails-images");
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const SRC = (f) => resolve(ROOT, "docs/refonte-bouffon/sources", f);

// ---------------------------------------------------------------- les images simples
// Le logo : le tracé du site (le mot du pot, scripts/logo-pot.mjs), en blanc cassé, sans fond. Affiché en 126 × 45.
const svg = readFileSync(resolve(ROOT, "public/brand/logo.svg"), "utf8").replace(/currentColor/g, "#f2f0ea");
await sharp(Buffer.from(svg), { density: 600 }).resize({ width: 378, height: 135, fit: "fill" }).png().toFile(resolve(OUT, "fools-logo.png"));
// La bouche chromée du logo, pour le pied de page. Affichée en 132 px de large.
await sharp(resolve(ROOT, "public/brand/bouche/fools-bouche-chrome.png")).resize({ width: 264 }).png({ compressionLevel: 9 }).toFile(resolve(OUT, "fools-bouche.png"));
// Le pot détouré (celui du site), sur le gris sombre du bloc produit. Affiché en 150 px de large.
await sharp({ create: { width: 300, height: 380, channels: 3, background: "#121212" } })
  .composite([{ input: await sharp(resolve(ROOT, "public/bouffon/pre-workout-fools-detoure-800.webp")).resize({ width: 276, height: 356, fit: "inside" }).toBuffer() }])
  .jpeg({ quality: 88, mozjpeg: true }).toFile(resolve(OUT, "pot.jpg"));
// Le bandeau des campagnes (titre libre, donc écrit en texte sous l'image) : le bouffon qui pousse le pot.
await sharp(SRC("hero-dark-desktop.jpg")).resize(1200, 640, { fit: "cover", position: "centre" }).linear(1.12, -12).jpeg({ quality: 80, mozjpeg: true }).toFile(resolve(OUT, "hero-bouffon.jpg"));
copyFileSync(resolve(ROOT, "src/fonts/barlow-condensed-latin-800-italic.woff2"), resolve(OUT, "barlow-condensed-800-italic.woff2"));

// ---------------------------------------------------------------- les fonds des bannières
// Le pot 3D : le noir redescendu, comme dans les vidéos (« le pot est trop clair »).
const NOIR = 0.1, GAMMA = 1.4;
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function pot(frame, region, name) {
  const { data, info } = await sharp(resolve(POT, `${frame}.png`)).extract(region).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) { const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])]; data[i] *= k; data[i + 1] *= k; data[i + 2] *= k; }
  const file = resolve(TMP, name);
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toFile(file);
  return pathToFileURL(file).href;
}
const potFace = await pot("f0192", { left: 200, top: 470, width: 680, height: 960 }, "pot-face.png");      // le pot entier, de face
const bouche = url("public/brand/bouche/fools-bouche-chrome.png");

// ---------------------------------------------------------------- les bannières, composées dans Chrome
const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#070707;overflow:hidden}
.b{position:relative;width:1200px;overflow:hidden;background:#070707;color:#f2f0ea}
.fond{position:absolute;inset:0;background-size:cover}
.voile{position:absolute;inset:0;background:linear-gradient(90deg,rgb(7 7 7/.96) 0%,rgb(7 7 7/.82) 38%,rgb(7 7 7/.25) 66%,transparent 82%),linear-gradient(0deg,rgb(7 7 7/.75) 0%,transparent 42%)}
.filet{position:absolute;left:0;right:0;bottom:0;height:10px;background:#ff2e93}
.texte{position:absolute;left:64px;right:64px;bottom:66px}
.label{font-family:Mono;font-weight:700;font-size:25px;letter-spacing:.16em;text-transform:uppercase;color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;font-size:23px;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
h1{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.86;margin-top:20px;text-shadow:0 4px 30px rgb(0 0 0/.8)}
.rose{color:#ff2e93}
.petit{font-family:Mono;font-weight:500;font-size:22px;letter-spacing:.1em;text-transform:uppercase;margin-top:22px;color:#f2f0ea}
`;
const banner = ({ fond, pos = "center", size = "cover", label, title, accent, px = 150, extra = "", height = 720, objet = "" }) =>
  `<div class="b" style="height:${height}px"><div class="fond" style="background-image:url('${fond}');background-position:${pos};background-size:${size};background-repeat:no-repeat"></div>${objet}<div class="voile"></div>
  <div class="texte">${label}<h1 style="font-size:${px}px">${title}<br><span class="rose">${accent}</span></h1>${extra}</div><div class="filet"></div></div>`;
const lbl = (t) => `<p class="label">${t}</p>`;
// Un titre par e-mail automatique (les titres de templates.ts), coupé en deux lignes : la seconde en rose.
const BANNERS = {
  "titre-liste": banner({ fond: pathToFileURL(SRC("hero-dark-desktop.jpg")).href, pos: "72% 40%", label: lbl("Liste d'attente"), title: "C'est", accent: "noté." }),
  "titre-ticket": banner({ fond: potFace, pos: "right -40px top -60px", size: "auto 860px", label: lbl("Ticket à gratter"), title: "Tu as", accent: "gagné." }),
  "titre-confirmee": banner({ fond: potFace, pos: "right -40px top -60px", size: "auto 860px", label: lbl("Commande"), title: "Commande", accent: "confirmée.", px: 132 }),
  "titre-expediee": banner({ fond: pathToFileURL(SRC("pot-avant-serre-net.jpg")).href, pos: "right -150px top -330px", size: "1100px auto", label: lbl("Commande"), title: "C'est", accent: "parti." }),
  "titre-annulee": banner({ fond: bouche, pos: "right 60px top 70px", size: "340px auto", label: lbl("Commande"), title: "Commande", accent: "annulée.", px: 132, height: 560 }),
  "titre-remboursee": banner({ fond: bouche, pos: "right 60px top 70px", size: "340px auto", label: lbl("Commande"), title: "Remboursement", accent: "effectué.", px: 118, height: 560 }),
  // Le bloc du tirage (HERO_TIRAGE, lib/content/site.ts) : le bouffon aux clés.
  tirage: banner({ fond: pathToFileURL(SRC("hero-tirage-mobile.jpg")).href, pos: "right -20px top -235px", size: "880px auto", label: `<p class="pill">Tirage au sort</p>`, title: "1 an de salle", accent: "offert.", px: 104, height: 500, extra: `<p class="petit">Chaque pot acheté = 1 participation.</p>` }),
};
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 })).newPage();
for (const [name, html] of Object.entries(BANNERS)) {
  const file = resolve(TMP, `${name}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const png = await page.locator(".b").screenshot({ type: "png" });
  await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(resolve(OUT, `${name}.jpg`));
}
await browser.close();
rmSync(TMP, { recursive: true, force: true });
console.log("✓ public/emails");
