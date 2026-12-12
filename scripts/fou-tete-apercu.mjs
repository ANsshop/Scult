// Les images de la page de travail /apercu/fou (2026-12-08, « il faut qu'on revoie la tête du fou ») : chaque image du
// site où le bouffon apparaît, avant et après le changement de tête, et la fiche de la nouvelle tête.
// La tête seule est refaite (édition par masque, d'après l'image de référence docs/ads/cctv/refs/reference-plan7.png) :
// le corps, les mains, le pot et le décor sont ceux de l'image d'origine, au pixel près.
//
//   node scripts/fou-tete-apercu.mjs <dossier des images refaites> <fichier des zones (tetes.json)>
//     → public/apercu/fou/avant/, public/apercu/fou/apres/, public/apercu/fou/fiche-tete.jpg
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";

const [DIR, ZONES] = process.argv.slice(2).map((p) => resolve(p));
const T = JSON.parse(readFileSync(ZONES, "utf8"));
const OUT = "public/apercu/fou";
mkdirSync(`${OUT}/avant`, { recursive: true });
mkdirSync(`${OUT}/apres`, { recursive: true });

for (const name of Object.keys(T)) {
  const src = `docs/refonte-bouffon/sources/${name}.jpg`;
  const m = await sharp(src).metadata();
  const width = m.width > m.height ? 1920 : 1170;
  await sharp(src).resize({ width }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/avant/${name}.jpg`);
  await sharp(`${DIR}/${name}.jpg`).resize({ width }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/apres/${name}.jpg`);
}

// La fiche : l'image de référence, puis la tête telle qu'elle est dans quatre images (face, penchée, contre-plongée).
const N = 900;
const head = async (name, k = 0.7) => {
  const t = T[name];
  const side = Math.round(t.side * k), off = Math.round((t.side - side) / 2);
  return sharp(`${DIR}/${name}.jpg`).extract({ left: t.left + off, top: t.top + off, width: side, height: side }).resize(N, N).toBuffer();
};
const ref = await sharp("docs/ads/cctv/refs/reference-plan7.png").resize(N, N, { fit: "cover", position: "top" }).toBuffer();
const tiles = [ref, await head("hero-dark-desktop"), await head("hero-dark-mobile"), await head("hero-tirage-blanc-mobile"), await head("tirage-scene"), await head("pot-avant-serre-net")];
const G = 12, W = 3 * N + 4 * G, H = 2 * N + 3 * G;
await sharp({ create: { width: W, height: H, channels: 3, background: "#070707" } })
  .composite(tiles.map((input, i) => ({ input, left: G + (i % 3) * (N + G), top: G + Math.floor(i / 3) * (N + G) })))
  .jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}/fiche-tete.jpg`);
console.log("✓", OUT);
