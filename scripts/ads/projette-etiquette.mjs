// (Outil des UGC refaites avec Soul, 2026-12-19 ; à lancer depuis la racine du dépôt.) Projette la VRAIE étiquette du pot FOOLS sur le pot simple que Soul a photographié, en gardant la lumière de la photo.
// Le pot de Soul est déjà photographique (vraie lumière, vrais reflets, vraie main, vrai grain) : on ne change que ce
// qui est imprimé dessus. Modèle : un cylindre vu en perspective légère.
//   P(θ, h) = A(h) + v·R·sin θ + u·b(h)·cos θ,  A(h) = T + (B − T)·h,  b(h) = bT + (bB − bT)·h
// T, B : centres projetés du cercle du haut (dessus du couvercle) et du cercle du bas ; R : rayon en px ; bT, bB :
// demi-petit axe signé des ellipses du haut et du bas (négatif : le bord avant est plus HAUT que les côtés, cercle vu par
// en dessous ; positif : vu par au-dessus). θ = 0 : face à l'appareil ; θ > 0 vers la droite de l'image.
// Rendu : couleur propre de l'étiquette (vue de face « à plat » rendue par Blender) × lumière diffuse (Lambert, sens et
// force réglables) + reflets de la photo (la clarté du pot noir de Soul, qui est surtout du reflet). Le métal rose reflète
// beaucoup plus (gain réglable). Doigts (peau) gardés. Bords fondus dans la photo. Grain de la photo ajouté.
//   node projette.mjs <photo> <params.json> <sortie.png> [--contour]   (--contour : dessine seulement le cylindre)
import { readFileSync } from "node:fs";
import sharp from "sharp";

const [photoPath, paramsPath, outPath, mode] = process.argv.slice(2);
const P = JSON.parse(readFileSync(paramsPath, "utf8"));
const photo = await sharp(photoPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = photo.info.width, H = photo.info.height;
const src = photo.data;
const [Tx, Ty] = P.T, [Bx, By] = P.B;
const RT = P.RT ?? P.R, RB = P.RB ?? P.R, bT = P.bT ?? 0, bB = P.bB ?? 0;
const Rh = (h) => RT + (RB - RT) * h;
const L = Math.hypot(Bx - Tx, By - Ty);
const ux = (Bx - Tx) / L, uy = (By - Ty) / L; // l'axe, du haut vers le bas
const vx = uy, vy = -ux;                       // vers la droite de l'image
const MIROIR = !!P.miroir;

function proj(th, h) {
  const b = bT + (bB - bT) * h;
  const R = Rh(h);
  return [Tx + (Bx - Tx) * h + vx * R * Math.sin(th) + ux * b * Math.cos(th), Ty + (By - Ty) * h + vy * R * Math.sin(th) + uy * b * Math.cos(th)];
}

if (mode === "--contour") {
  // Le cylindre en surimpression : bords du haut et du bas, côtés, et la ligne de la bague (h = bague).
  const pts = [];
  const ligne = (f, n = 120) => { let d = ""; for (let i = 0; i <= n; i++) { const [x, y] = f(i / n); d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)} `; } return d; };
  const paths = [
    ligne((t) => proj(-Math.PI / 2 + Math.PI * t, 0)), ligne((t) => proj(-Math.PI / 2 + Math.PI * t, 1)),
    ligne((t) => proj(-Math.PI / 2, t)), ligne((t) => proj(Math.PI / 2, t)),
    ligne((t) => proj(-Math.PI / 2 + Math.PI * t, P.bague ?? 0.15)),
  ];
  const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${paths.map((d, i) => `<path d="${d}" fill="none" stroke="${i === 4 ? "#ff0" : "#0f0"}" stroke-width="1.5"/>`).join("")}</svg>`;
  const buf = await sharp(src, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
  const [x0, y0, x1, y1] = P.vue ?? [0, 0, W, H];
  await sharp(buf).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).resize({ width: Math.min(900, (x1 - x0) * 2) }).jpeg({ quality: 90 }).toFile(outPath);
  console.log("contour écrit");
  process.exit(0);
}

// --- La texture : la vue de face « à plat » (colonnes ∝ sin θ), avec la boîte du pot dans l'image.
const tex = await sharp(P.texture).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const TW = tex.info.width, TH = tex.info.height, TD = tex.data;
const [tx0, ty0, tx1, ty1] = P.texture_boite; // pot dans la texture : gauche, haut (dessus du couvercle), droite, bas
const tcx = (tx0 + tx1) / 2, tR = (tx1 - tx0) / 2, tH = ty1 - ty0;
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i));
const srgb = (v) => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); };
function texel(x, y) { // bilinéaire, en linéaire
  x = Math.max(0, Math.min(TW - 1.001, x)); y = Math.max(0, Math.min(TH - 1.001, y));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const o = [0, 0, 0, 0];
  for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const i = ((y0 + dy) * TW + (x0 + dx)) * 4;
    o[0] += LIN[TD[i]] * w; o[1] += LIN[TD[i + 1]] * w; o[2] += LIN[TD[i + 2]] * w; o[3] += (TD[i + 3] / 255) * w;
  }
  return o;
}

