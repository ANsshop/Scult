// Repose la tête refaite dans la bannière : seule la zone du masque change, fondue sur ses bords ; le pot reste celui d'origine.
//   node repose.mjs <scratchpad> <nom> <tête générée.png> <sortie.jpg> [adoucissement]
import { readFileSync } from "node:fs";
import sharp from "sharp";
const [S, name, gen, out, soft = "0"] = process.argv.slice(2);
const T = JSON.parse(readFileSync(`${S}/fou/tetes.json`, "utf8"))[name];
const src = `docs/refonte-bouffon/sources/${name}.jpg`;
const side = T.side;
let head = sharp(gen).resize(side, side, { kernel: "lanczos3" }).removeAlpha();
if (Number(soft) > 0) head = head.blur(Number(soft));
const H = await head.raw().toBuffer();
const O = await sharp(src).extract({ left: T.left, top: T.top, width: side, height: side }).removeAlpha().raw().toBuffer();
// le masque, rétréci d'un rien puis adouci : la couture tombe dans la zone repeinte
const M = await sharp(`${S}/fou/tetes/${name}-masque.png`).resize(side, side).blur(1.5).threshold(200).blur(Math.max(3, side * 0.008)).extractChannel(0).raw().toBuffer();
const R = Buffer.alloc(side * side * 3);
for (let i = 0; i < side * side; i++) { const a = M[i] / 255; for (let c = 0; c < 3; c++) R[i * 3 + c] = Math.round(O[i * 3 + c] * (1 - a) + H[i * 3 + c] * a); }
const patch = await sharp(R, { raw: { width: side, height: side, channels: 3 } }).png().toBuffer();
await sharp(src).composite([{ input: patch, left: T.left, top: T.top }]).jpeg({ quality: 92, mozjpeg: true }).toFile(out);
console.log("✓", out);
