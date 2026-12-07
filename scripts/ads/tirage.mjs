// « Le tirage seul » pour TikTok (2026-12-07) : 7 à 8 secondes qui n'annoncent que le tirage au sort — un an de salle
// offert, une participation par pot acheté. Rien de nouveau n'est fabriqué : les 44 images des casiers (la clé à
// l'étiquette rose tourne dans la serrure du 001), la photo sombre du bouffon aux clés, le pot 3D de face.
//
//   node scripts/ads/tirage.mjs <images du pot> <images des casiers>   → public/ads/fools-tirage.mp4 (+ l'image fixe)
//   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger (SORTIE=<dossier> : où les poser).
//
// Les textes du tirage sont lus dans HERO_TIRAGE (src/lib/content/site.ts) et repris à la lettre : aucune condition,
// date ou valeur n'est ajoutée ici. Ils restent entre 12 % et 80 % de la hauteur, et chacun ne vit que sur son plan.
// Sans son : on le choisit dans l'appli.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
if (!process.argv[2] || !process.argv[3]) throw new Error("usage : node scripts/ads/tirage.mjs <images du pot> <images des casiers>");
const POT = resolve(process.argv[2]), CASIERS = resolve(process.argv[3]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-tirage";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 24;
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const PHOTO = resolve(ROOT, "docs/refonte-bouffon/sources/hero-tirage-mobile.jpg");   // le bouffon aux clés, la version sombre

// ---------------------------------------------------------------- les textes : HERO_TIRAGE, à la lettre
const site = readFileSync(resolve(ROOT, "src/lib/content/site.ts"), "utf8");
const bloc = site.slice(site.indexOf("export const HERO_TIRAGE = {")).split("\n};")[0];
const lire = (re, quoi) => { const m = bloc.match(re); if (!m) throw new Error(`HERO_TIRAGE a changé : ${quoi} introuvable`); return m.slice(1); };
const [BADGE] = lire(/^\s*badge: "([^"]+)"/m, "badge");
const [TITRE, ACCENT] = lire(/^\s*title: \{ main: "([^"]+)", accent: "([^"]+)" \}/m, "title");
const [TEXTE] = lire(/^\s*text: "([^"]+)"/m, "text");
const PHRASES = TEXTE.match(/[^.]+\./g).map((s) => s.trim());
if (PHRASES.length !== 2 || PHRASES.join(" ") !== TEXTE) throw new Error("HERO_TIRAGE.text a changé : revoir le découpage en deux phrases");
const html = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// ---------------------------------------------------------------- le montage (en images, à 24 images/s)
// casier : la clé tourne, la porte s'entrouvre — on s'arrête à l'image 38, avant que l'ouverture ne montre la salle 3D
//   (refusée le 2026-12-07) ; un peu ralenti. cles : le détail des clés dans le poing. bouffon : le cadre entier, lente
//   avancée. fin : le pot de face (images 179 à 192), un peu réduit pour laisser la place aux mentions.
const PLANS = [
  { id: "casier", count: 46 },
  { id: "cles", count: 26 },
  { id: "bouffon", count: 56 },
  { id: "fin", count: 60 },
];
let cursor = 0;
for (const p of PLANS) { p.start = cursor + 1; cursor += p.count; p.end = cursor; }
const TOTAL = cursor;
const plan = (id) => PLANS.find((p) => p.id === id);
const CASIER_FIN = 38, TITRE_A = 12, PHRASE2_A = 24;

