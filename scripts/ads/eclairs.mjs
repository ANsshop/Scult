// « Les éclairs » — trois vidéos TikTok de 4,5 à 5 secondes (2026-12-17 : « faudrait qu'on fasse d'autres vidéos créa
// pour TikTok » → trois montages, sans crédits, dans le style des teasers ; un par sujet : les chiffres, le produit,
// le fou). Même grammaire que scripts/ads/teaser.mjs : du noir, une idée, des coupes sèches, un carton de fin.
//   520 : un compteur rose monte de 0 à 520 dans le noir ; quand il s'arrête, le gros plan de l'étiquette
//         « Caféine 520 mg » arrive derrière lui. Carton : la date de sortie.
//   dos : le pot, de face, se retourne ; coupe sur le dos de l'étiquette À PLAT (le tableau par dose, celui de la
//         fiche produit depuis le 17 déc.). Carton : « Chaque dosage est écrit sur le pot. »
//   fou : la nouvelle tête du bouffon (validée le 8 déc.) — la fissure rose en très gros plan, les clés dans le
//         sous-sol, la lumière s'allume (la pièce blanche), le banc, puis le pot tendu. Carton : « T'as cru quoi ? »
// Rien n'est fabriqué : le pot 3D (scripts/3d/pot_video.py, images 61 à 192), le panneau du dos
// (docs/3d/bouffon/textures/dos.jpg) et les photos validées du site. Une seule coupe noir → blanc dans « fou », pas
// de clignotement : au-delà de trois éclairs par seconde, une vidéo gêne les personnes photosensibles.
//
//   node scripts/ads/eclairs.mjs <images du pot>     → public/ads/fools-eclair-520.mp4, -dos.mp4, -fou.mp4 (+ une image chacune)
//   VIDEO=520,fou : seulement celles-là.   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger (dossier affiché).
//
// Les textes sont ceux du site et de l'étiquette (un nom, une dose, une date — jamais un effet) ; ils restent entre
// 12 % et 80 % de la hauteur, à plus de 60 px des bords (le script le vérifie). Sans son : on le choisit dans l'appli.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
if (!process.argv[2]) throw new Error("usage : node scripts/ads/eclairs.mjs <images du pot>");
const POT = resolve(process.argv[2]);
const OUT = resolve(ROOT, "public/ads");
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 24;                                    // 24 images/s : la cadence du pot 3D
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const SRC = (f) => resolve(ROOT, "docs/refonte-bouffon/sources", f);
const A = SRC("hero-dark-mobile.jpg"), C = SRC("hero-tirage-mobile.jpg"), CB = SRC("hero-tirage-blanc-mobile.jpg"), D = SRC("pot-avant-serre-net.jpg"), E = SRC("tirage-scene.jpg");
const VIDEOS = (process.env.VIDEO || "520,dos,fou").split(",");
const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;

