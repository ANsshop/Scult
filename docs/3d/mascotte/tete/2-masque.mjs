// Le masque d'édition d'une tête : une ellipse sur le visage, moins le pot (calque de bouffon-pot-pose, CALQUE=).
//   node masque.mjs <scratchpad> <nom> "cx,cy,rx,ry,angle"   (fractions du carré découpé)
import { readFileSync } from "node:fs";
import sharp from "sharp";
const [S, name, e] = process.argv.slice(2);
const T = JSON.parse(readFileSync(`${S}/fou/tetes.json`, "utf8"))[name];
const [cx, cy, rx, ry, rot] = e.split(",").map(Number);
const N = 2048;
const ell = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><rect width="100%" height="100%" fill="#000"/><ellipse cx="${cx * N}" cy="${cy * N}" rx="${rx * N}" ry="${ry * N}" transform="rotate(${rot} ${cx * N} ${cy * N})" fill="#fff"/></svg>`)).greyscale().raw().toBuffer();
let pot = null;
try {
  pot = await sharp(`${S}/fou/tetes/${name}-pot.png`).extract({ left: T.left, top: T.top, width: T.side, height: T.side }).resize(N, N).extractChannel(3).blur(6).raw().toBuffer();
} catch { console.log("pas de calque du pot : masque sans découpe"); }
const out = Buffer.alloc(N * N);
for (let i = 0; i < N * N; i++) out[i] = ell[i] > 127 && !(pot && pot[i] > 12) ? 255 : 0;
await sharp(out, { raw: { width: N, height: N, channels: 1 } }).png().toFile(`${S}/fou/tetes/${name}-masque.png`);
// contrôle : le masque en rouge sur la découpe
const crop = await sharp(`${S}/fou/tetes/${name}-crop.png`).removeAlpha().raw().toBuffer();
for (let i = 0; i < N * N; i++) if (out[i]) crop[i * 3] = Math.min(255, crop[i * 3] + 90);
await sharp(crop, { raw: { width: N, height: N, channels: 3 } }).resize(700).jpeg({ quality: 82 }).toFile(`${S}/fou/tetes/${name}-masque-vue.jpg`);
