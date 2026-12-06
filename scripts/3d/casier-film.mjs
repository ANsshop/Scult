// Le film du casier (l'œuf de Pâques des clés, src/components/site/KeysEgg.tsx) : reprend les images rendues par
// scripts/3d/casier_video.py, creuse un peu les noirs, et fait assembler le film par Blender (son encodeur vidéo est
// intégré : la machine n'a pas d'autre outil).
//
//   1. Blender --background --python scripts/3d/casier_video.py -- public/models/scene-tirage-fools.glb docs/3d/bouffon/pot-scult.blend <dossier>
//      (une fois par format : FORMAT=paysage, puis FORMAT=portrait)
//   2. node scripts/3d/casier-film.mjs <dossier> paysage|portrait   → public/casier/fools-casier-<format>.mp4 et .jpg (la dernière image)
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const FRAMES = resolve(process.argv[2]);
const FORMAT = process.argv[3];
if (FORMAT !== "paysage" && FORMAT !== "portrait") throw new Error("format attendu : paysage ou portrait");
const OUT = resolve(ROOT, "public/casier");
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const [W, H] = FORMAT === "paysage" ? [1600, 900] : [900, 1600];
const COUNT = 144;

// Le rendu sort un peu voilé (lumière diffuse dans une pièce fermée) : on retire le voile et on creuse les ombres,
// sur la luminosité seule — le rose garde sa teinte. Puis le halo des néons (« c'est trop fade ») : ce qui est rose
// et vif bave en lumière autour de lui, deux fois — un halo serré, un halo large.
const NOIR = Number(process.env.NOIR ?? 0.06), GAMMA = Number(process.env.GAMMA ?? 1.28), HALO = Number(process.env.HALO ?? 0.8);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
async function grade(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, glow = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    const r = (data[i] *= k), g = (data[i + 1] *= k), b = (data[i + 2] *= k);
    // « rose et vif » : beaucoup de rouge, peu de vert.
    const pink = Math.max(0, Math.min(1, (r - 150) / 70)) * Math.max(0, Math.min(1, (r - g - 70) / 60));
    glow[i] = r * pink; glow[i + 1] = g * pink; glow[i + 2] = b * pink;
  }
  const raw = { raw: { width: w, height: h, channels: 3 } };
  const s = w / 1600; // les rayons suivent la taille de l'image
  const near = await sharp(glow, raw).blur(14 * s).linear(0.75 * HALO, 0).png().toBuffer();
  const far = await sharp(glow, raw).blur(52 * s).linear(0.9 * HALO, 0).png().toBuffer();
  return sharp(data, raw).composite([{ input: far, blend: "screen" }, { input: near, blend: "screen" }]);
}
const have = readdirSync(FRAMES).filter((f) => /^f\d{4}\.png$/.test(f));
// `APERCU=1` : seulement les images présentes, reprises en JPEG dans <dossier>/reprise — pour juger sans tout rendre.
if (process.env.APERCU === "1") {
  mkdirSync(resolve(FRAMES, "reprise"), { recursive: true });
  for (const file of have) await (await grade(resolve(FRAMES, file))).jpeg({ quality: 88 }).toFile(resolve(FRAMES, "reprise", file.replace(".png", ".jpg")));
  console.log(`  ${have.length} images reprises dans ${resolve(FRAMES, "reprise")}`);
  process.exit(0);
}
const work = resolve(tmpdir(), "fools-casier-film");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
for (let f = 1; f <= COUNT; f++) {
  const file = `f${String(f).padStart(4, "0")}.png`;
  if (!have.includes(file)) throw new Error(`image manquante : ${file}`);
  await (await grade(resolve(FRAMES, file))).png({ compressionLevel: 3 }).toFile(resolve(work, file));
}
console.log(`  ${COUNT} images reprises`);

mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `fools-casier-${FORMAT}.mp4`);
const py = resolve(tmpdir(), "fools-casier-montage.py");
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
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "MEDIUM", "GOOD", 24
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
await sharp(resolve(work, `f${String(COUNT).padStart(4, "0")}.png`)).jpeg({ quality: 86, mozjpeg: true }).toFile(resolve(OUT, `fools-casier-${FORMAT}.jpg`));
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