// Le dessus du couvercle (facultatif) : la vraie texture, vue de dessus.
const LIDW = Math.max(64, Math.round(4 * (P.RT ?? P.R)));
const LID = P.couvercle_texture ? await sharp(P.couvercle_texture).resize(LIDW, LIDW).removeAlpha().raw().toBuffer({ resolveWithObject: true }) : null;

// --- Réglages de lumière.
const thL = ((P.lumiere?.angle ?? -30) * Math.PI) / 180; // d'où vient la lumière diffuse, autour du pot (− = gauche de l'image)
const E0 = P.lumiere?.force ?? 0.9, Eamb = P.lumiere?.ambiance ?? 0.18, douceur = P.lumiere?.douceur ?? 0.5;
const KM = P.metal ?? 9;          // gain du reflet sur le métal rose
const NOIR = 0.03;                // couleur propre du plastique noir
const peau = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return r > 70 && r > g && g >= b * 0.85 && mx - mn > 18 && (r - b) > 22 && (r - g) < 90; };

// Le bruit de la photo, mesuré sur le pot de Soul (écart au voisinage) : on le rend aux zones claires de l'étiquette.
const out = Buffer.from(src);
let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
const SIG = P.grain ?? 0.012;
const GS = P.grain_srgb ?? 3.2; // écart-type du grain en niveaux sRGB

