// Les images du gabarit des e-mails (src/lib/notify/templates.ts, 2026-12-08 : « il faut qu'on travaille le pattern
// de mail »). Une messagerie n'affiche que des images servies par le site, en PNG ou en JPEG : le logo en blanc, deux
// bandeaux (le bouffon, le pot), la bouche du pied de page. Toutes en double définition (le gabarit les affiche à la
// moitié de leur taille). La police des titres est copiée à côté : Apple Mail la charge, Gmail prend la suivante.
//
//   node scripts/emails-images.mjs <image du pot de face (f0192.png du rendu scripts/3d/pot_video.py)>
//     → public/emails/fools-logo.png, hero-bouffon.jpg, hero-pot.jpg, fools-bouche.png, barlow-condensed-800-italic.woff2
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const OUT = resolve(ROOT, "public/emails");
mkdirSync(OUT, { recursive: true });

// Le logo : le tracé du site, en blanc cassé, sans fond. Affiché en 132 × 28.
const svg = readFileSync(resolve(ROOT, "public/brand/logo.svg"), "utf8").replace(/currentColor/g, "#f2f0ea");
await sharp(Buffer.from(svg), { density: 300 }).resize({ width: 396 }).png().toFile(resolve(OUT, "fools-logo.png"));

// Le bandeau du bouffon : il pousse le pot vers l'objectif (l'affiche du hero), durci un peu. Affiché en 600 × 320.
await sharp(resolve(ROOT, "docs/refonte-bouffon/sources/hero-dark-desktop.jpg"))
  .resize(1200, 640, { fit: "cover", position: "centre" }).linear(1.12, -12).jpeg({ quality: 80, mozjpeg: true }).toFile(resolve(OUT, "hero-bouffon.jpg"));

// Le bandeau du pot : le haut du pot 3D de face (le couvercle, le nom, le bouffon de l'étiquette), le noir redescendu
// comme dans les vidéos. Affiché en 600 × 320.
const pot = process.argv[2];
if (pot) {
  const NOIR = 0.1, GAMMA = 1.4;
  const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
  const { data, info } = await sharp(resolve(pot)).extract({ left: 0, top: 470, width: 1080, height: 576 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) { const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])]; data[i] *= k; data[i + 1] *= k; data[i + 2] *= k; }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).resize(1200, 640, { fit: "fill" }).jpeg({ quality: 82, mozjpeg: true }).toFile(resolve(OUT, "hero-pot.jpg"));
}

// La bouche chromée du logo, pour le pied de page (fond noir). Affichée en 120 px de large.
await sharp(resolve(ROOT, "public/brand/bouche/fools-bouche-chrome.png")).resize({ width: 240 }).png({ compressionLevel: 9 }).toFile(resolve(OUT, "fools-bouche.png"));

copyFileSync(resolve(ROOT, "src/fonts/barlow-condensed-latin-800-italic.woff2"), resolve(OUT, "barlow-condensed-800-italic.woff2"));
console.log("✓ public/emails");
