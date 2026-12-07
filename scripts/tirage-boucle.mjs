// La boucle vidéo de la section « Les clés de la salle. » sur l'accueil (2026-12-08 : « on peut faire une vidéo pour
// le site, dans la section jeu concours ? » → une boucle claire, sans texte, à la place de l'image fixe).
// 6,5 secondes, muette, 4:5 comme l'image qu'elle remplace (src/components/site/GymDraw.tsx, TirageLoop.tsx) :
//   1. le pot et les clés sur le banc, le bouffon assis derrière — l'image de la section, sur laquelle on avance ;
//   2. la clé à l'étiquette rose tourne dans le casier 001 (scène 3D, scripts/3d/casier_scene.py — les 38 premières
//      images seulement : ensuite la porte laisse voir une salle 3D qui a été refusée) ;
//   3. le bouffon tend le pot et les clés, dans la pièce blanche (la deuxième affiche du hero).
// Rien n'est généré : ce sont trois visuels déjà validés, reliés par un fondu par le blanc-rose. Pas de texte dans le
// film : la section l'écrit à côté. La première image est celle de la section : le film prend sa place sans saut.
//
//   node scripts/tirage-boucle.mjs <images des casiers (…/reprise)>   → public/tirage/fools-tirage-boucle.mp4
//   IMAGES=1,30,… : seulement ces images, en JPEG, pour juger.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const CASIERS = resolve(process.argv[2]);
const OUT = resolve(ROOT, "public/tirage");
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 864, H = 1080, FPS = 24, FLASH = 7;   // 4:5 ; assez pour une demi-largeur d'écran, et le fichier reste léger
const BANC = resolve(ROOT, "docs/refonte-bouffon/sources/tirage-scene-blanc.jpg");
const CLES = resolve(ROOT, "docs/refonte-bouffon/sources/hero-tirage-blanc-mobile.jpg");

// Les plans. Une photo : le cadre 4:5 de départ (`w` : sa largeur en fraction de la photo, centré sur cx, cy), puis
// l'avancée `push` vers le point (ax, ay) du cadre.
const PLANS = [
  { photo: BANC, w: 1, cx: 0.5, cy: 0.5, push: 0.07, ax: 0.42, ay: 0.74, count: 60 },
  { casiers: true, count: 38 },
  { photo: CLES, w: 1, cx: 0.5, cy: 0.445, push: 0.06, ax: 0.62, ay: 0.4, count: 58 },
];
const TOTAL = PLANS.reduce((n, p) => n + p.count, 0);

const metas = new Map();
const ease = (t) => t * t * (3 - 2 * t);
async function photoFrame(p, t) {
  if (!metas.has(p.photo)) metas.set(p.photo, await sharp(p.photo).metadata());
  const m = metas.get(p.photo);
  const bw = Math.round(m.width * p.w), bh = Math.round((bw * H) / W);
  const bx = Math.max(0, Math.min(m.width - bw, Math.round(m.width * p.cx - bw / 2))), by = Math.max(0, Math.min(m.height - bh, Math.round(m.height * p.cy - bh / 2)));
  const z = 1 + p.push * t;                                           // linéaire : une avancée régulière, sans à-coup
  const cw = bw / z, ch = bh / z;
  const left = bx + (bw - cw) * p.ax, top = by + (bh - ch) * p.ay;
  // Au sous-pixel : on agrandit d'abord, puis on rogne — sinon l'avancée lente avance par à-coups d'un pixel.
  // (En deux temps : sharp ne fait qu'un agrandissement par passe.)
  const k = 2, gw = Math.round(W * z * k), gh = Math.round(H * z * k);
  const grand = await sharp(p.photo).extract({ left: bx, top: by, width: bw, height: bh }).resize(gw, gh, { fit: "fill", kernel: "cubic" }).raw().toBuffer();
  const gl = Math.max(0, Math.min(gw - W * k, Math.round((left - bx) * (gw / bw)))), gt = Math.max(0, Math.min(gh - H * k, Math.round((top - by) * (gh / bh))));
  return sharp(await sharp(grand, { raw: { width: gw, height: gh, channels: 3 } }).extract({ left: gl, top: gt, width: W * k, height: H * k }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).png().toBuffer());
}
/** Les casiers (900 × 1600) : on garde la plaque « 001 » et la clé, en 4:5, et on éclaircit un peu pour la section blanche. */
async function casierFrame(n) {
  const file = resolve(CASIERS, `f${String(n).padStart(4, "0")}.jpg`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  return sharp(await sharp(file).extract({ left: 0, top: 205, width: 900, height: 1125 }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).linear(1.1, 8).png().toBuffer());
}
const veil = (a) => ({ input: { create: { width: W, height: H, channels: 4, background: { r: 255, g: 226, b: 240, alpha: a } } } });

const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-tirage-boucle-apercu") : resolve(tmpdir(), "fools-tirage-boucle");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
let f = 0;
for (const [pi, p] of PLANS.entries()) {
  for (let j = 0; j < p.count; j++) {
    f++;
    if (ONLY && !ONLY.has(f)) continue;
    const img = p.casiers ? await casierFrame(j + 1) : await photoFrame(p, j / (p.count - 1));
    // Le fondu par le blanc-rose : il monte à la fin de chaque plan et redescend au début du suivant. La première
    // image du film, elle, est nue (c'est l'image de la section) ; la boucle se referme sur le voile plein.
    const layers = [];
    if (j >= p.count - FLASH) layers.push(veil(ease((j - (p.count - FLASH) + 1) / FLASH)));
    if (j < FLASH && pi > 0) layers.push(veil(ease(1 - (j + 1) / (FLASH + 1))));
    const out = img.composite(layers);
    const name = resolve(work, `f${String(f).padStart(4, "0")}`);
    if (ONLY) await out.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await out.png({ compressionLevel: 3 }).toFile(`${name}.png`);
  }
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(1)} s)`);
if (ONLY) { console.log(work); process.exit(0); }

// Le film, par Blender (son encodeur vidéo est intégré : la machine n'a pas d'autre outil).
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, "fools-tirage-boucle.mp4");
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
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
