/**
 * Visuels de la DA « bouffon » : télécharge les sources (curl), les convertit
 * en AVIF + WebP à plusieurs largeurs dans public/bouffon/, pose les vues
 * détourées du pot sur fond blanc, et écrit le manifeste lu par le site
 * (src/lib/content/bouffon-images.json : dimensions et largeurs disponibles).
 *
 *   npm run images:bouffon
 *
 * Les sources (PNG de 4 à 7 Mo) ne sont pas versionnées : elles sont gardées
 * dans .bouffon-src/ et re-téléchargées si elles manquent. Un lien qui ne
 * répond plus arrête le script : on ne remplace jamais un visuel par autre chose.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const CDN = "https://d8j0ntlcm91z4.cloudfront.net/user_3J6E8FvQ7RszPSiv0lUIbeL10Jq";
const SRC = ".bouffon-src";
const OUT = "public/bouffon";
const MANIFEST = "src/lib/content/bouffon-images.json";

/** nom → fichier source et largeurs produites (jamais plus large que la source). */
// Le 2026-12-04, la marque est devenue FOOLS : les quatre affiches et le visuel du slider ont été retouchés sur
// Higgsfield (GPT Image, l'image d'origine en référence) pour que le pot porte le nouveau nom et les dosages de la
// recette — rien d'autre n'y a changé. Les fichiers d'avant (étiquette « SCULT ») sont nommés dans l'historique git.
const IMAGES = {
  "hero-rose-desktop": { file: "hf_20261204_013220_708cc268-1fde-4ec6-8765-938180dcdc75.png", widths: [960, 1440, 1920, 2688] },
  "hero-rose-mobile": { file: "hf_20261204_013221_d4f8feb9-4565-4e76-b55c-7533049d7347.png", widths: [480, 780, 1170] },
  // La première affiche (« T'as cru quoi ? »), refaite le 2026-12-04 (« fais pareil pour la première image de la
  // bannière ») avec la méthode du pot en avant : le vrai pot 3D poussé vers l'objectif à deux mains, à la même
  // place que dans l'affiche d'avant — le bouffon à droite et la gauche dans le noir sur ordinateur ; du noir en
  // haut pour l'en-tête et en bas pour le titre sur téléphone. Assemblages versionnés (scripts/3d/bouffon_pot_avant.py
  // puis bouffon-pot-pose.mjs, sources dans docs/3d/mascotte/pot-avant/). Les affiches d'avant, au pot redessiné
  // (hf_20261204_013221_44ac37e0-… et hf_20261204_013220_a61fa35a-…), sont dans l'historique.
  // Téléphone, refait le 2026-12-05 (« sur mobile la première image du hero n'est pas une scène 3D ») : même effet
  // que la slide du tirage — contre-plongée au grand-angle, le pot gros au premier plan, le bouffon net derrière.
  // La tête du bouffon refaite le 2026-12-08 (« il faut qu'on revoie la tête du fou », d'après son image de référence :
  // le visage craquelé à la fissure de liquide rose) dans toutes les photos ci-dessous où il apparaît. Seule la tête a
  // changé, par édition masquée : méthode, zones et sources dans docs/3d/mascotte/tete/. Les images d'avant sont dans
  // l'historique git (et sur la page de travail /apercu/fou).
  "hero-dark-desktop": { local: "docs/refonte-bouffon/sources/hero-dark-desktop.jpg", widths: [960, 1440, 1920, 2688] },
  "hero-dark-mobile": { local: "docs/refonte-bouffon/sources/hero-dark-mobile.jpg", widths: [480, 780, 1170] },
  // Le tirage au sort « 1 an de salle ». Bannière du hero refaite le 2026-12-04 (« il faut faire pareil pour la
  // bannière du tirage ») avec la méthode du pot en avant : le vrai pot 3D au premier plan dans la main droite, les
  // clés de la salle dans la gauche. Ce sont des assemblages (scripts/3d/bouffon_pot_avant.py puis
  // bouffon-pot-pose.mjs, sources dans docs/3d/mascotte/pot-avant/) : les fichiers sont versionnés. Le format
  // téléphone est rogné de 120 px à gauche pour que les clés restent dans l'écran. Les premières bannières (les
  // clés seules, hf_20261204_101402_479d9b2a-… et hf_20261204_101403_58a5c81a-…) sont dans l'historique.
  // La section de l'accueil garde le bouffon sur son banc, les clés à la main (GPT Image, d'après le hero).
  // Les deux premières affiches du hero depuis le 2026-12-20 (« rendre le site plus dynamique » ; il a retenu les
  // propositions 2 et 3 de /apercu/hero) : « La déchirure » et « La lévitation ». Décor GPT Image 2.6 (le bouffon
  // d'après sa fiche de tête et son hero, le pot d'après ses vues), où l'IA dessine un pot provisoire ; le vrai pot 3D
  // est rendu par-dessus (scripts/3d/pot_incruste.py, mode hauteur, ×1,07 pour couvrir le faux), posé par
  // scripts/ads/pot-incruste.mjs --gamma 1.7, ce qui passait devant remis devant, puis scripts/ads/noir-rose.mjs.
  // Téléphone : affiche déjà au format de l'écran (scripts/ads/affiche-telephone.mjs, 1440 × 3117).
  "hero-dechirure-desktop": { local: "docs/refonte-bouffon/sources/hero-dechirure-desktop.jpg", widths: [960, 1440, 1920, 2688] },
  "hero-dechirure-mobile": { local: "docs/refonte-bouffon/sources/hero-dechirure-mobile.jpg", widths: [480, 780, 1170] },
  "hero-levitation-desktop": { local: "docs/refonte-bouffon/sources/hero-levitation-desktop.jpg", widths: [960, 1440, 1920, 2688] },
  "hero-levitation-mobile": { local: "docs/refonte-bouffon/sources/hero-levitation-mobile.jpg", widths: [480, 780, 1170] },
  "hero-tirage-desktop": { local: "docs/refonte-bouffon/sources/hero-tirage-desktop.jpg", widths: [960, 1440, 1920, 2688] },
  "hero-tirage-mobile": { local: "docs/refonte-bouffon/sources/hero-tirage-mobile.jpg", widths: [480, 780, 1170] },
  // La même bannière dans la pièce blanche de la section du tirage (2026-12-05, « même pour la deuxième image du
  // slider, on peut essayer une salle blanche ») : c'est elle qui est dans le slider, la slide passe en clair
  // (Hero.tsx, `clair`). La finition part de la bannière sombre (seul le lieu change), puis le vrai pot est reposé :
  //   node scripts/3d/bouffon-pot-pose.mjs docs/3d/mascotte/pot-avant/tirage-<format>-blanc-photo.jpg \
  //     docs/3d/mascotte/pot-avant/tirage-<format>-pot.png <sortie>     (téléphone : rogné de 120 px à gauche, comme la sombre)
  // Le bouffon y est net de la tête aux bras (« la tête du fou est floue, règle ça ») : pas de flou d'arrière-plan sur lui.
  // La version sombre ci-dessus reste générée : pour y revenir, remettre ses deux noms dans Hero.tsx et retirer `clair`.
  "hero-tirage-blanc-desktop": { local: "docs/refonte-bouffon/sources/hero-tirage-blanc-desktop.jpg", widths: [960, 1440, 1920, 2688] },
  "hero-tirage-blanc-mobile": { local: "docs/refonte-bouffon/sources/hero-tirage-blanc-mobile.jpg", widths: [480, 780, 1170] },
  // L'image de la section du tirage, sur l'accueil (2026-12-04, « j'attends la scène 3D image de la section du tirage
  // au sort », puis « j'aimerais qu'il soit assis sur le banc ») : la scène 3D du tirage (scripts/3d/scene_tirage.py)
  // photographiée de près sans la statue (SANS_BOUFFON=1, scripts/3d/tirage_image.py) ; la finition photo assoit le
  // bouffon sur le banc ; le vrai pot est reposé dessus. Sources : docs/3d/mascotte/pot-avant/tirage-scene-*.
  // Pour refaire :  CALAGE=boite CONTRASTE=1.3 NOIRS=0.05 node scripts/3d/bouffon-pot-pose.mjs <photo> <pot> <sortie>
  // (la finition a remonté le pot : on le recale sur les bords de son rose).
  "tirage-scene": { local: "docs/refonte-bouffon/sources/tirage-scene.jpg", widths: [480, 800, 1200, 1792] },
  // La même scène dans une pièce blanche (2026-12-04, « dans une pièce blanche, qu'est-ce que tu en penses, pour
  // contraster un peu ») : c'est elle qui est dans la section ; la version sombre reste sur /apercu/bouffon-3d.
  // Même commande de reprise, avec docs/3d/mascotte/pot-avant/tirage-scene-blanc-photo.jpg.
  "tirage-scene-blanc": { local: "docs/refonte-bouffon/sources/tirage-scene-blanc.jpg", widths: [480, 800, 1200, 1792] },
  // Le bouffon qui tend le pot sous la lampe (la source des créas « dose » et de l'e-mail « C'est parti. ») : dans la
  // mosaïque de la fiche produit depuis le 2026-12-17 (components/site/ProductMosaic.tsx).
  "pot-avant-serre-net": { local: "docs/refonte-bouffon/sources/pot-avant-serre-net.jpg", widths: [480, 800, 1200] },
  // La photo d'avant de cette section (le bouffon sur son banc, les clés à la main) : plus affichée, gardée.
  "bouffon-cles": { file: "hf_20261204_101403_9bb7c593-e5f7-40f4-9d15-063cf1258228.png", widths: [480, 800, 1200, 1792] },
  "bouffon-face": { file: "hf_20261124_211831_7a9d9a94-9fbc-4c83-877d-2edd84efc413.png", widths: [480, 800, 1200, 1792] },
  "bouffon-applaudit": { file: "hf_20261124_211828_c2cae7e6-464b-4dbd-ad49-57ebb026a115.png", widths: [480, 800, 1200, 1792] },
  // Le bouffon qui tend la main vers le pot, détouré (2026-12-22, section du pot qui montre la dose : « notre mascotte
  // sans fond, qui sort à moitié de l'écran, avec une main pour prendre le pot », « un peu manga, style dessin animé
  // mais réaliste quand même », « utilise Muse »). Dessin Muse Image 2.0 sur fond vert, la photo du hero en référence
  // du personnage : il a choisi la version au liseré rose (hf_20261222_165343_e3e280ae-…), reprise une fois pour que
  // le bonnet soit entier (hf_20261222_165946_519f0967-…), puis détourée par nos soins — la source versionnée est le
  // PNG sans fond. Une version noir et blanc existe (hf_20261222_165342_fd7b3b8e-…), non retenue.
  "bouffon-main": { local: "docs/refonte-bouffon/sources/bouffon-main.png", widths: [480, 800, 1200, 1792] },
  // Fournie en fichier le 2026-11-25 (pas de lien) : la source est versionnée.
  "slide-pots": { local: "docs/refonte-bouffon/sources/slide-pots.jpg", widths: [960, 1440, 1920] },
};

