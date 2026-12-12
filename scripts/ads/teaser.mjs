// Le teaser en cinq épisodes pour TikTok (2026-12-07) : cinq vidéos de 4,5 à 5 secondes, une par jour avant la sortie,
// chacune dévoile un morceau de plus.
//   1. la bouche chromée du logo, qui s'allume dans le noir comme un néon, puis s'éteint
//   2. le couvercle au sourire rose, vu de haut — le flanc du pot (le nom, l'étiquette) reste dans l'ombre
//   3. le nom : le gros plan sur « FOOLS » — le bouffon de l'étiquette, juste dessous, reste dans l'ombre
//   4. le bouffon : le masque, la main aux clés, puis le cadre entier — le pot qu'il tient n'est qu'une silhouette noire
//   5. le pot entier, qui se retourne et s'arrête de face : « T'as cru quoi ? », la date, l'adresse
// Les épisodes 1 à 4 ne montrent ni le pot entier de face ni le mot « FOOLS » (sauf le 3, dont c'est le sujet) : les
// caches plus bas (`spot`, `bande`, `SILHOUETTE`) sont là pour ça. Rien n'est fabriqué : le pot 3D (scripts/3d/pot_video.py,
// images 1 à 420), la bouche du logo et les photos validées du bouffon. Chaque épisode finit sur le même carton (0,8 s).
//
//   node scripts/ads/teaser.mjs <images du pot>      → public/ads/fools-teaser-1.mp4 … -5.mp4 (+ une image par épisode)
//   EP=2,4 : seulement ces épisodes.   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger (dossier affiché).
//
// Les textes sont ceux du site (HERO de lib/content/site.ts) et de la bande d'annonce ; ils restent entre 12 % et 80 %
// de la hauteur, à plus de 60 px des bords (le script le vérifie). Sans son : on le choisit dans l'appli.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
if (!process.argv[2]) throw new Error("usage : node scripts/ads/teaser.mjs <images du pot>");
const POT = resolve(process.argv[2]);
const OUT = resolve(ROOT, "public/ads");
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 24;                                    // 24 images/s : la cadence du pot 3D
const FIN = 20;                                                        // le carton de fin : 20 images (0,83 s)
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const SRC = (f) => resolve(ROOT, "docs/refonte-bouffon/sources", f);
const A = SRC("hero-dark-mobile.jpg"), C = SRC("hero-tirage-mobile.jpg");
const EPISODES = (process.env.EP || "1,2,3,4,5").split(",").map(Number);
const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;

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
.tag{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;border:2px solid rgb(242 240 234/.55);border-radius:999px;padding:.32em .8em .32em .94em}
`;
const LEGAL = "Complément alimentaire · Réservé aux adultes · Contient de la caféine";   // HERO.legal
// Le carton commun : HERO.eyebrow, la bande d'annonce, le numéro de l'épisode, HERO.legal.
const fin = (n) => `<div class="bloc" style="top:690px"><p class="label t" style="font-size:30px">N°001 — Pre-Workout</p></div>
  <div class="bloc choc" style="top:752px"><h1 class="affiche t" style="font-size:150px">Sortie en<br><span class="rose">janvier 2027</span></h1></div>
  <div class="bloc" style="top:1060px"><p class="tag t" style="font-size:24px">${n}/5</p></div>
  <div class="bloc" style="top:1492px"><p class="label t" style="font-size:17px;opacity:.6">${LEGAL}</p></div>`;
const TEXTES = {
  fin1: fin(1), fin2: fin(2), fin3: fin(3), fin4: fin(4),
  // Le dernier : HERO.eyebrow et le numéro, HERO.title, la bande d'annonce, l'adresse, HERO.legal — autour du pot.
  fin5: `<div class="bloc" style="top:238px;display:flex;justify-content:space-between;align-items:center;padding:0 72px"><p class="label t" style="font-size:26px">N°001 — Pre-Workout</p><p class="tag t" style="font-size:22px">5/5</p></div>
    <div class="bloc" style="top:298px"><h1 class="affiche t" style="font-size:120px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1372px"><p class="pill t" style="font-size:32px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1460px"><p class="label t" style="font-size:24px">foolslabs.com</p></div>
    <div class="bloc" style="top:1504px"><p class="label t" style="font-size:15px;opacity:.6">${LEGAL}</p></div>`,
};
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
const calques = {};
for (const [id, html] of Object.entries(TEXTES)) {
  const file = resolve(tmpdir(), `fools-teaser-${id}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${html}</div>`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  // La zone sûre de TikTok : 12 % → 80 % de la hauteur, 60 px des bords.
  const box = await page.evaluate(() => [...document.querySelectorAll(".t")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = e.classList.contains("label") || e.classList.contains("affiche") ? r.getBoundingClientRect() : e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom, e.textContent]; }));
  for (const [l, t, r, b, txt] of box) if (l < 60 || r > W - 60 || t < 0.12 * H || b > 0.8 * H) throw new Error(`${id} : « ${txt} » sort de la zone sûre (${Math.round(l)}, ${Math.round(t)} → ${Math.round(r)}, ${Math.round(b)})`);
  const png = await page.screenshot({ type: "png", omitBackground: true });
  // Trois niveaux : le carton arrive en trois images.
  calques[id] = [];
  for (const a of [0.4, 0.75]) calques[id].push(await sharp(png).composite([{ input: Buffer.from([255, 255, 255, Math.round(255 * a)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }]).png().toBuffer());
  calques[id].push(png);
  rmSync(file);
}
await browser.close();

// ---------------------------------------------------------------- les matières
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };   // 0 en a, 1 en b
const raw = (data) => sharp(data, { raw: { width: W, height: H, channels: 3 } });
const noir = () => Buffer.alloc(W * H * 3, 5);

// Les caches du pot : ce qui n'est pas encore dévoilé reste dans l'ombre (on n'efface rien, on n'éclaire pas).
// `spot` : une tache de lumière sur le dessus du couvercle (le flanc, où tourne le nom, est dans le noir).
// `bande` : la lumière s'arrête sous le nom (le bouffon de l'étiquette est dans le noir).
const cache = (fn) => { const m = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = fn(x, y); return m; };
const CACHES = {
  spot: cache((x, y) => 1 - smooth(0.8, 1, Math.hypot((x - 540) / 600, (y - 915) / 420))),
  bande: cache((x, y) => 1 - smooth(1112, 1188, y)),
};
// Le pot : le noir redescendu, comme dans les autres vidéos (« le pot est trop clair »), et un peu plus de contraste.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function potFrame(n, masque) {
  const file = resolve(POT, `f${String(clamp(Math.round(n), 1, 420)).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const m = masque ? CACHES[masque] : null;
  for (let i = 0, p = 0; i < data.length; i += 3, p++) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])] * (m ? m[p] : 1);
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return data;
}

