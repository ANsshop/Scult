// Le carrousel photo TikTok (mode photo : cinq images à faire défiler) — 2026-12-07.
//
//   1. l'accroche  : le bouffon pousse le pot vers l'objectif, « T'as cru quoi ? »
//   2. les doses   : gros plan de l'étiquette, caféine / citrulline / bêta-alanine, par dose
//   3. le complexe : le dos du pot, « Complexe Focus », ses cinq ingrédients et leur dose
//   4. le tirage   : le bouffon aux clés, « 1 an de salle offert. »
//   5. la sortie   : le pot entier de face, la date, le site, le goût, la ligne légale
//
// Ce sont des assemblages, pas des générations (comme scripts/ads/creas.mjs) : les photos validées du bouffon, les
// images du pot 3D (étalonnées comme dans les vidéos : NOIR, GAMMA), et des textes posés par Chrome dans les polices
// du site. Les textes sont ceux du site (src/lib/content/site.ts : le script refuse de tourner si l'un d'eux n'y est
// plus) et les doses celles de cri-formule.json, écrites comme sur l'étiquette — des noms et des doses, aucun effet.
//
// Une série : même en-tête (« N°001 — Pre-Workout », le repère « 2/5 → »), même grille (le texte en haut à gauche,
// sur le noir ; le visuel dessous, jusqu'en bas), mêmes polices, même noir, même grain. Les textes restent entre 12 % et 78 % de la hauteur et à plus de 70 px des bords (TikTok pose son
// interface autour) ; aucun corps sous 28 px sauf la ligne légale. Le script le mesure dans Chrome et s'arrête sinon.
//
//   node scripts/ads/carrousel.mjs [1 2 …]        → public/ads/carrousel/fools-carrousel-<n>.jpg (1080 × 1920)
//   SORTIE=<dossier> GUIDES=1 node scripts/ads/carrousel.mjs   → des épreuves ailleurs, avec la zone sûre tracée
//   POT=<dossier des images du pot 3D, f0001.png … f0420.png>
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const OUT = resolve(process.env.SORTIE || resolve(ROOT, "public/ads/carrousel"));
const POT = process.env.POT || "/private/tmp/claude-502/-Users-user1-Scult/a61690f2-de95-4884-99cb-e1231b1364c9/scratchpad/video/frames";
const TMP = resolve(tmpdir(), "fools-carrousel");
const W = 1080, H = 1920;
// La zone sûre : entre 12 % et 78 % de la hauteur, à plus de 70 px des bords.
const SUR = { haut: Math.round(H * 0.12), bas: Math.round(H * 0.78), gauche: 70, droite: W - 70 };
const CORPS_MIN = 28;
const fileUrl = (p) => pathToFileURL(p).href;
const font = (f) => fileUrl(resolve(ROOT, "src/fonts", f));

// ---------------------------------------------------------------- les textes
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));
const SITE = readFileSync(resolve(ROOT, "src/lib/content/site.ts"), "utf8");
/** Un texte du site, repris à la lettre : s'il a changé là-bas, on s'arrête plutôt que d'afficher l'ancien. */
const duSite = (t) => { if (!SITE.includes(t)) throw new Error(`« ${t} » n'est plus dans src/lib/content/site.ts : revoir le carrousel`); return t; };
/** « 8 000 mg » → « 8 g », « 3 200 mg » → « 3,2 g », « 520 mg » → « 520 mg » : comme sur la face du pot. */
const court = (q) => { const mg = Number(q.replace(/\s/g, "").replace("mg", "")); return mg >= 1000 ? `${String(mg / 1000).replace(".", ",")} g` : `${mg} mg`; };
const actif = (nom) => { const a = FORMULE.actifs.find((x) => x.nom === nom); if (!a) throw new Error(`« ${nom} » n'est plus dans la formule`); return court(a.quantite); };
// Le complexe Focus : le nom court de chaque ingrédient (ceux de scripts/ads/pot-film.mjs) et le début de son nom
// dans la formule, pour y lire sa dose.
const FOCUS = [["DMAE bitartrate", "DMAE"], ["Lion's mane", "Hericium"], ["Extrait de genévrier", "Extrait de genévrier"], ["Mucuna pruriens", "Mucuna"], ["Huperzia serrata", "Huperzia"]];
if (FOCUS.length !== FORMULE.complexe.ingredients.length) throw new Error("le complexe Focus a changé : revoir la liste du carrousel");
const focus = FOCUS.map(([nom, cle]) => {
  const a = FORMULE.complexe.ingredients.find((x) => x.nom.startsWith(cle));
  if (!a) throw new Error(`« ${cle} » n'est plus dans le complexe Focus`);
  return [nom, a.quantite];
});
const gout = Object.values(FORMULE.gouts)[0].nom.toLowerCase();