/**
 * Les images du pot sur fond blanc (galerie de la fiche produit, panier, catalogue).
 * Depuis le 2026-12-04 ce sont des rendus du pot 3D (scripts/3d/render_galerie_bouffon.py → docs/3d/bouffon/galerie/,
 * PNG sans fond) : le même pot que la visionneuse, avec le nom FOOLS, les bons dosages et un dos qui porte la
 * composition. Les anciennes photos générées (nom « SCULT », dos vide, proportions flottantes) ne servent plus.
 * Ici on pose chaque pot sur un blanc 4:5, sans jamais le déformer : il est réduit d'un bloc, toujours à la même
 * échelle (`height` : sa hauteur dans le cadre), avec une ombre de contact. Chaque fichier porte le nom de ce
 * qu'il montre (« pre-workout-fools-face ») : c'est ce que lisent les moteurs de recherche d'images.
 */
const GRAND = [1600, 2000];
const POT = (vue) => `docs/3d/bouffon/galerie/pot-fools-${vue}.png`;
const BLANC = {
  "pre-workout-fools-face": { local: POT("face"), canvas: GRAND, height: 0.74, widths: [400, 800, 1200, 1600] },
  "pre-workout-fools-trois-quarts": { local: POT("trois-quarts"), canvas: GRAND, height: 0.74, widths: [400, 800, 1200, 1600] },
  "pre-workout-fools-trois-quarts-droit": { local: POT("trois-quarts-droit"), canvas: GRAND, height: 0.74, widths: [400, 800, 1200, 1600] },
  "pre-workout-fools-dos": { local: POT("dos"), canvas: GRAND, height: 0.74, widths: [400, 800, 1200, 1600] },
  // Le couvercle vu de dessus : au milieu du cadre, à la largeur du pot debout.
  "pre-workout-fools-couvercle": { local: POT("couvercle"), canvas: GRAND, height: 0.46, centre: true, widths: [400, 800, 1200, 1600] },
};
/** Les gros plans, plein cadre : le nom sur la face. */
const GROS_PLANS = {
  "pre-workout-fools-detail-nom": POT("detail-nom"),
};
/**
 * Le texte du dos, À PLAT (2026-12-17 : « comme le pot est incurvé on ne voit pas tout ce qu'il y a marqué, les
 * premiers mots sont incurvés et difficiles à lire »). Ce n'est plus un gros plan du pot 3D (docs/3d/bouffon/galerie/
 * pot-fools-detail-dos.png, gardé) mais le panneau du dos lui-même, tel qu'il est posé sur l'étiquette
 * (docs/3d/bouffon/textures/dos.jpg, écrit par scripts/3d/pot-bouffon-dos.mjs à partir de cri-formule.json).
 * Le panneau a deux colonnes ; en entier sur un téléphone, le texte tombait à 5 px. On sort donc chaque colonne
 * à part, pour qu'elle prenne toute la largeur de l'écran :
 *  - `pre-workout-fools-dos-composition` et `pre-workout-fools-dos-mentions` : la colonne seule, coupée sous son
 *    texte — la mosaïque de la fiche produit (côte à côte sur ordinateur, l'une sous l'autre sur téléphone) et la
 *    page La formule ;
 *  - `pre-workout-fools-dos-plat-composition` et `pre-workout-fools-dos-plat-mentions` : les mêmes, chacune dans un
 *    cadre 4:5 noir — deux vues de la galerie. Noms neufs, pour qu'aucun cache ne resserve le gros plan courbe ;
 *  - `pre-workout-fools-detail-dos` : l'ancien nom du gros plan, que le catalogue en base peut encore citer (plan du
 *    site, galerie de secours). Il montre désormais la colonne « composition » dans son cadre.
 */
