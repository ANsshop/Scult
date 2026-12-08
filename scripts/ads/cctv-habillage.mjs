// L'habillage « vidéosurveillance » de la vidéo TikTok à la caméra de surveillance (2026-12-08 : « on change l'angle,
// avec Higgsfield en vidéo générée et toi en 3D » → fausses images de caméra de sécurité d'une salle vide, la nuit).
// Les images clés (docs/ads/cctv/cles/cle-<n>.jpg, générées d'après la référence du bouffon et la feuille du pot) ne
// portent aucun texte : l'horodatage, le numéro de caméra, le point d'enregistrement, les lignes et le grain sont
// posés ici, pour qu'ils soient exacts et identiques d'un plan à l'autre.
//
//   node scripts/ads/cctv-habillage.mjs      → public/apercu/cctv/plan-<n>.jpg (les images clés habillées, à valider)
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const W = 1080, H = 1920;
// Un plan : son image clé, sa caméra, son heure. Pas de date à l'écran : elle passerait pour une date de sortie.
export const PLANS = [
  { n: 1, cam: "CAM 01", heure: "03:07:41", titre: "La salle vide" },
  { n: 2, cam: "CAM 01", heure: "03:07:44", titre: "Il est là" },
  { n: 3, cam: "CAM 02", heure: "03:07:52", titre: "Il traverse la salle" },
  { n: 4, cam: "CAM 03", heure: "03:08:05", titre: "Il pose le pot et regarde la caméra" },
  { n: 5, cam: "CAM 03", heure: "03:08:09", titre: "Il est contre l'objectif" },
  { n: 6, cam: "CAM 03", heure: "03:08:31", titre: "Il n'y a plus que le pot" },
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Le calque de la caméra : textes blancs cernés de noir, comme une incrustation ; le point rouge ; des lignes fines. */
export function osd({ cam, heure, message }, rec = true) {
  const t = (x, y, s, anchor = "start") => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Menlo, Consolas, monospace" font-size="34" font-weight="700" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke" letter-spacing="2">${esc(s)}</text>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><pattern id="l" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".22"/></pattern>
<radialGradient id="v" cx="50%" cy="50%" r="72%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
<rect width="100%" height="100%" fill="url(#l)"/><rect width="100%" height="100%" fill="url(#v)"/>
${t(64, 268, cam)}${t(W - 64, 268, heure, "end")}
${rec ? `<circle cx="78" cy="305" r="13" fill="#ff2222"/>${t(104, 317, "REC")}` : ""}
${message ? `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-family="Menlo, Consolas, monospace" font-size="64" font-weight="700" fill="#fff" stroke="#000" stroke-width="7" paint-order="stroke" letter-spacing="6">${esc(message)}</text>` : ""}
</svg>`);
}
export async function grain(seed) {
  const n = Buffer.alloc(W * H * 4);
  let x = seed * 9301 + 49297;
  for (let i = 0; i < n.length; i += 4) { x = (x * 1103515245 + 12345) & 0x7fffffff; const v = x & 255; n[i] = n[i + 1] = n[i + 2] = v > 127 ? 255 : 0; n[i + 3] = (x >> 8) % 34; }
  return sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}
/**
 * Le pot en couleur (2026-12-08 : « y a pas assez de couleur pour le pot »). Dans une image en noir et blanc, tout ce
 * qui est rose est le pot : on pousse ce rose (plus saturé, plus clair, tiré vers le rose de la marque) et on lui
 * ajoute un halo, comme si le film métallisé accrochait le néon. Le reste de l'image ne bouge pas.
 */
export async function potVif(input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = Buffer.alloc(info.width * info.height);
  for (let i = 0, m = 0; i < data.length; i += 3, m++) {
    const r = data[i], g = data[i + 1], bl = data[i + 2];
    const max = Math.max(r, g, bl), min = Math.min(r, g, bl), c = max - min;
    if (r !== max || c < 26 || max < 60 || bl <= g) continue;           // pas rose : le rouge domine, le bleu passe le vert
    const k = Math.min(1, (c - 26) / 50);                                // rose à peine teinté : à peine poussé
    const lum = Math.min(255, max * 1.28 + 24);
    data[i] = Math.round(r + (lum - r) * k);
    data[i + 1] = Math.round(g + (lum * 0.16 - g) * k);                  // vers #ff2e93 : très peu de vert, un bleu moyen
    data[i + 2] = Math.round(bl + (lum * 0.58 - bl) * k);
    mask[m] = Math.round(255 * k);
  }
  const halo = await sharp(mask, { raw: { width: info.width, height: info.height, channels: 1 } }).blur(26).linear(2.4, 0).toBuffer();
  const glow = Buffer.alloc(info.width * info.height * 4);
  for (let m = 0, i = 0; m < halo.length; m++, i += 4) { glow[i] = 255; glow[i + 1] = 46; glow[i + 2] = 147; glow[i + 3] = Math.min(150, halo[m]); }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
    .composite([{ input: glow, raw: { width: info.width, height: info.height, channels: 4 }, blend: "screen" }]).png().toBuffer();
}
/** Une image habillée : un peu adoucie et bruitée (une vraie caméra de sécurité ne pique pas), le pot en couleur, puis l'incrustation. */
export async function habille(input, plan, seed = 1) {
  const base = await potVif(await sharp(input).resize(W, H, { fit: "cover" }).blur(0.6).toBuffer());
  return sharp(base).composite([{ input: await grain(seed), blend: "overlay" }, { input: osd(plan) }]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = resolve(ROOT, "public/apercu/cctv");
  mkdirSync(out, { recursive: true });
  for (const p of PLANS) await (await habille(resolve(ROOT, `docs/ads/cctv/cles/cle-${p.n}.jpg`), p, p.n)).jpeg({ quality: 88, mozjpeg: true }).toFile(resolve(out, `plan-${p.n}.jpg`));
  console.log("✓ public/apercu/cctv");
}