const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.voile{position:absolute;inset:0 0 auto 0;height:640px;background:linear-gradient(180deg,rgb(0 0 0/.92) 0%,rgb(0 0 0/.8) 62%,transparent 100%)}
.voile.bas{inset:auto 0 0 0;height:1040px;background:linear-gradient(0deg,rgb(0 0 0/.96) 0%,rgb(0 0 0/.93) 62%,transparent 100%)}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.86}
.choc{text-shadow:0 0 60px rgb(0 0 0/.95),0 8px 0 rgb(0 0 0/.85),0 0 14px rgb(0 0 0/.9)}
.ombre{text-shadow:0 4px 26px rgb(0 0 0/.8),0 2px 4px rgb(0 0 0/.7)}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
`;
// `from`/`to` : les images du film où le calque est à l'écran — toujours à l'intérieur d'un seul plan.
const c = plan("casier"), k = plan("cles"), b = plan("bouffon"), fin = plan("fin");
const [un, ...reste] = TITRE.split(" ");                                   // « 1 an » / « de salle », sur deux lignes
const coupe = `${html([un, reste[0]].join(" "))}<br>${html(reste.slice(1).join(" "))}`;
const TITRES = [
  // 1. le casier : le badge, puis le titre
  { from: c.start, to: c.end, html: `<div class="bloc" style="top:500px"><p class="pill" style="font-size:36px">${html(BADGE)}</p></div>` },
  { from: c.start + TITRE_A, to: c.end, html: `<div class="bloc choc" style="top:612px"><h1 class="affiche" style="font-size:228px">${coupe}</h1></div>` },
  // 2. les clés : l'accent du titre, en énorme
  { from: k.start, to: k.end, html: `<div class="voile bas"></div><div class="bloc choc" style="top:1080px"><h1 class="affiche rose" style="font-size:330px">${html(ACCENT)}</h1></div>` },
  // 2 bis. le bouffon en entier : les deux phrases du texte, l'une après l'autre
  { from: b.start, to: b.end, html: `<div class="voile"></div>` },
  { from: b.start + 2, to: b.end, html: `<div class="bloc" style="top:238px"><p class="pill" style="font-size:31px">${html(PHRASES[0])}</p></div>` },
  { from: b.start + PHRASE2_A, to: b.end, html: `<div class="bloc ombre" style="top:338px;padding:0 70px"><h2 class="affiche" style="font-size:74px;line-height:.92">${html(PHRASES[1]).replace(" dans ", "<br>dans ")}</h2></div>` },
  // 3. le carton : le rappel du titre, le règlement, la sortie, l'adresse, la ligne légale
  { from: fin.start, to: fin.end, html: `<div class="bloc" style="top:232px"><h1 class="affiche" style="font-size:128px">${html(TITRE)}<br><span class="rose">${html(ACCENT)}</span></h1></div>
    <div class="bloc" style="top:478px"><p class="label" style="font-size:29px">Règlement sur foolslabs.com</p></div>
    <div class="bloc" style="top:1318px"><p class="pill" style="font-size:32px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1416px"><p class="label" style="font-size:30px;font-weight:700">foolslabs.com</p></div>
    <div class="bloc" style="top:1490px"><p class="label" style="font-size:17px;opacity:.72">Complément alimentaire · Réservé aux adultes · Contient de la caféine</p></div>` },
];
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
for (const [i, t] of TITRES.entries()) {
  const file = resolve(tmpdir(), `fools-tirage-titre-${i}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${t.html}</div>`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  t.png = await page.screenshot({ type: "png", omitBackground: true });
  rmSync(file);
}
await browser.close();

// ---------------------------------------------------------------- les images
const raw = { raw: { width: W, height: H, channels: 3 } };
/** Une image des casiers (900 × 1600, déjà finie), mise à la taille et durcie pour rester dans le ton sombre. */
async function casierFrame(n) {
  const file = resolve(CASIERS, `f${String(Math.max(1, Math.min(CASIER_FIN, n))).padStart(4, "0")}.jpg`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  return sharp(file).resize(W, H, { fit: "cover", kernel: "lanczos3" }).linear(1.42, -68).sharpen({ sigma: 0.6 }).removeAlpha().raw().toBuffer();
}
// La photo : un cadre 9:16 de largeur `w` (fraction de la photo) centré sur (cx, cy) ; `push` : on avance pendant le
// plan, vers le point (ax, ay) du cadre. Plus dure qu'à l'origine, et jamais floue : un léger accentuage après la mise
// à la taille.
const meta = await sharp(PHOTO).metadata();
async function photoFrame({ cx, cy, w, ax = 0.5, ay = 0.5 }, push) {
  const cw0 = Math.min(meta.width, Math.round(meta.width * w)), ch0 = Math.min(meta.height, Math.round((cw0 * H) / W));
  const left0 = Math.max(0, Math.min(meta.width - cw0, Math.round(meta.width * cx - cw0 / 2))), top0 = Math.max(0, Math.min(meta.height - ch0, Math.round(meta.height * cy - ch0 / 2)));
  const cw = Math.round(cw0 / push), ch = Math.round(ch0 / push);
  const left = left0 + Math.round((cw0 - cw) * ax), top = top0 + Math.round((ch0 - ch) * ay);
  return sharp(PHOTO).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).linear(1.22, -22).sharpen({ sigma: 0.7 }).removeAlpha().raw().toBuffer();
}
// Le pot : le noir redescendu, comme dans les autres vidéos (« le pot est trop clair »), sur la luminosité seule. Puis
// réduit d'un bloc (même rapport en largeur et en hauteur : il n'est pas déformé) et posé sur le noir.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
const POT_ECHELLE = 0.8, POT_HAUT = 168;
async function potFrame(n) {
  const file = resolve(POT, `f${String(n).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const g = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * g; data[i + 1] = data[i + 1] * g; data[i + 2] = data[i + 2] * g;
  }
  const pw = Math.round(W * POT_ECHELLE), ph = Math.round(H * POT_ECHELLE);
  const petit = await sharp(data, raw).resize(pw, ph, { kernel: "lanczos3" }).png().toBuffer();
  return sharp({ create: { width: W, height: H, channels: 3, background: "#000" } }).composite([{ input: petit, left: Math.round((W - pw) / 2), top: POT_HAUT }]).removeAlpha().raw().toBuffer();
}
// Le grain (trois tirages qui tournent) et le vignettage, posés sur toutes les images.
const grains = [];
for (let g = 0; g < 3; g++) {
  const n = Buffer.alloc(W * H * 4);
  for (let i = 0; i < n.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; n[i] = n[i + 1] = n[i + 2] = v; n[i + 3] = Math.floor(Math.random() * 26); }
  grains.push(await sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer());
}
const vignette = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".62"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`)).png().toBuffer();
const FLASH = { rose: { r: 255, g: 46, b: 147 }, blanc: { r: 255, g: 255, b: 255 } };
const veil = (col, a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...FLASH[col], alpha: a } } } });
const rnd = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };   // −1 à 1, stable

// Par plan : l'image source de la j-ième image, et les « coups » ({ at, punch, shake, flash, force }) — un coup de zoom
// qui retombe en 5 images, un tremblement et un flash qui retombent en 4. Le coup tombe sur la coupe, ou sur un titre.
const SOURCES = {
  casier: (j, n) => casierFrame(1 + Math.round((j * (CASIER_FIN - 1)) / (n - 1))),
  cles: (j, n) => photoFrame({ cx: 0.77, cy: 0.385, w: 0.46, ax: 0.6, ay: 0.3 }, 1 + 0.05 * (j / (n - 1))),
  bouffon: (j, n) => photoFrame({ cx: 0.5, cy: 0.46, w: 1, ax: 0.5, ay: 0.22 }, 1 + 0.07 * (j / (n - 1))),
  fin: (j) => potFrame(Math.min(192, 179 + Math.floor(j / 2))),
};
const COUPS = {
  casier: [{ at: 0, punch: 0.08 }, { at: TITRE_A, punch: 0.14, shake: 10 }],
  cles: [{ at: 0, punch: 0.16, shake: 12, flash: "blanc", force: 0.9 }],
  bouffon: [{ at: 0, punch: 0.12, shake: 10, flash: "rose", force: 0.7 }, { at: PHRASE2_A, punch: 0.035 }],
  fin: [{ at: 0, punch: 0.18, shake: 14, flash: "blanc", force: 0.85 }],
};
const AVANT_FLASH = [0.3, 0.65];   // le flash monte sur les deux dernières images du casier, avant la coupe

const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-tirage-apercu") : resolve(tmpdir(), "fools-tirage");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
for (const p of PLANS) {
  for (let j = 0; j < p.count; j++) {
    const f = p.start + j;
    if (ONLY && !ONLY.has(f)) continue;
    const data = await SOURCES[p.id](j, p.count);
    const coup = [...COUPS[p.id]].reverse().find((h) => h.at <= j), jb = j - coup.at;
    const hit = Math.max(0, 1 - jb / 5), tremble = coup.shake && jb < 4;
    const z = 1 + (coup.punch || 0) * hit * hit + (tremble ? 0.03 : 0);
    let img = sharp(data, raw);
    if (z > 1.001) {
      const cw = Math.round(W / z), ch = Math.round(H / z), sh = tremble ? coup.shake * (1 - jb / 4) : 0;
      const left = Math.max(0, Math.min(W - cw, Math.round((W - cw) / 2 + rnd(f) * sh))), top = Math.max(0, Math.min(H - ch, Math.round((H - ch) / 2 + rnd(f + 31) * sh)));
      img = sharp(await img.extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill" }).raw().toBuffer(), raw);
    }
    const layers = [{ input: vignette }];
    for (const t of TITRES) if (f >= t.from && f <= t.to) layers.push({ input: t.png });
    if (coup.flash && jb < 4) layers.push(veil(coup.flash, coup.force * (1 - jb / 4)));
    if (p.id === "casier" && j >= p.count - AVANT_FLASH.length) layers.push(veil("blanc", AVANT_FLASH[j - (p.count - AVANT_FLASH.length)]));
    layers.push({ input: grains[f % 3], blend: "overlay" });
    const out = img.composite(layers);
    const name = resolve(work, `f${String(f).padStart(4, "0")}`);
    if (ONLY) await out.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await out.png({ compressionLevel: 3 }).toFile(`${name}.png`);
  }
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(2)} s à ${FPS} images/s) — ${PLANS.map((p) => `${p.id} ${p.start}–${p.end}`).join(", ")}`);
if (ONLY) { console.log(work); process.exit(0); }

// ---------------------------------------------------------------- le film, par Blender
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const script = resolve(tmpdir(), "fools-tirage-montage.py");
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
await sharp(resolve(work, `f${String(TOTAL).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `${NAME}.jpg`));
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