const DOS_A_PLAT = "docs/3d/bouffon/textures/dos.jpg";
/** Les colonnes du panneau (scripts/3d/pot-bouffon-dos.mjs : marge de 56 px, colonnes de 812 px, 64 px entre elles). */
const DOS_MARGE = 56;
const DOS_COLONNES = { composition: { left: 0, alias: "pre-workout-fools-detail-dos" }, mentions: { left: 876 } };
const DOS_LARGEUR = 924;
/** Le pot détouré, sans fond : les vignettes du panier et l'animation d'ajout au panier. */
const DETOURE = { name: "pre-workout-fools-detoure", from: "pre-workout-fools-face", widths: [200, 400, 800] };
/**
 * Le rendu 3D sort le noir mat du pot en gris anthracite : posé sur un fond noir (la bande « Prends ta dose »), il
 * paraissait délavé. On resserre donc les tons de chaque rendu — noirs plus profonds, rose plus dense — avant de
 * le poser : le pot est noir, comme sur les affiches.
 */
const DENSE = (img) => img.linear(1.3, -34);

mkdirSync(SRC, { recursive: true });
mkdirSync(OUT, { recursive: true });

function fetchSource(name, file) {
  const path = join(SRC, `${name}.png`);
  if (existsSync(path) && statSync(path).size > 100_000) return path;
  console.log(`↓ ${name}`);
  try {
    execFileSync("curl", ["-fsSL", "--max-time", "120", "-o", path, `${CDN}/${file}`], { stdio: "inherit" });
  } catch {
    console.error(`✗ ${name} : le lien ne répond plus (${CDN}/${file}). Arrêt.`);
    process.exit(1);
  }
  return path;
}

