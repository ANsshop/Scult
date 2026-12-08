// La vidéo de la section « Les clés de la salle. » sur l'accueil (2026-12-08 : « on peut faire une vidéo pour le
// site, dans la section jeu concours ? »). Première version : une boucle calme et claire — refusée (« non, j'attendais
// une vidéo comme celle que tu m'as faite pour TikTok, en mode hypermotion »). Celle-ci reprend donc la manière de
// l'edit phonk (scripts/ads/phonk-edit.mjs) : coupes sèches à chaque temps ou demi-temps, coups de zoom, flashs,
// tremblement, grain, un mot par temps — sur le thème du tirage : le casier 001, les clés, le bouffon, le pot.
// 16 temps à 130 par minute (7,4 s), en boucle, muette. D'abord posée plein cadre sur la moitié gauche de la section,
// en 4:5 : « elle est très mal adaptée, mets-la sur un mockup iPhone, ça passerait mieux ». Elle est donc au format
// d'un écran de téléphone (9:19,5) et joue dans une maquette de téléphone (components/site/PhoneMockup.tsx,
// TirageLoop.tsx, GymDraw.tsx). Sa première image est celle de l'écran au repos (le banc).
// Rien n'est généré : gros plans du pot 3D, casiers de la scène 3D (38 premières images), photos validées du bouffon.
// Les mots sont ceux de HERO_TIRAGE (lib/content/site.ts).
//
//   node scripts/tirage-boucle.mjs <images du pot> <images des casiers (…/reprise)>  → public/tirage/fools-tirage-telephone.mp4
//   IMAGES=1,30,… : seulement ces images, en JPEG, pour juger.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const POT = resolve(process.argv[2]), CASIERS = resolve(process.argv[3]);
const OUT = resolve(ROOT, "public/tirage");
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 720, H = 1560, FPS = 30;   // l'écran d'un téléphone (9:19,5) : la vidéo joue dans une maquette de téléphone
const BPM = Number(process.env.BPM ?? 130);
const fb = (beat) => Math.round(((beat * 60) / BPM) * FPS);
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const SRC = (f) => resolve(ROOT, "docs/refonte-bouffon/sources", f);
const A = SRC("hero-dark-mobile.jpg"), C = SRC("hero-tirage-mobile.jpg"), B = SRC("hero-tirage-blanc-mobile.jpg"), BANC = SRC("tirage-scene-blanc.jpg");
// Les mots viennent du site : si HERO_TIRAGE change, on s'arrête plutôt que d'afficher un vieux texte.
const site = readFileSync(resolve(ROOT, "src/lib/content/site.ts"), "utf8");
for (const txt of ['main: "1 an de salle", accent: "offert."', "Chaque pot acheté = 1 participation."]) if (!site.includes(txt)) throw new Error(`HERO_TIRAGE a changé : « ${txt} » introuvable`);

// ---------------------------------------------------------------- le montage, en temps
const pot = (from, step = 1, max = 420) => ({ pot: from, step, max });
const photo = (file, cx, cy, w, dur = 0) => ({ file, cx, cy, w, dur });   // `dur` : contraste en plus (les photos sombres)
const casier = (from, step = 1) => ({ casier: from, step });
const BOUCHE = resolve(tmpdir(), "fools-tirage-bouche.png");
const cles = photo(C, 0.7, 0.3, 0.52, 1), entier = photo(C, 0.5, 0.47, 1, 1), masque = photo(C, 0.5, 0.27, 0.46, 1);
const CLIPS = [
  // 1re mesure : le banc (l'image de la section), le casier, les clés
  { at: 0, len: 1, img: photo(BANC, 0.44, 0.5, 1), fx: { punch: 0.12 } },
  { at: 1, len: 0.5, img: casier(4), fx: { punch: 0.14, flash: "blanc", shake: 12 } },
  { at: 1.5, len: 0.5, img: cles, fx: { punch: 0.1, split: true } },
  { at: 2, len: 1, img: casier(8, 2), fx: { punch: 0.16, flash: "rose", shake: 12 }, text: "unan" },
  { at: 3, len: 1, img: entier, fx: { punch: 0.16, flash: "blanc", shake: 14 }, text: "desalle" },
  // 2e mesure : « offert. », le pot, le masque
  { at: 4, len: 0.5, img: cles, fx: { punch: 0.16, flash: "rose", shake: 16 }, text: "offert" },
  { at: 4.5, len: 0.5, img: photo(B, 0.5, 0.445, 1), fx: { punch: 0.1 }, text: "offert" },
  { at: 5, len: 1, img: pot(18), fx: { punch: 0.16, flash: "blanc", shake: 10 } },
  { at: 6, len: 0.5, img: masque, fx: { punch: 0.1, neg: true, shake: 12 } },
  { at: 6.5, len: 0.5, img: pot(268), fx: { punch: 0.08, split: true } },
  ...[casier(28), photo(A, 0.5, 0.27, 0.46, 1), photo(BOUCHE, 0.5, 0.5, 0.9), pot(130)].map((img, q) => ({ at: 7 + q * 0.25, len: 0.25, img, fx: { punch: 0.1, ...(q === 0 ? { flash: "rose", shake: 12 } : {}), ...(q === 2 ? { split: true } : {}) } })),
  // 3e mesure : la règle, deux mots-coups, puis le pot qui se retourne
  { at: 8, len: 1, img: photo(A, 0.5, 0.5, 0.99, 1), fx: { punch: 0.16, flash: "blanc", shake: 16 }, text: "chaque" },
  { at: 9, len: 0.5, img: casier(20, 2), fx: { punch: 0.14, flash: "rose", shake: 14 }, text: "participation" },
  { at: 9.5, len: 0.5, img: cles, fx: { punch: 0.08, split: true }, text: "participation" },
  { at: 10, len: 0.5, img: photo(BANC, 0.42, 0.72, 0.4), fx: { punch: 0.14, flash: "blanc" } },
  { at: 10.5, len: 0.5, img: masque, fx: { punch: 0.1, neg: true } },
  { at: 11, len: 1, img: pot(112, 4, 176), fx: { punch: 0.06, split: true } },
  // 4e mesure : le pot de face, le rappel — puis la boucle repart sur le banc
  { at: 12, len: 4, img: pot(178, 1, 192), fx: { punch: 0.2, flash: "blanc", shake: 16, beats: true }, text: "fin" },
];
const TOTAL = fb(16);

