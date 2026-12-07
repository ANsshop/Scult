// L'edit « phonk » pour TikTok (2026-12-07 : « on vise un public bien phonk, trash, gros muscles » → format 2, l'edit
// calé sur le beat ; « trop court » → 32 temps, 15 secondes). En boucle : des coupes sèches à chaque temps ou demi-temps, des coups de zoom, des
// flashs, du grain ; un mot ou une dose par temps. Rien de nouveau n'est fabriqué : les images sont les gros plans du
// pot 3D (scripts/3d/pot_video.py, images 1 à 420) et les photos du bouffon validées pour le site.
//
//   node scripts/ads/phonk-edit.mjs <images du pot> <images des casiers>   → public/ads/fools-phonk.mp4 (+ l'image fixe)
//     (les casiers : les images finies de la scène 3D, <dossier>/reprise de scripts/3d/casier-rendu.mjs)
//   BPM=130 : le tempo (130 par défaut, le plus courant en phonk) — à régler sur le son choisi dans TikTok.
//   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger.
//
// Les textes sont ceux du site et de l'étiquette (des noms et des doses, jamais un effet) ; ils restent entre 12 % et
// 80 % de la hauteur. Sans son : on le choisit dans l'appli, et on cale le début de la vidéo sur un temps fort.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const POT = resolve(process.argv[2]), CASIERS = resolve(process.argv[3]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-phonk";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 30;
const BPM = Number(process.env.BPM ?? 130);
const fb = (beat) => Math.round(((beat * 60) / BPM) * FPS);          // l'image où tombe un temps
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const SRC = (f) => resolve(ROOT, "docs/refonte-bouffon/sources", f);
const A = SRC("hero-dark-mobile.jpg"), C = SRC("hero-tirage-mobile.jpg"), D = SRC("pot-avant-serre-net.jpg");

// Les doses, lues dans la formule et écrites comme l'étiquette (« 8 000 mg » → « 8 G »).
const mg = (list, cle) => parseInt(list.find((a) => a.nom.startsWith(cle)).quantite.replace(/\D/g, ""), 10);
const g = (n) => `${String(n / 1000).replace(".", ",")} G`;
const DOSES = {
  citrulline: [g(mg(FORMULE.actifs, "L-citrulline")), "Citrulline · par dose"],
  beta: [g(mg(FORMULE.actifs, "Bêta-alanine")), "Bêta-alanine · par dose"],
  cafeine: [FORMULE.cafeineTotale.toUpperCase(), "Caféine · par dose"],
  dmae: [g(mg(FORMULE.complexe.ingredients, "DMAE")), "DMAE bitartrate · par dose"],
  focus: [g(parseInt(FORMULE.complexe.quantite.replace(/\D/g, ""), 10)), "Complexe Focus · par dose"],
  lion: [g(mg(FORMULE.complexe.ingredients, "Hericium")), "Lion's mane · par dose"],
  mucuna: [`${mg(FORMULE.complexe.ingredients, "Mucuna")} MG`, "Mucuna pruriens · par dose"],
  huperzia: [`${mg(FORMULE.complexe.ingredients, "Huperzia")} MG`, "Huperzia serrata · par dose"],
  genevrier: [`${mg(FORMULE.complexe.ingredients, "Extrait de genévrier")} MG`, "Extrait de genévrier · par dose"],
};

