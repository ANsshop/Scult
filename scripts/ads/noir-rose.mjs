// Le passage « noir et blanc + rose » des photos Soul (2026-12-18 : les créas « le pot mis en scène », DA noir et
// blanc + rose, « le rose #FF2E93 est la seule couleur »).
//
// Toute la photo passe en noir et blanc (luminance, courbe filmique : noirs profonds, blancs qui ne brûlent pas), sauf
// le rose (néon, poudre, ruban). Ce rose est repris par un masque doux (teinte + saturation, sans les petites taches) et
// ramené vers #FF2E93 en gardant son modelé : la lumière du rose suit celle de la photo, seules sa teinte et sa force
// changent, donc les dégradés du néon et sa lueur restent.
//
// Le pot est incrusté APRÈS ce passage (son étiquette garde ses couleurs) ; on repasse ensuite --grain-seul sur l'image
// finie, pour que le pot et la photo aient le même grain.
//
//   node scripts/ads/noir-rose.mjs <entrée> <sortie> [options]       (sortie en .jpg, .png ou .webp)
//   node scripts/ads/noir-rose.mjs --aide
import { mkdirSync } from "node:fs";
import { basename, dirname, extname, resolve } from "node:path";
import sharp from "sharp";

const AIDE = `node scripts/ads/noir-rose.mjs <entrée> <sortie> [options]

  --saturation 0.12   seuil de saturation du rose, de 0 à 1 (écart entre le plus fort et le plus faible des trois
                      canaux : un noir bruité n'est jamais compté comme rose). Plus bas : la lueur pâle est reprise.
  --teinte 320        centre de la plage de teinte du rose, en degrés (320 = du magenta au rose framboise)
  --largeur 60        largeur de la plage de teinte, en degrés (60 : de 290° à 350°, puis un fondu de 12°)
  --rose 1            intensité du rose (0 = tout en noir et blanc, 1 = la force de #FF2E93, jusqu'à 2)
  --ancrage 1         part de la clarté de #FF2E93 que prend le rose (1 = sa clarté moyenne devient celle de #FF2E93,
                      ses dégradés restent ; 0 = il garde la clarté de la photo)
  --contraste 1.3     pente de la courbe filmique (1 = aucune ; 1,5 = plus dur)
  --vignette 0.15     assombrissement des coins (0 à 0,6)
  --grain 2.5         grain final, en % (écart-type sur les tons moyens ; 0 = aucun)
  --graine 1          graine du tirage du grain (même graine = même grain)
  --tache 0           taille minimale d'une tache de rose gardée, en pixels (0 = automatique : 1/100 000 de l'image)
  --masque <fichier>  enregistre aussi le masque du rose (blanc = rose gardé), pour contrôle
  --qualite 92        qualité JPEG ou WebP
  --grain-seul        ne passe QUE le grain (image finie, pot incrusté : les couleurs ne bougent pas)`;

const DEFAUTS = { saturation: 0.12, teinte: 320, largeur: 60, rose: 1, ancrage: 1, contraste: 1.3, vignette: 0.15,
  grain: 2.5, graine: 1, tache: 0, qualite: 92 };
const BORNES = { saturation: [0, 1], teinte: [0, 360], largeur: [5, 180], rose: [0, 2], ancrage: [0, 1],
  contraste: [0.5, 3], vignette: [0, 0.6], grain: [0, 20], graine: [0, 2 ** 31], tache: [0, 1e7], qualite: [40, 100] };