const xs = [], ys = [];
for (const th of [-Math.PI / 2, 0, Math.PI / 2]) for (const h of [0, 1]) { const [x, y] = proj(th, h); xs.push(x); ys.push(y); }
const X0 = Math.max(0, Math.floor(Math.min(...xs) - Math.abs(bT) - Math.abs(bB) - 4)), X1 = Math.min(W - 1, Math.ceil(Math.max(...xs) + Math.abs(bT) + Math.abs(bB) + 4));
const Y0 = Math.max(0, Math.floor(Math.min(...ys) - Math.abs(bT) - 4)), Y1 = Math.min(H - 1, Math.ceil(Math.max(...ys) + Math.abs(bB) + 4));
// Le pot de Soul NETTOYÉ de son impression (logo, faux textes) : ouverture morphologique par canal (érosion puis
// dilatation) qui efface les traits clairs fins et garde le reflet doux ; puis une version lissée pour le métal (son
// reflet est amplifié : sans lissage, il amplifierait aussi le bruit et la compression de la photo).
const bw = X1 - X0 + 1, bh = Y1 - Y0 + 1;
const RO = P.nettoyage ?? 5;
function filtre(srcArr, w, h, r, op) {
  const tmp = new Float32Array(w * h), res = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = op === "min" ? 1e9 : -1e9; for (let k = -r; k <= r; k++) { const xx = Math.min(w - 1, Math.max(0, x + k)); const v = srcArr[y * w + xx]; m = op === "min" ? Math.min(m, v) : Math.max(m, v); } tmp[y * w + x] = m; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = op === "min" ? 1e9 : -1e9; for (let k = -r; k <= r; k++) { const yy = Math.min(h - 1, Math.max(0, y + k)); const v = tmp[yy * w + x]; m = op === "min" ? Math.min(m, v) : Math.max(m, v); } res[y * w + x] = m; }
  return res;
}
function flou(srcArr, w, h, r) {
  const tmp = new Float32Array(w * h), res = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx < 0 || xx >= w) continue; s += srcArr[y * w + xx]; c++; } tmp[y * w + x] = s / c; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy < 0 || yy >= h) continue; s += tmp[yy * w + x]; c++; } res[y * w + x] = s / c; }
  return res;
}
const propre = [], lisse = [];
for (let k = 0; k < 3; k++) {
  const ch = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) ch[y * bw + x] = LIN[src[((y + Y0) * W + (x + X0)) * 3 + k]];
  const ouv = filtre(filtre(ch, bw, bh, RO, "min"), bw, bh, RO, "max");
  const p2 = flou(ouv, bw, bh, 2);
  // L'ouverture assombrit (le minimum mord dans le bruit) : on recale sa clarté locale sur celle de la photo SANS
  // l'impression (la photo écrêtée au-dessus du pot nettoyé), sinon l'étiquette paraît plus sombre que le reste du pot.
  const rc = new Float32Array(bw * bh);
  for (let j = 0; j < bw * bh; j++) rc[j] = Math.min(ch[j], p2[j] + 0.02);
  const mR = flou(rc, bw, bh, 12), mP = flou(p2, bw, bh, 12);
  const p3 = new Float32Array(bw * bh);
  for (let j = 0; j < bw * bh; j++) p3[j] = p2[j] * Math.min(2.5, mR[j] / Math.max(mP[j], 1e-4));
  propre.push(p3); lisse.push(flou(p3, bw, bh, 3));
}
const reflPropre = (x, y) => {
  const j = (y - Y0) * bw + (x - X0), q = [propre[0][j], propre[1][j], propre[2][j]];
  // Le pot de Soul est noir : une couleur vive qui y reste après nettoyage vient de son impression (logo rouge) → gris.
  const mx = Math.max(...q), mn = Math.min(...q);
  if (mx > 0.02 && (mx - mn) / mx > 0.45) { const g = 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]; return [g, g, g]; }
  return q;
};
// La photo d'origine, mais sans les traits clairs de l'impression de Soul (là où elle dépasse nettement le pot nettoyé).
const SEUIL = P.seuil_impression ?? 0.02;
const photoPropre = (x, y, i) => {
  const q = reflPropre(x, y);
  // Une couleur vive sur le pot noir de Soul est forcément de l'impression (logo rouge…) : on prend le pot nettoyé, en gris.
  const r = src[i], g = src[i + 1], b = src[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  // Test « on est sur le pot noir » sur le VERT du pot nettoyé : un logo rouge a peu de vert, la peau et le mur beaucoup.
  const jv = (y - Y0) * bw + (x - X0);
  if (propre[1][jv] > 0.08 || peau(r, g, b)) return [r, g, b]; // pas sur le pot noir (fond clair, peau) : on ne touche à rien
  if (mx > 60 && (mx - mn) > 45) { const gq = 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]; const v = srgb(gq); return [v, v, v]; }
  return [0, 1, 2].map((k) => { const v = LIN[src[i + k]]; return v > q[k] + SEUIL ? srgb(q[k]) : src[i + k]; });
};
const reflLisse = (x, y) => { const j = (y - Y0) * bw + (x - X0); return [lisse[0][j], lisse[1][j], lisse[2][j]]; };

