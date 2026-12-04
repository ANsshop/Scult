// Le traitement « marque » des rendus du bouffon 3D (scripts/3d/render_bouffon_crea.py) : noir et blanc contrasté,
// noirs profonds, grain de pellicule. Une étape à part, pour pouvoir la régler sans refaire le rendu.
//   node scripts/3d/bouffon-crea.mjs <dossier des rendus> <dossier de sortie>
import { readdirSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";
import sharp from "sharp";

const [src, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const file of readdirSync(src).filter((f) => f.endsWith(".png"))) {
  const base = sharp(join(src, file)).greyscale().linear(1.18, -10);
  const { width, height } = await sharp(join(src, file)).metadata();
  // Le grain : un bruit gaussien, fondu en lumière douce sur l'image.
  const grain = await sharp({ create: { width, height, channels: 3, background: { r: 128, g: 128, b: 128 }, noise: { type: "gaussian", mean: 128, sigma: 22 } } }).greyscale().blur(0.6).png().toBuffer();
  const name = basename(file, ".png");
  await sharp(await base.png().toBuffer()).composite([{ input: grain, blend: "soft-light" }]).jpeg({ quality: 88, mozjpeg: true }).toFile(join(out, `${name}.jpg`));
  console.log(`✓ ${name}.jpg  ${width} × ${height}`);
}