// La bouche chromée du logo sur fond noir, avec le halo d'un néon (la même image, floue, ajoutée par-dessus).
let bouche;
async function boucheFrame(k) {
  if (!bouche) {
    const logo = await sharp(resolve(ROOT, "public/brand/bouche/fools-bouche-chrome.png")).resize({ width: 820, kernel: "lanczos3" }).toBuffer({ resolveWithObject: true });
    const net = await sharp({ create: { width: W, height: H, channels: 3, background: "#000" } }).composite([{ input: logo.data, left: Math.round((W - logo.info.width) / 2), top: 900 - Math.round(logo.info.height / 2) }]).removeAlpha().raw().toBuffer();
    const halo = await raw(net).blur(46).raw().toBuffer();
    bouche = Buffer.alloc(net.length);
    for (let i = 0; i < net.length; i++) bouche[i] = 255 - ((255 - net[i]) * (255 - Math.min(255, halo[i] * 1.5))) / 255;
  }
  const data = noir();
  if (k > 0) for (let i = 0; i < data.length; i++) data[i] = Math.max(5, Math.min(255, bouche[i] * k));
  return data;
}

// Les photos du bouffon. Le pot qu'il tient devient une silhouette noire : il ne se montre qu'au dernier épisode
// (le contour du pot, relevé sur chaque photo, en pixels de la photo ; sur la seconde, seulement le haut du pot : le
// cadrage de la main aux clés ne descend pas plus bas).
const SILHOUETTE = {
  [A]: "M505,1046 C505,988 560,972 640,966 C720,960 830,960 900,968 C960,975 988,990 989,1040 L1046,1806 C1046,1836 960,1850 770,1852 C580,1852 490,1840 487,1814 Z",
  [C]: "M398,1500 L412,1378 L432,1183 C440,1110 452,1082 470,1066 C540,1022 620,1010 700,1010 C800,1010 890,1040 925,1080 C945,1100 950,1125 950,1160 L952,1500 Z",
};
const photos = new Map();
async function photo(file) {
  if (!photos.has(file)) {
    const m = await sharp(file).metadata();
    const layers = SILHOUETTE[file] ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><path d="${SILHOUETTE[file]}" fill="#050505"/></svg>`) }] : [];
    photos.set(file, { m, data: await sharp(file).composite(layers).removeAlpha().raw().toBuffer() });
  }
  return photos.get(file);
}
/** Une photo, cadrée en 9:16 autour de (cx, cy) sur une largeur `w` (en fractions de la photo) ; `push` : on avance.
 *  Plus dure qu'à l'origine. `ombre` : [début, fin], en fractions de la hauteur — le bas du cadre tombe dans le noir. */
async function photoFrame(file, cx, cy, w, push, ombre) {
  const { m, data } = await photo(file);
  const cw = Math.min(m.width, Math.round((m.width * w) / push)), ch = Math.min(m.height, Math.round((cw * H) / W));
  const left = clamp(Math.round(m.width * cx - cw / 2), 0, m.width - cw), top = clamp(Math.round(m.height * cy - ch / 2), 0, m.height - ch);
  const out = await sharp(data, { raw: { width: m.width, height: m.height, channels: 3 } }).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).linear(1.22, -22).raw().toBuffer();
  if (ombre) for (let y = Math.floor(ombre[0] * H); y < H; y++) { const k = 1 - smooth(ombre[0] * H, ombre[1] * H, y); for (let i = y * W * 3, e = i + W * 3; i < e; i++) out[i] = out[i] * k; }
  return out;
}

// ---------------------------------------------------------------- le montage, en images (24 par seconde)
// Un plan : `at`, `len` ; `img(j, n)` rend l'image j du plan ; `zoom` : [début, fin, cx, cy], une avancée lente dans
// l'image (les photos avancent dans leur propre cadrage, plus net ; sous 1, l'image recule sur du noir) ; `fx` : punch (coup de zoom), shake (tremblement,
// en pixels), flash (« rose », « blanc »), split (décalage rouge/bleu), eclair (un flash en cours de plan).
// Un épisode : ses plans, `total`, `affiche` (l'image fixe), et le carton sur les FIN dernières images : l'image
// s'assombrit (`sombre`) et le calque arrive.
const lent = (j, n, a) => 1 + a * (j / Math.max(1, n - 1));
// Le néon : l'intensité de la bouche, image par image — il tousse, s'allume, tient, s'éteint.
const NEON = { 12: 0.35, 15: 0.75, 16: 0.15, 21: 1, 22: 1, 23: 0.1, 24: 0.6, 27: 1, 28: 0.85, 29: 0.3, 80: 0.5, 81: 1, 82: 0.1, 83: 0.7, 85: 0.25 };
const neon = (f) => (f >= 30 && f < 80 ? 1 : NEON[f] ?? 0);
// Le couvercle tourne une demi-seconde puis se pose (images 265 à 277 : au-delà, l'appareil descend vers le nom).
const POSE = [265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 274, 275, 275, 276, 276, 276];
// Le dernier épisode : le pot un peu plus petit que dans les images (0,88), pour laisser le titre et la date respirer.
const RECUL = [0.88, 0.88, 540, 948];
const EP = {
  1: { total: 108, affiche: 60, sombre: 1, clips: [
    { at: 0, len: 30, img: (j) => boucheFrame(neon(j)), fx: { neon: true } },
    { at: 30, len: 50, img: (j) => boucheFrame(1), zoom: [1, 1.06, 540, 900], fx: { punch: 0.1, bourdonne: true } },
    { at: 80, len: 28, img: (j) => boucheFrame(neon(80 + j)), zoom: [1.06, 1.06, 540, 900], fx: { neon: true } },
  ] },
  2: { total: 108, affiche: 70, sombre: 0.16, clips: [
    { at: 0, len: 6, img: noir },
    { at: 6, len: 28, img: () => potFrame(265, "spot"), zoom: [1.4, 1.5, 540, 950], fx: { punch: 0.14, flash: "rose", shake: 12 } },
    { at: 34, len: 74, img: (j) => potFrame(POSE[j] ?? 277, "spot"), zoom: [1, 1.1, 540, 930], fx: { punch: 0.14, flash: "blanc", shake: 10, split: true } },
  ] },
  3: { total: 108, affiche: 80, sombre: 0.08, clips: [
    { at: 0, len: 6, img: noir },
    // deux éclats du nom dans le noir, puis le plan
    { at: 6, len: 3, img: () => potFrame(20, "bande"), zoom: [1.8, 1.8, 400, 1000], fx: { split: true } },
    { at: 9, len: 3, img: noir },
    { at: 12, len: 3, img: () => potFrame(44, "bande"), zoom: [1.8, 1.8, 700, 1000], fx: { split: true } },
    { at: 15, len: 3, img: noir },
    { at: 18, len: 90, img: (j) => potFrame(Math.min(60, 1 + j), "bande"), zoom: [1, 1.12, 540, 940], n: 70, fx: { punch: 0.16, flash: "rose", shake: 12 } },
  ] },
  4: { total: 108, affiche: 80, sombre: 0.16, clips: [
    { at: 0, len: 4, img: noir },
    { at: 4, len: 22, img: (j, n) => photoFrame(A, 0.5, 0.28, 0.36, lent(j, n, 0.05), [0.7, 0.8]), fx: { punch: 0.14, flash: "blanc", shake: 14 } },                // le masque
    { at: 26, len: 18, img: (j, n) => photoFrame(C, 0.77, 0.265, 0.46, lent(j, n, 0.05)), fx: { punch: 0.1, split: true, shake: 8 } },                // la main aux clés
    { at: 44, len: 64, img: (j, n) => photoFrame(A, 0.5, 0.5, 0.99, lent(j, n, 0.1)), fx: { punch: 0.16, flash: "rose", shake: 16, eclair: { at: 24, c: "blanc", a: 0.6 } } },   // le cadre entier
  ] },
  5: { total: 120, affiche: 119, fin: 48, sombre: 1, clips: [
    { at: 0, len: 4, img: noir },
    { at: 4, len: 68, img: (j) => potFrame(111 + j), zoom: RECUL, fx: { punch: 0.12, flash: "rose", split: true } },                                              // le demi-tour, à sa vitesse
    { at: 72, len: 48, img: (j) => potFrame(Math.min(192, 178 + j)), zoom: RECUL, fx: { punch: 0.2, flash: "blanc", shake: 18 } },                                // de face
  ] },
};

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
  for (let i = 0; i < n.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; n[i] = n[i + 1] = n[i + 2] = v; n[i + 3] = Math.floor(Math.random() * 30); }
  grains.push(await sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer());
}
const vignette = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="52%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".7"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`)).png().toBuffer();
const FLASH = { rose: { r: 255, g: 46, b: 147 }, blanc: { r: 255, g: 255, b: 255 } };
const veil = (c, a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...FLASH[c], alpha: a } } } });
const rnd = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };   // −1 à 1, stable

