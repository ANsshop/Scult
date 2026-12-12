// Repose le vrai pot 3D sur la photo finie (2026-12-04 : « le pot doit être le vrai modèle 3D »).
//
// La finition photo redessine tout, pot compris : son étiquette dérive (petits textes faux, chiffres illisibles).
// Ici on remet à sa place le pot rendu par Blender (scripts/3d/bouffon_pot_avant.py, `<nom>-pot.png`, sans fond) :
//   1. on retrouve le pot de la photo par son rose — la seule couleur de l'image — et on cale le pot 3D dessus
//      (position, taille, inclinaison) ;
//   2. on garde les doigts de la photo qui passent devant le pot : ce qui est clair et gris, et qui tient au bord ;
//   3. on pose le pot, les doigts par-dessus, leur ombre sur le pot, et le grain de la photo sur le tout.
//
//   node scripts/3d/bouffon-pot-pose.mjs <photo finie> <pot.png> <sortie.jpg> [dossier de contrôle]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const [photoPath, potPath, outPath, debugDir] = process.argv.slice(2);
if (debugDir) mkdirSync(debugDir, { recursive: true });

const pot = await sharp(potPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = pot.info.width, H = pot.info.height;
const photo = await sharp(photoPath).resize(W, H, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer();
const N = W * H;

// --- 1. Le calage : les moments du rose (centre, étalement, direction) des deux images.
const isPink = (r, g, b) => r > 105 && r - g > 55 && b > g + 8 && r > b;
function moments(buf, ch, alpha, box) {
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let y = box ? box.y0 : 0; y < (box ? box.y1 : H); y++) for (let x = box ? box.x0 : 0; x < (box ? box.x1 : W); x++) {
    const i = (y * W + x) * ch;
    if (alpha && buf[i + 3] < 128) continue;
    if (!isPink(buf[i], buf[i + 1], buf[i + 2])) continue;
    n++; sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y;
  }
  const mx = sx / n, my = sy / n;
  const cxx = sxx / n - mx * mx, cxy = sxy / n - mx * my, cyy = syy / n - my * my;
  return { n, mx, my, size: Math.sqrt(cxx + cyy), angle: 0.5 * Math.atan2(2 * cxy, cxx - cyy) };
}
const b = moments(pot.data, 4, true);
// Dans la photo, on ne cherche le rose qu'autour de l'endroit où le guide a mis le pot : une autre chose rose dans
// l'image (l'étiquette des clés du tirage) ne doit pas tirer le calage vers elle.
const box = { x0: W, y0: H, x1: 0, y1: 0 };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pot.data[(y * W + x) * 4 + 3] > 128) {
  if (x < box.x0) box.x0 = x; if (x > box.x1) box.x1 = x; if (y < box.y0) box.y0 = y; if (y > box.y1) box.y1 = y;
}
// `MARGE` : à resserrer quand une autre chose rose est tout près du pot (le trousseau posé à côté de lui).
const mx = Math.round((box.x1 - box.x0) * (process.env.MARGE !== undefined ? Number(process.env.MARGE) : 0.12)), my = Math.round((box.y1 - box.y0) * 0.1);
box.x0 = Math.max(0, box.x0 - mx); box.x1 = Math.min(W, box.x1 + mx); box.y0 = Math.max(0, box.y0 - my); box.y1 = Math.min(H, box.y1 + my);
const a = moments(photo, 3, false, box);
// `CALAGE=boite` : caler sur le cadre du rose (ses bords, sans les 1 % extrêmes) plutôt que sur ses moments, sans
// rotation. À prendre quand le rose du pot 3D et celui de la photo n'ont pas le même éclat (une bande dans l'ombre) :
// les moments se trompent alors d'échelle et d'angle, les bords non.
function frame(buf, ch, alpha, zone) {
  const xs = [], ys = [];
  for (let y = zone ? zone.y0 : 0; y < (zone ? zone.y1 : H); y++) for (let x = zone ? zone.x0 : 0; x < (zone ? zone.x1 : W); x++) {
    const i = (y * W + x) * ch;
    if (alpha && buf[i + 3] < 128) continue;
    if (isPink(buf[i], buf[i + 1], buf[i + 2])) { xs.push(x); ys.push(y); }
  }
  xs.sort((p, q) => p - q); ys.sort((p, q) => p - q);
  const at = (arr, f) => arr[Math.round((arr.length - 1) * f)];
  return { x0: at(xs, 0.01), x1: at(xs, 0.99), y0: at(ys, 0.01), y1: at(ys, 0.99) };
}
// `CALAGE=aucun` : le pot reste où le guide l'a mis (la finition l'a laissé en place) ; `SCALE`, `DX`, `DY` règlent le reste.
if (process.env.CALAGE === "aucun") { a.mx = b.mx; a.my = b.my; a.size = b.size; a.angle = b.angle; }
const BOITE = process.env.CALAGE === "boite";
if (BOITE) {
  const fa = frame(photo, 3, false, box), fb = frame(pot.data, 4, true, null);
  a.mx = (fa.x0 + fa.x1) / 2; a.my = (fa.y0 + fa.y1) / 2; b.mx = (fb.x0 + fb.x1) / 2; b.my = (fb.y0 + fb.y1) / 2;
  // L'échelle se lit en hauteur : du liseré du couvercle au bandeau du bas, deux repères sûrs. En largeur, le rose
  // dépend de ce que la finition a dessiné sur l'étiquette.
  a.size = (fa.y1 - fa.y0) / (fb.y1 - fb.y0); b.size = 1;
  a.angle = b.angle = 0;
}
let rot = a.angle - b.angle;
if (rot > Math.PI / 2) rot -= Math.PI;
if (rot < -Math.PI / 2) rot += Math.PI;
// Garde-fous : la finition suit le guide de près. Au-delà, c'est le relevé qui se trompe, pas le pot qui a bougé.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const env = (k, d) => (process.env[k] !== undefined ? Number(process.env[k]) : d);
rot = env("ROT", clamp(rot, -0.12, 0.12));
// Un rien plus grand que le pot de la photo, pour qu'il n'en dépasse rien.
const scale = env("SCALE", clamp(a.size / b.size, 0.88, 1.14) * 1.012);
const dx = env("DX", 0), dy = env("DY", 0);
console.log(`calage : décalage ${(a.mx - b.mx).toFixed(1)} × ${(a.my - b.my).toFixed(1)} px, échelle ${scale.toFixed(3)}, rotation ${(rot * 180 / Math.PI).toFixed(2)}°`);

