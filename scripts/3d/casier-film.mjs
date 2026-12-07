// Le film du casier (l'œuf de Pâques des clés, src/components/site/KeysEgg.tsx), monté à partir de deux plans animés.
//
// La première version était un rendu 3D direct (scripts/3d/casier_video.py) : refusé — « pas assez détaillé, les LED
// sont flat, pas de vrai jeu de lumière, la mascotte est rigide, le pot est trop clair ». La scène 3D ne sert plus
// que de plan de cadrage ; les images clés sont finies en photo (docs/3d/casier/cle-*.jpg), validées, puis animées
// par un modèle vidéo (Kling 3.0, image de départ) :
//   plan 1  les casiers : la clé tourne, la porte 001 s'ouvre, la lumière rose envahit le cadre ;
//   plan 2  la salle blanche, caméra fixe : le bouffon bouge, les néons vibrent.
// Ici on les monte : le plan 1 accéléré, un éclat blanc-rose entre les deux, puis le plan 2 sur lequel le vrai pot 3D
// est reposé à chaque image (le calque de scripts/3d/bouffon-pot-pose.mjs, `CALQUE=` : la caméra est fixe, le pot ne
// bouge pas, et un modèle vidéo ne tient pas une étiquette) avec une lente avancée faite au montage.
//
//   node scripts/3d/casier-film.mjs paysage|portrait <plan1.mp4> <plan2.mp4>
//     → public/casier/fools-casier-<format>.mp4 et .jpg (la dernière image)
//
// Blender lit et écrit la vidéo (son encodeur est intégré : la machine n'a pas d'autre outil).
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const [FORMAT, CLIP1, CLIP2] = process.argv.slice(2);
if (FORMAT !== "paysage" && FORMAT !== "portrait") throw new Error("format attendu : paysage ou portrait");
const OUT = resolve(ROOT, "public/casier");
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const [W, H] = FORMAT === "paysage" ? [1920, 1080] : [1080, 1920];
const FPS = 24;
// Le montage, en images : le plan 1 tient en `D1` (il est accéléré : on en garde le début jusqu'à `FIN1`, fraction du
// plan où le rose a tout envahi), puis le plan 2 pendant `D2`. `ECLAT` : la longueur du fondu par le blanc-rose.
const D1 = Number(process.env.D1 ?? 66), D2 = Number(process.env.D2 ?? 102), ECLAT = 9;
const FIN1 = Number(process.env.FIN1 ?? 1);
const AVANCE = Number(process.env.AVANCE ?? 0.06);                       // l'avancée du plan 2 : +6 % à la fin
const ANCRE = FORMAT === "paysage" ? [0.6, 0.56] : [0.5, 0.52];          // ce vers quoi on avance (le bouffon et le pot)
const CALQUE = resolve(ROOT, `docs/3d/casier/pot-calque-${FORMAT}.png`);
const ROSE = { r: 255, g: 214, b: 234 };

const blender = (code) => {
  const py = resolve(tmpdir(), `fools-casier-${process.pid}.py`);
  writeFileSync(py, code);
  const log = execFileSync(BLENDER, ["--background", "--factory-startup", "--python", py], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  rmSync(py);
  if (!log.includes("BLENDER_OK")) throw new Error(log.slice(-1500));
};
/** Les images d'un plan, en JPEG dans `dir`. */
function decode(mp4, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  blender(`
import bpy
scene = bpy.context.scene
se = scene.sequence_editor_create()
strips = se.strips if hasattr(se, "strips") else se.sequences
strip = strips.new_movie(name="plan", filepath=${JSON.stringify(resolve(mp4))}, channel=1, frame_start=1)
el = strip.elements[0]
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = el.orig_width, el.orig_height, 100
scene.render.fps = round(getattr(strip, "fps", ${FPS}))
scene.frame_start, scene.frame_end = 1, strip.frame_final_duration
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
img = scene.render.image_settings
if hasattr(img, "media_type"):
    img.media_type = "IMAGE"
img.file_format, img.quality = "JPEG", 96
scene.render.use_sequencer = True
scene.render.filepath = ${JSON.stringify(dir + "/")}
bpy.ops.render.render(animation=True)
print("BLENDER_OK", el.orig_width, el.orig_height, strip.frame_final_duration)
`);
  return readdirSync(dir).filter((f) => f.endsWith(".jpg")).sort().map((f) => resolve(dir, f));
}

const tmp = resolve(tmpdir(), `fools-casier-film-${FORMAT}`);
const f1 = decode(CLIP1, resolve(tmp, "plan1")), f2 = decode(CLIP2, resolve(tmp, "plan2"));
console.log(`  plan 1 : ${f1.length} images, plan 2 : ${f2.length} images`);
if (process.env.DECODE === "1") { console.log(tmp); process.exit(0); }   // seulement les images, pour les regarder

const ease = (t) => t * t * (3 - 2 * t);
const veil = (a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...ROSE, alpha: a } } } });
const m2 = await sharp(f2[0]).metadata();
const pot = await sharp(CALQUE).resize(m2.width, m2.height, { fit: "fill" }).png().toBuffer();
const work = resolve(tmp, "film");
mkdirSync(work, { recursive: true });
const total = D1 + D2;
for (let f = 0; f < total; f++) {
  const out = resolve(work, `f${String(f + 1).padStart(4, "0")}.png`);
  if (f < D1) {
    // Plan 1, accéléré ; ses dernières images partent dans l'éclat.
    const src = f1[Math.min(f1.length - 1, Math.round((f / (D1 - 1)) * (f1.length * FIN1 - 1)))];
    const a = Math.max(0, (f - (D1 - ECLAT)) / ECLAT);
    await sharp(src).resize(W, H, { fit: "cover" }).composite(a > 0 ? [veil(ease(a))] : []).png({ compressionLevel: 3 }).toFile(out);
    continue;
  }
  // Plan 2 : le vrai pot par-dessus, puis l'avancée (on rogne autour de l'ancre et on remet à la taille).
  const k = f - D1, t = k / (D2 - 1);
  const posed = await sharp(f2[Math.min(f2.length - 1, k)]).composite([{ input: pot }]).png().toBuffer();
  const s = 1 + AVANCE * ease(t);
  const cw = Math.round(m2.width / s), ch = Math.round(m2.height / s);
  const left = Math.round((m2.width - cw) * ANCRE[0]), top = Math.round((m2.height - ch) * ANCRE[1]);
  const a = Math.max(0, 1 - k / ECLAT);
  await sharp(posed).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "cover" }).composite(a > 0 ? [veil(ease(a))] : []).png({ compressionLevel: 3 }).toFile(out);
}
console.log(`  ${total} images montées (${(total / FPS).toFixed(1)} s, le plan 2 commence à ${(D1 / FPS).toFixed(1)} s)`);

mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `fools-casier-${FORMAT}.mp4`);
blender(`
import bpy, os
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = ${W}, ${H}, 100
scene.render.fps, scene.frame_start, scene.frame_end = ${FPS}, 1, ${total}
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
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "MEDIUM", "GOOD", 24
ff.audio_codec = "NONE"
scene.render.use_sequencer = True
scene.render.filepath = ${JSON.stringify(mp4)}
scene.render.use_file_extension = False
bpy.ops.render.render(animation=True)
print("BLENDER_OK")
`);
await sharp(resolve(work, `f${String(total).padStart(4, "0")}.png`)).jpeg({ quality: 86, mozjpeg: true }).toFile(resolve(OUT, `fools-casier-${FORMAT}.jpg`));
rmSync(tmp, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