const T = {
  repere: duSite("N°001 — PRE-WORKOUT"),                                   // HERO.eyebrow
  cru: [duSite("T'as cru"), duSite("quoi ?")],                             // HERO.title
  doses: [                                                                 // HERO.text (DOSAGES) : nom et dose
    [FORMULE.cafeineTotale, "Caféine"],
    [actif("L-citrulline"), "Citrulline"],
    [actif("Bêta-alanine"), "Bêta-alanine"],
  ],
  parDose: "par dose",                                                     // HERO.badge : « … par dose »
  complexe: FORMULE.complexe.nom,
  complexeDose: `${FORMULE.complexe.quantite} par dose`,
  tirage: duSite("Tirage au sort"),                                        // HERO_TIRAGE.badge
  salle: [duSite("1 an de salle"), duSite("offert.")],                     // HERO_TIRAGE.title
  participation: duSite("Chaque pot acheté = 1 participation."),           // HERO_TIRAGE.text (1re phrase)
  reglement: "Règlement sur foolslabs.com",                                // creas.mjs
  sortie: ["Sortie en", "janvier 2027"],                                   // la bande d'annonce du site
  site: "foolslabs.com",
  gout: `Goût ${gout}`,                                                    // FICHE.pitch.tags
  pot: `Pot de ${FORMULE.poids} · ${FORMULE.doses} doses`,
  legal: duSite("Complément alimentaire · Réservé aux adultes · Contient de la caféine"), // HERO.legal
};
for (const tag of ["Pot de {poids}", "{doses} doses", "Goût {gout}"]) duSite(tag);

// ---------------------------------------------------------------- les images
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });

// Le pot 3D : le noir redescendu et les ombres creusées, sur la luminosité seule (le rose garde sa teinte) — le même
// étalonnage que scripts/ads/phonk-edit.mjs.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.4);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
/** Une image du pot, étalonnée ; `zone` = { left, top, width, height } pour n'en garder qu'une partie. */
async function pot(n, zone) {
  const file = resolve(POT, `f${String(n).padStart(4, "0")}.png`);
  if (!existsSync(file)) throw new Error(`image du pot manquante : ${file}`);
  let img = sharp(file).removeAlpha();
  if (zone) img = img.extract(zone);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  const out = resolve(TMP, `pot-${n}.png`);
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toFile(out);
  return fileUrl(out);
}
/** Une photo du bouffon, ramenée à la largeur voulue (nette : lanczos) et un peu durcie. */
async function photo(nom, width) {
  const out = resolve(TMP, `${nom}.png`);
  await sharp(resolve(ROOT, "docs/refonte-bouffon/sources", `${nom}.jpg`)).resize({ width, kernel: "lanczos3" }).linear(1.16, -16).png().toFile(out);
  return fileUrl(out);
}
// Le grain : des points noirs ou blancs presque transparents, posés en « overlay » sous les textes (le noir reste noir).
{
  const n = Buffer.alloc(W * H * 4);
  let s = 20261207;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };   // le même tirage à chaque passe
  for (let i = 0; i < n.length; i += 4) { const v = rnd() < 0.5 ? 0 : 255; n[i] = n[i + 1] = n[i + 2] = v; n[i + 3] = Math.floor(rnd() * 34); }
  await sharp(n, { raw: { width: W, height: H, channels: 4 } }).png().toFile(resolve(TMP, "grain.png"));
}