let n = 0;
for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
  // Inversion du modèle : (x, y) → (θ, h), par itérations.
  let h = ((x - Tx) * ux + (y - Ty) * uy) / L, th = 0, bordure = false;
  for (let it = 0; it < 6; it++) {
    const ax = Tx + (Bx - Tx) * h, ay = Ty + (By - Ty) * h;
    const s = ((x - ax) * vx + (y - ay) * vy) / Rh(h);
    if (s < -1.02 || s > 1.02) { if (s > -1.15 && s < 1.15) bordure = true; h = NaN; break; }
    th = Math.asin(Math.max(-1, Math.min(1, s)));
    const b = bT + (bB - bT) * h;
    h = ((x - Tx) * ux + (y - Ty) * uy - b * Math.cos(th)) / L;
  }
  // Le dessus du couvercle, quand on le voit (bT > 0 : cercle du haut vu par au-dessus) : l'ellipse autour de T, peinte
  // avec la vraie texture du dessus (le sourire rose chromé), dans la lumière et les reflets de la photo.
  if (LID && bT > 0) {
    const dv = (x - Tx) * vx + (y - Ty) * vy, du = (x - Tx) * ux + (y - Ty) * uy;
    const X = dv / RT, Y = du / bT;
    const rr = X * X + Y * Y;
    if (rr <= 1 && !(h >= 0.004 && h <= 1.005)) {
      const i = (y * W + x) * 3;
      const wl = Math.min(1, (1 - Math.sqrt(rr)) / 0.06);
      const sx = MIROIR ? -X : X;
      const lx = (0.5 + 0.5 * sx * (P.couvercle_echelle ?? 0.97)) * (LID.info.width - 1), ly = (0.5 + 0.5 * Y * (P.couvercle_echelle ?? 0.97)) * (LID.info.height - 1);
      const lx0 = Math.floor(lx), ly0 = Math.floor(ly), fx = lx - lx0, fy = ly - ly0, LW = LID.info.width, LC = LID.info.channels;
      const t = [0, 1, 2].map((k) => { let a = 0; for (const [dx, dy, wq] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const xx = Math.min(LW - 1, lx0 + dx), yy = Math.min(LW - 1, ly0 + dy); a += LIN[LID.data[(yy * LW + xx) * LC + k]] * wq; } return a; });
      const mxT = Math.max(...t), mnT = Math.min(...t);
      const roseL = mxT > 0.06 && (mxT - mnT) / (mxT + 1e-6) > 0.5 && t[0] >= t[1];
      const refl = reflPropre(x, y), rl = reflLisse(x, y);
      const g0 = gauss() * GS;
      const o = roseL ? [0, 1, 2].map((k) => t[k] * (0.2 + rl[k] * KM * 0.5)) : refl;
      for (let k = 0; k < 3; k++) out[i + k] = Math.round(src[i + k] * (1 - wl) + Math.max(0, Math.min(255, srgb(o[k]) + g0)) * wl);
      continue;
    }
  }
  if ((P.proteger ?? []).some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) continue; // ce qui est devant le pot (dosette, shaker…)
  if (!(h >= -0.005 && h <= 1.005)) {
    const hh = ((x - Tx) * ux + (y - Ty) * uy) / L;
    if (bordure && hh > -0.02 && hh < 1.03) { const i2 = (y * W + x) * 3; const q = photoPropre(x, y, i2); for (let k = 0; k < 3; k++) out[i2 + k] = q[k]; }
    continue;
  }
  const i = (y * W + x) * 3;
  const r8 = src[i], g8 = src[i + 1], b8 = src[i + 2];
  if (peau(r8, g8, b8)) continue; // un doigt devant : on garde la photo
  { const q = reflPropre(x, y); if (0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2] > (P.devant_seuil ?? 0.12)) continue; } // clair même nettoyé : un ongle, un doigt pâle, quelque chose devant le pot
  // Fondu sur les bords (silhouette de la photo gardée) et aux extrémités.
  const s = Math.abs(Math.sin(th));
  const BORD = P.bord ?? 0.015; // le fondu vers la photo, seulement sur le tout dernier bord (anticrénelage)
  const wEdge = s < 1 - BORD ? 1 : Math.max(0, (1 - s) / BORD);
  const wEnd = Math.min(1, Math.max(0, h / 0.012), Math.max(0, (1 - h) / 0.012));
  const w = wEdge * wEnd;
  if (w <= 0) continue;
  // La texture : colonne ∝ sin θ (vue de face), à l'envers si miroir.
  const sTex = MIROIR ? -Math.sin(th) : Math.sin(th);
  const BT = P.bague_texture ?? 0.15, BP = P.couvercle_photo ?? BT;
  const hT = h < BP ? (h / BP) * BT : BT + ((h - BP) / (1 - BP)) * (1 - BT);
  const t = texel(tcx + tR * sTex, ty0 + hT * tH);
  const lumT = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
  const mxT = Math.max(t[0], t[1], t[2]), mnT = Math.min(t[0], t[1], t[2]);
  const rose = mxT > 0.08 && (mxT - mnT) / (mxT + 1e-6) > 0.55 && t[0] >= t[1] && t[2] > t[1];
  // Lumière diffuse : Lambert adouci autour du pot.
  const c = Math.cos(th - thL);
  const E = Eamb + E0 * Math.max(0, (c + douceur) / (1 + douceur));
  const refl = reflPropre(x, y), rl = reflLisse(x, y);
  let o;
  if (rose) {
    o = [0, 1, 2].map((k) => t[k] * (E * 0.45 + rl[k] * KM));
  } else {
    // Le noir de l'étiquette = le noir du pot de Soul (sa lumière, ses reflets) ; l'impression claire s'y ajoute,
    // avec un passage progressif pour qu'aucune limite ne se voie entre noir d'étiquette et noir de plastique.
    const imp = [0, 1, 2].map((k) => t[k] * E + Math.max(0, refl[k] - NOIR * E));
    const a = Math.max(0, Math.min(1, (lumT - 0.07) / 0.07));
    o = [0, 1, 2].map((k) => refl[k] * (1 - a) + imp[k] * a);
  }
  const grain = gauss() * GS; // le grain du téléphone (en niveaux sRGB), sur tout ce qui est repeint
  const base = w < 1 ? photoPropre(x, y, i) : null;
  for (let k = 0; k < 3; k++) {
    const v = Math.max(0, Math.min(255, srgb(o[k]) + grain));
    out[i + k] = w < 1 ? Math.round(base[k] * (1 - w) + v * w) : v;
  }
  n++;
}
// Zones à nettoyer de l'impression de Soul sans rien y projeter (faux texte sur la paroi intérieure d'un pot ouvert…) :
// les traits clairs qui dépassent le voisinage sont ramenés au voisinage (ouverture morphologique locale).
for (const [a, b, c, d] of P.nettoyer ?? []) {
  const w2 = c - a + 1, h2 = d - b + 1;
  for (let k = 0; k < 3; k++) {
    const ch = new Float32Array(w2 * h2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) ch[y * w2 + x] = LIN[out[((y + b) * W + (x + a)) * 3 + k]];
    const ouv = flou(filtre(filtre(ch, w2, h2, 6, "min"), w2, h2, 6, "max"), w2, h2, 2);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const j = y * w2 + x; if (ch[j] > ouv[j] + 0.015) out[((y + b) * W + (x + a)) * 3 + k] = srgb(ouv[j]); }
  }
}

