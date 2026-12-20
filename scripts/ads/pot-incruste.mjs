// Pose le vrai pot 3D sur une photo de décor (2026-12-18 : créas « le pot mis en scène », décors faits avec Soul).
// Le pot vient de scripts/3d/pot_incruste.py : rendu à la taille de la photo, déjà à sa place et à sa perspective,
// avec son ombre (noir semi-transparent). Ici on l'accorde à la photo puis on le pose :
//  - flou léger : une photo de téléphone n'est jamais aussi nette qu'un rendu ;
//  - noirs : le noir du pot ne descend pas sous le noir le plus profond de la photo autour de lui (sinon il « flotte ») ;
//  - l'ombre se règle à part (force) ;
//  - gamma (2026-12-20, propositions de hero) : sur une photo au flash très contrastée, le rendu paraît gris anthracite
//    à côté des vrais noirs de la scène (« ça fait jeu vidéo ») ; un gamma de 1,4 à 1,8 sur la luminance du pot
//    (teinte gardée) creuse ses noirs et ses gris sans toucher à ses blancs.
// Le grain d'unification se passe ensuite sur l'image entière : node scripts/ads/noir-rose.mjs <sortie> <fini> --grain-seul
//
//  - conforme (2026-12-20, « la couleur du pot des hero est toujours pas conforme ») : on mesure le rose et le noir du
//    rendu et on les ramène exactement à ceux du pot de la fiche produit (pre-workout-fools-face, rendu de la galerie
//    passé au DENSE de bouffon-images.mjs : rose moyen 187,31,92, noir 35,35,35). Le rose garde ses reflets (sa
//    teinte, sa saturation et sa valeur sont décalées d'un bloc), le noir passe par une courbe. Remplace --gamma/--eclat.
//
//   node scripts/ads/pot-incruste.mjs <photo> <pot.png> <sortie.png> [--flou 0.7] [--noirs auto|0-80] [--ombre 1] [--gamma 1] [--eclat 1] [--conforme]
//   → <sortie.png> et <sortie>-gros-plan.jpg (×2 autour du pot, pour le contrôle)
import { dirname, extname, join, basename } from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2);
const pos = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const opt = (nom, def) => { const i = args.indexOf(`--${nom}`); return i < 0 ? def : args[i + 1]; };
if (pos.length !== 3) {
  console.error("Usage : node scripts/ads/pot-incruste.mjs <photo> <pot.png> <sortie.png> [--flou 0.7] [--noirs auto|0-80] [--ombre 1]");
  process.exit(1);
}
const [photoPath, potPath, outPath] = pos;
const FLOU = Number(opt("flou", 0.7));
const OMBRE = Number(opt("ombre", 1));
const NOIRS = opt("noirs", "auto");
const GAMMA = Number(opt("gamma", 1));
const ECLAT = Number(opt("eclat", 1));
const CONFORME = args.includes("--conforme");

const photo = await sharp(photoPath).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = photo.info;
let potImg = sharp(potPath).ensureAlpha().resize(W, H, { fit: "fill" });
const pot = await potImg.raw().toBuffer({ resolveWithObject: true });
const P = pot.data;
const N = W * H;

// La boîte du pot (pixels nettement opaques et clairs ou foncés : on la prend sur l'alpha > 0,9, l'ombre étant plus
// transparente), pour mesurer le noir de la photo autour de lui et cadrer le gros plan.
let x0 = W, y0 = H, x1 = 0, y1 = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (P[(y * W + x) * 4 + 3] > 230) {
  if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
}
if (x1 <= x0) { console.error("Le rendu du pot est vide."); process.exit(1); }

// Le noir le plus profond de la photo autour du pot (1er centile de la luminance dans une marge d'une demi-largeur).
let noir = 0;
if (NOIRS === "auto") {
  const m = Math.round((x1 - x0) * 0.5);
  const lum = [];
  for (let y = Math.max(0, y0 - m); y < Math.min(H, y1 + m); y += 2) for (let x = Math.max(0, x0 - m); x < Math.min(W, x1 + m); x += 2) {
    const i = (y * W + x) * 3;
    lum.push(0.2126 * photo.data[i] + 0.7152 * photo.data[i + 1] + 0.0722 * photo.data[i + 2]);
  }
  lum.sort((a, b) => a - b);
  noir = lum[Math.floor(lum.length * 0.01)];
} else noir = Number(NOIRS);