mkdirSync(OUT, { recursive: true });
const apercu = resolve(process.env.SORTIE || tmpdir(), "fools-teaser-apercu");
if (ONLY) { rmSync(apercu, { recursive: true, force: true }); mkdirSync(apercu, { recursive: true }); }
for (const ep of EPISODES) {
  const { total, clips, affiche, sombre } = EP[ep], debutFin = total - (EP[ep].fin ?? FIN);
  const work = resolve(tmpdir(), `fools-teaser-${ep}`);
  if (!ONLY) { rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true }); }
  for (const clip of clips) {
    const fx = clip.fx || {}, n = clip.n ?? clip.len;
    for (let j = 0; j < clip.len; j++) {
      const f = clip.at + j;                                             // l'image dans l'épisode, à partir de 0
      if (ONLY && !ONLY.has(f + 1)) continue;
      let data = await clip.img(j, clip.len);
      if (fx.bourdonne) { const k = 1 + 0.035 * rnd(f); for (let i = 0; i < data.length; i++) data[i] = Math.min(255, data[i] * k); }   // le néon vibre un peu
      if (fx.neon && neon(f) > 0 && neon(f) < 1) data = split(data, 10);                 // quand il tousse, les couleurs se décalent
      if (fx.split && j < 3) data = split(data, 14 - j * 4);
      // L'avancée lente, le coup de zoom et le tremblement : on rogne, on remet à la taille.
      const [z0, z1, cx, cy] = clip.zoom || [1, 1, W / 2, H / 2];
      const hit = Math.max(0, 1 - j / 5), tremble = fx.shake && j < 4;
      const z = (z0 + (z1 - z0) * Math.min(1, j / Math.max(1, n - 1))) * (1 + (fx.punch || 0) * hit * hit + (tremble ? 0.03 : 0));
      const sh = tremble ? fx.shake * (1 - j / 4) : 0;
      if (z < 0.999) {
        // plus petit que le cadre : l'image recule autour de (cx, cy), le reste est noir (le fond du pot l'est déjà)
        const w2 = Math.round(W * z), h2 = Math.round(H * z);
        const left = clamp(Math.round(cx * (1 - z) + rnd(f + ep) * sh), 0, W - w2), top = clamp(Math.round(cy * (1 - z) + rnd(f + ep + 31) * sh), 0, H - h2);
        data = await raw(data).resize(w2, h2, { fit: "fill", kernel: "lanczos3" }).extend({ left, top, right: W - w2 - left, bottom: H - h2 - top, background: "#000" }).raw().toBuffer();
      } else if (z > 1.001) {
        const cw = Math.round(W / z), ch = Math.round(H / z);
        const left = clamp(Math.round(cx - cw / 2 + rnd(f + ep) * sh), 0, W - cw), top = clamp(Math.round(cy - ch / 2 + rnd(f + ep + 31) * sh), 0, H - ch);
        data = await raw(data).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).raw().toBuffer();
      }
      // Le carton de fin : l'image s'assombrit en trois images, le texte arrive avec.
      const k = f - debutFin;
      if (k >= 0 && sombre < 1) { const s = 1 + (sombre - 1) * Math.min(1, (k + 1) / 3); for (let i = 0; i < data.length; i++) data[i] = data[i] * s; }
      const layers = [{ input: vignette }];
      if (k >= 0) layers.push({ input: calques[`fin${ep}`][Math.min(2, k)] });
      if (fx.flash && j < 4) layers.push(veil(fx.flash, 0.85 * (1 - j / 4)));
      if (fx.eclair && j >= fx.eclair.at && j < fx.eclair.at + 3) layers.push(veil(fx.eclair.c, fx.eclair.a * (1 - (j - fx.eclair.at) / 3)));
      layers.push({ input: grains[f % 3], blend: "overlay" });
      const out = raw(data).composite(layers);
      const name = `f${String(f + 1).padStart(4, "0")}`;
      if (ONLY) await out.jpeg({ quality: 88 }).toFile(resolve(apercu, `ep${ep}-${name}.jpg`)); else await out.png({ compressionLevel: 3 }).toFile(resolve(work, `${name}.png`));
    }
  }
  console.log(`  épisode ${ep} : ${total} images (${(total / FPS).toFixed(2)} s), carton à l'image ${debutFin + 1}`);
  if (ONLY) continue;

  // ---------------------------------------------------------------- le film, par Blender
  const mp4 = resolve(OUT, `fools-teaser-${ep}.mp4`);
  const script = resolve(tmpdir(), `fools-teaser-${ep}-montage.py`);
  writeFileSync(script, `
import bpy, os
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = ${W}, ${H}, 100
scene.render.fps, scene.frame_start, scene.frame_end = ${FPS}, 1, ${total}
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
se = scene.sequence_editor_create()
strips = se.strips if hasattr(se, "strips") else se.sequences
files = sorted(f for f in os.listdir(${JSON.stringify(work)}) if f.endswith(".png"))
assert len(files) == ${total}, len(files)
strip = strips.new_image(name="film", filepath=os.path.join(${JSON.stringify(work)}, files[0]), channel=1, frame_start=1)
for f in files[1:]:
    strip.elements.append(f)
img = scene.render.image_settings
if hasattr(img, "media_type"):
    img.media_type = "VIDEO"
img.file_format = "FFMPEG"
ff = scene.render.ffmpeg
ff.format, ff.codec = "MPEG4", "H264"
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "HIGH", "GOOD", 12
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
  await sharp(resolve(work, `f${String(affiche + 1).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `fools-teaser-${ep}.jpg`));
  rmSync(work, { recursive: true, force: true });
  console.log(`✓ ${mp4}`);
}
if (ONLY) console.log(apercu);
