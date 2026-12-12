// Le montage de la vidéo « caméra de surveillance » (TikTok, Reels) — 2026-12-08 : « on change l'angle, avec
// Higgsfield en vidéo générée et toi en 3D ». Première partie : six plans de fausse vidéosurveillance d'une salle
// vide, la nuit (docs/ads/cctv/plans/*.mp4 : les images clés validées, animées par un modèle vidéo, caméra fixe).
// Ici : on choisit la portion utile de chaque prise, on pose l'habillage sur chaque image (le pot en rose vif, le
// grain, l'horloge qui tourne, le numéro de caméra — scripts/ads/cctv-habillage.mjs), on coupe par des parasites, et
// le sixième plan (le pot seul) se fait sans modèle vidéo : l'image clé, un néon qui vacille et un zoom numérique.
//
//   1. node scripts/ads/video-images.mjs docs/ads/cctv/plans/plan-<p>.mp4 <images>/plan-<p>     (pour 1, 2, 3b, 4b, 5b)
//   2. node scripts/ads/cctv-film.mjs <images> [images du pot 3D]   → public/ads/fools-cctv.mp4 (+ l'image fixe)
//
// Deuxième partie, quand on donne les images du pot 3D (2026-12-08 : « après cette vidéo, une vidéo pub produit
// hypermotion en 7e plan comme sur l'image de référence, puis un dézoom en 8e plan avec une edit sur tous les plans du
// produit ») : le masque fissuré au liquide rose et « 520 mg de caféine. » (plan 7, prise 7a), la goutte qui tombe sur
// le couvercle (7 bis, prise 7c), le dézoom jusqu'au bouffon qui tend le pot (plan 8, prise 8a), puis un edit calé à
// 130 temps par minute sur les gros plans du pot 3D — une dose par temps — et le carton de fin. Mêmes effets que
// l'edit phonk (scripts/ads/phonk-edit.mjs) : coup de zoom, tremblement, flash, décalage rouge/bleu.
//   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { grain, osd, potVif } from "./cctv-habillage.mjs";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const SRC = resolve(process.argv[2]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-cctv";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 24;

// Les plans : la prise, ses images utiles (de `from` à `to`), sa caméra, l'heure de sa première image.
// `coupe` : le nombre d'images de parasites avant le plan. `noir` : des images noires à la fin (le néon a sauté).
const PLANS = [
  { take: "1", from: 14, to: 74, cam: "CAM 01", heure: "03:07:41", noir: 3 },
  { take: "2", from: 1, to: 78, cam: "CAM 01", heure: "03:07:44" },
  { take: "3b", from: 8, to: 80, cam: "CAM 02", heure: "03:07:52", coupe: 3 },
  { take: "4b", from: 1, to: 112, cam: "CAM 03", heure: "03:08:05", coupe: 3 },
  { take: "5b", from: 34, to: 121, cam: "CAM 03", heure: "03:08:11", coupe: 2 },
  { signal: 14, cam: "CAM 03", heure: "03:08:15" },
  { fixe: resolve(ROOT, "docs/ads/cctv/cles/cle-6.jpg"), count: 78, cam: "CAM 03", heure: "03:08:31", coupe: 4, zoom: 2.1, cx: 0.52, cy: 0.672 },
];
const files = (take) => readdirSync(resolve(SRC, `plan-${take}`)).filter((f) => f.endsWith(".jpg")).sort().map((f) => resolve(SRC, `plan-${take}`, f));
const clock = (heure, k) => {
  const [h, m, s] = heure.split(":").map(Number);
  const t = h * 3600 + m * 60 + s + Math.floor(k / FPS);
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map((n) => String(n).padStart(2, "0")).join(":");
};
const rnd = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); };
/** Des parasites : l'image découpée en bandes qui glissent de côté, sous de la neige. */
async function parasites(input, seed) {
  const base = await sharp(input).resize(W, H, { fit: "cover" }).grayscale().raw().toBuffer();   // un seul canal : du gris
  const out = Buffer.alloc(W * H * 3);
  let y = 0;
  while (y < H) {
    const h = 20 + Math.floor(rnd(seed + y) * 160), dx = Math.round((rnd(seed * 3 + y) - 0.5) * 420);
    for (let yy = y; yy < Math.min(H, y + h); yy++) for (let x = 0; x < W; x++) {
      const sx = ((x - dx) % W + W) % W, i = (yy * W + x) * 3;
      const v = Math.max(0, Math.min(255, base[yy * W + sx] + (rnd(seed + yy * 7 + x * 13) > 0.5 ? 60 : -40)));
      out[i] = out[i + 1] = out[i + 2] = v;
    }
    y += h;
  }
  return sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}