// Le pot 3D transformé (rotation et échelle autour du centre du rose, puis translation), en bilinéaire.
const P = new Float32Array(N * 4);
const cos = Math.cos(-rot) / scale, sin = Math.sin(-rot) / scale;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const ux = x - a.mx - dx, uy = y - a.my - dy;
  const sxp = b.mx + ux * cos - uy * sin, syp = b.my + ux * sin + uy * cos;
  const x0 = Math.floor(sxp), y0 = Math.floor(syp);
  if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) continue;
  const fx = sxp - x0, fy = syp - y0, o = (y * W + x) * 4;
  const i00 = (y0 * W + x0) * 4, i10 = i00 + 4, i01 = i00 + W * 4, i11 = i01 + 4;
  // Couleurs prémultipliées, pour un bord propre.
  let al = 0;
  for (const [i, w] of [[i00, (1 - fx) * (1 - fy)], [i10, fx * (1 - fy)], [i01, (1 - fx) * fy], [i11, fx * fy]]) {
    const pa = (pot.data[i + 3] / 255) * w;
    al += pa;
    P[o] += pot.data[i] * pa; P[o + 1] += pot.data[i + 1] * pa; P[o + 2] += pot.data[i + 2] * pa;
  }
  P[o + 3] = al;
}

// --- 2. Les doigts devant le pot : clairs, sans couleur, et rattachés au bord du pot.
const inside = new Uint8Array(N), cand = new Uint8Array(N);
let potW = 0, minX = W, maxX = 0;
for (let i = 0; i < N; i++) {
  inside[i] = P[i * 4 + 3] > 0.5 ? 1 : 0;
  if (inside[i]) { const x = i % W; if (x < minX) minX = x; if (x > maxX) maxX = x; }
  const r = photo[i * 3], g = photo[i * 3 + 1], bl = photo[i * 3 + 2];
  const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
  cand[i] = lum > env("LUM", 58) && Math.max(r, g, bl) - Math.min(r, g, bl) < 30 ? 1 : 0;
}
potW = maxX - minX;
// Filtres min/max séparables sur un masque 0/1.
function morph(src, radius, grow) {
  const tmp = new Uint8Array(N), out = new Uint8Array(N);
  const pass = (from, to, step, len, lines, stride) => {
    for (let l = 0; l < lines; l++) {
      let count = 0;
      const base = l * stride;
      for (let k = 0; k < Math.min(radius, len); k++) count += from[base + k * step];
      for (let k = 0; k < len; k++) {
        if (k + radius < len) count += from[base + (k + radius) * step];
        if (k - radius - 1 >= 0) count -= from[base + (k - radius - 1) * step];
        const span = Math.min(len - 1, k + radius) - Math.max(0, k - radius) + 1;
        to[base + k * step] = grow ? (count > 0 ? 1 : 0) : (count === span ? 1 : 0);
      }
    }
  };
  pass(src, tmp, 1, W, H, W);
  pass(tmp, out, W, H, W, 1);
  return out;
}
// Ce qui est « peau » juste dehors, contre le pot : c'est de là que partent les doigts.
const ring = morph(inside, 6, true);
const depth = new Int32Array(N).fill(-1);
let queue = [];
for (let i = 0; i < N; i++) if (ring[i] && !inside[i] && cand[i]) { depth[i] = 0; queue.push(i); }
const maxDepth = Math.round(potW * env("PROF", 0.2));
const finger = new Uint8Array(N);
while (queue.length) {
  const next = [];
  for (const i of queue) {
    const x = i % W, d = depth[i];
    if (d >= maxDepth) continue;
    for (const j of [i - 1, i + 1, i - W, i + W]) {
      if (j < 0 || j >= N || depth[j] >= 0 || !cand[j] || !inside[j]) continue;
      if ((j === i - 1 && x === 0) || (j === i + 1 && x === W - 1)) continue;
      depth[j] = d + 1; finger[j] = 1; next.push(j);
    }
  }
  queue = next;
}
// On enlève ce qui est fin (un reflet le long du bord, un filet de l'étiquette), on rebouche les plis des doigts.
const r1 = Math.max(3, Math.round(potW * 0.012));
let matte = morph(morph(finger, r1, false), r1, true);
matte = morph(morph(matte, r1, true), r1, false);
for (let i = 0; i < N; i++) if (!inside[i]) matte[i] = 0;
let fingerPx = 0;
for (let i = 0; i < N; i++) fingerPx += matte[i];
console.log(`doigts devant le pot : ${fingerPx} px (${(100 * fingerPx / inside.reduce((s, v) => s + v, 0)).toFixed(1)} % du pot)`);