const manifest = {};


/**
 * Tous ces visuels sont des images générées (Higgsfield). On l'inscrit dans chaque fichier, au format que les
 * moteurs lisent (IPTC « DigitalSourceType », en XMP) : Google Merchant Center l'exige pour les images de produit
 * générées par IA, et sharp retire sinon toutes les métadonnées.
 */
const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

async function emit(name, pipeline, widths, sourceWidth, sourceHeight) {
  const kept = widths.filter((w) => w <= sourceWidth);
  for (const w of kept) {
    const base = join(OUT, `${name}-${w}`);
    await pipeline().resize({ width: w }).withXmp(XMP).avif({ quality: 50, effort: 5 }).toFile(`${base}.avif`);
    await pipeline().resize({ width: w }).withXmp(XMP).webp({ quality: 78, effort: 5 }).toFile(`${base}.webp`);
    const ko = (f) => (statSync(f).size / 1024).toFixed(0);
    console.log(`  ${name}-${w}  avif ${ko(`${base}.avif`)} Ko · webp ${ko(`${base}.webp`)} Ko`);
  }
  manifest[name] = { width: sourceWidth, height: sourceHeight, widths: kept };
}

for (const [name, { file, local, widths, crop }] of Object.entries(IMAGES)) {
  const path = local ?? fetchSource(name, file);
  const meta = await sharp(path).metadata();
  // `crop` : ne garder qu'une partie de la source (x, y, largeur, hauteur, en fractions de l'image)
  if (crop) {
    const [x, y, w, h] = crop;
    const box = { left: Math.round(x * meta.width), top: Math.round(y * meta.height), width: Math.round(w * meta.width), height: Math.round(h * meta.height) };
    await emit(name, () => sharp(path).extract(box), widths, box.width, box.height);
    continue;
  }
  await emit(name, () => sharp(path), widths, meta.width, meta.height);
}

