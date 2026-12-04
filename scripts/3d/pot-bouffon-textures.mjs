#!/usr/bin/env node
// Textures du pot SCULT pré-workout (le « bouffon »), tirées des photos produit.
//
//   node scripts/3d/pot-bouffon-textures.mjs [dossier de sortie]
//
// Lit  .bouffon-src/pot-packshot.png  (face, appareil un peu au-dessus)
//      .bouffon-src/pot-vues.png      (planche de 7 vues ; on y prend le couvercle vu du dessus)
// Écrit docs/3d/bouffon/textures/wrap.jpg     l'étiquette déroulée, tout le tour du corps
//       docs/3d/bouffon/textures/lid-top.jpg  le dessus du couvercle (le sourire)
//
// wrap.jpg — u = 0,5 est le centre de la face, la couture est au dos ; v = 0 est
// le bas du pot, v = 1 le haut du corps, sous le couvercle.
//   * La face (± 74°) vient des pixels du packshot, déroulés sur le cylindre :
//     une colonne à l'angle θ lit la photo en x = CX + R·sin θ, et la ligne suit
//     l'ellipse que dessine un cercle horizontal vu d'un peu haut :
//     y = y_face + B·(cos θ − 1) + T·sin θ. B (l'affaissement) et T (l'image
//     penche d'un demi-degré) sont calés sur les bords de la bande rose du bas
//     et de l'anneau rose du couvercle, à 1 px près. B ne varie pas du haut en
//     bas du pot : la photo se lit comme une vue sans perspective.
//   * La lumière de la photo est neutralisée sans rien repeindre : on retire le
//     voile gris que le contre-jour pose sur les bords et l'ombre du couvercle
//     en haut du corps, et on remonte le rose qui s'éteint en lumière rasante.
//     Les reflets du film métallique, eux, restent.
//   * Au-delà (74° → 82° en fondu ; 62° → 72° pour la bande du bas, qui ne
//     porte plus rien après « 400 G »), le dos est fabriqué : noir, la même
//     bande rose prolongée tout autour, des tirets roses comme sur la vue de dos.
//   * Les trois cartouches de dosage de la photo (« CITRULLINE 8 G », « BÊTA-ALANINE 4 G »,
//     « CAFÉINE 150 MG ») sont ceux de la maquette d'origine. Quand la formule
//     (src/lib/content/cri-formule.json) dit autre chose, le cartouche est redessiné par-dessus, à la même
//     place : même cadre, même trait de rappel, le texte recomposé en Barlow Condensed (2026-12-04).
import { mkdir } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import opentype from "opentype.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, ".bouffon-src");
const OUT = path.resolve(process.argv[2] ?? path.join(ROOT, "docs/3d/bouffon/textures"));

// --- Relevés sur pot-packshot.png (1792 × 2240), en pixels ------------------
const CX = 878.5;        // axe du pot
const R_PX = 597;        // rayon du corps
const Y_BOT = 2214;      // bas du pot, au centre de la face  (v = 0)
const Y_TOP = 625;       // haut du corps, sous la gorge      (v = 1)
// Ellipses ajustées sur la photo : [y au centre de la face, affaissement B, pente T]
const ELLIPSES = [
  [609.0, 137.0, 1.4],   // bas de l'anneau rose du couvercle
  [1993.8, 137.3, 6.5],  // haut de la bande rose
  [2142.1, 134.4, 4.0],  // bas de la bande rose
];
// --- Le pot, pour les proportions de la texture -----------------------------
const RADIUS = 0.0432;   // m — mêmes valeurs que scripts/3d/build_pot_bouffon.py (R et Z_BODY)
const LABEL_H = 0.1178;  // m
// --- Sortie ------------------------------------------------------------------
const TW = 4096;
const TH = Math.round((TW * LABEL_H) / (2 * Math.PI * RADIUS)); // 1778
const DEG = Math.PI / 180;
const FRONT_FULL = 74 * DEG; // jusque-là : la photo
const FRONT_END = 82 * DEG;  // au-delà : le dos fabriqué
const BAND_FULL = 62 * DEG;  // la bande du bas ne porte rien après « 400 G » : le fondu y commence plus tôt,
const BAND_END = 72 * DEG;   // avant que le film ne grise en lumière rasante
const BLACK = 20;            // le noir du pot (sRGB 0-255), commun aux textures et aux matières
const V_BAND = [(Y_BOT - ELLIPSES[2][0]) / (Y_BOT - Y_TOP), (Y_BOT - ELLIPSES[1][0]) / (Y_BOT - Y_TOP)]; // la bande rose du bas

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lumOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const pinkness = (r, g, b) => clamp((r - g - 25) / 40, 0, 1) * clamp((b - g + 10) / 30, 0, 1);

// Aléa reproductible
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

async function raw(file, extract) {
  let img = sharp(file).removeAlpha();
  if (extract) img = img.extract(extract);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

// Lecture bicubique (Catmull-Rom) d'un canal
function cubic(img, x, y, ch) {
  const { data, w, h } = img;
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const wgt = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2];
  const wx = wgt(fx), wy = wgt(fy);
  let acc = 0;
  for (let j = 0; j < 4; j++) {
    const yy = clamp(y0 - 1 + j, 0, h - 1);
    let row = 0;
    for (let i = 0; i < 4; i++) row += wx[i] * data[(yy * w + clamp(x0 - 1 + i, 0, w - 1)) * 3 + ch];
    acc += wy[j] * row;
  }
  return acc;
}

