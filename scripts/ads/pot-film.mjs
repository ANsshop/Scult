// La vidéo longue du pre-workout (TikTok, Reels, Stories) — 2026-12-07 : « la vidéo est trop courte, j'aimerais qu'on
// intègre plus d'éléments et qu'elle soit deux à trois fois plus longue ». 20 secondes au lieu de 8, six plans :
//   1. gros plan sur « FOOLS »                         (pot 3D, fond noir — plan de la première vidéo)
//   2. gros plan sur « Caféine 520 mg »                (idem)
//   3. « Citrulline 8 g » puis « Bêta-alanine 3,2 g »  (nouveau : le pot pivote entre les deux)
//   3 bis. le dos du pot, sur le tableau de composition : le DMAE, puis tout le complexe Focus, ingrédient par
//      ingrédient avec sa dose (« dans la vidéo, parle de la DMAE et des autres produits du stack focus »)
//   4. le couvercle au sourire rose, vu de haut, puis le nom                    (nouveau)
//   5. le tirage : la clé tourne, le casier 001 s'entrouvre (scène 3D, scripts/3d/casier_scene.py), puis le bouffon
//      qui tend le pot et les clés dans la pièce blanche (la photo de la deuxième affiche du hero)
//   6. le pot entier se retourne et s'arrête            (plan de la première vidéo)
// Le pot est partout le modèle 3D, sauf sur la photo du bouffon (image validée du site). Les titres sont ceux du site (lib/content/site.ts,
// cri-formule.json), dans ses polices, entre 12 % et 80 % de la hauteur (hors de l'interface de TikTok et d'Instagram).
// Sans son : on le choisit dans l'appli.
//
//   1. Blender … docs/3d/bouffon/pot-scult.blend --python scripts/3d/pot_video.py -- <pot> (images 1 à 324 : SUITE=1)
//   2. FORMAT=portrait Blender … --python scripts/3d/casier_scene.py -- <salle>
//      APERCU=1 node scripts/3d/casier-rendu.mjs <salle> portrait          (la finition, dans <salle>/reprise)
//   3. node scripts/ads/pot-film.mjs <pot> <salle>/reprise   → public/ads/fools-preworkout-film.mp4 (+ l'image fixe)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../..");
const POT = resolve(process.argv[2]), SALLE = resolve(process.argv[3]);
const OUT = resolve(ROOT, "public/ads");
const NAME = "fools-preworkout-film";
const BLENDER = process.env.BLENDER || "/Applications/Blender.app/Contents/MacOS/Blender";
const W = 1080, H = 1920, FPS = 24;
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;
const FORMULE = JSON.parse(readFileSync(resolve(ROOT, "src/lib/content/cri-formule.json"), "utf8"));

// Le montage : chaque plan prend ses images (`frames`) dans un des deux dossiers. `flash` : fondu par le blanc-rose
// vers le plan suivant. La séquence de la salle saute une image sur deux pendant que la porte s'ouvre (elle va deux
// fois plus vite : le montage est plus nerveux, et c'est autant d'images en moins à calculer).
// Le tirage : les casiers (la clé tourne, la porte 001 s'entrouvre — 44 images de la scène 3D), puis la photo du
// bouffon aux clés dans la pièce blanche (la deuxième affiche du hero, validée), sur laquelle on avance lentement.
// La salle en 3D avec le bouffon animé, essayée d'abord ici, a été refusée (2026-12-07 : « l'avant-dernière scène
// avec le fou est cata, j'aime pas du tout »).
const range = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
const PHOTO = resolve(ROOT, "docs/refonte-bouffon/sources/hero-tirage-blanc-mobile.jpg");
const PLANS = [
  { id: "nom", src: "pot", frames: range(1, 60) },
  { id: "cafeine", src: "pot", frames: range(61, 110) },
  { id: "actifs", src: "pot", frames: range(193, 264) },
  { id: "focus", src: "pot", frames: range(325, 420) },
  { id: "couvercle", src: "pot", frames: range(265, 324) },
  { id: "casiers", src: "salle", frames: range(1, 38), flash: 6 },   // pas au-delà : à partir de la 40e, la porte laisse voir la salle 3D refusée
  { id: "tirage", src: "photo", frames: range(1, 66), flash: 6 },
  { id: "fin", src: "pot", frames: range(111, 192) },
];
// `SANS=couvercle` : un montage sans un plan qui n'est pas encore rendu.
for (const id of (process.env.SANS || "").split(",").filter(Boolean)) PLANS.splice(PLANS.findIndex((p) => p.id === id), 1);
let cursor = 0;
for (const p of PLANS) { p.start = cursor + 1; p.count = p.frames.length; cursor += p.count; }
const TOTAL = cursor;
const at = (id) => PLANS.find((p) => p.id === id)?.start ?? NaN;   // (un plan retiré : ses titres ne s'affichent jamais)   // la première image d'un plan, dans le film

