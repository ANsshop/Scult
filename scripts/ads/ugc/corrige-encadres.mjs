// Corrige les petits textes faux d'un pot redessiné par une IA (Nano Banana) : pour chaque encadré de la vraie
// étiquette (« CITRULLINE 8 G », « BÊTA-ALANINE 3,2 G », « CAFÉINE 520 MG », le cœur « N°001 »), on retrouve où l'IA a
// posé le sien (corrélation entre la vraie étiquette et l'image « déroulée » sur le cylindre ajusté, en cherchant le
// décalage), puis on y repeint l'encadré exact, aux tons de l'image (percentiles accordés), fondu sur quelques pixels.
// Le reste de l'image de l'IA ne bouge pas.
//   node corrige-encadres.mjs <image IA> <réglages.json (ceux de projette.mjs, + "encadres")> <sortie.png> [--voir dossier]
import { readFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const [imgPath, paramsPath, outPath, opt, voirDir] = process.argv.slice(2);
const P = JSON.parse(readFileSync(paramsPath, "utf8"));
const im = await sharp(imgPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = im.info.width, H = im.info.height, src = im.data;
const tex = await sharp(P.texture).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const TW = tex.info.width, TH = tex.info.height, TD = tex.data;
const [tx0, ty0, tx1, ty1] = P.texture_boite;
const tcx = (tx0 + tx1) / 2, tR = (tx1 - tx0) / 2, tH = ty1 - ty0;
const [Tx, Ty] = P.T, [Bx, By] = P.B;
const RT = P.RT ?? P.R, RB = P.RB ?? P.R, bT = P.bT ?? 0, bB = P.bB ?? 0;
const L = Math.hypot(Bx - Tx, By - Ty), ux = (Bx - Tx) / L, uy = (By - Ty) / L, vx = uy, vy = -ux;
const MIROIR = !!P.miroir;
const BT = P.bague_texture ?? 0.15, BP = P.couvercle_photo ?? BT;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const srgb = (v) => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); };

// Texture (vue de face) → photo : colonne ∝ sin θ, hauteur avec la correspondance par morceaux du couvercle.
function texVersImage(qx, qy) {
  let s = (qx - tcx) / tR; if (MIROIR) s = -s;
  if (s <= -1 || s >= 1) return null;
  const th = Math.asin(s), hT = (qy - ty0) / tH;
  const h = hT < BT ? (hT / BT) * BP : BP + ((hT - BT) / (1 - BT)) * (1 - BP);
  const b = bT + (bB - bT) * h, R = RT + (RB - RT) * h;
  return [Tx + (Bx - Tx) * h + vx * R * Math.sin(th) + ux * b * Math.cos(th), Ty + (By - Ty) * h + vy * R * Math.sin(th) + uy * b * Math.cos(th)];
}
function bil(buf, w, h, ch, x, y, k) {
  x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const g = (xx, yy) => buf[(yy * w + xx) * ch + k];
  return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
}
const lumTex = (qx, qy) => 0.2126 * LIN[Math.round(bil(TD, TW, TH, 4, qx, qy, 0))] + 0.7152 * LIN[Math.round(bil(TD, TW, TH, 4, qx, qy, 1))] + 0.0722 * LIN[Math.round(bil(TD, TW, TH, 4, qx, qy, 2))];
function lumImgTex(qx, qy) { const p = texVersImage(qx, qy); if (!p) return null; return 0.2126 * LIN[Math.round(bil(src, W, H, 3, p[0], p[1], 0))] + 0.7152 * LIN[Math.round(bil(src, W, H, 3, p[0], p[1], 1))] + 0.0722 * LIN[Math.round(bil(src, W, H, 3, p[0], p[1], 2))]; }

