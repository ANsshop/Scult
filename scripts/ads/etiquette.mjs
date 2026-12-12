// « Lis l'étiquette » — une créa TikTok de 12 secondes (2026-12-07). On lit le VRAI tableau de composition, imprimé au
// dos du pot : l'appareil descend le long du tableau, un trait de surligneur rose passe sur chaque ligne, de gauche à
// droite, vite sur les petites lignes, plus lentement sur le complexe Focus et ses cinq ingrédients. Puis la phrase
// de la fiche (« Chaque ingrédient est donné avec sa dose. »), et le carton de fin : le pot de face.
//
// Rien n'est généré ni redessiné : le dos du pot est UNE image fixe du modèle 3D de la fiche produit (étiquette
// exacte), tout le mouvement est fait ici, en 2D, par rognage — les lignes ne bougent donc pas d'une image à l'autre
// et le surligneur reste calé. L'image du dos (2160 × 3840, une minute de rendu) :
//
//   ECHELLE=200 SAMPLES=48 POSE="75;0,-0.3625,0.0625;0,0,0.0625;219" Blender --background \
//     docs/3d/bouffon/pot-scult.blend --python scripts/3d/pot_video.py -- <dossier> 1          → <dossier>/f0001.png
//   node scripts/ads/etiquette.mjs <dossier>/f0001.png <images du pot>   → public/ads/fools-etiquette.mp4 (+ l'image fixe)
//     (<images du pot> : les images de scripts/3d/pot_video.py ; seules 179 à 192, le pot de face, servent ici)
//   IMAGES=1,40,… : seulement ces images, en JPEG, pour juger (SORTIE=<dossier> : où les poser).
//   CALAGE=<fichier.jpg> : le tableau avec tous les traits posés, à la taille de l'image du dos, pour vérifier que
//     chaque trait tombe sur sa ligne. Les positions (TRAITS) sont mesurées sur l'image rendue avec la POSE ci-dessus :
//     si la pose ou l'étiquette change, elles sont à remesurer.
//
// Les textes sont ceux du site (lib/content/site.ts) ; le script s'arrête s'il ne les y retrouve pas. Ils restent
// entre 12 % et 80 % de la hauteur. Sans son : on le choisit dans l'appli.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
if (process.argv.length < 4) throw new Error("usage : node scripts/ads/etiquette.mjs <image du dos du pot> <images du pot>");
const DOS = resolve(process.argv[2]), POT = resolve(process.argv[3]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-etiquette";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 30;
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const fr = (s) => Math.round(s * FPS);                               // des secondes aux images
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- les textes (tous existent sur le site)
const SITE = readFileSync(resolve(ROOT, "src/lib/content/site.ts"), "utf8");
const TXT = {
  eyebrow: "N°001 — PRE-WORKOUT",                                    // HERO.eyebrow
  accroche: "Ce qu'il y a dans une dose.",                           // PRODUCT, volet « La formule » : heading
  note: "Chaque ingrédient est donné avec sa dose.",                 // FOCUS.note
  legal: "Complément alimentaire · Réservé aux adultes · Contient de la caféine",   // HERO.legal
};
for (const [k, t] of Object.entries(TXT)) if (!SITE.includes(`"${t}"`)) throw new Error(`le texte « ${k} » n'est plus dans site.ts : ${t}`);
const SORTIE_LE = "Sortie en janvier 2027", ADRESSE = "foolslabs.com";   // la bande d'annonce et l'adresse (comme pot-film.mjs)

// ---------------------------------------------------------------- le déroulé, en secondes
// Les traits de surligneur, sur l'image du dos (2160 × 3840). `x0`, `x1` : d'où à où ; `base` : la ligne de pied du
// texte au milieu du tableau (x = XC) ; `petit` : les lignes du complexe (texte plus petit) ; `de`, `a` : quand le
// trait part et quand il arrive. Les ingrédients du complexe Focus sont dans un paragraphe : un ingrédient à cheval
// sur deux lignes prend deux traits qui se suivent.
const G = 458, D = 1716;                                             // le tableau va de x = 472 à x = 1702
const TRAITS = [
  { id: "L-citrulline 8 000 mg", x0: G, x1: D, base: 1177, de: 0.5, a: 0.95 },
  { id: "Bêta-alanine 3 200 mg", x0: G, x1: D, base: 1260, de: 1.05, a: 1.5 },
  { id: "L-tyrosine 1 000 mg", x0: G, x1: D, base: 1342, de: 1.6, a: 2.0 },
  { id: "Extrait de guarana 1 000 mg", x0: G, x1: D, base: 1439, de: 2.1, a: 2.5 },
  { id: "(22 % de) caféine)", x0: G, x1: 636, base: 1525, de: 2.53, a: 2.65 },
  { id: "L-théanine 400 mg", x0: G, x1: D, base: 1624, de: 2.75, a: 3.1 },
  { id: "Caféine anhydre 300 mg", x0: G, x1: D, base: 1709, de: 3.2, a: 3.55 },
  { id: "Sodium 300 mg", x0: G, x1: D, base: 1806, de: 3.62, a: 3.87 },
  { id: "Extrait de thé vert 200 mg", x0: G, x1: D, base: 1902, de: 3.92, a: 4.17 },
  { id: "Théacrine 100 mg", x0: G, x1: D, base: 1985, de: 4.22, a: 4.45 },
  { id: "Extrait de poivre noir 5 mg", x0: G, x1: D, base: 2069, de: 4.5, a: 4.73 },
  { id: "Capsaïcine 3 mg", x0: G, x1: D, base: 2164, de: 4.78, a: 5.0 },
  { id: "Complexe Focus 3 000 mg", x0: G, x1: D, base: 2266, de: 5.25, a: 5.85, focus: true },
  { id: "DMAE bitartrate 1 200 mg", x0: 460, x1: 932, base: 2335, petit: true, de: 6.1, a: 6.4, focus: true },
  { id: "Hericium erinaceus (lion's mane) 1 000", x0: 946, x1: 1668, base: 2335, petit: true, de: 6.5, a: 6.9, focus: true },
  { id: "… mg", x0: 460, x1: 526, base: 2404, petit: true, de: 6.92, a: 6.98, focus: true },
  { id: "Extrait de genévrier 10:1 500 mg", x0: 536, x1: 1147, base: 2404, petit: true, de: 7.05, a: 7.4, focus: true },
  { id: "Mucuna pruriens (L-DOPA 99", x0: 1161, x1: 1690, base: 2404, petit: true, de: 7.5, a: 7.8, focus: true },
  { id: "… %) 280 mg", x0: 460, x1: 652, base: 2474, petit: true, de: 7.82, a: 7.92, focus: true },
  { id: "Huperzia serrata (huperzine A 1 %) 20 mg", x0: 664, x1: 1474, base: 2474, petit: true, de: 8.0, a: 8.4, focus: true },
];
const T_NOTE = 8.55, T_FIN = 10.3, T_TOTAL = 12;                     // la phrase, le carton de fin, la fin
const F_FIN = fr(T_FIN) + 1, TOTAL = fr(T_TOTAL);                    // première image du carton, dernière image
const FIN_POT = [179, 192];                                          // le pot de face (images de pot_video.py)

// ---------------------------------------------------------------- les titres, dans les polices du site
const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.voile{position:absolute;inset:0 0 auto 0;height:664px;background:linear-gradient(180deg,#000 0%,#000 91%,transparent 100%)}
.voile.haut{height:650px;background:linear-gradient(180deg,#000 0%,#000 87%,transparent 100%)}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.9}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
`;
// `from`/`to` : les images où le titre est à l'écran ; `fade` : son apparition, `out` : sa sortie (en images).
const TITRES = [
  // L'accroche : elle est là dès la première image, et s'en va quand la lecture est lancée.
  { from: 1, to: fr(1.8), fade: 1, out: 4, html: `<div class="voile"></div>
    <div class="bloc" style="top:240px"><p class="label" style="font-size:28px">${TXT.eyebrow}</p></div>
    <div class="bloc" style="top:302px"><h1 class="affiche" style="font-size:124px">Ce qu'il y a<br><span class="rose">dans une dose.</span></h1></div>` },
  // La phrase de la fiche, en grand, au-dessus du complexe surligné.
  { from: fr(T_NOTE) + 1, to: F_FIN - 1, fade: 8, html: `<div class="voile haut"></div>
    <div class="bloc" style="top:250px"><h1 class="affiche" style="font-size:116px">Chaque ingrédient<br>est donné<br><span class="rose">avec sa dose.</span></h1></div>` },
  // Le carton de fin : la bande d'annonce, l'adresse, la ligne légale (sous le pot, comme dans les autres vidéos).
  { from: F_FIN + 5, to: TOTAL, fade: 10, html: `<div class="bloc" style="top:1414px"><p class="pill" style="font-size:32px">${SORTIE_LE}</p></div>
    <div class="bloc" style="top:1492px"><p class="label" style="font-size:24px">${ADRESSE}</p></div>
    <div class="bloc" style="top:1534px"><p class="label" style="font-size:15px;opacity:.6">${TXT.legal}</p></div>` },
];
if (`${"Ce qu'il y a"} ${"dans une dose."}` !== TXT.accroche || `${"Chaque ingrédient"} ${"est donné"} ${"avec sa dose."}` !== TXT.note) throw new Error("un titre ne correspond plus au texte du site");

const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;
const CALAGE = process.env.CALAGE;
if (!CALAGE) {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  for (const [i, t] of TITRES.entries()) {
    const html = resolve(tmpdir(), `fools-etiquette-titre-${i}.html`);
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${t.html}</div>`);
    await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(120);
    t.png = await sharp(await page.screenshot({ type: "png", omitBackground: true })).ensureAlpha().raw().toBuffer();
    rmSync(html);
  }
  await browser.close();
}

// ---------------------------------------------------------------- l'image du dos, étalonnée
// Le noir redescendu, comme dans les autres vidéos (« le pot est trop clair ») : `NOIR` retire le voile, `GAMMA` creuse
// les ombres, sur la luminosité seule (le rose garde sa teinte).
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
function etalonne(data) {
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return data;
}
const SW = 2160, SH = 3840;
if (!existsSync(DOS)) throw new Error(`image manquante : ${DOS}`);
const { data: dos, info: dosInfo } = await sharp(DOS).removeAlpha().raw().toBuffer({ resolveWithObject: true });
if (dosInfo.width !== SW || dosInfo.height !== SH) throw new Error(`l'image du dos doit faire ${SW} × ${SH} (ECHELLE=200) : les traits sont mesurés à cette taille`);
etalonne(dos);

// ---------------------------------------------------------------- le surligneur
// L'appareil regarde le pot à l'horizontale, à mi-hauteur (y = YC) : une ligne du tableau est droite à cette hauteur,
// et se cintre de plus en plus en s'en éloignant (mesuré sur le filet rose de l'en-tête : 20 px aux bords).
const XC = 1087, YC = 1920, CINTRE = 0.0244, DEMI = 612;
const courbe = (x, base) => base + CINTRE * (YC - base) * ((x - XC) / DEMI) ** 2;
const ROSE = [255, 46, 147], FORCE = Number(process.env.FORCE ?? 0.52);   // #ff2e93, posé en fusion « écran »
const PENTE = 0.22;                                                  // la pointe biseautée du feutre
const R0 = { left: 420, top: 1080, w: 1330, h: 1460 };               // la zone du tableau, dans l'image du dos
const alpha = new Float32Array(R0.w * R0.h), front = new Float32Array(R0.w * R0.h), qui = new Int8Array(R0.w * R0.h).fill(-1);
const alea = (seed) => { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
for (const [n, t] of TRAITS.entries()) {
  const r = alea(n + 7), ph = Array.from({ length: 10 }, () => r() * Math.PI * 2);
  const haut = t.petit ? 46 : 58, bas = t.petit ? 12 : 13, penche = (r() - 0.5) * 4;
  for (let x = t.x0 - 10; x <= t.x1 + 10; x++) {
    const yb = courbe(x, t.base) + penche * ((x - t.x0) / (t.x1 - t.x0) - 0.5);
    // Les bords d'un trait de feutre : ils ondulent un peu, chacun de son côté.
    const top = yb - haut + 2.4 * Math.sin(x / 41 + ph[0]) + 1.2 * Math.sin(x / 13 + ph[1]) + 0.7 * Math.sin(x / 5.1 + ph[2]);
    const bot = yb + bas + 2.4 * Math.sin(x / 37 + ph[3]) + 1.2 * Math.sin(x / 11 + ph[4]) + 0.7 * Math.sin(x / 4.7 + ph[5]);
    const yc = (top + bot) / 2;
    for (let y = Math.floor(top - 2); y <= Math.ceil(bot + 2); y++) {
      const v = y + 0.5 - yc;
      const bord = clamp(Math.min(y + 0.5 - top, bot - (y + 0.5)) / 1.6 + 0.5);
      const xs = t.x0 - PENTE * v + 3 * Math.sin(y / 6.3 + ph[6]), xe = t.x1 - PENTE * v + 3 * Math.sin(y / 5.7 + ph[7]);
      const bout = clamp((x - xs) / 2 + 0.5) * clamp((xe - x) / 2 + 0.5);
      // L'encre n'est pas tout à fait égale : des stries dans le sens du trait, et de lentes variations.
      const encre = 1 - 0.05 * (0.5 + 0.5 * Math.sin(v * 0.55 + ph[8])) - 0.08 * (0.5 + 0.5 * Math.sin(x / 70 + ph[9]));
      const a = FORCE * bord * bout * encre, k = (y - R0.top) * R0.w + (x - R0.left);
      if (x < R0.left || x >= R0.left + R0.w || y < R0.top || y >= R0.top + R0.h || a <= alpha[k]) continue;
      alpha[k] = a; qui[k] = n; front[k] = x + PENTE * v;
    }
  }
}
// Seulement les points touchés : (position dans l'image, force, trait, abscisse à laquelle le feutre y arrive).
const points = [];
for (let k = 0; k < alpha.length; k++) if (alpha[k] > 0.004) points.push(k);
const pIdx = Int32Array.from(points, (k) => ((R0.top + Math.floor(k / R0.w)) * SW + R0.left + (k % R0.w)) * 3);
const pA = Float32Array.from(points, (k) => alpha[k]), pQ = Int8Array.from(points, (k) => qui[k]), pX = Float32Array.from(points, (k) => front[k]);
const base = Buffer.from(dos);                                       // l'image sans trait ; `dos` reçoit les traits
/** Pose sur `dos` les traits tels qu'ils sont à l'instant t (en secondes). */
function surligne(t) {
  const xr = TRAITS.map((s) => {
    const p = clamp((t - s.de) / (s.a - s.de));
    return p <= 0 ? -1e9 : p >= 1 ? 1e9 : s.x0 - 14 + (s.x1 - s.x0 + 28) * (0.5 * p + 0.5 * smooth(p));
  });
  for (let k = 0; k < pIdx.length; k++) {
    const i = pIdx[k], a = pA[k] * clamp((xr[pQ[k]] - pX[k]) / 8 + 0.5);
    for (let c = 0; c < 3; c++) dos[i + c] = a > 0 ? 255 - (255 - base[i + c]) * (1 - (a * ROSE[c]) / 255) : base[i + c];
  }
}
if (CALAGE) {
  surligne(1e6);
  await sharp(dos, { raw: { width: SW, height: SH, channels: 3 } }).extract({ left: R0.left - 60, top: R0.top - 60, width: R0.w + 120, height: R0.h + 120 }).jpeg({ quality: 90 }).toFile(resolve(CALAGE));
  console.log(resolve(CALAGE));
  process.exit(0);
}

// ---------------------------------------------------------------- l'appareil : un rognage qui descend
// Le tableau occupe 74 % de la largeur au début, 78 % sur le complexe Focus (il reste à gauche des boutons de
// TikTok). L'appareil suit la ligne en cours de surlignage, avec de l'inertie ; il s'arrête sur le complexe.
const CW0 = 1669, CW1 = 1583;
const camera = [];
{
  let a = 0, b = 0;
  const TAU = 0.24, PAS = 4, k = 1 - Math.exp(-1 / (FPS * PAS * TAU));
  for (let f = 1; f < F_FIN; f++) {
    const t = (f - 1) / FPS, cw = lerp(CW0, CW1, smooth(clamp((t - 4.5) / 1.9))), s = cw / W, ch = cw * (H / W);
    const vise = TRAITS.findLast((x) => x.de - 0.3 <= t) ?? TRAITS[0];
    // Une ligne courante : son texte à y = 790 ; le complexe Focus : le bloc entier (titre et paragraphe) autour de 930.
    let cible = vise.focus ? 2360 - 930 * s : vise.base - 27 - 790 * s;
    if (t > T_NOTE) cible += Math.min(30, (t - T_NOTE) * 14);         // il ne se fige jamais tout à fait
    cible = clamp(cible, 0, SH - ch);
    for (let i = 0; i < PAS; i++) { a += (cible - a) * k; b += (a - b) * k; }
    camera[f] = { left: XC + 10 * s - cw / 2, top: clamp(b, 0, SH - ch), cw, ch };
  }
}

// Le rééchantillonnage (Lanczos 3), à la fraction de pixel près : un rognage arrondi au pixel ferait trembler un
// mouvement aussi lent.
const lanczos = (x) => { x = Math.abs(x); if (x < 1e-6) return 1; if (x >= 3) return 0; const p = Math.PI * x; return (3 * Math.sin(p) * Math.sin(p / 3)) / (p * p); };
function poids(n, srcN, start, span) {
  const scale = span / n, fs = Math.max(1, scale), R = 3 * fs, taps = Math.ceil(2 * R) + 2;
  const idx = new Int32Array(n), cnt = new Int32Array(n), w = new Float32Array(n * taps);
  for (let o = 0; o < n; o++) {
    const c = start + (o + 0.5) * scale, a = Math.floor(c - R), b = Math.ceil(c + R);
    let sum = 0, m = 0;
    for (let i = a; i <= b && m < taps; i++) { const v = lanczos((i + 0.5 - c) / fs); w[o * taps + m++] = v; sum += v; }
    for (let j = 0; j < m; j++) w[o * taps + j] /= sum;
    idx[o] = a; cnt[o] = m;
  }
  return { idx, cnt, w, taps };
}
/** Le rectangle (left, top, cw × ch) de `src`, ramené à W × H. Hors de l'image : le bord se prolonge. */
function cadre(src, sw, sh, { left, top, cw, ch }) {
  const px = poids(W, sw, left, cw), py = poids(H, sh, top, ch);
  const y0 = Math.max(0, py.idx[0]), y1 = Math.min(sh - 1, py.idx[H - 1] + py.taps), rows = y1 - y0 + 1;
  const tmp = new Float32Array(rows * W * 3);
  for (let y = 0; y < rows; y++) {
    const so = (y0 + y) * sw * 3, to = y * W * 3;
    for (let o = 0; o < W; o++) {
      let r = 0, g = 0, b = 0;
      const a = px.idx[o], wo = o * px.taps;
      for (let j = 0; j < px.cnt[o]; j++) {
        const i = so + Math.max(0, Math.min(sw - 1, a + j)) * 3, v = px.w[wo + j];
        r += src[i] * v; g += src[i + 1] * v; b += src[i + 2] * v;
      }
      tmp[to + o * 3] = r; tmp[to + o * 3 + 1] = g; tmp[to + o * 3 + 2] = b;
    }
  }
  const out = Buffer.alloc(W * H * 3), acc = new Float32Array(W * 3);
  for (let o = 0; o < H; o++) {
    acc.fill(0);
    const a = py.idx[o], wo = o * py.taps;
    for (let j = 0; j < py.cnt[o]; j++) {
      const ro = (Math.max(y0, Math.min(y1, a + j)) - y0) * W * 3, v = py.w[wo + j];
      for (let i = 0; i < W * 3; i++) acc[i] += tmp[ro + i] * v;
    }
    const oo = o * W * 3;
    for (let i = 0; i < W * 3; i++) out[oo + i] = acc[i] < 0 ? 0 : acc[i] > 255 ? 255 : acc[i] + 0.5;
  }
  return out;
}

// ---------------------------------------------------------------- le carton de fin : le pot de face
const pots = new Map();
async function pot(n) {
  if (!pots.has(n)) {
    const file = resolve(POT, `f${String(n).padStart(4, "0")}.png`);
    if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
    if (pots.size > 2) pots.delete(pots.keys().next().value);
    pots.set(n, etalonne(await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer()));
  }
  return pots.get(n);
}
/** Le décalage rouge/bleu (comme phonk-edit.mjs) : le rouge part à droite, le bleu à gauche. */
function split(data, s) {
  const out = Buffer.from(data);
  for (let y = 0; y < H; y++) {
    const row = y * W * 3;
    for (let x = 0; x < W; x++) { const i = row + x * 3; out[i] = data[row + Math.max(0, x - s) * 3]; out[i + 2] = data[row + Math.min(W - 1, x + s) * 3 + 2]; }
  }
  return out;
}

// Le grain (trois tirages qui tournent) et le vignettage, posés sur toutes les images.
const grains = [];
for (let k = 0; k < 3; k++) {
  const n = Buffer.alloc(W * H * 4);
  for (let i = 0; i < n.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; n[i] = n[i + 1] = n[i + 2] = v; n[i + 3] = Math.floor(Math.random() * 24); }
  grains.push(await sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer());
}
const vignette = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".62"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/></svg>`)).png().toBuffer();
// Pendant la lecture, les côtés du pot retombent dans l'ombre : les colonnes voisines de l'étiquette, coupées par le
// bord de l'image, ne disputent pas l'œil au tableau (et la droite est sous les boutons de TikTok).
const ombre = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="o"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".075" stop-color="#000" stop-opacity="0"/><stop offset=".885" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#o)"/></svg>`)).png().toBuffer();
const veil = (a) => ({ input: { create: { width: W, height: H, channels: 4, background: { r: 255, g: 46, b: 147, alpha: a } } } });

// ---------------------------------------------------------------- les images
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-etiquette-apercu") : resolve(tmpdir(), "fools-etiquette");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
for (let f = 1; f <= TOTAL; f++) {
  if (ONLY && !ONLY.has(f)) continue;
  const t = (f - 1) / FPS, layers = [{ input: vignette }];
  let data;
  if (f < F_FIN) {
    surligne(t);
    data = cadre(dos, SW, SH, camera[f]);
    layers.push({ input: ombre });
    if (f >= F_FIN - 3) layers.push(veil(0.3 * (f - (F_FIN - 4))));  // le rose monte sur les trois dernières images
  } else {
    // Le pot de face : il finit de se poser (images 179 à 192, fondues l'une dans l'autre), l'appareil recule un peu.
    const j = f - F_FIN, q = lerp(FIN_POT[0], FIN_POT[1], 1 - (1 - clamp(j / 34)) ** 3), lo = Math.floor(q), mix = q - lo;
    const a = await pot(lo), src = mix > 0.01 ? Buffer.from(a) : a;
    if (mix > 0.01) { const b = await pot(lo + 1); for (let i = 0; i < src.length; i++) src[i] = a[i] + (b[i] - a[i]) * mix; }
    const z = 1.06 - 0.06 * (1 - (1 - clamp(j / 30)) ** 3), cw = W / z, ch = H / z;
    data = z > 1.0005 ? cadre(src, W, H, { left: (W - cw) / 2, top: 955 - ch / 2 + (H / 2 - 955) / z, cw, ch }) : src;
    if (j < 3) data = split(data, 14 - j * 4);
    if (j < 5) layers.push(veil(0.85 * (1 - j / 5)));                // … et retombe sur le carton
  }
  for (const ti of TITRES) {
    if (f < ti.from || f > ti.to) continue;
    const a = Math.min(1, (f - ti.from + 1) / ti.fade, ti.out ? (ti.to - f + 1) / ti.out : 1);
    const buf = Buffer.from(ti.png);
    if (a < 1) for (let i = 3; i < buf.length; i += 4) buf[i] = Math.round(buf[i] * a);
    layers.push({ input: buf, raw: { width: W, height: H, channels: 4 } });
  }
  layers.push({ input: grains[f % 3], blend: "overlay" });
  const img = sharp(data, { raw: { width: W, height: H, channels: 3 } }).composite(layers);
  const name = resolve(work, `f${String(f).padStart(4, "0")}`);
  if (ONLY) await img.jpeg({ quality: 88 }).toFile(`${name}.jpg`); else await img.png({ compressionLevel: 3 }).toFile(`${name}.png`);
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(1)} s) — lecture 1 à ${fr(T_NOTE)}, phrase ${fr(T_NOTE) + 1} à ${F_FIN - 1}, carton ${F_FIN} à ${TOTAL}`);
if (ONLY) { console.log(work); process.exit(0); }

// ---------------------------------------------------------------- le film, par Blender
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const script = resolve(tmpdir(), "fools-etiquette-montage.py");
writeFileSync(script, `
import bpy, os
scene = bpy.context.scene
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = ${W}, ${H}, 100
scene.render.fps, scene.frame_start, scene.frame_end = ${FPS}, 1, ${TOTAL}
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
se = scene.sequence_editor_create()
strips = se.strips if hasattr(se, "strips") else se.sequences
files = sorted(f for f in os.listdir(${JSON.stringify(work)}) if f.endswith(".png"))
strip = strips.new_image(name="film", filepath=os.path.join(${JSON.stringify(work)}, files[0]), channel=1, frame_start=1)
for f in files[1:]:
    strip.elements.append(f)
img = scene.render.image_settings
if hasattr(img, "media_type"):
    img.media_type = "VIDEO"
img.file_format = "FFMPEG"
ff = scene.render.ffmpeg
ff.format, ff.codec = "MPEG4", "H264"
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "HIGH", "GOOD", 15
ff.audio_codec = "NONE"
scene.render.use_sequencer = True
scene.render.filepath = ${JSON.stringify(mp4)}
scene.render.use_file_extension = False
bpy.ops.render.render(animation=True)
print("FILM_OK")
`);
const log = execFileSync(BLENDER, ["--background", "--factory-startup", "--python", script], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
if (!log.includes("FILM_OK")) throw new Error(log.slice(-1500));
rmSync(script);
// L'image fixe : la dernière, le carton complet.
await sharp(resolve(work, `f${String(TOTAL).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `${NAME}.jpg`));
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
