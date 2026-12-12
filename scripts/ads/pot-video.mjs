// La vidéo « le pot se dévoile » (TikTok, Reels, Stories) : pose les titres sur les images rendues par
// scripts/3d/pot_video.py, puis fait assembler le film par Blender (son encodeur vidéo est intégré : pas besoin
// d'autre outil sur la machine).
//
//   1. Blender … scripts/3d/pot_video.py -- <dossier des images>      (192 images, 1080 × 1920)
//   2. node scripts/ads/pot-video.mjs <dossier des images>            → public/ads/fools-pot-devoile.mp4 (+ l'image fixe)
//
// Les titres sont ceux du site (src/lib/content/site.ts), dans ses polices ; ils restent entre 12 % et 80 % de la
// hauteur, hors des zones où TikTok et Instagram posent leur interface. Sans son : on choisit le son dans l'appli.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const FRAMES = resolve(process.argv[2]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-pot-devoile";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, COUNT = 192;
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));

const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.voile{position:absolute;inset:0 0 auto 0;height:640px;background:linear-gradient(180deg,rgb(0 0 0/.9) 0%,rgb(0 0 0/.78) 58%,transparent 100%)}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.9}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
`;
// Les titres, un par plan. `from`/`to` : les images où il est à l'écran ; `fade` : la durée de son apparition (images).
const TITRES = [
  { from: 1, to: 60, fade: 8, html: `<div class="bloc" style="top:262px"><p class="label" style="font-size:30px">N°001 — Pre-Workout</p></div>` }, // HERO.eyebrow
  { from: 61, to: 110, fade: 6, html: `<div class="voile"></div><div class="bloc" style="top:236px"><h1 class="affiche" style="font-size:118px">${FORMULE.cafeineTotale} de caféine<br><span class="rose">par dose.</span></h1></div>` }, // HERO.badge
  { from: 150, to: COUNT, fade: 14, html: `<div class="bloc" style="top:226px"><h1 class="affiche" style="font-size:136px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1432px"><p class="pill" style="font-size:32px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1524px"><p class="label" style="font-size:15px;opacity:.6">Complément alimentaire · Réservé aux adultes · Contient de la caféine</p></div>` }, // HERO.title, la bande d'annonce, HERO.legal
];

// 1. Les titres, en images sans fond.
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
for (const t of TITRES) {
  const html = resolve(tmpdir(), `fools-titre-${t.from}.html`);
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${t.html}</div>`);
  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  t.png = await sharp(await page.screenshot({ type: "png", omitBackground: true })).ensureAlpha().raw().toBuffer();
  rmSync(html);
}
await browser.close();

// 2. Chaque image : le noir du pot redescendu, puis son titre par-dessus (plus ou moins opaque pendant qu'il apparaît).
// Le rendu sort trop clair (« le pot est trop clair », 2026-12-06) : sur fond noir, la lumière de la fiche produit et
// les contre-jours roses grisent le noir du pot. On retire le voile (`NOIR`) et on creuse les ombres (`GAMMA`) sur la
// luminosité seule, les trois couleurs ensemble : le rose garde sa teinte.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.35);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function grade(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
}
const work = resolve(tmpdir(), "fools-pot-video");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const have = new Set(readdirSync(FRAMES));
for (let f = 1; f <= COUNT; f++) {
  const file = `f${String(f).padStart(4, "0")}.png`;
  if (!have.has(file)) throw new Error(`image manquante : ${file}`);
  const layers = [];
  for (const t of TITRES) {
    if (f < t.from || f > t.to) continue;
    const a = Math.min(1, (f - t.from + 1) / t.fade);
    const buf = Buffer.from(t.png);
    if (a < 1) for (let i = 3; i < buf.length; i += 4) buf[i] = Math.round(buf[i] * a);
    layers.push({ input: buf, raw: { width: W, height: H, channels: 4 } });
  }
  await (await grade(resolve(FRAMES, file))).composite(layers).png({ compressionLevel: 3 }).toFile(resolve(work, file));
}
console.log(`  ${COUNT} images titrées`);

// 3. Le film, par Blender.
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const py = resolve(tmpdir(), "fools-pot-video-montage.py");
writeFileSync(py, `
import bpy, os
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = ${W}, ${H}, 100
scene.render.fps, scene.frame_start, scene.frame_end = 24, 1, ${COUNT}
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
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "HIGH", "GOOD", 24
ff.audio_codec = "NONE"
scene.render.use_sequencer = True
scene.render.filepath = ${JSON.stringify(mp4)}
scene.render.use_file_extension = False
bpy.ops.render.render(animation=True)
print("FILM_OK")
`);
const log = execFileSync(BLENDER, ["--background", "--factory-startup", "--python", py], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
if (!log.includes("FILM_OK")) throw new Error(log.slice(-1500));
rmSync(py);
// L'image fixe : la dernière, titre compris.
await sharp(resolve(work, `f${String(COUNT).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `${NAME}.jpg`));
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