// ---------------------------------------------------------------- la mise en page
const css = `
@font-face{font-family:Affiche;src:url(${font("barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${font("jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
@font-face{font-family:Texte;src:url(${font("inter-latin-wght-normal.woff2")});font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{overflow:hidden;background:#050505}
.cadre{position:relative;overflow:hidden;width:${W}px;height:${H}px;background:#050505;color:#f2f0ea}
.cadre img{position:absolute;max-width:none}
.voile{position:absolute;inset:0}
.grain{position:absolute;inset:0;background:url(${fileUrl(resolve(TMP, "grain.png"))});mix-blend-mode:overlay}
.vignette{position:absolute;inset:0;background:radial-gradient(ellipse 75% 75% at 50% 46%,transparent 55%,rgb(0 0 0/.6) 100%)}
.bloc{position:absolute;left:72px}
.tete{position:absolute;top:236px;left:72px;right:72px;display:flex;justify-content:space-between;align-items:center}
.label{font-family:Mono;font-weight:600;letter-spacing:.12em;text-transform:uppercase;font-size:28px;line-height:1.2;white-space:nowrap}
.pas{display:flex;align-items:center;gap:14px}
.pas svg{display:block}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.88;white-space:nowrap;text-shadow:0 4px 30px rgb(0 0 0/.55)}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.12em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.46em 1em;white-space:nowrap;line-height:1.2}
.body{font-family:Texte;font-weight:600;line-height:1.25;white-space:nowrap}
.doses{display:grid;grid-template-columns:max-content max-content;column-gap:34px;row-gap:6px;align-items:baseline}
.liste{list-style:none;width:800px}
.liste li{display:flex;justify-content:space-between;align-items:baseline;padding:11px 0 10px;border-top:2px solid rgb(242 240 234/.2)}
.liste li:last-child{border-bottom:2px solid rgb(242 240 234/.2)}
.liste .nom{font-family:Texte;font-weight:600;font-size:38px;line-height:1.15}
.liste .q{font-family:Mono;font-weight:700;font-size:36px;line-height:1.15;color:#ff2e93;white-space:nowrap}
.legal{font-family:Mono;font-weight:500;letter-spacing:.06em;text-transform:uppercase;font-size:20px;line-height:1.3;opacity:.72;white-space:nowrap}
.guide{position:absolute;border:2px dashed #2bd9ff;left:${SUR.gauche}px;top:${SUR.haut}px;width:${SUR.droite - SUR.gauche}px;height:${SUR.bas - SUR.haut}px}
`;
const fleche = `<svg width="46" height="22" viewBox="0 0 46 22" fill="none" stroke="#ff2e93" stroke-width="4" stroke-linecap="square"><path d="M2 11h40M32 2l10 9-10 9"/></svg>`;
/** L'en-tête de la série : le repère du produit à gauche, « 2/5 → » à droite (pas de flèche sur la dernière). */
const tete = (n) => `<div class="tete"><p class="label t">${T.repere}</p><p class="label pas t">${n}/5${n < 5 ? fleche : ""}</p></div>`;
const img = (src, x, y, w, extra = "") => `<img src="${src}" style="left:${x}px;top:${y}px;width:${w}px;${extra}">`;
const voile = (bg) => `<div class="voile" style="background:${bg}"></div>`;
const N = "5 5 5";   // le noir du cadre
/** Le noir qui descend du haut, sous le bloc de texte : plein jusqu'à `a`, transparent à partir de `b`. */
const haut = (a, b) => voile(`linear-gradient(180deg,rgb(${N}) ${a}px,rgb(${N}/0) ${b}px)`);

/** Les cinq images : `fond` = les images et leurs voiles (sous le grain), `textes` = ce qui se lit (au-dessus). */
const IMAGES = {
  // 1. L'accroche : le titre en énorme dans le noir du haut, le bouffon et le pot entiers dessous.
  1: async () => ({
    fond: img(await photo("hero-dark-mobile", 1080), 0, 262, 1080) + haut(262, 540),
    textes: `<div class="bloc" style="top:290px"><h1 class="affiche t" style="font-size:220px">${T.cru[0]}<br><span class="rose">${T.cru[1]}</span></h1></div>`,
  }),
  // 2. Les doses : les trois doses, puis le gros plan de l'étiquette (« Bêta-alanine 3,2 g », « Caféine 520 mg »).
  2: async () => ({
    fond: img(await pot(86), 0, 150, 1080) + haut(640, 700),
    textes: `<div class="bloc doses" style="top:294px">${T.doses.map(([q, nom]) => `<p class="affiche rose t" style="font-size:94px">${q}</p><p class="affiche t" style="font-size:94px">${nom}</p>`).join("")}</div>
<div class="bloc" style="top:578px"><p class="pill t" style="font-size:28px">${T.parDose}</p></div>`,
  }),
  // 3. Le complexe Focus : la liste, puis le tableau du dos du pot (la ligne « Complexe Focus 3 000 mg »).
  3: async () => ({
    fond: img(await pot(400), 0, 40, 1080) + haut(850, 930),
    textes: `<div class="bloc" style="top:292px"><h1 class="affiche t" style="font-size:112px">${T.complexe}</h1></div>
<div class="bloc" style="top:404px"><p class="pill t" style="font-size:28px">${T.complexeDose}</p></div>
<div class="bloc" style="top:488px"><ul class="liste">${focus.map(([nom, q]) => `<li><span class="nom t">${nom}</span><span class="q t">${q}</span></li>`).join("")}</ul></div>`,
  }),
  // 4. Le tirage : les textes du hero « tirage », puis le masque, les clés à l'étiquette rose et le pot.
  4: async () => ({
    fond: img(await photo("hero-tirage-mobile", 1080), 0, 300, 1080) + haut(300, 560),
    textes: `<div class="bloc" style="top:296px"><p class="pill t" style="font-size:28px">${T.tirage}</p></div>
<div class="bloc" style="top:372px"><h1 class="affiche t" style="font-size:132px">${T.salle[0]}<br><span class="rose">${T.salle[1]}</span></h1></div>
<div class="bloc" style="top:624px"><p class="body t" style="font-size:34px">${T.participation}</p></div>
<div class="bloc" style="top:680px"><p class="label t" style="opacity:.8">${T.reglement}</p></div>`,
  }),
  // 5. La sortie : le pot entier de face (image 192, recadrée autour du pot), la date dessus, le reste dessous.
  5: async () => ({
    fond: img(await pot(192, { left: 216, top: 448, width: 648, height: 1017 }), 322, 520, 436, "mix-blend-mode:lighten"),
    textes: `<div class="bloc" style="top:290px"><h1 class="affiche t" style="font-size:140px">${T.sortie[0]}<br><span class="rose">${T.sortie[1]}</span></h1></div>
<div class="bloc" style="top:1200px"><h2 class="affiche rose t" style="font-size:96px">${T.site}</h2></div>
<div class="bloc" style="top:1322px"><p class="pill t" style="font-size:28px">${T.gout}</p></div>
<div class="bloc" style="top:1398px"><p class="label t">${T.pot}</p></div>
<div class="bloc" style="top:1466px"><p class="legal t">${T.legal}</p></div>`,
  }),
};

