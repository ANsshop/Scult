// Le montage de la vidéo « caméra de surveillance » (TikTok, Reels) — 2026-12-08 : « on change l'angle, avec
// Higgsfield en vidéo générée et toi en 3D ». Première partie : six plans de fausse vidéosurveillance d'une salle
// vide, la nuit (docs/ads/cctv/plans/*.mp4 : les images clés validées, animées par un modèle vidéo, caméra fixe).
// Ici : on choisit la portion utile de chaque prise, on pose l'habillage sur chaque image (le pot en rose vif, le
// grain, l'horloge qui tourne, le numéro de caméra — scripts/ads/cctv-habillage.mjs), on coupe par des parasites, et
// le sixième plan (le pot seul) se fait sans modèle vidéo : l'image clé, un néon qui vacille et un zoom numérique.
//
//   1. node scripts/ads/video-images.mjs docs/ads/cctv/plans/plan-<p>.mp4 <images>/plan-<p>     (pour 1, 2, 3b, 4b, 5b)
//   2. node scripts/ads/cctv-film.mjs <images>          → public/ads/fools-cctv.mp4 (+ l'image fixe)
//   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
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
const TOTAL = shots.length;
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
