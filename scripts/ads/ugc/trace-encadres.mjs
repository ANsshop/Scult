// Trace sur l'image les encadrés de la vraie étiquette (décalés de dx, dy en pixels de texture) pour régler à la main.
//   node trace-encadres.mjs <image> <réglages.json> <sortie.jpg> [x0 y0 x1 y1 de la vue]
import { readFileSync } from "node:fs";
import sharp from "sharp";
const [imgPath, paramsPath, outPath, ...v] = process.argv.slice(2);
const P = JSON.parse(readFileSync(paramsPath, "utf8"));
const { width: W, height: H } = await sharp(imgPath).metadata();
const [tx0, ty0, tx1, ty1] = P.texture_boite; const tcx = (tx0 + tx1) / 2, tR = (tx1 - tx0) / 2, tH = ty1 - ty0;
const [Tx, Ty] = P.T, [Bx, By] = P.B, RT = P.RT ?? P.R, RB = P.RB ?? P.R, bT = P.bT ?? 0, bB = P.bB ?? 0;
const L = Math.hypot(Bx - Tx, By - Ty), ux = (Bx - Tx) / L, uy = (By - Ty) / L, vx = uy, vy = -ux;
const BT = P.bague_texture ?? 0.15, BP = P.couvercle_photo ?? BT, MIR = !!P.miroir;
const f = (qx, qy) => { let s = (qx - tcx) / tR; if (MIR) s = -s; if (s <= -1 || s >= 1) return null; const th = Math.asin(s), hT = (qy - ty0) / tH; const h = hT < BT ? (hT / BT) * BP : BP + ((hT - BT) / (1 - BT)) * (1 - BP); const b = bT + (bB - bT) * h, R = RT + (RB - RT) * h; return [Tx + (Bx - Tx) * h + vx * R * Math.sin(th) + ux * b * Math.cos(th), Ty + (By - Ty) * h + vy * R * Math.sin(th) + uy * b * Math.cos(th)]; };
let svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
for (const e of P.encadres) {
  const [x0, y0, x1, y1] = e.boite, dx = e.dx ?? 0, dy = e.dy ?? 0;
  const pts = [];
  for (let t = 0; t <= 1; t += 0.05) pts.push(f(x0 + (x1 - x0) * t + dx, y0 + dy));
  for (let t = 0; t <= 1; t += 0.05) pts.push(f(x1 + dx, y0 + (y1 - y0) * t + dy));
  for (let t = 1; t >= 0; t -= 0.05) pts.push(f(x0 + (x1 - x0) * t + dx, y1 + dy));
  for (let t = 1; t >= 0; t -= 0.05) pts.push(f(x0 + dx, y0 + (y1 - y0) * t + dy));
  const ok = pts.filter(Boolean);
  svg += `<path d="M${ok.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")} Z" fill="none" stroke="#0f0" stroke-width="1"/>`;
}
svg += "</svg>";
const buf = await sharp(imgPath).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
const [a, b, c, d] = v.length ? v.map(Number) : [0, 0, W, H];
await sharp(buf).extract({ left: a, top: b, width: c - a, height: d - b }).resize({ width: Math.min(1000, (c - a) * 3) }).jpeg({ quality: 92 }).toFile(outPath);