// Le rose et le noir de référence : ceux du pot de la fiche produit (mesurés sur public/bouffon/pre-workout-fools-face-1600.webp).
const ROSE_REF = [187, 31, 92], NOIR_REF = 35;
const hsv = (r, g, b) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx / 255];
};
const rgb = (h, s, v) => {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
};
const estRose = ([h, s, v]) => h >= 300 && h <= 350 && s > 0.45 && v > 0.25;
let conf = null;
if (CONFORME) {
  const rose = [0, 0, 0, 0], gris = [0, 0];
  for (let i = 0; i < N; i++) {
    if (P[i * 4 + 3] < 250) continue;
    const r = P[i * 4], g = P[i * 4 + 1], b = P[i * 4 + 2], c = hsv(r, g, b);
    if (estRose(c)) { rose[0] += r; rose[1] += g; rose[2] += b; rose[3]++; }
    else if (c[1] < 0.2 && c[2] < 0.3) { gris[0] += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; gris[1]++; }
  }
  if (!rose[3] || !gris[1]) { console.error("--conforme : pas assez de rose ou de noir mesurés sur le rendu."); process.exit(1); }
  const [hm, sm, vm] = hsv(rose[0] / rose[3], rose[1] / rose[3], rose[2] / rose[3]);
  const [ht, st, vt] = hsv(...ROSE_REF);
  const lm = gris[0] / gris[1], lt = NOIR_REF / 255;
  conf = { dh: ht - hm, ks: st / sm, kv: vt / vm, gamma: Math.log(lt) / Math.log(lm) };
  console.log(`conforme : rose mesuré ${[rose[0], rose[1], rose[2]].map((v) => Math.round(v / rose[3])).join(",")} → ${ROSE_REF.join(",")}, noir ${Math.round(lm * 255)} → ${NOIR_REF} (courbe ${conf.gamma.toFixed(2)})`);
}

// On sépare le pot (opaque) de son ombre : sur l'attrape-ombre, Cycles rend l'ombre en noir à alpha partiel. Un pixel
// du pot garde sa couleur ; l'ombre, elle, voit son alpha multiplié par OMBRE.
const out = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  let r = P[i * 4], g = P[i * 4 + 1], b = P[i * 4 + 2];
  let a = P[i * 4 + 3];
  const sombreEtTransparent = a < 250 && r + g + b < 12;
  // La courbe sur la luminance seule : les trois canaux gardent leur rapport, donc le rose reste rose. Elle ne
  // s'applique qu'aux noirs et aux gris : sur le rose de l'étiquette, elle l'éteignait (2026-12-20, « le pot est trop
  // fade, il a pas de couleur »). Plus un pixel est saturé, moins il est assombri ; --eclat avive en plus le rose.
  // Mode conforme : le rose décalé d'un bloc vers celui de la fiche produit, les gris par la courbe du noir ; entre
  // les deux, un mélange selon la saturation du pixel.
  if (conf && !sombreEtTransparent) {
    const c = hsv(r, g, b);
    const w = Math.min(1, Math.max(0, (c[1] - 0.2) / 0.3));
    const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const f = L > 0 ? Math.pow(L, conf.gamma) / L : 1;
    const n = [r * f, g * f, b * f];
    const p = w > 0 ? rgb((c[0] + conf.dh + 360) % 360, Math.min(1, c[1] * conf.ks), Math.min(1, c[2] * conf.kv)) : n;
    r = Math.min(255, n[0] * (1 - w) + p[0] * w); g = Math.min(255, n[1] * (1 - w) + p[1] * w); b = Math.min(255, n[2] * (1 - w) + p[2] * w);
  } else if ((GAMMA !== 1 || ECLAT !== 1) && !sombreEtTransparent) {
    const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const w = Math.min(1, Math.max(0, ((mx > 0 ? (mx - mn) / mx : 0) - 0.2) / 0.3));
    if (L > 0) {
      const f = Math.pow(Math.pow(L, GAMMA) / L, 1 - w) * (1 + (ECLAT - 1) * w);
      r = Math.min(255, r * f); g = Math.min(255, g * f); b = Math.min(255, b * f);
    }
  }
  if (sombreEtTransparent) a = Math.min(255, Math.round(a * OMBRE));
  // Les noirs relevés au niveau de ceux de la photo (sur la partie opaque seulement).
  const k = 1 - noir / 255;
  out[i * 4] = Math.round(noir + r * k);
  out[i * 4 + 1] = Math.round(noir + g * k);
  out[i * 4 + 2] = Math.round(noir + b * k);
  if (sombreEtTransparent) { out[i * 4] = 0; out[i * 4 + 1] = 0; out[i * 4 + 2] = 0; }
  out[i * 4 + 3] = a;
}
let calque = sharp(out, { raw: { width: W, height: H, channels: 4 } });
if (FLOU > 0.3) calque = calque.blur(FLOU);
const calqueBuf = await calque.png().toBuffer();

const fini = sharp(photo.data, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: calqueBuf, blend: "over" }]);
const ext = extname(outPath).toLowerCase();
if (ext === ".png") await fini.png().toFile(outPath);
else await fini.jpeg({ quality: 94, mozjpeg: true }).toFile(outPath);

// Le gros plan, pour regarder les bords, l'ombre et l'étiquette.
const m = Math.round((x1 - x0) * 0.35);
const box = { left: Math.max(0, x0 - m), top: Math.max(0, y0 - m), width: 0, height: 0 };
box.width = Math.min(W, x1 + m) - box.left;
box.height = Math.min(H, y1 + m) - box.top;
await sharp(outPath).extract(box).resize({ width: Math.min(1600, box.width * 2) }).jpeg({ quality: 88 })
  .toFile(join(dirname(outPath), `${basename(outPath, ext)}-gros-plan.jpg`));
console.log(`pot posé : boîte ${x0},${y0} → ${x1},${y1}, noir relevé à ${noir.toFixed(1)}, flou ${FLOU}, ombre ${OMBRE}, ${conf ? "couleurs de la fiche produit" : `gamma ${GAMMA}, éclat ${ECLAT}`}`);