const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:transparent;overflow:hidden}
.cadre{position:relative;width:${W}px;height:${H}px;color:#f2f0ea;text-align:center}
.bloc{position:absolute;left:0;right:0}
.voile{position:absolute;inset:0 0 auto 0;height:640px;background:linear-gradient(180deg,rgb(0 0 0/.9) 0%,rgb(0 0 0/.78) 58%,transparent 100%)}
.voile.fort{height:700px;background:linear-gradient(180deg,rgb(0 0 0/.97) 0%,rgb(0 0 0/.94) 62%,transparent 100%)}
.voile.haut{height:1010px;background:linear-gradient(180deg,rgb(0 0 0/.97) 0%,rgb(0 0 0/.95) 84%,transparent 100%)}
.ligne{position:absolute;left:104px;right:104px;display:flex;justify-content:space-between;align-items:baseline;font-size:74px;border-bottom:2px solid rgb(255 255 255/.16);padding-bottom:10px}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.9}
.ombre{text-shadow:0 4px 26px rgb(0 0 0/.75),0 2px 4px rgb(0 0 0/.6)}
.rose{color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
.noir{background:#070707;color:#f2f0ea}
.label{font-family:Mono;font-weight:500;letter-spacing:.14em;text-transform:uppercase}
`;
// La quantité d'un actif telle que l'étiquette l'écrit : « 8 000 mg » → « 8 g », « 3 200 mg » → « 3,2 g ».
const grammes = (nom) => `${String(parseInt(FORMULE.actifs.find((a) => a.nom === nom).quantite.replace(/\D/g, ""), 10) / 1000).replace(".", ",")} g`;
// Le complexe Focus : le nom court de chaque ingrédient, et le début de son nom sur l'étiquette (pour lire sa dose).
const FOCUS = [["DMAE bitartrate", "DMAE"], ["Lion's mane", "Hericium"], ["Extrait de genévrier", "Extrait de genévrier"], ["Mucuna pruriens", "Mucuna"], ["Huperzia serrata", "Huperzia"]];
const dose = (cle) => FORMULE.complexe.ingredients.find((a) => a.nom.startsWith(cle)).quantite;
if (FOCUS.length !== FORMULE.complexe.ingredients.length) throw new Error("le complexe Focus a changé : revoir la liste du film");
// Les titres. `from`/`to` : les images du film où il est à l'écran ; `fade` : la durée de son apparition, `out` : celle
// de sa sortie (en images).
const TITRES = [
  // HERO.eyebrow
  { from: at("nom"), to: at("cafeine") - 1, fade: 8, html: `<div class="bloc" style="top:262px"><p class="label" style="font-size:30px">N°001 — Pre-Workout</p></div>` },
  // HERO.badge
  { from: at("cafeine"), to: at("actifs") - 1, fade: 6, html: `<div class="voile"></div><div class="bloc" style="top:236px"><h1 class="affiche" style="font-size:118px">${FORMULE.cafeineTotale} de caféine<br><span class="rose">par dose.</span></h1></div>` },
  // La formule (cri-formule.json), comme l'étiquette l'écrit
  { from: at("actifs"), to: at("actifs") + 27, fade: 6, out: 5, html: `<div class="voile fort"></div><div class="bloc" style="top:236px"><h1 class="affiche" style="font-size:112px">${grammes("L-citrulline")} de citrulline<br><span class="rose">par dose.</span></h1></div>` },
  { from: at("actifs") + 40, to: at("actifs") + 71, fade: 6, html: `<div class="voile fort"></div><div class="bloc" style="top:236px"><h1 class="affiche" style="font-size:104px">${grammes("Bêta-alanine")} de bêta-alanine<br><span class="rose">par dose.</span></h1></div>` },
  // Le complexe Focus (cri-formule.json : `complexe`) : le DMAE d'abord, puis la liste, une ligne après l'autre.
  // Des noms et des doses, ceux de l'étiquette — jamais un effet.
  { from: at("focus"), to: at("focus") + 30, fade: 6, out: 5, html: `<div class="voile fort"></div><div class="bloc" style="top:236px"><h1 class="affiche" style="font-size:86px">${dose("DMAE")} de DMAE bitartrate<br><span class="rose">par dose.</span></h1></div>` },
  { from: at("focus") + 33, to: at("focus") + 95, fade: 6, html: `<div class="voile haut"></div><div class="bloc" style="top:236px"><p class="pill" style="font-size:32px">${FORMULE.complexe.nom} · ${FORMULE.complexe.quantite} par dose</p></div>` },
  ...FOCUS.map(([nom, cle], i) => ({ from: at("focus") + 38 + i * 6, to: at("focus") + 95, fade: 5, html: `<div class="ligne affiche" style="top:${350 + i * 118}px"><span>${nom}</span><span class="rose">${dose(cle)}</span></div>` })),
  // Les étiquettes de la fiche (HOME pitch.tags) : le goût (flavours.ts : fraise piquante), le poids, les doses
  { from: at("couvercle") + 4, to: at("couvercle") + 59, fade: 8, html: `<div class="bloc" style="top:240px"><p class="pill" style="font-size:34px">Goût fraise piquante</p></div>
    <div class="bloc" style="top:336px"><p class="label" style="font-size:24px">Pot de ${FORMULE.poids} · ${FORMULE.doses} doses</p></div>` },
  // HERO_TIRAGE : badge, titre, texte — sur les casiers, puis dans la salle
  { from: at("casiers"), to: at("casiers") + 37, fade: 8, out: 6, html: `<div class="bloc" style="top:560px"><p class="pill" style="font-size:30px">Tirage au sort</p></div>
    <div class="bloc ombre" style="top:650px"><h1 class="affiche" style="font-size:132px">1 an de salle<br><span class="rose">offert.</span></h1></div>
    <div class="bloc ombre" style="top:920px"><p class="label" style="font-size:21px">Règlement sur foolslabs.com</p></div>` },
  { from: at("tirage") + 8, to: at("tirage") + 60, fade: 10, out: 5, html: `<div class="bloc" style="top:238px"><p class="pill noir" style="font-size:25px">Chaque pot acheté = 1 participation</p></div>` },
  // HERO.title, l'adresse, la bande d'annonce, HERO.legal
  { from: at("fin") + 38, to: TOTAL, fade: 14, html: `<div class="bloc" style="top:226px"><h1 class="affiche" style="font-size:136px">T'as cru<br><span class="rose">quoi ?</span></h1></div>
    <div class="bloc" style="top:1414px"><p class="pill" style="font-size:32px">Sortie en janvier 2027</p></div>
    <div class="bloc" style="top:1492px"><p class="label" style="font-size:24px">foolslabs.com</p></div>
    <div class="bloc" style="top:1534px"><p class="label" style="font-size:15px;opacity:.6">Complément alimentaire · Réservé aux adultes · Contient de la caféine</p></div>` },
];

// Un plan retiré (`SANS=`) : ses titres partent avec lui. (Sans ce tri, un titre aux bornes indéfinies restait à
// l'écran pendant tout le film.)
for (let i = TITRES.length - 1; i >= 0; i--) if (!Number.isFinite(TITRES[i].from) || !Number.isFinite(TITRES[i].to)) TITRES.splice(i, 1);

// 1. Les titres, en images sans fond.
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
for (const [i, t] of TITRES.entries()) {
  const html = resolve(tmpdir(), `fools-film-titre-${i}.html`);
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="cadre">${t.html}</div>`);
  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  t.png = await sharp(await page.screenshot({ type: "png", omitBackground: true })).ensureAlpha().raw().toBuffer();
  rmSync(html);
}
await browser.close();