// ---------------------------------------------------------------- les textes : lus sur le site, jamais réécrits
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const [, CAFEINE, UNITE] = FORMULE.cafeineTotale.match(/^(\d+)\s*(\D+)$/);            // « 520 mg » → 520, mg
const lu = (file, phrase) => { if (!readFileSync(resolve(ROOT, file), "utf8").includes(phrase)) throw new Error(`« ${phrase} » n'est plus dans ${file} : mettre ce script à jour`); return phrase; };
const ECRIT = lu("src/components/site/ProductPage.tsx", "Chaque dosage est écrit sur le pot.");
const LEGAL = lu("src/lib/content/site.ts", "Complément alimentaire · Réservé aux adultes · Contient de la caféine");   // HERO.legal
lu("src/lib/content/site.ts", 'title: { main: "T\'as cru", accent: "quoi ?" }');                                          // HERO.title
lu("src/lib/content/site.ts", "de caféine par dose");                                                                    // HERO.badge
const SORTIE = "Sortie en janvier 2027";                                                                                // la bande d'annonce du site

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
const legal = `<div class="bloc" style="top:1492px"><p class="label t" style="font-size:17px;opacity:.6">${LEGAL}</p></div>`;
const compteur = (v) => `<div class="bloc choc" style="top:${process.env.COMPTEUR_Y ?? 330}px"><h1 class="affiche rose t" style="font-size:430px;font-variant-numeric:tabular-nums">${v}<span style="font-size:.36em;margin-left:.1em">${UNITE}</span></h1></div>`;
const TEXTES = {
  // Le compteur arrêté, avec la suite de la pastille du hero (HERO.badge) et le détail de l'étiquette.
  arret: `${compteur(CAFEINE)}<div class="bloc" style="top:${Number(process.env.COMPTEUR_Y ?? 330) + 400}px"><p class="pill t" style="font-size:34px">de caféine par dose</p></div>`,
  fin520: `<div class="bloc" style="top:690px"><p class="label t" style="font-size:30px">N°001 — Pre-Workout</p></div>
    <div class="bloc choc" style="top:752px"><h1 class="affiche t" style="font-size:150px">Sortie en<br><span class="rose">janvier 2027</span></h1></div>${legal}`,
  findos: `<div class="bloc" style="top:520px"><p class="label t" style="font-size:30px">N°001 — Pre-Workout</p></div>
    <div class="bloc choc" style="top:590px;padding:0 70px"><h1 class="affiche t" style="font-size:132px">Chaque dosage<br>est écrit<br><span class="rose">sur le pot.</span></h1></div>
    <div class="bloc" style="top:1030px"><p class="pill t" style="font-size:32px">${SORTIE}</p></div>
    <div class="bloc" style="top:1120px"><p class="label t" style="font-size:24px">foolslabs.com</p></div>${legal}`,
  finfou: `<div class="bloc choc" style="top:${process.env.FOU_Y ?? 256}px"><h1 class="affiche t" style="font-size:118px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1372px"><p class="pill t" style="font-size:32px">${SORTIE}</p></div>
    <div class="bloc" style="top:1460px"><p class="label t choc" style="font-size:24px">foolslabs.com</p></div>
    <div class="bloc" style="top:1504px"><p class="label t" style="font-size:15px;opacity:.7">${LEGAL}</p></div>`,
};
if (ECRIT !== "Chaque dosage est écrit sur le pot.") throw new Error("la phrase du carton « dos » a changé");
// Le compteur : il part vite et freine sur 520 (36 images).
const COMPTE = 36;
const valeur = (j) => Math.round(Number(CAFEINE) * (1 - Math.pow(1 - Math.min(1, (j + 1) / COMPTE), 2.6)));
for (let j = 0; j < COMPTE; j++) TEXTES[`c${valeur(j)}`] = compteur(valeur(j));

