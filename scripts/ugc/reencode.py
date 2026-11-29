# Vidéos de la section « Le pot, en vidéo » (src/lib/content/ugc.ts) : réencode une vidéo verticale en MP4 H.264
# 720 × 1280 muet pour le site, et sort cinq images de contrôle à regarder avant de publier (forme du pot,
# étiquette, rien d'inventé). Fait avec Blender, faute de ffmpeg sur le poste.
# Usage : Blender -b -P scripts/ugc/reencode.py -- <entrée.mp4> public/ugc/<id>.mp4 <dossier d'images de contrôle>
import bpy, os, sys

src, dst, frames_dir = sys.argv[sys.argv.index("--") + 1:][:3]
name = os.path.splitext(os.path.basename(dst))[0]

scene = bpy.context.scene
scene.sequence_editor_create()
se = scene.sequence_editor
strips = se.strips if hasattr(se, "strips") else se.sequences
strip = strips.new_movie("clip", src, 1, 1)
el = strip.elements[0]
print("SOURCE", el.orig_width, el.orig_height, "images", strip.frame_final_duration, "fps", strip.fps if hasattr(strip, "fps") else "?")

fps = round(strip.fps) if hasattr(strip, "fps") and strip.fps else 24
scene.render.fps = fps
scene.render.fps_base = 1.0
scene.frame_start = 1
scene.frame_end = strip.frame_final_duration
scene.render.resolution_x = 720
scene.render.resolution_y = 1280
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
try:
    strip.transform.scale_x = strip.transform.scale_y = max(720 / el.orig_width, 1280 / el.orig_height)
except Exception as e:
    print("échelle", e)

# images de contrôle
os.makedirs(frames_dir, exist_ok=True)
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 80
n = scene.frame_end
for i, f in enumerate([1, n // 4, n // 2, (3 * n) // 4, n]):
    scene.frame_set(f)
    scene.render.filepath = os.path.join(frames_dir, f"{name}-{i}.jpg")
    bpy.ops.render.render(write_still=True)

# la vidéo
try:
    scene.render.image_settings.media_type = "VIDEO"
except Exception:
    pass
scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.ffmpeg.codec = "H264"
scene.render.ffmpeg.constant_rate_factor = "LOW"
scene.render.ffmpeg.ffmpeg_preset = "GOOD"
scene.render.ffmpeg.gopsize = fps
scene.render.ffmpeg.audio_codec = "NONE"
scene.render.use_file_extension = False
scene.render.filepath = dst
bpy.ops.render.render(animation=True)
print("ÉCRIT", dst, os.path.getsize(dst))