/** Une image de plan, habillée. `lum` : un néon qui vacille (1 = normal). */
async function frame(input, plan, k, seed, lum = 1) {
  let base = sharp(input).resize(W, H, { fit: "cover" }).blur(0.6);
  if (lum !== 1) base = base.linear(lum, 0);
  const vif = await potVif(await base.toBuffer());
  return sharp(vif).composite([{ input: await grain(seed % 5), blend: "overlay" }, { input: osd({ cam: plan.cam, heure: clock(plan.heure, k) }) }]);
}

// La liste des images du film.
const shots = [];
for (const plan of PLANS) {
  if (plan.signal) { for (let k = 0; k < plan.signal; k++) shots.push({ plan, k, kind: "signal" }); continue; }
  if (plan.fixe) {
    for (let k = 0; k < (plan.coupe || 0); k++) shots.push({ plan, k: 0, kind: "coupe", src: plan.fixe });
    for (let k = 0; k < plan.count; k++) shots.push({ plan, k, kind: "fixe" });
    continue;
  }
  const f = files(plan.take);
  for (let k = 0; k < (plan.coupe || 0); k++) shots.push({ plan, k: 0, kind: "coupe", src: f[plan.from - 1] });
  for (let n = plan.from; n <= plan.to; n++) shots.push({ plan, k: n - plan.from, kind: "plan", src: f[n - 1] });
  for (let k = 0; k < (plan.noir || 0); k++) shots.push({ plan, k: plan.to - plan.from + 1 + k, kind: "noir" });
}
let TOTAL = shots.length;

// ---------------------------------------------------------------- la suite : la pub du produit, en « hypermotion »
const POT = process.argv[3] ? resolve(process.argv[3]) : null;
const suite = [];                                    // { data: () => Promise<Buffer RVB>, j, n, fx, text }
let calques = {};
if (POT) {
  const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
  const BPM = 130, fb = (b) => Math.round(((b * 60) / BPM) * FPS);
  const url = (q) => pathToFileURL(resolve(ROOT, q)).href;
  const mg = (list, cle) => parseInt(list.find((a) => a.nom.startsWith(cle)).quantite.replace(/\D/g, ""), 10);
  const g = (n) => `${String(n / 1000).replace(".", ",")} G`;
  const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.bas{position:absolute;inset:auto 0 0 0;height:820px;background:linear-gradient(0deg,rgb(0 0 0/.92) 0%,rgb(0 0 0/.62) 48%,transparent 100%)}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.88}
