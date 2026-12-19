// Masque d'édition pour remplacer le pot simple de Soul par le vrai pot : la silhouette du cylindre ajusté (réglages de
// projette.mjs), élargie de `marge` px (et prolongée vers le haut de `haut` px si le vrai pot doit être plus élancé),
// SANS les doigts posés devant (peau), qui restent ceux de la photo. Blanc = à refaire, noir = gardé.
//   node masque.mjs <photo> <réglages.json> <sortie.png> [marge=28] [haut=0]
import { readFileSync } from "node:fs";
import sharp from "sharp";

const [photoPath, paramsPath, outPath, margeS, hautS] = process.argv.slice(2);
const P = JSON.parse(readFileSync(paramsPath, "utf8"));
const marge = Number(margeS ?? 28), haut = Number(hautS ?? 0);
const photo = await sharp(photoPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = photo.info.width, H = photo.info.height, src = photo.data;
const [Tx, Ty] = P.T, [Bx, By] = P.B;
const RT = P.RT ?? P.R, RB = P.RB ?? P.R, bT = P.bT ?? 0, bB = P.bB ?? 0;
const L = Math.hypot(Bx - Tx, By - Ty), ux = (Bx - Tx) / L, uy = (By - Ty) / L, vx = uy, vy = -ux;
// La silhouette : le polygone de l'ellipse du haut (entière), des côtés, et de l'ellipse du bas (entière).
const pts = [];
for (let i = 0; i <= 72; i++) { const a = Math.PI + (Math.PI * i) / 72; pts.push([Tx + vx * RT * Math.cos(a) + ux * Math.abs(bT) * Math.sin(a) - ux * haut, Ty + vy * RT * Math.cos(a) + uy * Math.abs(bT) * Math.sin(a) - uy * haut]); }
for (let i = 0; i <= 72; i++) { const a = (Math.PI * i) / 72; pts.push([Bx + vx * RB * Math.cos(a) + ux * Math.abs(bB) * Math.sin(a), By + vy * RB * Math.cos(a) + uy * Math.abs(bB) * Math.sin(a)]); }
const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#000"/><path d="M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} Z" fill="#fff" stroke="#fff" stroke-width="${2 * marge}" stroke-linejoin="round"/></svg>`;
const base = await sharp(Buffer.from(svg)).removeAlpha().greyscale().raw().toBuffer();
// Les doigts devant : la peau (dilatée de 3 px) reste noire dans le masque.
const peau = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return r > 70 && r > g && g >= b * 0.85 && mx - mn > 18 && r - b > 22 && r - g < 90; };
const skin = new Uint8Array(W * H);
for (let p = 0; p < W * H; p++) if (base[p] > 128 && peau(src[p * 3], src[p * 3 + 1], src[p * 3 + 2])) skin[p] = 1;
const out = Buffer.from(base);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!skin[y * W + x]) continue;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) out[yy * W + xx] = 0; }
}
for (const [a, b, c, d] of P.proteger ?? []) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) out[y * W + x] = 0;
await sharp(out, { raw: { width: W, height: H, channels: 1 } }).png().toFile(outPath);
let n = 0; for (const v of out) if (v > 128) n++;
console.log(`masque : ${n} px à refaire`);