// 2. Chaque image. Les plans du pot : le noir redescendu, comme dans la première vidéo (« le pot est trop clair » :
// `NOIR` retire le voile, `GAMMA` creuse les ombres, sur la luminosité seule — le rose garde sa teinte). Les images de
// la salle arrivent déjà finies (casier-rendu.mjs), en 900 × 1600 : on les met à la taille.
const NOIR = Number(process.env.NOIR ?? 0.1), GAMMA = Number(process.env.GAMMA ?? 1.35);
const GAIN = Float64Array.from({ length: 256 }, (_, i) => (i ? (255 * Math.pow(Math.max(0, (i / 255 - NOIR) / (1 - NOIR)), GAMMA)) / i : 0));
const photo = await sharp(PHOTO).toBuffer(), photoMeta = await sharp(PHOTO).metadata();
async function source(plan, n) {
  const name = `f${String(n).padStart(4, "0")}`;
  if (plan.src === "photo") {
    // La photo : on la cadre en 9:16, puis on avance de 8 % vers le pot et les clés (on rogne, on remet à la taille).
    const z = 1 + 0.08 * ((n - 1) / (plan.count - 1));
    const bw = photoMeta.width, bh = Math.round((bw * H) / W), by = Math.round((photoMeta.height - bh) * 0.35);
    const cw = Math.round(bw / z), ch = Math.round(bh / z);
    const left = Math.round((bw - cw) * 0.58), top = by + Math.round((bh - ch) * 0.42);
    return sharp(await sharp(photo).extract({ left, top, width: cw, height: ch }).resize(W, H, { fit: "fill", kernel: "lanczos3" }).png().toBuffer());
  }
  if (plan.src === "salle") {
    const file = resolve(SALLE, `${name}.jpg`);
    if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
    return sharp(await sharp(file).resize(W, H, { fit: "cover", kernel: "lanczos3" }).sharpen({ sigma: 0.6 }).png().toBuffer());
  }
  const file = resolve(POT, `${name}.png`);
  if (!existsSync(file)) throw new Error(`image manquante : ${file}`);
  const { data, info } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const k = GAIN[Math.max(data[i], data[i + 1], data[i + 2])];
    data[i] = data[i] * k; data[i + 1] = data[i + 1] * k; data[i + 2] = data[i + 2] * k;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
}
const ROSE = { r: 255, g: 214, b: 234 };
const veil = (a) => ({ input: { create: { width: W, height: H, channels: 4, background: { ...ROSE, alpha: a } } } });
const ease = (t) => t * t * (3 - 2 * t);
const ONLY = process.env.IMAGES ? new Set(process.env.IMAGES.split(",").map(Number)) : null;   // quelques images, pour juger
const work = ONLY ? resolve(process.env.SORTIE || tmpdir(), "fools-film-apercu") : resolve(tmpdir(), "fools-preworkout-film");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
for (const [pi, plan] of PLANS.entries()) {
  for (let k = 0; k < plan.count; k++) {
    const f = plan.start + k;
    if (ONLY && !ONLY.has(f)) continue;
    const layers = [];
    // Le fondu par le blanc-rose : il monte à la fin du plan, il redescend au début du suivant.
    const before = PLANS[pi - 1]?.flash;
    if (plan.flash && k >= plan.count - plan.flash) layers.push(veil(ease((k - (plan.count - plan.flash) + 1) / plan.flash)));
    if (before && k < before) layers.push(veil(ease(1 - (k + 1) / (before + 1))));
    for (const t of TITRES) {
      if (f < t.from || f > t.to) continue;
      const a = Math.min(1, (f - t.from + 1) / t.fade, t.out ? (t.to - f + 1) / t.out : 1);
      const buf = Buffer.from(t.png);
      if (a < 1) for (let i = 3; i < buf.length; i += 4) buf[i] = Math.round(buf[i] * a);
      layers.push({ input: buf, raw: { width: W, height: H, channels: 4 } });
    }
    const img = (await source(plan, plan.frames[k])).composite(layers);
    if (ONLY) await img.jpeg({ quality: 88 }).toFile(resolve(work, `f${String(f).padStart(4, "0")}.jpg`));
    else await img.png({ compressionLevel: 3 }).toFile(resolve(work, `f${String(f).padStart(4, "0")}.png`));
  }
}
console.log(`  ${ONLY ? ONLY.size : TOTAL} images (${(TOTAL / FPS).toFixed(1)} s) — plans : ${PLANS.map((p) => `${p.id} ${p.start}`).join(", ")}`);
if (ONLY) { console.log(work); process.exit(0); }

// 3. Le film, par Blender (son encodeur vidéo est intégré : pas besoin d'autre outil sur la machine).
mkdirSync(OUT, { recursive: true });
const mp4 = resolve(OUT, `${NAME}.mp4`);
const script = resolve(tmpdir(), "fools-preworkout-film-montage.py");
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
ff.constant_rate_factor, ff.ffmpeg_preset, ff.gopsize = "HIGH", "GOOD", ${FPS}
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
// L'image fixe : la dernière, titre compris.
await sharp(resolve(work, `f${String(TOTAL).padStart(4, "0")}.png`)).jpeg({ quality: 90, mozjpeg: true }).toFile(resolve(OUT, `${NAME}.jpg`));
rmSync(work, { recursive: true, force: true });
console.log(`✓ ${mp4}`);