// Bruit doux (grain du carton noir), valeurs centrées
function grain(w, h, seed, blur) {
  const rnd = rng(seed);
  const a = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = rnd() + rnd() + rnd() - 1.5;
  const b = new Float32Array(w * h);
  for (let pass = 0; pass < blur; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b[y * w + x] = (a[y * w + (x + w - 1) % w] + 2 * a[y * w + x] + a[y * w + (x + 1) % w]) / 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = (b[Math.max(0, y - 1) * w + x] + 2 * b[y * w + x] + b[Math.min(h - 1, y + 1) * w + x]) / 4;
  }
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  const k = 1 / Math.sqrt(s / a.length);
  for (let i = 0; i < a.length; i++) a[i] *= k; // écart-type 1
  return a;
}

// ---------------------------------------------------------------------------
// 0. Les cartouches de dosage, remis à la formule
// ---------------------------------------------------------------------------
const FORMULE = JSON.parse(readFileSync(path.join(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const FONT = (() => { const b = readFileSync(path.join(ROOT, "scripts/3d/polices/barlow-condensed-latin-500-normal.woff")); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); })();
const FONT_GRAS = (() => { const b = readFileSync(path.join(ROOT, "scripts/3d/polices/barlow-condensed-latin-800-normal.woff")); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); })();
/** « 3 200 mg » → « 3,2 G » ; « 520 mg » → « 520 MG ». */
const shortDose = (q) => {
  const m = q.replace(/\s/g, "").match(/^([\d,]+)(mg|g)$/i);
  if (!m) return q.toUpperCase();
  const n = Number(m[1].replace(",", "."));
  return m[2].toLowerCase() === "mg" && n >= 1000 && n % 100 === 0 ? `${String(n / 1000).replace(".", ",")} G` : `${m[1]} ${m[2].toUpperCase()}`;
};
const actif = (nom) => FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "";
// Chaque cartouche relevé sur wrap.jpg (4096 px de large) : ce que dit la photo, ce que dit la formule, son
// cadre (bord gauche, bord droit, haut au milieu, hauteur) et sa pente (le bord haut monte ou descend, les
// bords latéraux restent verticaux : c'est un rectangle déroulé d'un cylindre).
const CALLOUTS = [
  { photo: "CITRULLINE 8 G", texte: `CITRULLINE ${shortDose(actif("L-citrulline"))}`, x0: 1242, x1: 1679, top: 647, h: 79, pente: -0.057 },
  { photo: "BÊTA-ALANINE 4 G", texte: `BÊTA-ALANINE ${shortDose(actif("Bêta-alanine"))}`, x0: 2351, x1: 2873, top: 637, h: 80, pente: 0.0466 },
  // Le total de caféine, mis en évidence (demandé le 2026-12-04) : cartouche plus haut, plein, en rose, texte noir en gras
  { photo: "CAFÉINE 150 MG", texte: `CAFÉINE ${shortDose(FORMULE.cafeineTotale)}`, x0: 2262, x1: 2752, top: 1034, h: 112, pente: 0.0587, plein: true,
    // le cadre de la photo, que le nouveau cartouche (décalé à gauche) ne recouvre plus en entier : effacé d'abord
    ancien: { x0: 2398, x1: 2874, top: 1055, h: 81 } },
];
/** Le texte en tracés (pas de police à installer), centré en (0, 0), à la taille qui tient dans `max`. */
function textPath(text, size, max, tracking = 0.055, font = FONT) {
  const FONT = font; // la police de ce texte (le nom masque, exprès, la police par défaut)
  const width = (sz) => [...text].reduce((w, ch) => w + (FONT.charToGlyph(ch).advanceWidth / FONT.unitsPerEm) * sz + tracking * sz, -tracking * sz);
  const sz = Math.min(size, (size * max) / width(size));
  let x = -width(sz) / 2, d = "";
  for (const ch of text) {
    const g = FONT.charToGlyph(ch);
    // Tracé écrit à la main : `toPathData()` d'opentype.js rend parfois « NaN » (vu sur le trait d'union), ce qui coupe le texte
    const n = (v) => v.toFixed(2);
    for (const c of g.getPath(x, sz * 0.35, sz).commands) {
      if (c.type === "M" || c.type === "L") d += `${c.type}${n(c.x)} ${n(c.y)}`;
      else if (c.type === "Q") d += `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
      else if (c.type === "C") d += `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
      else if (c.type === "Z") d += "Z";
    }
    x += (g.advanceWidth / FONT.unitsPerEm) * sz + tracking * sz;
  }
  return d;
}
// ---------------------------------------------------------------------------
// 0 bis. Le nom de la marque sur la face
// ---------------------------------------------------------------------------
// La photo d'origine porte « SCULT ». La marque s'appelle FOOLS depuis le 2026-12-04 : le mot est effacé de la
// texture et recomposé à la même place, dans le même film rose (les pixels du film de la photo, prolongés là où
// l'ancien mot n'en avait pas), en Barlow Condensed Black Italic. Le bonnet du bouffon, qui passait devant le
// bas des lettres, repasse devant.
const MARQUE = { photo: "SCULT", texte: "FOOLS" };
const FONT_MARQUE = (() => { const b = readFileSync(path.join(ROOT, "scripts/3d/polices/barlow-condensed-latin-900-italic.woff")); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); })();
// Le mot relevé sur wrap.jpg : de x0 à x1 ; son haut et sa ligne de pied, à gauche puis à droite (il s'amenuise
// un peu vers la droite, comme sur la photo déroulée) ; et la zone où l'on travaille.
const MOT = { x0: 1557, x1: 2632, top: [75, 87], bas: [441, 417], zone: [1532, 2640, 52, 468] };