const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
const calques = {};
const voile = (png, a) => sharp(png).composite([{ input: Buffer.from([255, 255, 255, Math.round(255 * a)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: "dest-in" }]).png().toBuffer();
for (const [id, html] of Object.entries(TEXTES)) {
  const file = resolve(tmpdir(), `fools-eclair-${id}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${html}</div>`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(/^c\d/.test(id) ? 30 : 120);
  // La zone sûre de TikTok : 12 % → 80 % de la hauteur, 60 px des bords.
  const box = await page.evaluate(() => [...document.querySelectorAll(".t")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = e.classList.contains("label") || e.classList.contains("affiche") ? r.getBoundingClientRect() : e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom, e.textContent]; }));
  for (const [l, t, r, b, txt] of box) if (l < 60 || r > W - 60 || t < 0.12 * H || b > 0.8 * H) throw new Error(`${id} : « ${txt} » sort de la zone sûre (${Math.round(l)}, ${Math.round(t)} → ${Math.round(r)}, ${Math.round(b)})`);
  const png = await page.screenshot({ type: "png", omitBackground: true });
  // Trois niveaux : un texte arrive en trois images (le compteur, lui, est là d'un coup).
  calques[id] = /^c\d/.test(id) ? [png, png, png] : [await voile(png, 0.4), await voile(png, 0.75), png];
  rmSync(file);
}
await browser.close();

// ---------------------------------------------------------------- les matières
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const raw = (data) => sharp(data, { raw: { width: W, height: H, channels: 3 } });
const noir = () => Buffer.alloc(W * H * 3, 5);

// Le pot : le noir redescendu, comme dans les autres vidéos (« le pot est trop clair »), et un peu plus de contraste.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function potFrame(n) {
  const file = resolve(POT, `f${String(clamp(Math.round(n), 61, 192)).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return data;
}

// Le dos de l'étiquette à plat : la colonne du tableau par dose (les 924 px de gauche du panneau, comme sur la fiche
// produit — scripts/bouffon-images.mjs), posée sur le noir du panneau, dans la zone sûre.
let dos;
async function dosFrame() {
  if (!dos) {
    const col = await sharp(resolve(ROOT, "docs/3d/bouffon/textures/dos.jpg")).extract({ left: 0, top: 0, width: 924, height: 1238 }).resize({ width: 980, kernel: "lanczos3" }).toBuffer({ resolveWithObject: true });
    dos = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 20, g: 20, b: 20 } } }).composite([{ input: col.data, left: Math.round((W - col.info.width) / 2), top: 236 }]).removeAlpha().raw().toBuffer();
  }
  return Buffer.from(dos);
}

// Les photos du bouffon, cadrées en 9:16 autour de (cx, cy) sur une largeur `w` (en fractions de la photo) ; `push` :
// on avance. Un peu plus dures qu'à l'origine, comme dans les teasers.
const photos = new Map();
async function photoFrame(file, cx, cy, w, push = 1) {
  if (!photos.has(file)) { const m = await sharp(file).metadata(); photos.set(file, { m, data: await sharp(file).removeAlpha().raw().toBuffer() }); }
  const { m, data } = photos.get(file);
  const ch = Math.min(m.height, Math.round((m.width * w * H) / W / push)), cw = Math.round((ch * W) / H);     // jamais déformée
  const left = clamp(Math.round(m.width * cx - cw / 2), 0, m.width - cw), top = clamp(Math.round(m.height * cy - ch / 2), 0, m.height - ch);
  return sharp(data, { raw: { width: m.width, height: m.height, channels: 3 } }).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).linear(1.22, -22).raw().toBuffer();
}

// ---------------------------------------------------------------- le montage, en images (24 par seconde)
// Un plan : `at`, `len` ; `img(j, n)` rend l'image j du plan ; `zoom` : [début, fin, cx, cy] ; `texte(j)` : le calque
// posé sur le plan (hors carton) ; `fx` : punch (coup de zoom), shake (tremblement, en pixels), flash (« rose »,
// « blanc »), split (décalage rouge/bleu). Une vidéo : ses plans, `total`, `affiche` (l'image fixe), `fin` (le nombre
// d'images du carton) et `sombre` (ce qu'il reste de l'image sous le carton).
const lent = (j, n, a) => 1 + a * (j / Math.max(1, n - 1));
const FILMS = {
  520: { total: 110, affiche: 70, fin: 20, sombre: 0.12, clips: [
    { at: 0, len: 4, img: noir },
    { at: 4, len: COMPTE, img: noir, texte: (j) => calques[`c${valeur(j)}`][2] },
    { at: 4 + COMPTE, len: 70, img: (j) => potFrame(61 + Math.min(49, j)), texte: (j) => calques.arret[j < 2 ? 2 : 2], fx: { punch: 0.16, flash: "rose", shake: 14 } },
  ] },
  dos: { total: 122, affiche: 121, fin: 30, sombre: 0.04, clips: [
    { at: 0, len: 4, img: noir },
    { at: 4, len: 46, img: (j) => potFrame(180 - 1.5 * j), zoom: [1.3, 1.3, 540, 930], fx: { punch: 0.12, flash: "rose", split: true } },            // de face, il se retourne
    { at: 50, len: 72, img: dosFrame, zoom: [1, 1.05, 540, 900], n: 42, fx: { punch: 0.14, flash: "blanc", shake: 10 } },   // le dos, à plat
  ] },
  fou: { total: 118, affiche: 117, fin: 30, sombre: 0.62, clips: [
    { at: 0, len: 4, img: noir },
    { at: 4, len: 22, img: (j, n) => photoFrame(A, 0.52, 0.305, 0.3, lent(j, n, 0.06)), fx: { punch: 0.14, flash: "rose", shake: 14 } },      // la fissure
    { at: 26, len: 12, img: (j, n) => photoFrame(C, 0.63, 0.33, 0.7, lent(j, n, 0.04)), fx: { punch: 0.1, split: true, shake: 8 } },          // les clés, dans le sous-sol
    { at: 38, len: 16, img: (j, n) => photoFrame(CB, 0.63, 0.33, 0.7, lent(j, n, 0.04)), fx: { punch: 0.06, flash: "blanc" } },               // la lumière s'allume
    { at: 54, len: 16, img: (j, n) => photoFrame(E, 0.58, 0.5, 0.7, lent(j, n, 0.05)), fx: { punch: 0.12, split: true, shake: 10 } },         // le banc
    { at: 70, len: 48, img: (j, n) => photoFrame(D, 0.56, 0.5, 0.7, lent(j, n, 0.08)), fx: { punch: 0.16, flash: "rose", shake: 16 } },       // le pot tendu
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
const apercu = resolve(process.env.SORTIE || tmpdir(), "fools-eclairs-apercu");
if (ONLY) { rmSync(apercu, { recursive: true, force: true }); mkdirSync(apercu, { recursive: true }); }
for (const id of VIDEOS) {
  const film = FILMS[id];
  if (!film) throw new Error(`vidéo inconnue : ${id}`);
  const { total, clips, affiche, sombre, fin } = film, debutFin = total - fin;
  const work = resolve(tmpdir(), `fools-eclair-${id}`);
  if (!ONLY) { rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true }); }
  for (const clip of clips) {
    const fx = clip.fx || {}, n = clip.n ?? clip.len;
    for (let j = 0; j < clip.len; j++) {
      const f = clip.at + j;                                             // l'image dans la vidéo, à partir de 0
      if (ONLY && !ONLY.has(f + 1)) continue;
      let data = await clip.img(j, clip.len);
      if (fx.split && j < 3) data = split(data, 14 - j * 4);
      // L'avancée lente, le coup de zoom et le tremblement : on rogne, on remet à la taille.
      const [z0, z1, cx, cy] = clip.zoom || [1, 1, W / 2, H / 2];
      const hit = Math.max(0, 1 - j / 5), tremble = fx.shake && j < 4;
      const z = (z0 + (z1 - z0) * Math.min(1, j / Math.max(1, n - 1))) * (1 + (fx.punch || 0) * hit * hit + (tremble ? 0.03 : 0));
      const sh = tremble ? fx.shake * (1 - j / 4) : 0;
      if (z > 1.001) {
        const cw = Math.round(W / z), ch = Math.round(H / z);
        const left = clamp(Math.round(cx - cw / 2 + rnd(f + 7) * sh), 0, W - cw), top = clamp(Math.round(cy - ch / 2 + rnd(f + 38) * sh), 0, H - ch);
        data = await raw(data).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).raw().toBuffer();
      }
      // Le carton de fin : l'image s'assombrit en trois images, le texte arrive avec ; le texte du plan s'en va.
      const k = f - debutFin;
      if (k >= 0 && sombre < 1) { const s = 1 + (sombre - 1) * Math.min(1, (k + 1) / 3); for (let i = 0; i < data.length; i++) data[i] = data[i] * s; }
      const layers = [{ input: vignette }];
      if (clip.texte && k < 0) layers.push({ input: clip.texte(j) });
      if (k >= 0) layers.push({ input: calques[`fin${id}`][Math.min(2, k)] });
      if (fx.flash && j < 4) layers.push(veil(fx.flash, 0.85 * (1 - j / 4)));
      layers.push({ input: grains[f % 3], blend: "overlay" });
      const out = raw(data).composite(layers);
      const name = `f${String(f + 1).padStart(4, "0")}`;
      if (ONLY) await out.jpeg({ quality: 88 }).toFile(resolve(apercu, `${id}-${name}.jpg`)); else await out.png({ compressionLevel: 3 }).toFile(resolve(work, `${name}.png`));
    }
  }
  console.log(`  ${id} : ${total} images (${(total / FPS).toFixed(2)} s), carton à l'image ${debutFin + 1}`);
  if (ONLY) continue;

  // ---------------------------------------------------------------- le film, par Blender
  const mp4 = resolve(OUT, `fools-eclair-${id}.mp4`);
  const script = resolve(tmpdir(), `fools-eclair-${id}-montage.py`);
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
  await sharp(resolve(work, `f${String(affiche + 1).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `fools-eclair-${id}.jpg`));
  rmSync(work, { recursive: true, force: true });
  console.log(`✓ ${mp4}`);
}
if (ONLY) console.log(apercu);