.choc{text-shadow:0 0 60px rgb(0 0 0/.95),0 8px 0 rgb(0 0 0/.85),0 0 14px rgb(0 0 0/.9)}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
`;
  const size = (txt, max) => Math.min(max, Math.round(900 / (txt.length * 0.47)));
  const dose = (n, label) => `<div class="bloc choc" style="top:640px"><h1 class="affiche" style="font-size:${size(n, 420)}px">${n}</h1></div><div class="bloc" style="top:1090px"><p class="pill" style="font-size:34px">${label}</p></div>`;
  const TEXTES = {
    // Le titre de l'image de référence : la caféine totale de la formule, comme sur l'étiquette.
    cafeine7: `<div class="bas"></div><div class="bloc" style="top:1240px"><h1 class="affiche" style="font-size:152px;text-shadow:0 6px 40px rgb(0 0 0/.9)">${FORMULE.cafeineTotale}<br><span class="rose">de caféine.</span></h1></div>`,
    cafeine: dose(FORMULE.cafeineTotale.toUpperCase(), "Caféine · par dose"),
    citrulline: dose(g(mg(FORMULE.actifs, "L-citrulline")), "Citrulline · par dose"),
    beta: dose(g(mg(FORMULE.actifs, "Bêta-alanine")), "Bêta-alanine · par dose"),
    dmae: dose(g(mg(FORMULE.complexe.ingredients, "DMAE")), "DMAE bitartrate · par dose"),
    focus: dose(g(parseInt(FORMULE.complexe.quantite.replace(/\D/g, ""), 10)), "Complexe Focus · par dose"),
    fin: `<div class="bloc" style="top:226px"><h1 class="affiche" style="font-size:136px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1414px"><p class="pill" style="font-size:32px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1492px"><p class="label" style="font-size:24px">foolslabs.com</p></div>
    <div class="bloc" style="top:1534px"><p class="label" style="font-size:15px;opacity:.6">Complément alimentaire · Réservé aux adultes · Contient de la caféine</p></div>`,
  };
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  for (const [id, html] of Object.entries(TEXTES)) {
    const file = resolve(tmpdir(), `fools-cctv-${id}.html`);
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${html}</div>`);
    await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(120);
    calques[id] = await page.screenshot({ type: "png", omitBackground: true });
    rmSync(file);
  }
  await browser.close();

  // Les sources : une prise générée (ses images), ou un plan du pot 3D (le noir redescendu, comme dans les autres vidéos).
  const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - 0.1) / 0.9), 1.4)) / i : 0));
  const prise = (name) => { const f = files(name); return (n) => sharp(f[Math.max(0, Math.min(f.length - 1, Math.round(n) - 1))]).resize(W, H, { fit: "cover" }).removeAlpha().raw().toBuffer(); };
  const pot = (max = 420) => async (n) => {
    const file = resolve(POT, `f${String(Math.min(max, Math.round(n))).padStart(4, "0")}.png`);
    if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
    const data = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer();
    for (let i = 0; i < data.length; i += 3) { const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])]; data[i] *= k; data[i + 1] *= k; data[i + 2] *= k; }
    return data;
  };
  // Le montage, en temps (un temps = 60 / 130 s). `from`/`step` : la première image de la source, et son avance par image du film.
  const P7 = prise(process.env.PRISE7 || "7a"), P7B = prise(process.env.PRISE7B || "7c"), P8 = prise(process.env.PRISE8 || "8a");
  const CLIPS = [
    { beats: 5, src: P7, from: 1, step: 1.5, fx: { punch: 0.14, flash: "blanc", shake: 14 }, text: "cafeine7", textAt: 5 },
    { beats: 3, src: P7B, from: 4, step: 2.4, fx: { punch: 0.12, flash: "rose", shake: 10 } },
    { beats: 3, src: P8, from: 1, step: 4.4, fx: { punch: 0.06 } },
    { beats: 1, src: pot(), from: 18, step: 1, fx: { punch: 0.18, flash: "blanc", shake: 14 } },
    { beats: 1, src: pot(), from: 66, step: 1, fx: { punch: 0.16, flash: "rose", shake: 12 }, text: "cafeine" },
    { beats: 1, src: pot(), from: 196, step: 1, fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "citrulline" },
    { beats: 1, src: pot(), from: 246, step: 1, fx: { punch: 0.16, flash: "rose", shake: 12 }, text: "beta" },
    { beats: 1, src: pot(), from: 328, step: 1, fx: { punch: 0.16, flash: "blanc", shake: 12 }, text: "dmae" },
    { beats: 1, src: pot(), from: 398, step: 1, fx: { punch: 0.16, flash: "rose", shake: 12, split: true }, text: "focus" },
    { beats: 0.5, src: pot(), from: 268, step: 1, fx: { punch: 0.1, split: true } },
    { beats: 0.5, src: pot(), from: 300, step: 1, fx: { punch: 0.1, flash: "blanc" } },
    { beats: 1, src: pot(176), from: 112, step: 4, fx: { punch: 0.06, split: true } },
    { beats: 5, src: pot(192), from: 178, step: 1, fx: { punch: 0.2, flash: "blanc", shake: 18, beats: true }, text: "fin" },
  ];
  let b = 0;
  for (const clip of CLIPS) {
    const start = fb(b), n = fb(b + clip.beats) - start;
    for (let j = 0; j < n; j++) suite.push({ clip, j, n, fb });
    b += clip.beats;
  }
  // Trois images de parasites pour quitter la caméra de surveillance.
  for (let k = 0; k < 3; k++) shots.push({ plan: { cam: "CAM 03", heure: "03:08:34" }, k: 0, kind: "coupe", src: resolve(ROOT, "docs/ads/cctv/cles/cle-7.jpg") });
  TOTAL = shots.length + suite.length;
}
const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-cctv-apercu") : resolve(tmpdir(), "fools-cctv-film");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const fixeMeta = new Map();
for (const [i, s] of shots.entries()) {
  const f = i + 1;
  if (ONLY && !ONLY.has(f)) continue;
  let img;
  if (s.kind === "plan") img = await frame(s.src, s.plan, s.k, f);
  else if (s.kind === "coupe") img = sharp(await parasites(s.src, f)).composite([{ input: osd({ cam: s.plan.cam, heure: s.plan.heure }, false) }]);
  else if (s.kind === "noir") img = sharp({ create: { width: W, height: H, channels: 3, background: "#050505" } }).composite([{ input: await grain(f % 5), blend: "overlay" }, { input: osd({ cam: s.plan.cam, heure: clock(s.plan.heure, s.k) }) }]);
  else if (s.kind === "signal") {
    // La main a couvert l'objectif : de la neige, « NO SIGNAL » qui clignote.
    const n = Buffer.alloc(W * H * 3);
    for (let p = 0; p < n.length; p += 3) { const v = Math.floor(rnd(f * 31 + p) * 70); n[p] = n[p + 1] = n[p + 2] = v; }
    img = sharp(n, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: osd({ cam: s.plan.cam, heure: clock(s.plan.heure, s.k), message: Math.floor(s.k / 4) % 2 === 0 ? "NO SIGNAL" : "" }, false) }]);
  } else {
    // Le pot seul : l'image clé, le néon qui vacille, et le zoom numérique de la caméra vers le pot.
    if (!fixeMeta.has(s.plan.fixe)) fixeMeta.set(s.plan.fixe, await sharp(s.plan.fixe).metadata());
    const m = fixeMeta.get(s.plan.fixe), t = s.k / (s.plan.count - 1);
    const e = t < 0.25 ? 0 : ((t - 0.25) / 0.75) ** 2 * (3 - 2 * ((t - 0.25) / 0.75));
    const z = 1 + (s.plan.zoom - 1) * e;
    const cw = Math.round(m.width / z), ch = Math.round(m.height / z);
    const left = Math.max(0, Math.min(m.width - cw, Math.round(m.width * s.plan.cx - cw / 2))), top = Math.max(0, Math.min(m.height - ch, Math.round(m.height * s.plan.cy - ch / 2)));
    const lum = [9, 10, 30, 31, 32, 55].includes(s.k) ? 0.72 : 1;
    img = await frame(await sharp(s.plan.fixe).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "nearest" }).toBuffer(), s.plan, s.k, f, lum);
  }
  const name = resolve(work, `f${String(f).padStart(4, "0")}`);
  if (ONLY) await img.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await img.png({ compressionLevel: 3 }).toFile(`${name}.png`);
}