/** Le masque à plat du nouveau mot (niveaux de gris, w × h), les lettres remplissant toute la largeur et toute la hauteur de capitale. */
async function wordMask(text, w, h) {
  const sz = 1000;
  let x = 0, d = "", xmin = Infinity, xmax = -Infinity;
  const n = (v) => v.toFixed(2);
  for (const ch of text) {
    const g = FONT_MARQUE.charToGlyph(ch);
    const gp = g.getPath(x, 0, sz);
    const bb = gp.getBoundingBox();
    xmin = Math.min(xmin, bb.x1); xmax = Math.max(xmax, bb.x2);
    for (const c of gp.commands) {
      if (c.type === "M" || c.type === "L") d += `${c.type}${n(c.x)} ${n(c.y)}`;
      else if (c.type === "Q") d += `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
      else if (c.type === "C") d += `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
      else if (c.type === "Z") d += "Z";
    }
    x += (g.advanceWidth / FONT_MARQUE.unitsPerEm) * sz * 0.985; // lettres un rien resserrées, comme le mot d'origine
  }
  const cap = FONT_MARQUE.charToGlyph("L").getPath(0, 0, sz).getBoundingBox(); // la hauteur de capitale : y de -cap à 0
  const sx = w / (xmax - xmin), sy = h / (cap.y2 - cap.y1);
  console.log(`  nom : « ${MARQUE.photo} » → « ${text} » (lettres ${sx > sy ? "élargies" : "resserrées"} de ${Math.round(Math.abs(sx / sy - 1) * 100)} %)`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="black"/><path transform="translate(${-xmin * sx} ${-cap.y1 * sy}) scale(${sx} ${sy})" d="${d}" fill="white"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
  return data;
}

/** Remplace le mot de la photo par celui de la marque, dans la texture brute `out` (RVB, TW × TH). `noise` : le grain du noir. */
async function wordmark(out, noise) {
  if (MARQUE.texte === MARQUE.photo) return;
  const [zx0, zx1, zy0, zy1] = MOT.zone;
  const ZW = zx1 - zx0, ZH = zy1 - zy0;
  const at = (x, y) => (y * TW + x) * 3;
  const pk = (x, y) => { const o = at(x, y); return pinkness(out[o], out[o + 1], out[o + 2]); };
  const lum = (x, y) => { const o = at(x, y); return lumOf(out[o], out[o + 1], out[o + 2]); };
  // a) Le bonnet : ce qui n'est ni rose ni noir, rendu plein (ouverture puis fermeture), et rattaché au bas de la zone
  let hat = new Uint8Array(ZW * ZH);
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) hat[j * ZW + i] = pk(zx0 + i, zy0 + j) < 0.2 && lum(zx0 + i, zy0 + j) > 36 ? 1 : 0;
  const morph = (m, r, grow) => {
    const o = new Uint8Array(m.length);
    for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
      let v = grow ? 0 : 1;
      for (let dj = -r; dj <= r && v !== (grow ? 1 : 0); dj++) for (let di = -r; di <= r; di++) {
        if (di * di + dj * dj > r * r) continue;
        const ii = i + di, jj = j + dj;
        const s = ii < 0 || jj < 0 || ii >= ZW || jj >= ZH ? 0 : m[jj * ZW + ii];
        if (grow ? s : !s) { v = grow ? 1 : 0; break; }
      }
      o[j * ZW + i] = v;
    }
    return o;
  };
  hat = morph(morph(hat, 2, false), 2, true);   // retire les grains isolés
  hat = morph(morph(hat, 9, true), 9, false);   // bouche les trous sombres du bonnet
  // on ne garde que ce qui touche le bas de la zone (le bonnet monte du bas)
  const keep = new Uint8Array(ZW * ZH), stack = [];
  for (let i = 0; i < ZW; i++) if (hat[(ZH - 1) * ZW + i]) { keep[(ZH - 1) * ZW + i] = 1; stack.push((ZH - 1) * ZW + i); }
  while (stack.length) {
    const q = stack.pop(), qi = q % ZW, qj = (q - qi) / ZW;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = qi + di, jj = qj + dj;
      if (ii < 0 || jj < 0 || ii >= ZW || jj >= ZH) continue;
      const k = jj * ZW + ii;
      if (hat[k] && !keep[k]) { keep[k] = 1; stack.push(k); }
    }
  }
  // b) Le film rose, prolongé sur toute la zone : hors des anciennes lettres, chaque point reprend le film de la
  //    lettre la plus proche, vu en miroir par rapport à son bord — le froissé continue sans couture ni traînée.
  let P = new Uint8Array(ZW * ZH);
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) P[j * ZW + i] = pk(zx0 + i, zy0 + j) > 0.85 && !keep[j * ZW + i] ? 1 : 0;
  P = morph(P, 3, false); // on se tient à 3 px du bord des lettres : pas de frange sombre dans le film
  const FAR = 1e9, nx = new Int32Array(ZW * ZH).fill(FAR), ny = new Int32Array(ZW * ZH).fill(FAR);
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) if (P[j * ZW + i]) { nx[j * ZW + i] = i; ny[j * ZW + i] = j; }
  const d2 = (k, i, j) => (nx[k] === FAR ? Infinity : (nx[k] - i) ** 2 + (ny[k] - j) ** 2);
  const relax = (i, j, di, dj) => {
    const ii = i + di, jj = j + dj;
    if (ii < 0 || jj < 0 || ii >= ZW || jj >= ZH) return;
    const k = j * ZW + i, q = jj * ZW + ii;
    if (nx[q] !== FAR && (nx[q] - i) ** 2 + (ny[q] - j) ** 2 < d2(k, i, j)) { nx[k] = nx[q]; ny[k] = ny[q]; }
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < ZH; j++) { for (let i = 0; i < ZW; i++) { relax(i, j, -1, 0); relax(i, j, 0, -1); relax(i, j, -1, -1); relax(i, j, 1, -1); } for (let i = ZW - 1; i >= 0; i--) relax(i, j, 1, 0); }
    for (let j = ZH - 1; j >= 0; j--) { for (let i = ZW - 1; i >= 0; i--) { relax(i, j, 1, 0); relax(i, j, 0, 1); relax(i, j, 1, 1); relax(i, j, -1, 1); } for (let i = 0; i < ZW; i++) relax(i, j, -1, 0); }
  }
  const foil = new Float32Array(ZW * ZH * 3);
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
    const k = j * ZW + i;
    let si = i, sj = j;
    if (!P[k]) {
      const bi = nx[k], bj = ny[k];
      si = bi; sj = bj;
      for (const t of [1, 0.75, 0.5, 0.25]) { // le miroir entier si la lettre est assez large, sinon moins loin
        const ti = Math.round(bi + (bi - i) * t), tj = Math.round(bj + (bj - j) * t);
        if (ti >= 0 && tj >= 0 && ti < ZW && tj < ZH && P[tj * ZW + ti]) { si = ti; sj = tj; break; }
      }
    }
    const o = at(zx0 + si, zy0 + sj);
    for (let ch = 0; ch < 3; ch++) foil[k * 3 + ch] = out[o + ch];
  }
  // c) Le nouveau mot, déroulé comme l'ancien
  const MW = 1200, MH = 400;
  const mask = await wordMask(MARQUE.texte, MW, MH);
  const cover = (x, y) => {
    const u = (x - MOT.x0) / (MOT.x1 - MOT.x0);
    if (u < 0 || u > 1) return 0;
    const yt = MOT.top[0] + (MOT.top[1] - MOT.top[0]) * u, yb = MOT.bas[0] + (MOT.bas[1] - MOT.bas[0]) * u;
    const v = (y - yt) / (yb - yt);
    if (v < -0.06 || v > 1.06) return 0;
    const fx = clamp(u * (MW - 1), 0, MW - 1), fy = v * (MH - 1);
    if (fy < 0 || fy > MH - 1) return 0;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(MW - 1, x0 + 1), y1 = Math.min(MH - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
    return ((mask[y0 * MW + x0] * (1 - ax) + mask[y0 * MW + x1] * ax) * (1 - ay) + (mask[y1 * MW + x0] * (1 - ax) + mask[y1 * MW + x1] * ax) * ay) / 255;
  };
  // d) Assemblage : l'ancien mot effacé (avec sa frange), le nouveau posé, le bonnet par-dessus
  //    L'ancien mot : son rose, élargi puis refermé (les reflets blancs du film, au cœur des lettres, ne sont pas « roses »).
  const erase = new Uint8Array(ZW * ZH);
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) erase[j * ZW + i] = pk(zx0 + i, zy0 + j) > 0.04 ? 1 : 0;
  const wide = morph(morph(erase, 16, true), 5, false);
  //    Le noir qui le remplace : le vrai noir de l'étiquette, pris à côté du mot (un carré sans tiret), répété en miroir.
  //    Un aplat calculé se voyait : plus sombre et plus lisse que le carton de la photo.
  const PATCH = { x: 2664, y: 74, w: 200, h: 140 };
  const patch = Buffer.alloc(PATCH.w * PATCH.h * 3);
  for (let j = 0; j < PATCH.h; j++) for (let i = 0; i < PATCH.w; i++) for (let ch = 0; ch < 3; ch++) patch[(j * PATCH.w + i) * 3 + ch] = out[at(PATCH.x + i, PATCH.y + j) + ch];
  const mirror = (v, n) => { const k = ((v % (2 * n)) + 2 * n) % (2 * n); return k < n ? k : 2 * n - 1 - k; };
  void noise;
  //    … ramené au niveau du noir qui entoure le mot, à gauche et à droite (la photo n'est pas éclairée pareil des deux côtés)
  const meanLum = (test) => { let sum = 0, cnt = 0; for (let j = 0; j < ZH; j += 2) for (let i = 0; i < ZW; i += 2) if (test(i) && !wide[j * ZW + i] && !keep[j * ZW + i] && pk(zx0 + i, zy0 + j) < 0.02) { sum += lum(zx0 + i, zy0 + j); cnt++; } return cnt ? sum / cnt : BLACK; };
  let pl = 0; for (let q = 0; q < patch.length; q += 3) pl += lumOf(patch[q], patch[q + 1], patch[q + 2]); pl /= patch.length / 3;
  const offL = meanLum((i) => i < ZW / 2) - pl, offR = meanLum((i) => i >= ZW / 2) - pl;
  console.log(`  noir autour du mot : ${(pl + offL).toFixed(1)} à gauche, ${(pl + offR).toFixed(1)} à droite (carré de reprise : ${pl.toFixed(1)})`);
  for (let j = 0; j < ZH; j++) for (let i = 0; i < ZW; i++) {
    const k = j * ZW + i;
    if (keep[k]) continue;
    const x = zx0 + i, y = zy0 + j, o = at(x, y);
    const m = cover(x, y);
    const po = (mirror(y, PATCH.h) * PATCH.w + mirror(x, PATCH.w)) * 3;
    for (let ch = 0; ch < 3; ch++) {
      const base = wide[k] ? patch[po + ch] + offL + ((offR - offL) * i) / ZW : out[o + ch];
      out[o + ch] = Math.round(clamp(base * (1 - m) + foil[k * 3 + ch] * m, 0, 255));
    }
  }
}

