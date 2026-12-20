// L'affiche du hero pour un écran de téléphone (2026-12-20, propositions de hero « plus dynamique »).
// Un téléphone (390 × 844) est plus haut qu'une image 9:16 : en plein écran, l'image 9:16 remplit la hauteur et perd
// ses côtés, et le titre du hero, posé en bas (de 66 à 94 % de la hauteur), recouvre le bas du sujet. Ici l'image garde
// toute sa largeur ; on la place en hauteur (--haut : où tombe son bord supérieur, en pixels de la sortie) et on
// complète le haut et le bas par un prolongement sombre (bande voisine retournée, floutée, qui s'éteint vers le
// noir) : ces deux zones sont sous les voiles du hero (en-tête en haut, titre et bouton en bas).
//
//   node scripts/ads/affiche-telephone.mjs <source> <sortie.jpg> --haut 128 [--largeur 1080] [--hauteur 2338]
//   Règle : le bas du pot à 66 % de la hauteur au plus (le titre commence là) ; le haut du sujet sous l'en-tête
//   (10,4 % de la hauteur).
import sharp from "sharp";

const args = process.argv.slice(2);
const opt = (nom, def) => { const i = args.indexOf(`--${nom}`); return i < 0 ? def : Number(args[i + 1]); };
const [src, out] = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!src || !out) {
  console.error("Usage : node scripts/ads/affiche-telephone.mjs <source> <sortie.jpg> --haut 128 [--largeur 1080] [--hauteur 2338]");
  process.exit(1);
}
const W = opt("largeur", 1080), H = opt("hauteur", 2338);
const meta = await sharp(src).metadata();
const h = Math.round((meta.height * W) / meta.width);
const top = Math.round(opt("haut", Math.round((H - h) / 2)));
const image = await sharp(src).resize(W, h).removeAlpha().raw().toBuffer();

// Un prolongement de `gap` px : la bande de l'image qui touche le bord, retournée, floutée, puis éteinte vers le noir.
async function prolonge(gap, enHaut) {
  if (gap <= 0) return null;
  const bande = Math.min(h, Math.max(gap, 200));
  const y0 = enHaut ? 0 : h - bande;
  let b = sharp(image, { raw: { width: W, height: h, channels: 3 } }).extract({ left: 0, top: y0, width: W, height: bande }).flip();
  b = sharp(await b.blur(18).toBuffer(), { raw: { width: W, height: bande, channels: 3 } }).resize(W, gap, { fit: "cover", position: enHaut ? "bottom" : "top" });
  const px = await b.raw().toBuffer();
  for (let y = 0; y < gap; y++) {
    // 1 contre l'image, 0 au bord de la sortie : la bande s'éteint vers le noir.
    const t = enHaut ? y / gap : 1 - y / gap;
    const k = 0.55 * t * t;
    for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) px[(y * W + x) * 3 + c] = Math.round(px[(y * W + x) * 3 + c] * k);
  }
  return sharp(px, { raw: { width: W, height: gap, channels: 3 } }).png().toBuffer();
}

const couches = [{ input: await sharp(image, { raw: { width: W, height: h, channels: 3 } }).png().toBuffer(), left: 0, top: Math.max(top, 0) }];
const haut = await prolonge(top, true);
if (haut) couches.push({ input: haut, left: 0, top: 0 });
const basGap = H - (top + h);
const bas = await prolonge(basGap, false);
if (bas) couches.push({ input: bas, left: 0, top: top + h });
// Une image placée plus haut que le bord (top < 0) est simplement recadrée.
if (top < 0) couches[0] = { input: await sharp(image, { raw: { width: W, height: h, channels: 3 } }).extract({ left: 0, top: -top, width: W, height: Math.min(h + top, H) }).png().toBuffer(), left: 0, top: 0 };
await sharp({ create: { width: W, height: H, channels: 3, background: "#000" } }).composite(couches).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
console.log(`affiche ${W} × ${H} : image ${W} × ${h} posée à ${top} px, prolongée de ${Math.max(top, 0)} px en haut et ${Math.max(basGap, 0)} px en bas`);