const toPng = (mask) => sharp(Buffer.from(mask.map((v) => v * 255)), { raw: { width: W, height: H, channels: 1 } });
const matteSoft = await toPng(matte).blur(1.2).raw().toBuffer();
// L'ombre des doigts sur le pot : le masque élargi et adouci.
const shadow = await toPng(morph(matte, Math.round(potW * 0.02), true)).blur(Math.max(2, potW * 0.022)).raw().toBuffer();

// --- 3. L'assemblage.
// Ce qui dépasse du pot de la photo autour du pot 3D : du rose hors du pot, seule couleur possible à cet endroit.
// On le remplace par ce qu'il y a juste derrière, en s'éloignant du pot.
// `HALO` : la largeur de cette bande, en fraction du pot (0 : on n'efface rien). À mettre à 0 quand la scène est
// elle-même éclairée en rose (un néon, un reflet au sol) : ce rose-là n'est pas un reste du pot, et le griser fait
// des taches. On couvre alors le pot de la photo en posant le pot 3D un peu plus grand (`SCALE`).
const halo = morph(inside, Math.round(potW * env("HALO", 0.06)), true);
const tinted = (i) => { const r = photo[i * 3], g = photo[i * 3 + 1], bl = photo[i * 3 + 2]; return r - g > 22 && bl - g > 4; };
let cleaned = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x;
  if (!halo[i] || inside[i] || !tinted(i)) continue;
  const vx = x - a.mx, vy = y - a.my, len = Math.hypot(vx, vy) || 1;
  for (let step = 2; step < potW * 0.12; step++) {
    const xx = Math.round(x + (vx / len) * step), yy = Math.round(y + (vy / len) * step);
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) break;
    const j = yy * W + xx;
    if (inside[j] || tinted(j)) continue;
    const lum = Math.round(0.299 * photo[j * 3] + 0.587 * photo[j * 3 + 1] + 0.114 * photo[j * 3 + 2]);
    photo[i * 3] = photo[i * 3 + 1] = photo[i * 3 + 2] = lum;
    cleaned++;
    break;
  }
}
console.log(`restes du pot de la photo effacés : ${cleaned} px`);
// Le pot 3D sort dans la lumière neutre de la fiche produit ; la photo, elle, est contrastée, aux noirs profonds.
const CONTRAST = env("CONTRASTE", 1.22), LIFT = env("NOIRS", 0.035);
const grade = (v) => 255 * clamp((v / 255 - 0.5) * CONTRAST + 0.5 - LIFT, 0, 1);
const out = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) {
  const al = Math.min(1, P[i * 4 + 3]);
  const f = matteSoft[i] / 255;
  const keep = al * (1 - f);
  const dark = 1 - 0.45 * (shadow[i] / 255) * (1 - f);
  for (let c = 0; c < 3; c++) {
    const potC = al > 0.001 ? grade(P[i * 4 + c] / al) * dark : 0;
    out[i * 3 + c] = Math.round(photo[i * 3 + c] * (1 - keep) + potC * keep);
  }
}
// Le grain de la photo, repris sur le pot seulement (la photo a déjà le sien).
const grain = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 128, g: 128, b: 128 }, noise: { type: "gaussian", mean: 128, sigma: 14 } } }).greyscale().blur(0.6).raw().toBuffer();
for (let i = 0; i < N; i++) {
  const k = Math.min(1, P[i * 4 + 3]) * (1 - matteSoft[i] / 255);
  if (k <= 0) continue;
  const g = (grain[i] - 128) / 128;
  for (let c = 0; c < 3; c++) {
    const v = out[i * 3 + c] / 255;
    // Lumière douce : le grain marque les gris, pas les noirs ni les blancs.
    out[i * 3 + c] = Math.round(255 * clamp(v + k * g * 0.5 * (v < 0.5 ? v + 0.08 : 1 - v + 0.08), 0, 1));
  }
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 90, mozjpeg: true }).toFile(outPath);
// `CALQUE=<fichier.png>` : le pot posé, seul, sans fond — à reposer tel quel sur chaque image d'un plan vidéo à
// caméra fixe (scripts/3d/casier-film.mjs), puisque le pot n'y bouge pas.
if (process.env.CALQUE) {
  const layer = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    const keep = Math.min(1, P[i * 4 + 3]) * (1 - matteSoft[i] / 255);
    if (keep <= 0) continue;
    layer[i * 4] = out[i * 3]; layer[i * 4 + 1] = out[i * 3 + 1]; layer[i * 4 + 2] = out[i * 3 + 2]; layer[i * 4 + 3] = Math.round(255 * keep);
  }
  await sharp(layer, { raw: { width: W, height: H, channels: 4 } }).png().toFile(process.env.CALQUE);
}
console.log(`✓ ${outPath}  ${W} × ${H}`);