/** Le calque des cartouches à redessiner (PNG transparent de la taille de la texture), ou null si la photo dit vrai. */
async function calloutLayer() {
  const todo = CALLOUTS.filter((c) => c.texte !== c.photo);
  if (todo.length === 0) return null;
  const shapes = todo.map((c) => {
    const w = c.x1 - c.x0, cx = (c.x0 + c.x1) / 2, cy = c.top + c.h / 2, deg = (Math.atan(c.pente) * 180) / Math.PI;
    console.log(`  cartouche : « ${c.photo} » → « ${c.texte} »`);
    const a = c.ancien;
    const efface = a ? `<g transform="translate(${(a.x0 + a.x1) / 2} ${a.top + a.h / 2}) skewY(${deg.toFixed(3)})"><rect x="${-(a.x1 - a.x0) / 2 - 10}" y="${-a.h / 2 - 10}" width="${a.x1 - a.x0 + 20}" height="${a.h + 20}" rx="14" fill="rgb(${BLACK},${BLACK},${BLACK})"/></g>` : "";
    if (c.plein) return `${efface}<g transform="translate(${cx} ${cy}) skewY(${deg.toFixed(3)})">
      <rect x="${-w / 2 - 3}" y="${-c.h / 2 - 3}" width="${w + 6}" height="${c.h + 6}" rx="16" fill="rgb(${BLACK},${BLACK},${BLACK})"/>
      <rect x="${-w / 2 + 2}" y="${-c.h / 2 + 2}" width="${w - 4}" height="${c.h - 4}" rx="14" fill="url(#film)"/>
      <path d="${textPath(c.texte, 80, w - 56, 0.045, FONT_GRAS)}" fill="rgb(14,14,14)"/>
    </g>`;
    return `<g transform="translate(${cx} ${cy}) skewY(${deg.toFixed(3)})">
      <rect x="${-w / 2 - 3}" y="${-c.h / 2 - 3}" width="${w + 6}" height="${c.h + 6}" rx="13" fill="rgb(${BLACK},${BLACK},${BLACK})"/>
      <rect x="${-w / 2 + 2.5}" y="${-c.h / 2 + 2.5}" width="${w - 5}" height="${c.h - 5}" rx="11" fill="rgb(${BLACK + 3},${BLACK + 3},${BLACK + 3})" stroke="rgb(206,206,206)" stroke-width="4.5"/>
      <path d="${textPath(c.texte, 57, w - 50)}" fill="rgb(222,222,222)"/>
    </g>`;
  });
  // Le rose du film, avec le reflet qui le traverse (les cartes « métal » de la visionneuse le font briller ensuite)
  const film = `<defs><linearGradient id="film" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="rgb(176,16,84)"/><stop offset="0.38" stop-color="rgb(214,30,112)"/><stop offset="0.5" stop-color="rgb(238,70,150)"/><stop offset="0.62" stop-color="rgb(206,24,104)"/><stop offset="1" stop-color="rgb(170,14,80)"/></linearGradient></defs>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}">${film}${shapes.join("")}</svg>`;
  // Un rien de flou : le reste de la face est une photo, pas un tracé
  return sharp(Buffer.from(svg)).blur(0.8).png().toBuffer();
}

