// « Le faux début rose », pour TikTok : la blague de l'intro du site (src/components/site/intro) en vidéo. Deux
// secondes d'une pub de complément toute douce — rose pastel, typo ronde, le pot détouré qui flotte —, puis l'image se
// déchire sur un temps (c'est là que se pose le « drop » du son) et le vrai arrive, dans le style de phonk-edit.mjs :
// le bouffon, le pot, « T'as / cru / quoi ? », trois doses, le carton de fin.
//
//   node scripts/ads/faux-rose.mjs <images du pot>   → public/ads/fools-faux-rose.mp4 (+ l'image fixe)
//     (les images du pot : f0001.png … f0420.png, scripts/3d/pot_video.py)
//   BPM=130 : le tempo. La cassure tombe sur le 5e temps (à 130 : l'image 56, à 1,83 s).
//   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger (SORTIE=<dossier> pour choisir où).
//
// Les textes roses sont ceux du faux site (INTRO, dans src/lib/content/site.ts : badge, title, button, line) ; les
// autres, ceux du site et de l'étiquette (des noms et des doses, jamais un effet). Tous restent entre 12 % et 80 % de
// la hauteur. Sans son : on le choisit dans l'appli.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
if (!process.argv[2]) throw new Error("usage : node scripts/ads/faux-rose.mjs <images du pot>");
const POT = resolve(process.argv[2]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-faux-rose";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 30;
const BPM = Number(process.env.BPM ?? 130);
const fb = (beat) => Math.round(((beat * 60) / BPM) * FPS);          // l'image où tombe un temps
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const SRC = (f) => resolve(ROOT, "docs/refonte-bouffon/sources", f);
const A = SRC("hero-dark-mobile.jpg"), C = SRC("hero-tirage-mobile.jpg"), D = SRC("pot-avant-serre-net.jpg");

// Les textes du faux site, lus dans site.ts (un fichier TypeScript : on y prend les quatre chaînes de l'objet INTRO).
const SITE = readFileSync(resolve(ROOT, "src/lib/content/site.ts"), "utf8");
const INTRO_SRC = SITE.slice(SITE.indexOf("export const INTRO"), SITE.indexOf("};", SITE.indexOf("export const INTRO")));
const intro = (cle) => {
  const m = INTRO_SRC.match(new RegExp(`^\\s*${cle}:\\s*"([^"]+)"`, "m"));
  if (!m) throw new Error(`INTRO.${cle} introuvable dans site.ts`);
  return m[1];
};
const INTRO = { badge: intro("badge"), title: intro("title"), button: intro("button"), line: intro("line") };

// Les doses, lues dans la formule et écrites comme l'étiquette (« 8 000 mg » → « 8 G »).
const mg = (list, cle) => parseInt(list.find((a) => a.nom.startsWith(cle)).quantite.replace(/\D/g, ""), 10);
const g = (n) => `${String(n / 1000).replace(".", ",")} G`;
const DOSES = {
  cafeine: [FORMULE.cafeineTotale.toUpperCase(), "Caféine · par dose"],
  citrulline: [g(mg(FORMULE.actifs, "L-citrulline")), "Citrulline · par dose"],
  focus: [g(parseInt(FORMULE.complexe.quantite.replace(/\D/g, ""), 10)), "Complexe Focus · par dose"],
};

// ---------------------------------------------------------------- le montage, en temps (un temps = 60 / BPM s)
// Temps 0 à 4 : le faux départ rose. Temps 4 à 5 : la cassure. Ensuite, comme phonk-edit.mjs — `img` : un plan du pot
// ({ pot: première image, step: avance par image }) ou une photo ({ file, cx, cy, w } : le centre et la largeur du
// cadre 9:16, en fractions de la photo). `fx` : punch (coup de zoom), shake (tremblement, en pixels), flash (« rose »,
// « blanc »), neg (une image en négatif), split (décalage rouge/bleu — sur le pot seulement : le bouffon reste net).
// `text` : un calque.
const ROSE = 4, CASSURE = 5;
const pot = (from, step = 1, max = 420) => ({ pot: from, step, max });   // `max` : la dernière image du plan, sur laquelle on s'arrête
const photo = (file, cx, cy, w) => ({ file, cx, cy, w });
const BOUCHE = resolve(tmpdir(), "fools-faux-rose-bouche.png");         // la bouche chromée sur fond noir, fabriquée plus bas
const faces = [photo(C, 0.5, 0.27, 0.5), photo(A, 0.5, 0.27, 0.46), photo(C, 0.5, 0.27, 0.42)];
const CLIPS = [
  // 2e mesure, après la cassure : le bouffon en gros plan, le pot, le bouffon et son pot
  { at: 5, len: 0.5, img: faces[0], fx: { punch: 0.18, flash: "blanc", shake: 16 } },
  { at: 5.5, len: 0.5, img: faces[1], fx: { punch: 0.08 } },
  { at: 6, len: 1, img: pot(6), fx: { punch: 0.18, flash: "rose", shake: 12 }, text: "nom" },
  { at: 7, len: 0.5, img: photo(A, 0.5, 0.5, 0.99), fx: { punch: 0.12, flash: "blanc", shake: 12 } },
  { at: 7.5, len: 0.5, img: photo(D, 0.58, 0.5, 0.7), fx: { punch: 0.1, neg: true } },
  // 3e mesure : « T'as / cru / quoi ? », une image par demi-temps, puis quatre images en un temps
  { at: 8, len: 0.5, img: photo(A, 0.5, 0.5, 0.99), fx: { punch: 0.14, flash: "blanc", shake: 16 }, text: "tas" },
  { at: 8.5, len: 0.5, img: photo(A, 0.5, 0.52, 0.6), fx: { punch: 0.08 }, text: "tas" },
  { at: 9, len: 0.5, img: photo(C, 0.5, 0.5, 1), fx: { punch: 0.14, flash: "rose", shake: 16 }, text: "cru" },
  { at: 9.5, len: 0.5, img: photo(C, 0.7, 0.3, 0.5), fx: { punch: 0.08 }, text: "cru" },
  { at: 10, len: 0.5, img: photo(D, 0.58, 0.5, 0.7), fx: { punch: 0.14, flash: "blanc", shake: 16 }, text: "quoi" },
  { at: 10.5, len: 0.5, img: faces[2], fx: { punch: 0.1, neg: true }, text: "quoi" },
  { at: 11, len: 0.25, img: pot(272), fx: { punch: 0.1, flash: "rose", shake: 12 } },
  { at: 11.25, len: 0.25, img: faces[0], fx: { punch: 0.1 } },
  { at: 11.5, len: 0.25, img: pot(24), fx: { punch: 0.1, split: true } },
  { at: 11.75, len: 0.25, img: photo(BOUCHE, 0.5, 0.5, 0.8), fx: { punch: 0.1 } },
  // 4e mesure : une dose par temps, puis le pot qui se retourne d'un coup
  { at: 12, len: 1, img: pot(66), fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "cafeine" },
  { at: 13, len: 1, img: pot(196), fx: { punch: 0.16, flash: "rose", shake: 12 }, text: "citrulline" },
  { at: 14, len: 1, img: pot(398), fx: { punch: 0.16, flash: "blanc", shake: 12, split: true }, text: "focus" },
  { at: 15, len: 1, img: pot(112, 4, 176), fx: { punch: 0.06, split: true } },
  // 5e mesure : le pot de face, le carton
  { at: 16, len: 4, img: pot(178, 1, 192), fx: { punch: 0.2, flash: "blanc", shake: 18, beats: true }, text: "fin" },
];
const TOTAL = fb(20);

// ---------------------------------------------------------------- les calques, rendus par Chrome
// Le vrai : les polices du site, comme phonk-edit.mjs.
const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.86}
.choc{text-shadow:0 0 60px rgb(0 0 0/.95),0 8px 0 rgb(0 0 0/.85),0 0 14px rgb(0 0 0/.9)}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
`;
const size = (txt, max) => Math.min(max, Math.round(900 / (txt.length * 0.47)));
const doseHtml = ([n, label]) => `<div class="bloc choc" style="top:640px"><h1 class="affiche" style="font-size:${size(n, 420)}px">${n}</h1></div>
  <div class="bloc" style="top:1090px"><p class="pill" style="font-size:34px">${label}</p></div>`;
const mot = (txt, rose) => `<div class="bloc choc" style="top:660px"><h1 class="affiche${rose ? " rose" : ""}" style="font-size:${size(txt, 440)}px">${txt}</h1></div>`;
const TEXTES = {
  nom: `<div class="bloc" style="top:262px"><p class="label" style="font-size:30px">N°001 — Pre-Workout</p></div>`,   // HERO.eyebrow
  cafeine: doseHtml(DOSES.cafeine),
  citrulline: doseHtml(DOSES.citrulline),
  focus: doseHtml(DOSES.focus),
  tas: mot("T'as"), cru: mot("cru"), quoi: mot("quoi ?", true),                                                        // HERO.title
  // HERO.title, la bande d'annonce, l'adresse, HERO.legal — un peu plus serrés que dans phonk-edit.mjs, pour que la ligne
  // légale finisse au-dessus de 80 % de la hauteur (1536 px)
  fin: `<div class="bloc" style="top:226px"><h1 class="affiche" style="font-size:136px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1408px"><p class="pill" style="font-size:30px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1474px"><p class="label" style="font-size:24px">foolslabs.com</p></div>
    <div class="bloc" style="top:1508px"><p class="label" style="font-size:15px;opacity:.6">Complément alimentaire · Réservé aux adultes · Contient de la caféine</p></div>`,
};

// Le faux : le thème rose de l'intro du site (intro.css) — le même dégradé, Pacifico pour le titre, Quicksand pour le
// reste, la pastille blanche, le bouton rose bonbon. Trois calques : le fond et ses textes ; les cœurs et les étoiles ;
// le pot détouré. Le pot et le décor bougent chacun de leur côté (il flotte).
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cssRose = `
@font-face{font-family:Pacifico;src:url(${url("public/fonts/pacifico-latin-400-normal.woff2")});font-weight:400}
@font-face{font-family:Quicksand;src:url(${url("public/fonts/quicksand-latin-wght-normal.woff2")});font-weight:300 700}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;font-family:Quicksand,sans-serif;color:#b0246a;text-align:center}
.fond{background:linear-gradient(165deg,#f9add4 0%,#fecce9 48%,#f8b5dc 100%)}
.halo{position:absolute;left:${W / 2 - 520}px;top:${950 - 520}px;width:1040px;height:1040px;border-radius:50%;background:radial-gradient(closest-side,rgb(255 255 255/.78) 0%,rgb(255 255 255/.42) 46%,rgb(255 255 255/0) 100%)}
.bloc{position:absolute;left:0;right:0}
.pastille{display:inline-block;padding:.5em 1.25em;border-radius:999px;background:rgb(255 255 255/.72);font-size:32px;font-weight:700;letter-spacing:.02em}
.titre{font-family:Pacifico,cursive;font-size:112px;line-height:1.14;color:#fff;text-shadow:0 5px 0 rgb(255 95 168/.55),0 10px 36px rgb(214 51 132/.5)}
.bouton{display:inline-flex;align-items:center;justify-content:center;height:108px;width:560px;border-radius:999px;background:#ff5fa8;color:#fff;font-size:44px;font-weight:700;box-shadow:0 22px 44px -14px rgb(255 95 168/.85)}
.ligne{font-size:30px;font-weight:700;letter-spacing:.04em}
.deco{position:absolute}
.pot{position:absolute;left:${(W - 406) / 2}px;top:600px;width:406px;height:700px;filter:drop-shadow(0 30px 34px rgb(214 51 132/.36))}
`;
const [titre1, titre2] = (() => {            // le titre sur deux lignes, coupé au plus près du milieu
  const mots = INTRO.title.split(" ");
  let best = 1;
  for (let i = 1; i < mots.length; i++) if (Math.abs(mots.slice(0, i).join(" ").length - INTRO.title.length / 2) < Math.abs(mots.slice(0, best).join(" ").length - INTRO.title.length / 2)) best = i;
  return [mots.slice(0, best).join(" "), mots.slice(best).join(" ")];
})();
const COEUR = "M12 21s-7.5-4.6-10-9.3C.3 8.3 1.9 4 5.9 4c2.3 0 3.9 1.3 4.9 2.9h2.4C14.2 5.3 15.8 4 18.1 4c4 0 5.6 4.3 3.9 7.7C19.5 16.4 12 21 12 21z";
const ETOILE = "M12 1c.9 6.2 3.8 9.1 10 10-6.2.9-9.1 3.8-10 10-.9-6.2-3.8-9.1-10-10 6.2-.9 9.1-3.8 10-10z";
// [forme, x, y, taille, couleur, opacité, rotation] — autour du pot, discrets, loin des textes.
const DECOS = [
  [COEUR, 150, 700, 58, "#fff", 0.85, -14], [ETOILE, 232, 880, 40, "#fff", 0.9, 0], [COEUR, 118, 1090, 38, "#ff8fc4", 0.75, 12],
  [ETOILE, 196, 1232, 54, "#fff", 0.8, 0], [ETOILE, 884, 668, 50, "#fff", 0.85, 0], [COEUR, 842, 846, 42, "#ff8fc4", 0.75, 16],
  [ETOILE, 930, 1010, 34, "#fff", 0.9, 0], [COEUR, 868, 1180, 60, "#fff", 0.85, 10], [ETOILE, 96, 912, 26, "#ff8fc4", 0.7, 0],
  [ETOILE, 800, 1290, 28, "#ff8fc4", 0.7, 0],
];
const ROSES = {
  fond: `<div class="cadre fond"><div class="halo"></div>
    <div class="bloc" style="top:240px"><span class="pastille">${esc(INTRO.badge)}</span></div>
    <div class="bloc" style="top:316px"><div class="titre">${esc(titre1)}<br>${esc(titre2)}</div></div>
    <div class="bloc" style="top:1334px"><span class="bouton">${esc(INTRO.button)}</span></div>
    <div class="bloc" style="top:1474px"><div class="ligne">${esc(INTRO.line)}</div></div></div>`,
  deco: `<div class="cadre">${DECOS.map(([d, x, y, s, c, o, r]) => `<svg class="deco" style="left:${x}px;top:${y}px;transform:rotate(${r}deg)" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="${d}" fill="${c}" fill-opacity="${o}"/></svg>`).join("")}</div>`,
  pot: `<div class="cadre"><img class="pot" src="${url("public/bouffon/pre-workout-fools-detoure-800.webp")}"></div>`,
};

const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
async function calque(id, style, html) {
  const file = resolve(tmpdir(), `fools-faux-rose-${id}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${style}</style>${html}`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  const png = await page.screenshot({ type: "png", omitBackground: true });
  rmSync(file);
  return png;
}
const calques = {}, roses = {};
for (const [id, html] of Object.entries(TEXTES)) calques[id] = await calque(id, css, `<div class="cadre">${html}</div>`);
for (const [id, html] of Object.entries(ROSES)) roses[id] = await calque(`rose-${id}`, cssRose, html);
await browser.close();

// ---------------------------------------------------------------- les images
// Le pot : le noir redescendu, comme dans les autres vidéos (« le pot est trop clair »), et un peu plus de contraste.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function potFrame(n) {
  const file = resolve(POT, `f${String(Math.min(n, 420)).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return data;
}
// La bouche chromée du logo (public/brand/bouche), sur fond noir, en 9:16.
await sharp({ create: { width: W, height: H, channels: 3, background: "#050505" } })
  .composite([{ input: await sharp(resolve(ROOT, "public/brand/bouche/fools-bouche-chrome.png")).resize({ width: 860 }).toBuffer() }]).png().toFile(BOUCHE);
const metas = new Map();
/** Une photo, cadrée en 9:16 autour de (cx, cy) ; `push` : on avance un peu pendant le plan. Plus dure qu'à l'origine. */
async function photoFrame({ file, cx, cy, w }, push) {
  if (!metas.has(file)) metas.set(file, await sharp(file).metadata());
  const m = metas.get(file);
  const cw = Math.min(m.width, Math.round((m.width * w) / push)), ch = Math.min(m.height, Math.round((cw * H) / W));
  const left = Math.max(0, Math.min(m.width - cw, Math.round(m.width * cx - cw / 2))), top = Math.max(0, Math.min(m.height - ch, Math.round(m.height * cy - ch / 2)));
  return sharp(file).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).linear(1.22, -22).removeAlpha().raw().toBuffer();
}
/** Le décalage rouge/bleu : le rouge part à droite, le bleu à gauche. */
function split(data, s) {
  const out = Buffer.from(data);
  for (let y = 0; y < H; y++) {
    const row = y * W * 3;
    for (let x = 0; x < W; x++) {
      const i = row + x * 3;
      out[i] = data[row + Math.max(0, x - s) * 3];
      out[i + 2] = data[row + Math.min(W - 1, x + s) * 3 + 2];
    }
  }
  return out;
}
/** Le négatif, en gris : celui du rose serait vert. */
function negatif(data) {
  for (let i = 0; i < data.length; i += 3) { const v = 255 - Math.round(0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]); data[i] = data[i + 1] = data[i + 2] = v; }
}
// Le grain (trois tirages qui tournent) et le vignettage, posés sur toutes les images à partir de la cassure : le
// passage rose, lui, reste propre comme une vraie pub.
const grains = [];
for (let k = 0; k < 3; k++) {
  const n = Buffer.alloc(W * H * 4);
  for (let i = 0; i < n.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; n[i] = n[i + 1] = n[i + 2] = v; n[i + 3] = Math.floor(Math.random() * 26); }
  grains.push(await sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer());
}
const vignette = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".62"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`)).png().toBuffer();
const FLASH = { rose: { r: 255, g: 46, b: 147 }, blanc: { r: 255, g: 255, b: 255 } };
const veil = (c, a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...FLASH[c], alpha: a } } } });
const rnd = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };   // −1 à 1, stable
const raw = (data) => sharp(data, { raw: { width: W, height: H, channels: 3 } });
/** Le coup de zoom : on rogne plus serré, avec un écart (dx, dy), et on remet à la taille. */
async function zoom(data, z, dx = 0, dy = 0) {
  if (z <= 1.001) return data;
  const cw = Math.round(W / z), ch = Math.round(H / z);
  const left = Math.max(0, Math.min(W - cw, Math.round((W - cw) / 2 + dx))), top = Math.max(0, Math.min(H - ch, Math.round((H - ch) / 2 + dy)));
  return raw(data).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill" }).raw().toBuffer();
}

// Le faux départ : le fond, le décor et le pot. Le pot monte et redescend de 14 px en quatre temps, le décor fait
// l'inverse, plus doucement. Les calques mobiles sont rognés de MARGE en haut et en bas pour pouvoir glisser.
const MARGE = 40, nRose = fb(ROSE);
const mobile = (png) => sharp(png).extract({ left: 0, top: MARGE, width: W, height: H - 2 * MARGE }).png().toBuffer();
const fondRose = await sharp(roses.fond).removeAlpha().png().toBuffer(), decoRose = await mobile(roses.deco), potRose = await mobile(roses.pot);
function roseFrame(j) {
  const a = Math.sin((j / nRose) * 2 * Math.PI);
  return sharp(fondRose).composite([
    { input: decoRose, left: 0, top: MARGE + Math.round(6 * a) },
    { input: potRose, left: 0, top: MARGE - Math.round(14 * a) },
  ]).removeAlpha().raw().toBuffer();
}

// La cassure, sur un temps — le glitch de l'intro du site (script.ts), image par image. L'image rose est découpée en
// douze bandes de hauteurs inégales : [hauteur en % de l'écran, nombre de passes pendant lesquelles la bande tient].
// À chaque image les bandes glissent plus loin ; à chaque passe (deux images) il en tombe, et derrière il fait noir —
// avec le bouffon qu'on devine. Le rose porte le décalage rouge/bleu (pas le bouffon : il reste net) ; par-dessus,
// des barres du rose de la marque qui traversent, et une image en négatif gris. Puis le noir, jusqu'au temps suivant.
const BANDS = [[7, 2], [3, 4], [13, 0], [9, 3], [2.5, 4], [15, 2], [6, 1], [11, 3], [3, 4], [14, 1], [8.5, 2], [8, 3]];
const SHIFT = [0.04, 0.08, 0.12, 0.16, 0.22, 0.28, 0.36, 0.44];                      // décalage maximal, en fraction de la largeur
const BARS = [[21, 16, 1, 1], [46, 10, 3, -1], [69, 26, 4, 1], [88, 12, 6, -1]];    // [position en %, épaisseur en px, image de départ, sens]
const NEGATIF = 4, DERNIERE = 10;                                                    // l'image en négatif ; après DERNIERE, le noir
function tear(rose, dessous, j) {
  const out = Buffer.alloc(rose.length, 5);
  if (j > DERNIERE) return out;
  const pass = Math.ceil(j / 2);
  let y = 0;
  BANDS.forEach(([h, vie], i) => {
    const bh = i === BANDS.length - 1 ? H - y : Math.round((H * h) / 100);
    const tient = j === 0 || vie >= pass;
    const dx = j === 0 ? 0 : Math.round(rnd(i * 17 + j * 3.1) * SHIFT[Math.min(SHIFT.length - 1, j - 1)] * W);
    for (let yy = y; yy < y + bh; yy++) {
      const row = yy * W * 3;
      for (let x = 0; x < W; x++) {
        const sx = x - dx, o = row + x * 3;
        const src = tient && sx >= 0 && sx < W ? rose : j <= 8 ? dessous : null;
        if (!src) continue;
        const s = src === rose ? row + sx * 3 : o;
        out[o] = src[s]; out[o + 1] = src[s + 1]; out[o + 2] = src[s + 2];
      }
    }
    y += bh;
  });
  for (const [pos, ep, depart, sens] of BARS) {
    const k = j - depart;
    if (k < 0 || k > 4) continue;
    const x0 = Math.round((-0.8 + k * 0.4) * W * sens), y0 = Math.round((H * pos) / 100);
    for (let yy = y0; yy < y0 + ep; yy++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + W); x++) { const o = (yy * W + x) * 3; out[o] = 255; out[o + 1] = 46; out[o + 2] = 147; }
  }
  return out;
}

const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-faux-rose-apercu") : resolve(tmpdir(), "fools-faux-rose");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const save = async (img, f) => {
  const name = resolve(work, `f${String(f).padStart(4, "0")}`);
  if (ONLY) await img.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await img.png({ compressionLevel: 3 }).toFile(`${name}.png`);
};
const beatLen = fb(1);

// 1. Le faux départ
for (let j = 0; j < nRose; j++) {
  const f = j + 1;
  if (ONLY && !ONLY.has(f)) continue;
  await save(raw(await roseFrame(j)), f);
}

// 2. La cassure
{
  const start = fb(ROSE), n = fb(CASSURE) - start;
  const wanted = Array.from({ length: n }, (_, j) => j).filter((j) => !ONLY || ONLY.has(start + j + 1));
  if (wanted.length) {
    const rose = await roseFrame(nRose);                                  // l'image rose, là où le pot s'est arrêté
    const dessous = await raw(await photoFrame(faces[0], 1)).linear(0.62, -6).raw().toBuffer();
    for (const j of wanted) {
      const f = start + j + 1;
      let data = tear(j <= DERNIERE ? split(rose, 10 + j * 3) : rose, dessous, j);
      if (j === NEGATIF) negatif(data);
      data = await zoom(data, 1 + 0.07 * Math.max(0, 1 - j / 3) ** 2, rnd(f) * 10 * Math.max(0, 1 - j / 3), rnd(f + 31) * 10 * Math.max(0, 1 - j / 3));
      await save(raw(data).composite([{ input: vignette }, { input: grains[f % 3], blend: "overlay" }]), f);
    }
  }
}

// 3. Le vrai
for (const clip of CLIPS) {
  const start = fb(clip.at), end = fb(clip.at + clip.len), n = end - start, fx = clip.fx || {};
  for (let j = 0; j < n; j++) {
    const f = start + j + 1;
    if (ONLY && !ONLY.has(f)) continue;
    // `beats` : le plan dure plusieurs temps, et reprend un petit coup de zoom à chacun.
    const jb = fx.beats ? j - fb(Math.floor(((j / FPS) * BPM) / 60 + 1e-6)) : j;
    const first = !fx.beats || j < beatLen;
    let data = clip.img.pot !== undefined ? await potFrame(Math.min(clip.img.max, clip.img.pot + j * clip.img.step))
      : await photoFrame(clip.img, 1 + 0.05 * (j / Math.max(1, n - 1)));
    if (fx.neg && j === 0) negatif(data);
    if (fx.split && j < 3) data = split(data, 14 - j * 4);
    // Le coup de zoom et le tremblement : on rogne plus serré les premières images, avec un petit écart.
    const hit = Math.max(0, 1 - jb / 5), amp = (first ? fx.punch || 0 : (fx.punch || 0) * 0.3) * hit * hit;
    const sh = fx.shake && jb < 4 ? fx.shake * (1 - jb / 4) : 0;
    data = await zoom(data, 1 + amp + (fx.shake && jb < 4 ? 0.03 : 0), rnd(f) * sh, rnd(f + 31) * sh);
    const layers = [{ input: vignette }];
    if (clip.text) layers.push({ input: calques[clip.text] });
    if (fx.flash && jb < 4) layers.push(veil(fx.flash, (first ? 0.85 : 0.25) * (1 - jb / 4)));
    layers.push({ input: grains[f % 3], blend: "overlay" });
    await save(raw(data).composite(layers), f);
  }
}
rmSync(BOUCHE, { force: true });
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(2)} s, ${BPM} temps par minute, un temps = ${beatLen} images) — la cassure : image ${fb(ROSE) + 1}, à ${(fb(ROSE) / FPS).toFixed(2)} s`);
if (ONLY) { console.log(work); process.exit(0); }

// ---------------------------------------------------------------- le film, par Blender
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const script = resolve(tmpdir(), "fools-faux-rose-montage.py");
writeFileSync(script, `
import bpy, os
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = ${W}, ${H}, 100
scene.render.fps, scene.frame_start, scene.frame_end = ${FPS}, 1, ${TOTAL}
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
se = scene.sequence_editor_create()
strips = se.strips if hasattr(se, "strips") else se.sequences
files = sorted(f for f in os.listdir(${JSON.stringify(work)}) if f.endswith(".png"))
strip = strips.new_image(name="film", filepath=os.path.join(${JSON.stringify(work)}, files[0]), channel=1, frame_start=1)
for f in files[1:]:
    strip.elements.append(f)
img = scene.render.image_settings
if hasattr(img, "media_type"):
    img.media_type = "VIDEO"
img.file_format = "FFMPEG"
ff = scene.render.ffmpeg
ff.format, ff.codec = "MPEG4", "H264"
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "HIGH", "GOOD", 15
ff.audio_codec = "NONE"
scene.render.use_sequencer = True
scene.render.filepath = ${JSON.stringify(mp4)}
scene.render.use_file_extension = False
bpy.ops.render.render(animation=True)
print("FILM_OK")
`);
const log = execFileSync(BLENDER, ["--background", "--factory-startup", "--python", script], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
if (!log.includes("FILM_OK")) throw new Error(log.slice(-1500));
rmSync(script);
await sharp(resolve(work, `f${String(TOTAL).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `${NAME}.jpg`));
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