function lireArguments(argv) {
  const pos = [];
  const o = { ...DEFAUTS, grainSeul: false, masque: null, vignetteDonnee: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--aide" || a === "--help") { console.log(AIDE); process.exit(0); }
    if (!a.startsWith("--")) { pos.push(a); continue; }
    const eg = a.indexOf("=");
    const cle = eg < 0 ? a.slice(2) : a.slice(2, eg);
    if (cle === "grain-seul") { o.grainSeul = true; continue; }
    const val = eg < 0 ? argv[++i] : a.slice(eg + 1);
    if (val === undefined) throw new Error(`--${cle} attend une valeur`);
    if (cle === "masque") { o.masque = resolve(val); continue; }
    if (!(cle in BORNES)) throw new Error(`option inconnue : --${cle} (voir --aide)`);
    const n = Number(String(val).replace(",", "."));
    const [mini, maxi] = BORNES[cle];
    if (!Number.isFinite(n) || n < mini || n > maxi) throw new Error(`--${cle} : ${val} hors de [${mini}, ${maxi}]`);
    o[cle] = n;
    if (cle === "vignette") o.vignetteDonnee = true;
  }
  if (pos.length !== 2) throw new Error("il faut une entrée et une sortie (voir --aide)");
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(extname(pos[1]).toLowerCase())) throw new Error(`sortie en .jpg, .png ou .webp : ${pos[1]}`);
  return { entree: resolve(pos[0]), sortie: resolve(pos[1]), o };
}

// --- Couleur : sRGB ↔ linéaire ↔ OKLab (OKLab : des clartés et des forces de couleur comparables à l'œil).
const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const versLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const versSrgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);
function oklab(r, g, b) { // r, g, b linéaires
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function oklabVersLin(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const dansGamut = ([r, g, b]) => r >= -1e-4 && g >= -1e-4 && b >= -1e-4 && r <= 1.0001 && g <= 1.0001 && b <= 1.0001;
/** La couleur (L, C, teinte) la plus proche dans le sRGB : on baisse la force, jamais la clarté ni la teinte. */
function lchVersSrgb(L, C, ca, sa) {
  let rgb = oklabVersLin(L, C * ca, C * sa);
  if (!dansGamut(rgb)) {
    let bas = 0, haut = C;
    for (let k = 0; k < 14; k++) { const mi = (bas + haut) / 2; if (dansGamut(oklabVersLin(L, mi * ca, mi * sa))) bas = mi; else haut = mi; }
    rgb = oklabVersLin(L, bas * ca, bas * sa);
  }
  return rgb.map((v) => versSrgb(Math.min(1, Math.max(0, v))));
}

// La cible : #FF2E93, le rose de la marque.
const CIBLE = oklab(versLin(0xff / 255), versLin(0x2e / 255), versLin(0x93 / 255));
const L_CIBLE = CIBLE[0], C_CIBLE = Math.hypot(CIBLE[1], CIBLE[2]), H_CIBLE = Math.atan2(CIBLE[2], CIBLE[1]);

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Flou gaussien séparable d'une couche (bords répétés). */
function flou(src, w, h, sigma) {
  if (sigma <= 0) return Float32Array.from(src);
  const r = Math.ceil(sigma * 3), k = new Float32Array(2 * r + 1);
  let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const ligne = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) { const xx = x + i < 0 ? 0 : x + i >= w ? w - 1 : x + i; acc += src[ligne + xx] * k[i + r]; }
      tmp[ligne + x] = acc;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) { const yy = y + i < 0 ? 0 : y + i >= h ? h - 1 : y + i; acc += tmp[yy * w + x] * k[i + r]; }
      out[y * w + x] = acc;
    }
  }
  return out;
}

/** Retire les taches trop petites d'un masque binaire (8-connexité) : le bruit coloré, pas la poudre. */
function retirerTaches(bin, w, h, mini) {
  const vu = new Uint8Array(w * h), pile = new Int32Array(w * h), membres = new Int32Array(w * h);
  let gardees = 0, retirees = 0;
  for (let i = 0; i < w * h; i++) {
    if (!bin[i] || vu[i]) continue;
    let sp = 0, n = 0;
    pile[sp++] = i; vu[i] = 1;
    while (sp) {
      const p = pile[--sp];
      membres[n++] = p;
      const x = p % w, y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, q = yy * w + xx;
          if (xx < 0 || xx >= w || !bin[q] || vu[q]) continue;
          vu[q] = 1; pile[sp++] = q;
        }
      }
    }
    if (n < mini) { for (let k = 0; k < n; k++) bin[membres[k]] = 0; retirees++; } else gardees++;
  }
  return { gardees, retirees };
}