// ---------------------------------------------------------------------------
// 1. L'étiquette
// ---------------------------------------------------------------------------
async function wrap() {
  const photo = await raw(path.join(SRC, "pot-packshot.png"));
  // Affaissement et pente à la hauteur y : interpolés entre les ellipses relevées
  const ellipseAt = (y) => {
    const E = ELLIPSES;
    if (y <= E[0][0]) return E[0];
    for (let k = 1; k < E.length; k++) if (y <= E[k][0]) { const t = (y - E[k - 1][0]) / (E[k][0] - E[k - 1][0]); return E[k].map((val, q) => E[k - 1][q] + (val - E[k - 1][q]) * t); }
    return E[E.length - 1];
  };
  const thetaOf = (i) => ((i + 0.5) / TW - 0.5) * 2 * Math.PI;
  const vOf = (j) => 1 - (j + 0.5) / TH;

  // a) Déroulé de la face, en flottants
  const i0 = Math.floor((0.5 - FRONT_END / (2 * Math.PI)) * TW) - 2;
  const i1 = Math.ceil((0.5 + FRONT_END / (2 * Math.PI)) * TW) + 2;
  const FW = i1 - i0;
  const front = new Float32Array(FW * TH * 3);
  for (let j = 0; j < TH; j++) {
    const yf = Y_BOT + (Y_TOP - Y_BOT) * vOf(j);
    const [, sag, tilt] = ellipseAt(yf);
    for (let i = i0; i < i1; i++) {
      const th = thetaOf(i);
      const s = Math.sin(th);
      const x = CX + R_PX * s;
      const y = yf + sag * (Math.cos(th) - 1) + tilt * s;
      const o = (j * FW + (i - i0)) * 3;
      for (let ch = 0; ch < 3; ch++) front[o + ch] = clamp(cubic(photo, x, y, ch), 0, 255);
    }
  }

  // b) Mesure de la lumière, colonne par colonne
  //    voile : le niveau médian du noir, hors rose ; rose : la couleur médiane de la bande du bas
  const jBand0 = Math.round((1 - V_BAND[1] + 0.012) * TH), jBand1 = Math.round((1 - V_BAND[0] - 0.012) * TH);
  const jLab0 = Math.round(0.04 * TH), jLab1 = Math.round((1 - V_BAND[1] - 0.02) * TH);
  const veilRaw = new Float32Array(FW), band = new Array(FW).fill(null);
  const median = (v) => v.sort((a, b) => a - b)[v.length >> 1];
  for (let c = 0; c < FW; c++) {
    const darks = [], pinks = [[], [], []];
    for (let j = jLab0; j < jLab1; j += 2) {
      const o = (j * FW + c) * 3;
      if (pinkness(front[o], front[o + 1], front[o + 2]) < 0.05) darks.push(lumOf(front[o], front[o + 1], front[o + 2]));
    }
    for (let j = jBand0; j < jBand1; j++) {
      const o = (j * FW + c) * 3;
      if (pinkness(front[o], front[o + 1], front[o + 2]) > 0.8) for (let ch = 0; ch < 3; ch++) pinks[ch].push(front[o + ch]);
    }
    veilRaw[c] = darks.length ? median(darks) : BLACK;
    if (pinks[0].length > 20) band[c] = pinks.map(median);
  }
  // Sous le personnage (± 52°) le noir de l'étiquette ne se mesure pas : on tire droit entre les deux flancs
  const colOf = (deg) => clamp(Math.round((0.5 + (deg * DEG) / (2 * Math.PI)) * TW) - i0, 0, FW - 1);
  const mean = (arr, a, b) => { let s = 0; for (let c = a; c < b; c++) s += arr[c]; return s / (b - a); };
  const vl = mean(veilRaw, colOf(-60), colOf(-52)), vr = mean(veilRaw, colOf(52), colOf(60));
  for (let c = colOf(-52); c <= colOf(52); c++) veilRaw[c] = vl + ((vr - vl) * (c - colOf(-52))) / (colOf(52) - colOf(-52));
  const span = Math.round((4 * DEG * TW) / (2 * Math.PI)); // lissage sur ± 4°
  const veil = new Float32Array(FW);
  for (let c = 0; c < FW; c++) veil[c] = mean(veilRaw, Math.max(0, c - span), Math.min(FW, c + span + 1)) - BLACK;
  // L'ombre du couvercle : le noir médian de chaque ligne, lu sur les flancs (54° – 72°), voile retiré
  const shadeRaw = new Float32Array(TH);
  for (let j = 0; j < TH; j++) {
    const darks = [];
    for (const [a, b] of [[-72, -54], [54, 72]]) for (let c = colOf(a); c < colOf(b); c += 3) {
      const o = (j * FW + c) * 3;
      if (pinkness(front[o], front[o + 1], front[o + 2]) < 0.05) darks.push(lumOf(front[o], front[o + 1], front[o + 2]) - veil[c]);
    }
    darks.sort((a, b) => a - b);
    shadeRaw[j] = j < jLab1 && darks.length > 20 ? darks[darks.length >> 1] - BLACK : NaN;
  }
  for (let j = 0; j < TH; j++) if (Number.isNaN(shadeRaw[j])) shadeRaw[j] = j > 0 ? shadeRaw[j - 1] : 0; // sous la bande : la dernière valeur
  const shade = new Float32Array(TH), spanV = Math.round(0.012 * TH);
  for (let j = 0; j < TH; j++) shade[j] = mean(shadeRaw, Math.max(0, j - spanV), Math.min(TH, j + spanV + 1));
  // Le rose : un gain par canal, fonction de |θ| seulement. Nul avant 50° (les reflets du film restent) ;
  // ensuite il ramène la bande, qui s'éteint et grise en lumière rasante, à sa couleur de référence.
  const bandAt = (ranges) => {
    const v = [[], [], []];
    for (const [a, b] of ranges) for (let c = colOf(a); c <= colOf(b); c++) if (band[c]) for (let ch = 0; ch < 3; ch++) v[ch].push(band[c][ch] - veil[c]);
    return v[0].length ? v.map(median) : null;
  };
  const PINK = bandAt([[-56, -42], [42, 56]]); // la couleur du film, reprise pour le dos
  const GAIN_STEP = 2; // degrés
  const gainTab = [];
  for (let a = 0; a <= 90; a += GAIN_STEP) {
    const prev = gainTab[gainTab.length - 1];
    if (a < 50) { gainTab.push([1, 1, 1]); continue; }
    const m = bandAt([[-a - 1, -a + 1], [a - 1, a + 1]]);
    gainTab.push([0, 1, 2].map((ch) => {
      const g = m ? PINK[ch] / Math.max(1, m[ch]) : prev[ch];
      return ch === 1 ? Math.min(clamp(g, 0.4, 1), prev[ch]) : Math.max(clamp(g, 1, 1.8), prev[ch]); // le vert baisse, rouge et bleu montent
    }));
  }
  const gainAt = (th, ch) => { const a = Math.min(89.999, Math.abs(th) / DEG) / GAIN_STEP; const k = Math.floor(a); return gainTab[k][ch] + (gainTab[k + 1][ch] - gainTab[k][ch]) * (a - k); };
  console.log(`  lumière : noir ${vl.toFixed(1)} à gauche, ${vr.toFixed(1)} à droite, voile +${veil[colOf(74)].toFixed(0)} à 74°, ombre ${shade[Math.round(0.04 * TH)].toFixed(1)} en haut / ${shade[jLab1 - 1].toFixed(1)} en bas ; rose du film ${PINK.map(Math.round)} ; gain du rose (r v b) à 60° : ${[0, 1, 2].map((ch) => gainAt(60 * DEG, ch).toFixed(2))}, à 72° : ${[0, 1, 2].map((ch) => gainAt(72 * DEG, ch).toFixed(2))}`);

  // c) Le dos fabriqué : noir à grain, bande, tirets
  const g1 = grain(1024, 512, 7, 1), g2 = grain(1024, 512, 11, 6);
  const noise = (i, j) => 1.5 * g1[(j % 512) * 1024 + (i % 1024)] + 1.2 * g2[((j >> 1) % 512) * 1024 + ((i >> 1) % 1024)];
  const foil = grain(256, 64, 23, 6); // moirures du film, très étirées en largeur (période : un tour exactement)
  const foilAt = (i, j) => foil[((j >> 1) % 64) * 256 + (Math.floor((i * 256) / TW) % 256)];
  // Tirets du dos : [centre en degrés depuis la face, v, longueur en degrés, pente]
  const dashRnd = rng(1993);
  const dashes = [];
  const rows = [0.86, 0.74, 0.63, 0.52, 0.41, 0.3, 0.2];
  for (let n = 0; n < 15; n++) {
    const centre = 96 + (168 * (n + 0.15 + 0.7 * dashRnd())) / 15; // de 96° à 264°, bien réparti
    const v = rows[(n * 3 + 1) % rows.length] + (dashRnd() - 0.5) * 0.05;
    dashes.push([centre, v, 9 + dashRnd() * 9, (dashRnd() - 0.5) * 0.012]);
  }
  const DASH_H = 0.0062; // épaisseur d'un tiret, en part de la hauteur (0,75 mm)
  const backAt = (i, j) => {
    const th = thetaOf(i), v = vOf(j);
    const deg = ((th / DEG) + 360) % 360;
    let pink = smooth(V_BAND[0] - 0.0008, V_BAND[0] + 0.0008, v) * (1 - smooth(V_BAND[1] - 0.0008, V_BAND[1] + 0.0008, v));
    for (const [c, dv, len, slope] of dashes) {
      const du = deg - c;
      if (Math.abs(du) > len) continue;
      const along = 1 - smooth(len / 2 - 0.08, len / 2 + 0.08, Math.abs(du));
      const across = 1 - smooth(DASH_H / 2 - 0.0006, DASH_H / 2 + 0.0006, Math.abs(v - dv - slope * (du / len)));
      pink = Math.max(pink, along * across);
    }
    const n = noise(i, j);
    const k = 1 + 0.018 * foilAt(i, j);
    const fine = 1.5 * g1[(j % 512) * 1024 + (i % 1024)];
    return [0, 1, 2].map((ch) => (BLACK + n) * (1 - pink) + clamp(PINK[ch] * k + fine, 0, 255) * pink);
  };

  // d) Assemblage
  const out = Buffer.alloc(TW * TH * 3);
  for (let j = 0; j < TH; j++) {
    const v = vOf(j);
    // Haut (épaule) et bas (arrondi du fond) : noir uni, pour raccorder avec les matières noires du modèle
    const edge = smooth(0.026, 0.036, v) * (1 - smooth(0.972, 0.984, v));
    const inBand = 1 - smooth(V_BAND[1] + 0.004, V_BAND[1] + 0.02, v);
    const full = FRONT_FULL + (BAND_FULL - FRONT_FULL) * inBand, end = FRONT_END + (BAND_END - FRONT_END) * inBand;
    for (let i = 0; i < TW; i++) {
      const th = thetaOf(i);
      const wFront = 1 - smooth(full, end, Math.abs(th));
      const back = wFront < 1 ? backAt(i, j) : null;
      let px = back;
      if (wFront > 0) {
        const c = i - i0, o = (j * FW + c) * 3;
        const p = pinkness(front[o], front[o + 1], front[o + 2]);
        const f = [0, 1, 2].map((ch) => clamp((front[o + ch] - veil[c] - shade[j] * (1 - p)) * (1 + (gainAt(th, ch) - 1) * p), 0, 255));
        px = back ? f.map((x, ch) => x * wFront + back[ch] * (1 - wFront)) : f;
      }
      const o2 = (j * TW + i) * 3;
      for (let ch = 0; ch < 3; ch++) out[o2 + ch] = Math.round(clamp(px[ch] * edge + BLACK * (1 - edge), 0, 255));
    }
  }
  const file = path.join(OUT, "wrap.jpg");
  await wordmark(out, noise);
  const layer = await calloutLayer();
  await sharp(out, { raw: { width: TW, height: TH, channels: 3 } }).composite(layer ? [{ input: layer, left: 0, top: 0 }] : []).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(file);
  console.log(`  ${path.relative(ROOT, file)}  ${TW} × ${TH}`);
}