// ---------------------------------------------------------------- le montage, en temps (un temps = 60 / BPM s)
// `img` : un plan du pot ({ pot: première image, step: avance par image }) ou une photo ({ file, cx, cy, w } : le
// centre et la largeur du cadre 9:16, en fractions de la photo). `fx` : punch (coup de zoom), shake (tremblement, en
// pixels), flash (« rose », « blanc »), neg (une image en négatif), split (décalage rouge/bleu). `text` : un calque.
const pot = (from, step = 1, max = 420) => ({ pot: from, step, max });   // `max` : la dernière image du plan, sur laquelle on s'arrête
const photo = (file, cx, cy, w) => ({ file, cx, cy, w });
const casier = (from, step = 1) => ({ casier: from, step });            // les casiers de la scène 3D (44 images)
const BOUCHE = resolve(tmpdir(), "fools-phonk-bouche.png");             // la bouche chromée sur fond noir, fabriquée plus bas
const faces = [photo(C, 0.5, 0.27, 0.5), photo(A, 0.5, 0.27, 0.46), photo(C, 0.5, 0.27, 0.42)];
const CLIPS = [
  // 1re mesure : la bouche qui clignote dans le noir, puis le pot
  { at: 0, len: 2, img: photo(BOUCHE, 0.5, 0.5, 1), fx: { punch: 0.1, strobe: true, beats: true } },
  { at: 2, len: 2, img: pot(6), fx: { punch: 0.18, flash: "rose", shake: 12, beats: true }, text: "nom" },
  // 2e mesure : le bouffon, une image par demi-temps, puis le goût
  { at: 4, len: 0.5, img: faces[0], fx: { punch: 0.12, neg: true, shake: 14 } },
  { at: 4.5, len: 0.5, img: photo(A, 0.5, 0.5, 0.99), fx: { punch: 0.1, flash: "blanc" } },
  { at: 5, len: 0.5, img: photo(D, 0.58, 0.5, 0.7), fx: { punch: 0.12, shake: 12 } },
  { at: 5.5, len: 0.5, img: pot(268), fx: { punch: 0.08, split: true } },
  { at: 6, len: 0.5, img: photo(C, 0.5, 0.5, 1), fx: { punch: 0.12, flash: "rose", shake: 12 } },
  { at: 6.5, len: 0.5, img: faces[1], fx: { punch: 0.08, split: true } },
  { at: 7, len: 1, img: pot(296), fx: { punch: 0.16, flash: "blanc", shake: 10 }, text: "gout" },
  // 3e mesure : une dose par temps
  { at: 8, len: 1, img: pot(66), fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "cafeine" },
  { at: 9, len: 1, img: pot(196), fx: { punch: 0.16, flash: "rose", shake: 12 }, text: "citrulline" },
  { at: 10, len: 1, img: pot(246), fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "beta" },
  { at: 11, len: 0.5, img: faces[2], fx: { punch: 0.1, neg: true } },
  { at: 11.5, len: 0.5, img: photo(BOUCHE, 0.5, 0.5, 0.8), fx: { punch: 0.1, split: true, flash: "rose" } },
  // 4e mesure : le complexe Focus, puis ses ingrédients par demi-temps
  { at: 12, len: 1, img: pot(328), fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "dmae" },
  { at: 13, len: 1, img: pot(398), fx: { punch: 0.16, flash: "rose", shake: 12, split: true }, text: "focus" },
  { at: 14, len: 0.5, img: pot(340), fx: { punch: 0.1, flash: "blanc" }, text: "lion" },
  { at: 14.5, len: 0.5, img: pot(360), fx: { punch: 0.1, split: true }, text: "genevrier" },
  { at: 15, len: 0.5, img: pot(380), fx: { punch: 0.1, flash: "rose" }, text: "mucuna" },
  { at: 15.5, len: 0.5, img: pot(404), fx: { punch: 0.1, split: true }, text: "huperzia" },
  // 5e mesure : le tirage — le casier 001 et sa clé, puis le bouffon aux clés
  { at: 16, len: 1, img: casier(2), fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "unan" },
  { at: 17, len: 1, img: casier(16, 2), fx: { punch: 0.12, shake: 10 }, text: "desalle" },
  { at: 18, len: 0.5, img: photo(C, 0.5, 0.5, 1), fx: { punch: 0.16, flash: "rose", shake: 16 }, text: "offert" },
  { at: 18.5, len: 0.5, img: photo(C, 0.7, 0.3, 0.5), fx: { punch: 0.08, split: true }, text: "offert" },
  { at: 19, len: 1, img: photo(C, 0.58, 0.42, 0.8), fx: { punch: 0.12, flash: "blanc" }, text: "participation" },
  // 6e mesure : tout repasse, une image par quart de temps
  ...Array.from({ length: 16 }, (_, q) => ({
    at: 20 + q * 0.25, len: 0.25,
    img: [pot(24), faces[0], pot(272), photo(A, 0.5, 0.52, 0.6), pot(80), photo(D, 0.58, 0.5, 0.7), casier(30), faces[1], pot(200), photo(C, 0.7, 0.3, 0.5), pot(350), photo(BOUCHE, 0.5, 0.5, 0.8), pot(130), faces[2], pot(310), photo(A, 0.5, 0.5, 0.99)][q],
    fx: { punch: 0.1, ...(q % 4 === 0 ? { flash: q % 8 === 0 ? "blanc" : "rose", shake: 12 } : {}), ...(q % 4 === 2 ? { split: true } : {}), ...(q % 8 === 5 ? { neg: true } : {}) },
  })),
  // 7e mesure : « T'as / cru / quoi ? », une image par demi-temps, puis le pot qui se retourne d'un coup
  { at: 24, len: 0.5, img: photo(A, 0.5, 0.5, 0.99), fx: { punch: 0.14, flash: "blanc", shake: 16 }, text: "tas" },
  { at: 24.5, len: 0.5, img: photo(A, 0.5, 0.52, 0.6), fx: { punch: 0.08 }, text: "tas" },
  { at: 25, len: 0.5, img: photo(C, 0.5, 0.5, 1), fx: { punch: 0.14, flash: "rose", shake: 16 }, text: "cru" },
  { at: 25.5, len: 0.5, img: photo(C, 0.7, 0.3, 0.5), fx: { punch: 0.08, split: true }, text: "cru" },
  { at: 26, len: 0.5, img: photo(D, 0.58, 0.5, 0.7), fx: { punch: 0.14, flash: "blanc", shake: 16 }, text: "quoi" },
  { at: 26.5, len: 0.5, img: faces[2], fx: { punch: 0.1, neg: true }, text: "quoi" },
  { at: 27, len: 1, img: pot(112, 4, 176), fx: { punch: 0.06, split: true } },
  // 8e mesure : le pot de face, le carton
  { at: 28, len: 4, img: pot(178, 1, 192), fx: { punch: 0.2, flash: "blanc", shake: 18, beats: true }, text: "fin" },
];
const TOTAL = fb(32);