/** Dilatation carrée d'un masque binaire : les bords doux d'une tache gardée restent dans le masque. */
function dilater(bin, w, h, r) {
  const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r) && !v; i++) v = bin[y * w + i];
    tmp[y * w + x] = v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (let i = Math.max(0, y - r); i <= Math.min(h - 1, y + r) && !v; i++) v = tmp[i * w + x];
    out[y * w + x] = v;
  }
  return out;
}

/** Le grain : un bruit gaussien tiré d'une graine (même graine = même grain), adouci à ~1,5 px comme un grain d'argent. */
function bruitDeGrain(w, h, graine) {
  let a = graine >>> 0 || 1;
  const alea = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = new Float32Array(w * h);
  for (let i = 0; i < n.length; i += 2) {
    const u = Math.max(alea(), 1e-12), v = alea(), r = Math.sqrt(-2 * Math.log(u));
    n[i] = r * Math.cos(2 * Math.PI * v);
    if (i + 1 < n.length) n[i + 1] = r * Math.sin(2 * Math.PI * v);
  }
  const f = flou(n, w, h, 0.6);
  let s2 = 0;
  for (let i = 0; i < f.length; i++) s2 += f[i] * f[i];
  const e = Math.sqrt(s2 / f.length) || 1;
  for (let i = 0; i < f.length; i++) f[i] /= e;
  return f;
}
// Plus de grain dans les tons moyens qu'au fond du noir et au bord du blanc, comme sur un tirage.
const forceGrain = (y, g) => (g / 100) * (0.35 + 0.65 * 4 * y * (1 - y));

/** Centile d'une couche de valeurs entre 0 et 1, par histogramme. */
function centile(v, q, poids) {
  const B = 4096, hist = new Float64Array(B);
  let tot = 0;
  for (let i = 0; i < v.length; i++) {
    const p = poids ? poids[i] : 1;
    if (p <= 0) continue;
    hist[Math.min(B - 1, Math.max(0, Math.floor(v[i] * B)))] += p; tot += p;
  }
  if (!tot) return NaN;
  let acc = 0;
  for (let b = 0; b < B; b++) { acc += hist[b]; if (acc >= q * tot) return (b + 0.5) / B; }
  return 1;
}

async function ecrire(px, w, h, canaux, sortie, qualite) {
  mkdirSync(dirname(sortie), { recursive: true });
  let img = sharp(px, { raw: { width: w, height: h, channels: canaux } });
  const ext = extname(sortie).toLowerCase();
  // 4:4:4 : un sous-échantillonnage de la couleur baverait le rose sur ses voisins gris (le liseré qu'on évite).
  if (ext === ".jpg" || ext === ".jpeg") img = (canaux === 4 ? img.flatten({ background: "#070707" }) : img).jpeg({ quality: qualite, mozjpeg: true, chromaSubsampling: "4:4:4" });
  else if (ext === ".png") img = img.png({ compressionLevel: 9 });
  else if (ext === ".webp") img = img.webp({ quality: qualite, smartSubsample: true });
  else throw new Error(`format de sortie inconnu : ${ext} (.jpg, .png ou .webp)`);
  await img.toFile(sortie);
}

// Une faute d'option ou un fichier absent : un message d'une ligne, pas une pile d'appels.
const echec = (e) => { console.error(`✗ noir-rose : ${e.message}`); process.exit(1); };
let entree, sortie, o;
try { ({ entree, sortie, o } = lireArguments(process.argv.slice(2))); } catch (e) { echec(e); }
const { data, info } = await sharp(entree).rotate().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true }).catch(echec);
const { width: W, height: H, channels: N } = info;
if (N !== 3 && N !== 4) throw new Error(`${N} canaux : attendu une image RVB (avec ou sans transparence)`);
const NP = W * H;
const out = Buffer.alloc(NP * N);
const bruit = o.grain > 0 ? bruitDeGrain(W, H, o.graine) : null;
const fmt = (x, d = 2) => x.toFixed(d).replace(".", ",");