// ---------------------------------------------------------------------------
// 2. Le dessus du couvercle
// ---------------------------------------------------------------------------
async function lidTop() {
  // La vue « couvercle vu du dessus » de la planche ; le bas de l'image est le devant du pot.
  const view = await raw(path.join(SRC, "pot-vues.png"), { left: 7, top: 775, width: 721, height: 735 });
  const LCX = 362.3, LCY = 347, LR = 312; // le cercle du couvercle dans cette vue (ajusté sur son contour)
  const S = 768;
  // Niveau du noir du couvercle : un plan ajusté sur les pixels non roses (la vue est plus claire en haut),
  // recalé ensuite sur la médiane
  const dark = (o) => pinkness(view.data[o], view.data[o + 1], view.data[o + 2]) <= 0.02 && lumOf(view.data[o], view.data[o + 1], view.data[o + 2]) <= 90;
  let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sl = 0, sxl = 0, syl = 0;
  for (let y = 0; y < view.h; y += 2) for (let x = 0; x < view.w; x += 2) {
    const dx = (x - LCX) / LR, dy = (y - LCY) / LR;
    if (dx * dx + dy * dy > 0.86 * 0.86) continue;
    const o = (y * view.w + x) * 3;
    const l = lumOf(view.data[o], view.data[o + 1], view.data[o + 2]);
    if (!dark(o)) continue;
    n++; sx += dx; sy += dy; sxx += dx * dx; syy += dy * dy; sl += l; sxl += dx * l; syl += dy * l;
  }
  const gx = (sxl - (sx * sl) / n) / (sxx - (sx * sx) / n), gy = (syl - (sy * sl) / n) / (syy - (sy * sy) / n);
  const plane = (dx, dy) => gx * (dx - sx / n) + gy * (dy - sy / n);
  const flat = [];
  for (let y = 0; y < view.h; y += 2) for (let x = 0; x < view.w; x += 2) {
    const dx = (x - LCX) / LR, dy = (y - LCY) / LR, o = (y * view.w + x) * 3;
    if (dx * dx + dy * dy <= 0.86 * 0.86 && dark(o)) flat.push(lumOf(view.data[o], view.data[o + 1], view.data[o + 2]) - plane(dx, dy));
  }
  flat.sort((a, b) => a - b);
  const l0 = flat[flat.length >> 1];
  console.log(`  couvercle : noir médian ${l0.toFixed(1)}, pente ${gx.toFixed(1)} / ${gy.toFixed(1)} → ramené à ${BLACK}`);
  const out = Buffer.alloc(S * S * 3);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = ((i + 0.5) / S) * 2 - 1, dy = ((j + 0.5) / S) * 2 - 1;
    const r = Math.hypot(dx, dy);
    const x = LCX + dx * LR, y = LCY + dy * LR;
    const p = [0, 1, 2].map((ch) => clamp(cubic(view, x, y, ch), 0, 255));
    const pk = pinkness(p[0], p[1], p[2]);
    const off = (l0 + plane(dx, dy) - BLACK) * (1 - pk);
    // Le bord (chanfrein, reflets de la photo) : noir uni, le modèle porte son propre arrondi
    const keep = 1 - smooth(0.9, 0.95, r);
    const o = (j * S + i) * 3;
    for (let ch = 0; ch < 3; ch++) out[o + ch] = Math.round(clamp((p[ch] - off) * keep + BLACK * (1 - keep), 0, 255));
  }
  const file = path.join(OUT, "lid-top.jpg");
  await sharp(out, { raw: { width: S, height: S, channels: 3 } }).jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toFile(file);
  console.log(`  ${path.relative(ROOT, file)}  ${S} × ${S}`);
}

await mkdir(OUT, { recursive: true });
console.log("Textures du pot bouffon");
await wrap();
await lidTop();