// Un couvercle posé à plat à côté (dessus visible) : la vraie texture du dessus (le sourire rose chromé) sur son
// ellipse, dans la lumière de la photo (le noir du disque de Soul garde ses reflets ; le métal rose s'y allume).
if (P.couvercle_pose) {
  const { centre: [cx, cy], rx, ry, angle = 0, rotation = 0, echelle = 0.92 } = P.couvercle_pose;
  const TEXL = await sharp(P.couvercle_pose.texture).resize(4 * Math.round(rx), 4 * Math.round(rx)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const TW2 = TEXL.info.width, TC = TEXL.info.channels;
  const ca = Math.cos((angle * Math.PI) / 180), sa = Math.sin((angle * Math.PI) / 180);
  const cr = Math.cos((rotation * Math.PI) / 180), sr = Math.sin((rotation * Math.PI) / 180);
  for (let y = Math.floor(cy - Math.max(rx, ry) - 2); y <= cy + Math.max(rx, ry) + 2; y++) for (let x = Math.floor(cx - Math.max(rx, ry) - 2); x <= cx + Math.max(rx, ry) + 2; x++) {
    const dx = x - cx, dy = y - cy;
    const X = (dx * ca + dy * sa) / rx, Y = (-dx * sa + dy * ca) / ry;
    const rr = X * X + Y * Y;
    if (rr > 1) continue;
    const i = (y * W + x) * 3;
    if (peau(src[i], src[i + 1], src[i + 2])) continue;
    const U = X * cr - Y * sr, V = X * sr + Y * cr; // la rotation du sourire sur le disque
    const tx = (0.5 + 0.5 * U * echelle) * (TW2 - 1), ty = (0.5 + 0.5 * V * echelle) * (TW2 - 1);
    const j = (Math.round(ty) * TW2 + Math.round(tx)) * TC;
    const t = [LIN[TEXL.data[j]], LIN[TEXL.data[j + 1]], LIN[TEXL.data[j + 2]]];
    const mxT = Math.max(...t), mnT = Math.min(...t);
    if (!(mxT > 0.06 && (mxT - mnT) / (mxT + 1e-6) > 0.5 && t[0] >= t[1])) continue; // seul le rose change : le noir reste celui de la photo
    const refl = [LIN[out[i]], LIN[out[i + 1]], LIN[out[i + 2]]];
    const wl = Math.min(1, (1 - Math.sqrt(rr)) / 0.08);
    const g0 = gauss() * GS;
    for (let k = 0; k < 3; k++) { const v = srgb(t[k] * (0.25 + refl[k] * KM * 0.6)) + g0; out[i + k] = Math.round(out[i + k] * (1 - wl) + Math.max(0, Math.min(255, v)) * wl); }
  }
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(outPath);
console.log(`${n} pixels repeints`);