const out = Buffer.from(src);
const rapport = [];
// L'image déroulée (vue de face, en pixels de texture) : chaque point de l'étiquette lu sur la photo.
const UW = TW, UH = TH, U = new Float32Array(UW * UH).fill(NaN);
for (let qy = 0; qy < UH; qy++) for (let qx = 0; qx < UW; qx++) { const v = lumImgTex(qx, qy); if (v !== null) U[qy * UW + qx] = v; }
const Tl = new Float32Array(UW * UH);
for (let qy = 0; qy < UH; qy++) for (let qx = 0; qx < UW; qx++) Tl[qy * UW + qx] = lumTex(qx, qy);
// Contours : norme du gradient (Sobel simplifié), insensible aux différences de tons entre l'IA et la vraie étiquette.
function grad(A) { const G = new Float32Array(UW * UH); for (let y = 1; y < UH - 1; y++) for (let x = 1; x < UW - 1; x++) { const a = (i) => (Number.isNaN(A[i]) ? 0 : A[i]); const gx = a(y * UW + x + 1) - a(y * UW + x - 1), gy = a((y + 1) * UW + x) - a((y - 1) * UW + x); G[y * UW + x] = Math.hypot(gx, gy); } return G; }
const GU = grad(U), GT = grad(Tl);
function cherche(enc) {
  const [x0, y0, x1, y1] = enc.boite, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 + 6, hh = (y1 - y0) / 2 + 6;
  const R = enc.recherche ?? 90, [sx0, sy0] = enc.centre_estime ?? [0, 0];
  const pts = []; for (let v = -hh; v <= hh; v += 2) for (let u = -hw; u <= hw; u += 2) { const tx = Math.round(cx + u), ty = Math.round(cy + v); if (tx >= 0 && ty >= 0 && tx < UW && ty < UH) pts.push([u, v, GT[ty * UW + tx]]); }
  const mT = pts.reduce((a, p) => a + p[2], 0) / pts.length, sT = Math.sqrt(pts.reduce((a, p) => a + (p[2] - mT) ** 2, 0) / pts.length) + 1e-9;
  let best = { score: -2 };
  for (const sc of enc.echelles ?? [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2]) for (let dy = sy0 - R; dy <= sy0 + R; dy += 3) for (let dx = sx0 - R; dx <= sx0 + R; dx += 3) {
    let s1 = 0, s2 = 0, s12 = 0, n = 0;
    for (const [u, v, g] of pts) { const X = Math.round(cx + dx + u * sc), Y = Math.round(cy + dy + v * sc); if (X < 1 || Y < 1 || X >= UW - 1 || Y >= UH - 1) continue; const w = GU[Y * UW + X]; if (Number.isNaN(U[Y * UW + X])) continue; s1 += w; s2 += w * w; s12 += (g - mT) * w; n++; }
    if (n < pts.length * 0.85) continue;
    const m = s1 / n, sd = Math.sqrt(Math.max(1e-12, s2 / n - m * m)), score = s12 / n / (sT * sd);
    if (score > best.score) best = { score, dx, dy, sc };
  }
  return best;
}
for (const enc of P.encadres) {
  const [x0, y0, x1, y1] = enc.boite; // en pixels de texture
  const R0 = enc.recherche ?? 50, PAS = 2;
  // 1. le décalage (dx, dy) qui accorde au mieux la vraie étiquette et l'image déroulée (corrélation normalisée)
  const ech = [];
  for (let qy = y0; qy <= y1; qy += PAS) for (let qx = x0; qx <= x1; qx += PAS) ech.push([qx, qy, lumTex(qx, qy)]);
  const mT = ech.reduce((a, e) => a + e[2], 0) / ech.length;
  const sT = Math.sqrt(ech.reduce((a, e) => a + (e[2] - mT) ** 2, 0) / ech.length) + 1e-6;
  let best = { score: -2, dx: enc.dx ?? 0, dy: enc.dy ?? 0, sc: enc.sc ?? 1 };
  if (enc.auto2) best = cherche(enc);
  else if (!enc.fixe) for (let dy = -R0; dy <= R0; dy += 2) for (let dx = -R0; dx <= R0; dx += 2) {
    let sI = 0, sII = 0, sTI = 0, n = 0;
    for (const [qx, qy, t] of ech) { const v = lumImgTex(qx + dx, qy + dy); if (v === null) continue; sI += v; sII += v * v; sTI += (t - mT) * v; n++; }
    if (n < ech.length * 0.8) continue;
    const mI = sI / n, vI = Math.sqrt(Math.max(1e-12, sII / n - mI * mI));
    const score = (sTI / n) / (sT * vI);
    if (score > best.score) best = { score, dx, dy, sc: 1 };
  }
  const SC = best.sc ?? 1, CX = (x0 + x1) / 2, CY = (y0 + y1) / 2;
  // point de texture (vraie étiquette) qui doit apparaître au point déroulé (qx, qy) : l'encadré de l'IA est centré en
  // (CX + dx, CY + dy) avec la taille × SC
  const src2 = (qx, qy) => [CX + (qx - (CX + best.dx)) / SC, CY + (qy - (CY + best.dy)) / SC];
  // 2. les tons : percentiles 5 / 95 de la vraie étiquette et de l'image dans l'encadré, accordés
  const vt = [], vi = [];
  for (const [qx, qy, t] of ech) { const q = [CX + best.dx + (qx - CX) * SC, CY + best.dy + (qy - CY) * SC]; const v = lumImgTex(q[0], q[1]); if (v !== null) { vt.push(t); vi.push(v); } }
  vt.sort((a, b) => a - b); vi.sort((a, b) => a - b);
  const pc = (a, f) => a[Math.floor((a.length - 1) * f)];
  const t5 = pc(vt, 0.05), t95 = pc(vt, 0.95), i5 = pc(vi, 0.05), i95 = pc(vi, 0.95);
  const gain = (i95 - i5) / Math.max(1e-4, t95 - t5), off = i5 - t5 * gain;
  rapport.push({ nom: enc.nom, dx: best.dx, dy: best.dy, sc: SC, score: +best.score.toFixed(3), gain: +gain.toFixed(2) });
  // 3. repeindre : pour chaque pixel de la photo autour de l'encadré, son point de texture ; s'il tombe dans l'encadré
  //    décalé (plus une marge fondue), on y met la vraie étiquette (couleur accordée), sinon on ne touche à rien.
  const MARGE = enc.marge ?? 6, F = enc.fondu ?? 5;
  const bx0 = CX + best.dx + (x0 - CX) * SC, bx1 = CX + best.dx + (x1 - CX) * SC, by0 = CY + best.dy + (y0 - CY) * SC, by1 = CY + best.dy + (y1 - CY) * SC;
  const coins = [[bx0 - MARGE - F, by0 - MARGE - F], [bx1 + MARGE + F, by0 - MARGE - F], [bx0 - MARGE - F, by1 + MARGE + F], [bx1 + MARGE + F, by1 + MARGE + F]].map(([a, b]) => texVersImage(Math.max(tcx - tR * 0.999, Math.min(tcx + tR * 0.999, a)), b)).filter(Boolean);
  const X0 = Math.floor(Math.min(...coins.map((c) => c[0]))) - 4, X1 = Math.ceil(Math.max(...coins.map((c) => c[0]))) + 4;
  const Y0 = Math.floor(Math.min(...coins.map((c) => c[1]))) - 4, Y1 = Math.ceil(Math.max(...coins.map((c) => c[1]))) + 4;
  for (let y = Math.max(0, Y0); y <= Math.min(H - 1, Y1); y++) for (let x = Math.max(0, X0); x <= Math.min(W - 1, X1); x++) {
    // photo → texture : inversion du cylindre (comme projette.mjs)
    let h = ((x - Tx) * ux + (y - Ty) * uy) / L, th = 0, ok = true;
    for (let it = 0; it < 6; it++) {
      const ax = Tx + (Bx - Tx) * h, ay = Ty + (By - Ty) * h, R = RT + (RB - RT) * h;
      const s = ((x - ax) * vx + (y - ay) * vy) / R;
      if (s < -1 || s > 1) { ok = false; break; }
      th = Math.asin(s);
      h = ((x - Tx) * ux + (y - Ty) * uy - (bT + (bB - bT) * h) * Math.cos(th)) / L;
    }
    if (!ok || h < 0 || h > 1) continue;
    const hT = h < BP ? (h / BP) * BT : BT + ((h - BP) / (1 - BP)) * (1 - BT);
    const ux2 = tcx + tR * (MIROIR ? -Math.sin(th) : Math.sin(th)), uy2 = ty0 + hT * tH; // point déroulé
    const dd = Math.min(ux2 - (bx0 - MARGE - F), (bx1 + MARGE + F) - ux2, uy2 - (by0 - MARGE - F), (by1 + MARGE + F) - uy2);
    if (dd <= 0) continue;
    const [qx, qy] = src2(ux2, uy2);
    const w = Math.min(1, dd / F);
    const i = (y * W + x) * 3;
    // couleur de la vraie étiquette, ramenée aux tons de l'image : on accorde la luminance, on garde la teinte
    const t = [0, 1, 2].map((k) => LIN[Math.round(bil(TD, TW, TH, 4, qx, qy, k))]);
    const lt = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
    const li = Math.max(0, lt * gain + off);
    const k0 = lt > 1e-4 ? li / lt : 0;
    for (let k = 0; k < 3; k++) {
      const v = lt > 1e-4 ? t[k] * k0 : li;
      const g = (Math.random() - 0.5) * 6; // grain léger
      out[i + k] = Math.round(src[i + k] * (1 - w) + Math.max(0, Math.min(255, srgb(v) + g)) * w);
    }
  }
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(outPath);
console.log(JSON.stringify(rapport));