if (debugDir) {
  // Contrôle : les doigts gardés en vert, et le pot 3D à moitié transparent sur la photo (le calage se voit au bord).
  const dbg = Buffer.alloc(N * 3), mix = Buffer.alloc(N * 3);
  for (let i = 0; i < N; i++) {
    const al = Math.min(1, P[i * 4 + 3]);
    for (let c = 0; c < 3; c++) {
      dbg[i * 3 + c] = c === 1 && matte[i] ? 255 : Math.round(photo[i * 3 + c] * (inside[i] ? 0.6 : 0.3));
      mix[i * 3 + c] = Math.round(photo[i * 3 + c] * (1 - al * 0.5) + (al > 0.001 ? P[i * 4 + c] / al : 0) * al * 0.5);
    }
  }
  const box = { left: Math.max(0, minX - 120), top: 0, width: Math.min(W - Math.max(0, minX - 120), potW + 240), height: H };
  const name = outPath.split("/").pop().replace(/\.jpg$/, "");
  await sharp(dbg, { raw: { width: W, height: H, channels: 3 } }).extract(box).jpeg({ quality: 82 }).toFile(join(debugDir, `${name}-doigts.jpg`));
  await sharp(mix, { raw: { width: W, height: H, channels: 3 } }).extract(box).jpeg({ quality: 82 }).toFile(join(debugDir, `${name}-calage.jpg`));
}
