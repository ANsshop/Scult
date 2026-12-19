// Ramène les tons d'une image éditée par une IA (assombrie, désaturée) à ceux de la photo d'origine : courbe par canal
// apprise par correspondance d'histogrammes hors du masque (même contenu), lissée, appliquée à TOUTE l'image éditée
// (le pot reste cohérent avec ce qui l'entoure, sans couture).
//   node tons.mjs <original> <édité> <masque.png> <sortie.png> [force=1]
import sharp from "sharp";
const [origP, editP, maskP, outP, fS] = process.argv.slice(2);
const F = Number(fS ?? 1);
const o = await sharp(origP).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = o.info.width, H = o.info.height;
const e = await sharp(editP).resize(W, H).removeAlpha().raw().toBuffer();
const m = await sharp(maskP).resize(W, H).greyscale().raw().toBuffer();
const maps = [];
for (let k = 0; k < 3; k++) {
  const he = new Float64Array(256), ho = new Float64Array(256);
  for (let p = 0; p < W * H; p++) if (m[p] < 20) { he[e[p * 3 + k]]++; ho[o.data[p * 3 + k]]++; }
  const cdf = (h) => { const c = new Float64Array(256); let s = 0; const t = h.reduce((a, b) => a + b, 0); for (let i = 0; i < 256; i++) { s += h[i]; c[i] = s / t; } return c; };
  const ce = cdf(he), co = cdf(ho); const raw = new Float64Array(256);
  let j = 0; for (let i = 0; i < 256; i++) { while (j < 255 && co[j] < ce[i]) j++; raw[i] = j; }
  // lissage de la courbe (moyenne glissante) et monotonie
  const sm = new Float64Array(256); for (let i = 0; i < 256; i++) { let s = 0, c = 0; for (let d = -6; d <= 6; d++) { const ii = i + d; if (ii >= 0 && ii < 256) { s += raw[ii]; c++; } } sm[i] = s / c; }
  for (let i = 1; i < 256; i++) sm[i] = Math.max(sm[i], sm[i - 1]);
  maps.push(sm.map((v, i) => Math.round(i * (1 - F) + v * F)));
}
const out = Buffer.alloc(W * H * 3);
for (let p = 0; p < W * H; p++) for (let k = 0; k < 3; k++) out[p * 3 + k] = Math.max(0, Math.min(255, maps[k][e[p * 3 + k]]));
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(outP);
console.log("tons recalés");