// ---------------------------------------------------------------- les mots, dans les polices du site
const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.86}
.choc{text-shadow:0 0 50px rgb(0 0 0/.95),0 6px 0 rgb(0 0 0/.85),0 0 12px rgb(0 0 0/.9)}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.12em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
`;
// Un mot tient dans 600 px, sur les 720 de l'écran.
const size = (txt, max) => Math.min(max, Math.round(600 / (txt.length * 0.47)));
const mot = (txt, rose, top = 620) => `<div class="bloc choc" style="top:${top}px"><h1 class="affiche${rose ? " rose" : ""}" style="font-size:${size(txt, 300)}px">${txt}</h1></div>`;
const TEXTES = {
  unan: mot("1 an"), desalle: mot("de salle"), offert: mot("offert.", true),
  chaque: `<div class="bloc choc" style="top:590px"><h1 class="affiche" style="font-size:${size("pot acheté", 300)}px">Chaque<br>pot acheté</h1></div>`,
  participation: `<div class="bloc choc" style="top:590px"><h1 class="affiche rose" style="font-size:${size("participation.", 300)}px">= 1<br>participation.</h1></div>`,
  fin: `<div class="bloc choc" style="top:1166px"><h1 class="affiche" style="font-size:104px">1 an de salle<br><span class="rose">offert.</span></h1></div>
    <div class="bloc" style="top:1386px"><p class="pill" style="font-size:18px">Chaque pot acheté = 1 participation.</p></div>`,
};
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
const calques = {};
for (const [id, html] of Object.entries(TEXTES)) {
  const file = resolve(tmpdir(), `fools-tirage-boucle-${id}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${html}</div>`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  calques[id] = await page.screenshot({ type: "png", omitBackground: true });
  rmSync(file);
}
await browser.close();

// ---------------------------------------------------------------- les images
// Le pot (1080 × 1920) : recadré à l'écran du téléphone, puis le noir redescendu comme dans les autres vidéos.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function potFrame(n) {
  const file = resolve(POT, `f${String(n).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  const data = await sharp(file).resize(W, H, { fit: "cover" }).removeAlpha().raw().toBuffer();
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return data;
}
/** Les casiers (900 × 1600) : la plaque « 001 » et la clé, recadrés à l'écran, durcis. Pas au-delà de la 38e image (salle 3D refusée). */
async function casierFrame(n) {
  const file = resolve(CASIERS, `f${String(Math.max(1, Math.min(38, n))).padStart(4, "0")}.jpg`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  return sharp(file).resize(W, H, { fit: "cover", kernel: "lanczos3" }).linear(1.3, -42).removeAlpha().raw().toBuffer();
}
await sharp({ create: { width: W, height: H, channels: 3, background: "#050505" } })
  .composite([{ input: await sharp(resolve(ROOT, "public/brand/bouche/fools-bouche-chrome.png")).resize({ width: 600 }).toBuffer() }]).png().toFile(BOUCHE);
const metas = new Map();
async function photoFrame({ file, cx, cy, w, dur }, push) {
  if (!metas.has(file)) metas.set(file, await sharp(file).metadata());
  const m = metas.get(file);
  // Le cadre garde les proportions de l'écran : s'il dépasse la photo en hauteur, c'est sa largeur qu'on réduit.
  let cw = Math.min(m.width, Math.round((m.width * w) / push)), ch = Math.round((cw * H) / W);
  if (ch > m.height) { ch = m.height; cw = Math.round((ch * W) / H); }
  const left = Math.max(0, Math.min(m.width - cw, Math.round(m.width * cx - cw / 2))), top = Math.max(0, Math.min(m.height - ch, Math.round(m.height * cy - ch / 2)));
  const img = sharp(file).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" });
  return (dur ? img.linear(1.22, -22) : img).removeAlpha().raw().toBuffer();
}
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
// Un grain léger (le fichier doit rester petit) et un vignettage.
const grains = [];
for (let k = 0; k < 3; k++) {
  const n = Buffer.alloc(W * H * 4);
  for (let i = 0; i < n.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; n[i] = n[i + 1] = n[i + 2] = v; n[i + 3] = Math.floor(Math.random() * 14); }
  grains.push(await sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer());
}
const vignette = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`)).png().toBuffer();
const FLASH = { rose: { r: 255, g: 46, b: 147 }, blanc: { r: 255, g: 255, b: 255 } };
const veil = (c, a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...FLASH[c], alpha: a } } } });
const rnd = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-tirage-boucle-apercu") : resolve(tmpdir(), "fools-tirage-boucle");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const beatLen = fb(1);
for (const [ci, clip] of CLIPS.entries()) {
  const start = fb(clip.at), end = fb(clip.at + clip.len), n = end - start, fx = clip.fx || {};
  const clair = clip.img.file === BANC || clip.img.file === B;          // les plans de la pièce blanche : ni vignettage ni grain
  for (let j = 0; j < n; j++) {
    const f = start + j + 1;
    if (ONLY && !ONLY.has(f)) continue;
    const jb = fx.beats ? j - fb(Math.floor(((j / FPS) * BPM) / 60 + 1e-6)) : j;
    const first = !fx.beats || j < beatLen;
    let data = clip.img.pot !== undefined ? await potFrame(Math.min(clip.img.max, clip.img.pot + j * clip.img.step))
      : clip.img.casier !== undefined ? await casierFrame(clip.img.casier + j * clip.img.step)
      : await photoFrame(clip.img, 1 + 0.05 * (j / Math.max(1, n - 1)));
    if (fx.neg && j === 0) for (let i = 0; i < data.length; i += 3) { const v = 255 - Math.round(0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]); data[i] = data[i + 1] = data[i + 2] = v; }
    if (fx.split && j < 3) data = split(data, 12 - j * 4);
    // La toute première image du film est l'image de la section, nue : pas de coup de zoom dessus.
    const hit = ci === 0 ? Math.max(0, 1 - Math.abs(jb - 4) / 4) : Math.max(0, 1 - jb / 5), amp = (first ? fx.punch || 0 : (fx.punch || 0) * 0.3) * hit * hit;
    const z = 1 + amp + (fx.shake && jb < 4 ? 0.03 : 0);
    let img = sharp(data, { raw: { width: W, height: H, channels: 3 } });
    if (z > 1.001) {
      const cw = Math.round(W / z), ch = Math.round(H / z);
      const sh = fx.shake && jb < 4 ? fx.shake * (1 - jb / 4) : 0;
      const left = Math.max(0, Math.min(W - cw, Math.round((W - cw) / 2 + rnd(f) * sh))), top = Math.max(0, Math.min(H - ch, Math.round((H - ch) / 2 + rnd(f + 31) * sh)));
      img = sharp(await img.extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill" }).raw().toBuffer(), { raw: { width: W, height: H, channels: 3 } });
    }
    const layers = clair ? [] : [{ input: vignette }];
    if (clip.text) layers.push({ input: calques[clip.text] });
    if (fx.flash && jb < 4) layers.push(veil(fx.flash, (first ? 0.85 : 0.25) * (1 - jb / 4)));
    if (!clair) layers.push({ input: grains[f % 3], blend: "overlay" });
    const out = img.composite(layers);
    const name = resolve(work, `f${String(f).padStart(4, "0")}`);
    if (ONLY) await out.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await out.png({ compressionLevel: 3 }).toFile(`${name}.png`);
  }
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(1)} s, ${BPM} temps par minute)`);
if (ONLY) { console.log(work); process.exit(0); }

// ---------------------------------------------------------------- le film, par Blender
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, "fools-tirage-telephone.mp4");
const script = resolve(tmpdir(), "fools-tirage-boucle-montage.py");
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
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "MEDIUM", "GOOD", 15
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
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