// ---------------------------------------------------------------- les textes, dans les polices du site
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
  beta: doseHtml(DOSES.beta),
  dmae: doseHtml(DOSES.dmae),
  focus: doseHtml(DOSES.focus),
  lion: doseHtml(DOSES.lion), genevrier: doseHtml(DOSES.genevrier), mucuna: doseHtml(DOSES.mucuna), huperzia: doseHtml(DOSES.huperzia),
  // Le goût (flavours.ts) ; HERO_TIRAGE : titre et texte
  gout: `<div class="bloc choc" style="top:640px"><h1 class="affiche" style="font-size:230px">Fraise<br><span class="rose">piquante</span></h1></div><div class="bloc" style="top:1090px"><p class="pill" style="font-size:34px">Le goût · Pot de ${FORMULE.poids} · ${FORMULE.doses} doses</p></div>`,
  unan: mot("1 an"), desalle: mot("de salle"), offert: mot("offert.", true),
  participation: `<div class="bloc choc" style="top:660px"><h1 class="affiche rose" style="font-size:${size("offert.", 440)}px">offert.</h1></div>
    <div class="bloc" style="top:1090px"><p class="pill" style="font-size:30px">Chaque pot acheté = 1 participation</p></div>
    <div class="bloc choc" style="top:1180px"><p class="label" style="font-size:21px">Règlement sur foolslabs.com</p></div>`,
  tas: mot("T'as"), cru: mot("cru"), quoi: mot("quoi ?", true),                                                        // HERO.title
  // HERO.title, la bande d'annonce, l'adresse, HERO.legal
  fin: `<div class="bloc" style="top:226px"><h1 class="affiche" style="font-size:136px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1414px"><p class="pill" style="font-size:32px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1492px"><p class="label" style="font-size:24px">foolslabs.com</p></div>
    <div class="bloc" style="top:1534px"><p class="label" style="font-size:15px;opacity:.6">Complément alimentaire · Réservé aux adultes · Contient de la caféine</p></div>`,
};
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
const calques = {};
for (const [id, html] of Object.entries(TEXTES)) {
  const file = resolve(tmpdir(), `fools-phonk-${id}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${html}</div>`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  calques[id] = await page.screenshot({ type: "png", omitBackground: true });
  rmSync(file);
}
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
/** Une image des casiers (900 × 1600, déjà finie), mise à la taille et durcie. */
async function casierFrame(n) {
  // (pas au-delà de la 38e : ensuite la porte laisse voir la salle 3D et son bouffon, refusés)
  const file = resolve(CASIERS, `f${String(Math.max(1, Math.min(38, n))).padStart(4, "0")}.jpg`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  return sharp(file).resize(W, H, { fit: "cover", kernel: "lanczos3" }).linear(1.3, -42).removeAlpha().raw().toBuffer();
}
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
// Le grain (trois tirages qui tournent) et le vignettage, posés sur toutes les images.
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

const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-phonk-apercu") : resolve(tmpdir(), "fools-phonk");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const beatLen = fb(1);
for (const clip of CLIPS) {
  const start = fb(clip.at), end = fb(clip.at + clip.len), n = end - start, fx = clip.fx || {};
  for (let j = 0; j < n; j++) {
    const f = start + j + 1;
    if (ONLY && !ONLY.has(f)) continue;
    // `beats` : le plan dure plusieurs temps, et reprend un petit coup de zoom à chacun.
    const jb = fx.beats ? j - fb(Math.floor(((j / FPS) * BPM) / 60 + 1e-6)) + 0 : j;
    const first = !fx.beats || j < beatLen;
    let data = clip.img.pot !== undefined ? await potFrame(Math.min(clip.img.max, clip.img.pot + j * clip.img.step))
      : clip.img.casier !== undefined ? await casierFrame(clip.img.casier + j * clip.img.step)
      : await photoFrame(clip.img, 1 + 0.05 * (j / Math.max(1, n - 1)));
    if (fx.strobe && Math.floor(j / 3) % 2 === 1 && j < n - 6) data.fill(4);          // il clignote : noir une fois sur deux
    // Le négatif, en gris : celui du rose serait vert.
    if (fx.neg && j === 0) for (let i = 0; i < data.length; i += 3) { const v = 255 - Math.round(0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]); data[i] = data[i + 1] = data[i + 2] = v; }
    if (fx.split && j < 3) data = split(data, 14 - j * 4);
    // Le coup de zoom et le tremblement : on rogne plus serré les premières images, avec un petit écart.
    const hit = Math.max(0, 1 - jb / 5), amp = (first ? fx.punch || 0 : (fx.punch || 0) * 0.3) * hit * hit;
    const z = 1 + amp + (fx.shake && jb < 4 ? 0.03 : 0);
    let img = sharp(data, { raw: { width: W, height: H, channels: 3 } });
    if (z > 1.001) {
      const cw = Math.round(W / z), ch = Math.round(H / z);
      const sh = fx.shake && jb < 4 ? fx.shake * (1 - jb / 4) : 0;
      const left = Math.max(0, Math.min(W - cw, Math.round((W - cw) / 2 + rnd(f) * sh))), top = Math.max(0, Math.min(H - ch, Math.round((H - ch) / 2 + rnd(f + 31) * sh)));
      img = sharp(await img.extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill" }).raw().toBuffer(), { raw: { width: W, height: H, channels: 3 } });
    }
    const layers = [{ input: vignette }];
    if (clip.text) layers.push({ input: calques[clip.text] });
    if (fx.flash && jb < 4) layers.push(veil(fx.flash, (first ? 0.85 : 0.25) * (1 - jb / 4)));
    layers.push({ input: grains[f % 3], blend: "overlay" });
    const out = img.composite(layers);
    const name = resolve(work, `f${String(f).padStart(4, "0")}`);
    if (ONLY) await out.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await out.png({ compressionLevel: 3 }).toFile(`${name}.png`);
  }
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(1)} s, ${BPM} temps par minute, un temps = ${beatLen} images)`);
if (ONLY) { console.log(work); process.exit(0); }

// ---------------------------------------------------------------- le film, par Blender
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const script = resolve(tmpdir(), "fools-phonk-montage.py");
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