// Les pots sur fond blanc.
for (const [name, path] of Object.entries(GROS_PLANS)) {
  const meta = await sharp(path).metadata();
  await emit(name, () => DENSE(sharp(path)).flatten({ background: "#ffffff" }), [400, 800, 1200, 1600], meta.width, meta.height);
}
for (const [colonne, { left, alias }] of Object.entries(DOS_COLONNES)) {
  const meta = await sharp(DOS_A_PLAT).metadata();
  const bande = await sharp(DOS_A_PLAT).extract({ left, top: 0, width: DOS_LARGEUR, height: meta.height }).png().toBuffer();
  // Le bas du texte : ce que `trim` laisse, plus la marge du haut.
  const { info } = await sharp(bande).trim({ threshold: 40 }).toBuffer({ resolveWithObject: true });
  const height = Math.min(meta.height, -info.trimOffsetTop + info.height + DOS_MARGE);
  const seule = await sharp(bande).extract({ left: 0, top: 0, width: DOS_LARGEUR, height }).png().toBuffer();
  await emit(`pre-workout-fools-dos-${colonne}`, () => sharp(seule), [460, 924], DOS_LARGEUR, height);
  // Dans le cadre 4:5 de la galerie, sur son propre noir : la colonne aussi grande que le cadre le permet, en
  // laissant en haut la place du compteur « 04 / 09 » que la galerie pose dans le coin (10 % du cadre).
  const [W, H] = GRAND;
  const HAUT = 0.1, PART = 0.86;
  const k = Math.min(W / DOS_LARGEUR, (H * PART) / height);
  const posee = await sharp(seule).resize({ width: Math.round(DOS_LARGEUR * k), height: Math.round(height * k), fit: "fill" }).toBuffer({ resolveWithObject: true });
  const framed = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 20, g: 20, b: 20 } } })
    .composite([{ input: posee.data, left: Math.round((W - posee.info.width) / 2), top: Math.round(H * HAUT) }]).png().toBuffer();
  for (const name of [`pre-workout-fools-dos-plat-${colonne}`, ...(alias ? [alias] : [])]) await emit(name, () => sharp(framed), [400, 800, 1200, 1600], W, H);
}
for (const [name, { local: path, canvas: [W, H], height, centre = false, widths }] of Object.entries(BLANC)) {
  // Le pot seul : on retire le vide autour, puis on le réduit d'un bloc (largeur et hauteur ensemble).
  const pot = await DENSE(sharp(path).trim({ threshold: 1 })).png().toBuffer({ resolveWithObject: true });
  const h = Math.round(H * height);
  const w = Math.round((h * pot.info.width) / pot.info.height);
  if (w > W * 0.94) { console.error(`✗ ${name} : le pot déborde du cadre (${w} px pour ${W}).`); process.exit(1); }
  const left = Math.round((W - w) / 2);
  const bottom = centre ? Math.round((H + h) / 2) : Math.round(H * 0.885);
  const resized = await sharp(pot.data).resize(w, h).png().toBuffer();
  // L'ombre de contact : une ellipse serrée sous le pot, une plus large et plus pâle autour.
  const ellipse = (rx, ry, opacity, blur) =>
    sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><ellipse cx="${W / 2}" cy="${bottom - ry * 0.4}" rx="${rx}" ry="${ry}" fill="#000" fill-opacity="${opacity}"/></svg>`)).blur(blur).png().toBuffer();
  const layers = [
    { input: await ellipse(w * 0.62, H * 0.034, 0.16, H * 0.028), left: 0, top: 0 },
    { input: await ellipse(w * 0.47, H * 0.016, 0.5, H * 0.009), left: 0, top: 0 },
    { input: resized, left, top: bottom - h },
  ];
  const flat = await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } }).composite(layers).png().toBuffer();
  await emit(name, () => sharp(flat), widths, W, H);
  if (name === DETOURE.from) await emit(DETOURE.name, () => sharp(pot.data), DETOURE.widths, pot.info.width, pot.info.height);
}

// Image de partage (Open Graph / Twitter) : le hero dark, recadré en 1200 × 630.
// (la source est le fichier versionné, pas la copie téléchargée d'une ancienne affiche)
const og = await sharp(IMAGES["hero-dark-desktop"].local).resize(1200, 630, { fit: "cover", position: "right" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
writeFileSync("src/app/opengraph-image.jpg", og);
writeFileSync("src/app/twitter-image.jpg", og);

writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`✓ ${Object.keys(manifest).length} visuels dans ${OUT}, manifeste : ${MANIFEST}`);