// Les images de la suite : les effets de l'edit (coup de zoom, tremblement, décalage rouge/bleu, flash), le texte, le grain.
if (suite.length) {
  const vignette = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".6"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`)).png().toBuffer();
  const FLASH = { rose: { r: 255, g: 46, b: 147 }, blanc: { r: 255, g: 255, b: 255 } };
  const veil = (c, a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...FLASH[c], alpha: a } } } });
  const sgn = (seed) => rnd(seed) * 2 - 1;
  const split = (data, sh) => {
    const out = Buffer.from(data);
    for (let y = 0; y < H; y++) { const row = y * W * 3; for (let x = 0; x < W; x++) { const i = row + x * 3; out[i] = data[row + Math.max(0, x - sh) * 3]; out[i + 2] = data[row + Math.min(W - 1, x + sh) * 3 + 2]; } }
    return out;
  };
  for (const [i, s] of suite.entries()) {
    const f = shots.length + i + 1;
    if (ONLY && !ONLY.has(f)) continue;
    const { clip, j, n, fb } = s, fx = clip.fx || {};
    const beat = fb(1), jb = fx.beats ? j % beat : j, first = !fx.beats || j < beat;
    let data = await clip.src(clip.from + j * clip.step);
    if (fx.split && j < 3) data = split(data, 14 - j * 4);
    const hit = Math.max(0, 1 - jb / 5), amp = (first ? fx.punch || 0 : (fx.punch || 0) * 0.3) * hit * hit;
    const z = 1 + amp + (fx.shake && jb < 4 ? 0.03 : 0);
    let img = sharp(data, { raw: { width: W, height: H, channels: 3 } });
    if (z > 1.001) {
      const cw = Math.round(W / z), ch = Math.round(H / z), sh = fx.shake && jb < 4 ? fx.shake * (1 - jb / 4) : 0;
      const left = Math.max(0, Math.min(W - cw, Math.round((W - cw) / 2 + sgn(f) * sh))), top = Math.max(0, Math.min(H - ch, Math.round((H - ch) / 2 + sgn(f + 31) * sh)));
      img = sharp(await img.extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill" }).raw().toBuffer(), { raw: { width: W, height: H, channels: 3 } });
    }
    const layers = [{ input: vignette }];
    if (clip.text && j >= (clip.textAt || 0)) layers.push({ input: calques[clip.text] });
    if (fx.flash && jb < 4) layers.push(veil(fx.flash, (first ? 0.85 : 0.25) * (1 - jb / 4)));
    layers.push({ input: await grain(f % 5), blend: "overlay" });
    const out = img.composite(layers);
    const name = resolve(work, `f${String(f).padStart(4, "0")}`);
    if (ONLY) await out.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await out.png({ compressionLevel: 3 }).toFile(`${name}.png`);
  }
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(1)} s)`);
if (ONLY) { console.log(work); process.exit(0); }

// Le film, par Blender (son encodeur vidéo est intégré).
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const script = resolve(tmpdir(), "fools-cctv-montage.py");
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
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "MEDIUM", "GOOD", ${FPS}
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