if (o.grainSeul) {
  // L'image finie : on n'ajoute que le grain, le même sur les trois canaux (les couleurs de l'étiquette ne bougent pas).
  const vig = o.vignetteDonnee ? o.vignette : 0;
  for (let p = 0, i = 0; p < NP; p++, i += N) {
    const x = p % W, y = (p - x) / W;
    const f = vig ? 1 - vig * smooth(0.25, 1, ((x / W - 0.5) ** 2 + (y / H - 0.5) ** 2) * 2) : 1;
    const Y = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    const d = bruit ? forceGrain(Y, o.grain) * bruit[p] * 255 : 0;
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(Math.min(255, Math.max(0, data[i + c] * f + d)));
    if (N === 4) out[i + 3] = data[i + 3];
  }
  await ecrire(out, W, H, N, sortie, o.qualite);
  console.log(`  ${basename(sortie)}  ${W} × ${H}  grain seul ${fmt(o.grain, 1)} %${vig ? ` · vignette ${fmt(vig)}` : ""}`);
  process.exit(0);
}

// 1. La luminance de chaque pixel (la base du noir et blanc) et le masque brut du rose.
const ton = new Float32Array(NP), m0 = new Float32Array(NP), c0 = new Float32Array(NP);
const demi = o.largeur / 2, FONDU = 12, sBas = Math.max(0, o.saturation - 0.05), sHaut = o.saturation + 0.05;
for (let p = 0, i = 0; p < NP; p++, i += N) {
  const R = data[i], G = data[i + 1], B = data[i + 2];
  const r = LIN[R], g = LIN[G], b = LIN[B];
  ton[p] = versSrgb(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const mx = Math.max(R, G, B), mn = Math.min(R, G, B), c = (mx - mn) / 255;
  if (c <= sBas || o.rose === 0) continue;
  let h = mx === R ? ((G - B) / (mx - mn)) % 6 : mx === G ? (B - R) / (mx - mn) + 2 : (R - G) / (mx - mn) + 4;
  h = (h * 60 + 360) % 360;
  const d = Math.abs(((h - o.teinte + 540) % 360) - 180);
  const w = (1 - smooth(demi, demi + FONDU, d)) * smooth(sBas, sHaut, c);
  if (w <= 0) continue;
  m0[p] = w;
  const [, A, Bb] = oklab(r, g, b);
  c0[p] = Math.hypot(A, Bb);
}

// 2. Le masque propre : sans les petites taches (bruit, artefacts), un peu élargi pour garder les bords doux, adouci.
const bin = new Uint8Array(NP);
for (let p = 0; p < NP; p++) bin[p] = m0[p] > 0.25 ? 1 : 0;
const mini = o.tache || Math.max(12, Math.round(NP / 100000));
const { gardees, retirees } = retirerTaches(bin, W, H, mini);
const garde = dilater(bin, W, H, 2);
for (let p = 0; p < NP; p++) { if (!garde[p]) m0[p] = 0; c0[p] *= m0[p]; }
const masque = flou(m0, W, H, 1);
// La force du rose vient de celle de la photo (la lueur pâle reste pâle), légèrement lissée contre le bruit.
const force = flou(c0, W, H, 1);

// 3. Les niveaux (prudents : une photo sombre ne devient pas grise) et la courbe filmique, puis la vignette.
const bas = Math.min(centile(ton, 0.005), 0.15), haut = Math.max(centile(ton, 0.995), 0.6);
const PIVOT = 0.42, NOIR = 6 / 255, BLANC = 0.94;
const courbe = (x) => (x < PIVOT ? PIVOT * (x / PIVOT) ** o.contraste : 1 - (1 - PIVOT) * ((1 - x) / (1 - PIVOT)) ** o.contraste);
for (let p = 0; p < NP; p++) {
  const x = p % W, y = (p - x) / W;
  const v = Math.min(1, Math.max(0, (ton[p] - bas) / (haut - bas)));
  const f = 1 - o.vignette * smooth(0.25, 1, ((x / W - 0.5) ** 2 + (y / H - 0.5) ** 2) * 2);
  ton[p] = (NOIR + (BLANC - NOIR) * courbe(v)) * f;
}

// 4. Le rose : sa force de référence (le cœur des taches) et sa clarté, pour le ramener vers #FF2E93.
const coeur = new Float32Array(NP), clarte = new Float32Array(NP);
let nRose = 0;
for (let p = 0; p < NP; p++) {
  if (masque[p] > 0.5) { coeur[p] = 1; nRose++; }
  if (force[p] > 0) clarte[p] = Math.cbrt(versLin(ton[p]));
}
let gain = 0, dL = 0;
if (nRose) {
  const cRef = centile(c0, 0.8, coeur);
  gain = Math.min(4, Math.max(0.25, (C_CIBLE * o.rose) / Math.max(cRef, 1e-3)));
  const lRef = centile(clarte, 0.5, force);
  dL = Math.max(-0.3, Math.min(0.3, L_CIBLE - lRef)) * o.ancrage;
}
const cMax = C_CIBLE * o.rose * 1.08;
const plafond = (c) => { const x = c / cMax; return cMax * (x <= 0.75 ? x : 0.75 + 0.25 * Math.tanh((x - 0.75) / 0.25)); };
const ca = Math.cos(H_CIBLE), sa = Math.sin(H_CIBLE);

for (let p = 0, i = 0; p < NP; p++, i += N) {
  let r, g, b;
  const v = ton[p];
  if (gain && (masque[p] > 0.002 || force[p] > 5e-4)) {
    // Même clarté que le gris qu'il remplace (pas d'anneau au bord), décalée vers celle de #FF2E93 selon le masque.
    const L = Math.min(0.97, Math.max(0, Math.cbrt(versLin(v)) + masque[p] * dL));
    [r, g, b] = lchVersSrgb(L, plafond(force[p] * gain), ca, sa);
  } else r = g = b = v;
  const d = bruit ? forceGrain(0.2126 * r + 0.7152 * g + 0.0722 * b, o.grain) * bruit[p] : 0;
  out[i] = Math.round(Math.min(1, Math.max(0, r + d)) * 255);
  out[i + 1] = Math.round(Math.min(1, Math.max(0, g + d)) * 255);
  out[i + 2] = Math.round(Math.min(1, Math.max(0, b + d)) * 255);
  if (N === 4) out[i + 3] = data[i + 3];
}
await ecrire(out, W, H, N, sortie, o.qualite);
if (o.masque) {
  const mq = Buffer.alloc(NP);
  for (let p = 0; p < NP; p++) mq[p] = Math.round(Math.min(1, masque[p]) * 255);
  mkdirSync(dirname(o.masque), { recursive: true });
  await sharp(mq, { raw: { width: W, height: H, channels: 1 } }).png().toFile(o.masque);
}
const part = (100 * nRose) / NP;
console.log(`  ${basename(sortie)}  ${W} × ${H}  niveaux ${fmt(bas)}–${fmt(haut)} · rose ${nRose ? `${fmt(part, part < 1 ? 2 : 1)} % de l'image (${gardees} tache${gardees > 1 ? "s" : ""}, ${retirees} petite${retirees > 1 ? "s" : ""} retirée${retirees > 1 ? "s" : ""})` : "absent : noir et blanc pur"} · grain ${fmt(o.grain, 1)} %`);
