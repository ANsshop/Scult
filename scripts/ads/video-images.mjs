// Les images d'une vidéo, en JPEG dans un dossier — pour contrôler un plan généré image par image, ou le remonter.
// Blender lit la vidéo (la machine n'a pas d'autre outil).
//   node scripts/ads/video-images.mjs <vidéo.mp4> <dossier>     → <dossier>/0001.jpg …, et sur la sortie : largeur hauteur images cadence
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

const [mp4, dir] = process.argv.slice(2).map((p) => resolve(p));
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const py = resolve(tmpdir(), `fools-video-images-${process.pid}.py`);
writeFileSync(py, `
import bpy
scene = bpy.context.scene
se = scene.sequence_editor_create()
strips = se.strips if hasattr(se, "strips") else se.sequences
strip = strips.new_movie(name="plan", filepath=${JSON.stringify(mp4)}, channel=1, frame_start=1)
el = strip.elements[0]
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = el.orig_width, el.orig_height, 100
fps = getattr(strip, "fps", 24)
scene.render.fps = round(fps)
scene.frame_start, scene.frame_end = 1, strip.frame_final_duration
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
img = scene.render.image_settings
if hasattr(img, "media_type"):
    img.media_type = "IMAGE"
img.file_format, img.quality = "JPEG", 95
scene.render.use_sequencer = True
scene.render.filepath = ${JSON.stringify(dir + "/")}
bpy.ops.render.render(animation=True)
print("IMAGES_OK", el.orig_width, el.orig_height, strip.frame_final_duration, round(fps, 2))
`);
const log = execFileSync(BLENDER, ["--background", "--factory-startup", "--python", py], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
rmSync(py);
const ok = log.split("\n").find((l) => l.startsWith("IMAGES_OK"));
if (!ok) throw new Error(log.slice(-1500));
console.log(ok.replace("IMAGES_OK ", ""));
