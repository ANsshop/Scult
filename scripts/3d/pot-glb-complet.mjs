// Le pot en un seul fichier GLB, à donner tel quel (2026-12-08 : « tu peux m'envoyer le modèle 3D du pot en glb »).
// Sur le site, le rose métallisé de l'étiquette vient de deux cartes « métal » que la visionneuse pose à l'affichage
// (components/site/Pot3D.tsx) : ouvert ailleurs, le fichier du site sort donc mat. Ici on range ces deux cartes dans
// le fichier lui-même (texture métal/rugosité des matières POT_etiquette et POT_dessus, facteurs à 1), pour que le
// film rose soit du métal dans Blender, dans un outil 3D en ligne ou sur un téléphone.
//
//   node scripts/3d/pot-glb-complet.mjs      → public/models/pre-workout-fools-complet.glb
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const M = (f) => resolve(ROOT, "public/models", f);
const MAPS = { POT_etiquette: M("pre-workout-fools-3d-metal-etiquette.jpg"), POT_dessus: M("pre-workout-fools-3d-metal-dessus.jpg") };

const glb = readFileSync(M("pre-workout-fools-3d.glb"));
if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error("pas un fichier GLB");
const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString("utf8"));
const binStart = 20 + jsonLen + 8;
let bin = Buffer.from(glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen)));
const pad = (b, fill = 0) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4), fill)]) : b);

json.images ??= []; json.textures ??= []; json.samplers ??= [{}];
for (const [name, file] of Object.entries(MAPS)) {
  const mat = json.materials.find((m) => m.name === name);
  if (!mat) throw new Error(`matière introuvable : ${name}`);
  const bytes = readFileSync(file);
  bin = pad(bin);
  json.bufferViews.push({ buffer: 0, byteOffset: bin.length, byteLength: bytes.length });
  bin = Buffer.concat([bin, bytes]);
  json.images.push({ name: `${name}_metal`, mimeType: "image/jpeg", bufferView: json.bufferViews.length - 1 });
  json.textures.push({ sampler: json.textures[mat.pbrMetallicRoughness.baseColorTexture.index].sampler ?? 0, source: json.images.length - 1 });
  // La carte porte les valeurs (vert : rugosité, bleu : métal) ; les facteurs à 1 la laissent parler.
  Object.assign(mat.pbrMetallicRoughness, { metallicRoughnessTexture: { index: json.textures.length - 1 }, metallicFactor: 1, roughnessFactor: 1 });
}
bin = pad(bin);
json.buffers[0].byteLength = bin.length;
const j = pad(Buffer.from(JSON.stringify(json), "utf8"), 0x20);
const head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8);
jh.writeUInt32LE(j.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
const out = M("pre-workout-fools-complet.glb");
writeFileSync(out, Buffer.concat([head, jh, j, bh, bin]));
console.log(`✓ ${out} (${(12 + 16 + j.length + bin.length) >> 10} Ko)`);