// ---------------------------------------------------------------- le rendu
const only = process.argv.slice(2);
const ids = Object.keys(IMAGES).filter((id) => !only.length || only.includes(id));
const browser = await chromium.launch({ channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
let fautes = 0;
try {
  for (const id of ids) {
    const { fond, textes } = await IMAGES[id]();
    const html = resolve(TMP, `carrousel-${id}.html`);
    // Une page chargée depuis un fichier : une page vide n'a pas le droit de lire les images et les polices du disque.
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${fond}<div class="vignette"></div><div class="grain"></div>${tete(Number(id))}${textes}${process.env.GUIDES ? `<div class="guide"></div>` : ""}</div>`);
    const p = await ctx.newPage();
    await p.goto(fileUrl(html), { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    // Le contrôle : chaque texte (classe « t ») dans la zone sûre, aucun corps sous 28 px sauf la ligne légale, et
    // les polices utilisées bien chargées (sinon Chrome compose en police de secours sans rien dire).
    const mesures = await p.evaluate(() => ({
      polices: [...new Set([...document.querySelectorAll(".t")].map((el) => getComputedStyle(el).fontFamily))].filter((f) => ![...document.fonts].some((x) => x.family === f && x.status === "loaded")),
      textes: [...document.querySelectorAll(".t")].map((el) => {
        const r = document.createRange(); r.selectNodeContents(el);
        const b = el.classList.contains("pill") ? el.getBoundingClientRect() : r.getBoundingClientRect();
        return { texte: el.textContent.trim(), corps: parseFloat(getComputedStyle(el).fontSize), legal: el.classList.contains("legal"), x0: Math.round(b.left), x1: Math.round(b.right), y0: Math.round(b.top), y1: Math.round(b.bottom) };
      }),
    }));
    if (mesures.polices.length) { fautes++; console.error(`  ✗ ${id} : police non chargée — ${mesures.polices.join(", ")}`); }
    for (const m of mesures.textes) {
      const hors = m.x0 < SUR.gauche || m.x1 > SUR.droite || m.y0 < SUR.haut || m.y1 > SUR.bas;
      const petit = !m.legal && m.corps < CORPS_MIN;
      if (hors || petit) { fautes++; console.error(`  ✗ ${id} : « ${m.texte} » ${hors ? `hors de la zone sûre (x ${m.x0}–${m.x1}, y ${m.y0}–${m.y1})` : ""}${petit ? ` corps ${m.corps} px` : ""}`); }
      else if (process.env.GUIDES) console.log(`    ${id} · ${m.corps} px · x ${m.x0}–${m.x1} · y ${m.y0}–${m.y1} · ${m.texte}`);
    }
    const png = await p.screenshot({ type: "png" });
    await p.close();
    const out = resolve(OUT, `fools-carrousel-${id}.jpg`);
    await sharp(png).jpeg({ quality: 93, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(out);
    console.log(`  fools-carrousel-${id}.jpg  ${W} × ${H}`);
  }
} finally {
  await browser.close();
  rmSync(TMP, { recursive: true, force: true });
}
if (fautes) { console.error(`${fautes} défaut(s) : textes à replacer.`); process.exit(1); }
