// Découpe un carré autour de la tête dans chaque bannière, et une planche quadrillée pour régler les masques.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const S = process.argv[2];
const T = JSON.parse(readFileSync(`${S}/fou/tetes.json`, "utf8"));
const comp = []; let x = 0, y = 0, i = 0;
for (const [name, t] of Object.entries(T)) {
  const f = `docs/refonte-bouffon/sources/${name}.jpg`;
  const m = await sharp(f).metadata();
  const side = t.side;
  const left = Math.max(0, Math.min(m.width - side, Math.round(t.cx * m.width - side / 2)));
  const top = Math.max(0, Math.min(m.height - side, Math.round(t.cy * m.height - side / 2)));
  t.left = left; t.top = top;
  await sharp(f).extract({ left, top, width: side, height: side }).resize(2048, 2048, { kernel: "lanczos3" }).png().toFile(`${S}/fou/tetes/${name}-crop.png`);
  const h = 500; let g = "";
  for (let k = 1; k < 10; k++) g += `<line x1="${h * k / 10}" y1="0" x2="${h * k / 10}" y2="${h}" stroke="#0f0" stroke-width=".6"/><line x1="0" y1="${h * k / 10}" x2="${h}" y2="${h * k / 10}" stroke="#0f0" stroke-width=".6"/><text x="${h * k / 10 + 2}" y="10" fill="#ff0" font-size="11">${k}</text><text x="2" y="${h * k / 10 - 2}" fill="#ff0" font-size="11">${k}</text>`;
  if (t.e) g += `<ellipse cx="${t.e[0] * h}" cy="${t.e[1] * h}" rx="${t.e[2] * h}" ry="${t.e[3] * h}" transform="rotate(${t.e[4] || 0} ${t.e[0] * h} ${t.e[1] * h})" fill="none" stroke="#0ff" stroke-width="2"/>`;
  const b = await sharp(`${S}/fou/tetes/${name}-crop.png`).resize(h, h).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${h}" height="${h}">${g}</svg>`) }]).toBuffer();
  comp.push({ input: b, left: x, top: y }); x += h + 6; if (++i % 5 === 0) { x = 0; y += h + 6; }
}
writeFileSync(`${S}/fou/tetes.json`, JSON.stringify(T, null, 1));
await sharp({ create: { width: 2524, height: 1006, channels: 3, background: "#333" } }).composite(comp).jpeg({ quality: 85 }).toFile(`${S}/fou/tetes/planche.jpg`);
