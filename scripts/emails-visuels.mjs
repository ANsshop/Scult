// Les visuels des e-mails sans le bouffon (2026-12-25 : « je suis pas fan du bouffon, de l'image du bouffon dessus
// […] faut revoir la créa, faut revoir l'image », puis « noir, garde le coupon et remplace aussi c'est noté »).
// Le vrai pot (rendus 3D de docs/3d/bouffon/galerie) et un objet tiré de chaque message, sur le noir des e-mails :
//   - campagne-<visuel>.jpg (1200 × 640, affichés en 600 × 320) : un par gabarit de campagne, choisi dans l'admin
//     (CAMPAIGN_VISUALS, src/lib/notify/templates.ts) — le compte à rebours du site arrivé à zéro (sortie), la bouche
//     du ticket ouverte sur « Gagné. » (code), la carte d'un an de salle (tirage), les deux pots (pack), le pot seul ;
//   - titre-liste.jpg (« C'est noté. », l'accusé de la liste d'attente) et tirage.jpg (le bloc du tirage sous ce
//     même e-mail) : les bannières au titre dessiné de scripts/emails-images.mjs, avec le pot et la carte.
// Composés dans WebKit (playwright-core), avec les polices du site ; aucune image générée.
//
//   node scripts/emails-visuels.mjs   → public/emails/
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { webkit } from "playwright-core";
import sharp from "sharp";

const ROOT = resolve(fileURLToPath(import.meta.url), "../..");
const OUT = resolve(ROOT, "public/emails");
const TMP = resolve(tmpdir(), "fools-emails-visuels");
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const url = (p) => pathToFileURL(resolve(ROOT, p)).href;

// ---------------------------------------------------------------- les ressources
// Les rendus du pot, rognés au plus près : largeur = 0,579 × hauteur.
const POT = {};
for (const vue of ["face", "trois-quarts", "trois-quarts-droit"]) {
  const file = resolve(TMP, `pot-${vue}.png`);
  const { data } = await sharp(resolve(ROOT, `docs/3d/bouffon/galerie/pot-fools-${vue}.png`)).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  await sharp(data).resize({ height: 1200 }).png().toFile(file);
  POT[vue] = pathToFileURL(file).href;
}
// Le logo du site, en blanc cassé
const logo = resolve(TMP, "logo.svg");
writeFileSync(logo, readFileSync(resolve(ROOT, "public/brand/logo.svg"), "utf8").replace(/currentColor/g, "#f2f0ea"));
const LOGO = pathToFileURL(logo).href;
const SOURIRE = url("public/brand/sourire-chrome.webp");

const css = `
@font-face{font-family:Affiche;src:url(${url("src/fonts/barlow-condensed-latin-800-italic.woff2")});font-weight:800;font-style:italic}
@font-face{font-family:Mono;src:url(${url("src/fonts/jetbrains-mono-latin-wght-normal.woff2")});font-weight:100 800}
@font-face{font-family:Display;src:url(${url("src/fonts/archivo-black-latin-400-normal.woff2")})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#070707;overflow:hidden}
.v{position:relative;width:1200px;overflow:hidden;background:#070707;color:#f2f0ea}
.grain{position:absolute;inset:0;background:url(${url("public/ticket/grain.webp")});opacity:.28;mix-blend-mode:overlay;pointer-events:none;z-index:9}
.etiquette{position:absolute;left:64px;top:54px;font-family:Mono;font-weight:700;font-size:26px;letter-spacing:.15em;text-transform:uppercase;color:#ff2e93;z-index:5}
.pot{position:absolute;display:block}
.ombre{position:absolute;border-radius:50%;z-index:1;background:radial-gradient(closest-side,rgb(0 0 0/.95),rgb(0 0 0/0))}
.affiche{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;line-height:.86;letter-spacing:-.01em}
.mono{font-family:Mono;font-weight:700;text-transform:uppercase;letter-spacing:.14em}
/* Les bannières au titre dessiné : les mêmes que scripts/emails-images.mjs */
.fond{position:absolute;inset:0}
.voile{position:absolute;inset:0;background:linear-gradient(90deg,rgb(7 7 7/.96) 0%,rgb(7 7 7/.82) 38%,rgb(7 7 7/.25) 66%,transparent 82%),linear-gradient(0deg,rgb(7 7 7/.75) 0%,transparent 42%);z-index:6}
.filet{position:absolute;left:0;right:0;bottom:0;height:10px;background:#ff2e93;z-index:8}
.texte{position:absolute;left:64px;right:64px;bottom:66px;z-index:7}
.label{font-family:Mono;font-weight:700;font-size:25px;letter-spacing:.16em;text-transform:uppercase;color:#ff2e93}
.pill{display:inline-block;font-family:Mono;font-weight:700;font-size:23px;letter-spacing:.14em;text-transform:uppercase;background:#ff2e93;color:#070707;border-radius:999px;padding:.5em 1.1em}
h1{font-family:Affiche;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;line-height:.86;margin-top:20px;text-shadow:0 4px 30px rgb(0 0 0/.8)}
.rose{color:#ff2e93}
.petit{font-family:Mono;font-weight:500;font-size:22px;letter-spacing:.1em;text-transform:uppercase;margin-top:22px;color:#f2f0ea}
`;

/** Un pot, posé par le milieu de sa base (x, y), haut de `h`, avec son ombre au sol. */
const pot = (vue, cx, base, h, z = 2) => {
  const w = Math.round(h * 0.5792);
  return `<div class="ombre" style="left:${cx - w * 0.78}px;top:${base - 26}px;width:${w * 1.56}px;height:52px"></div>
<img class="pot" src="${POT[vue]}" style="left:${cx - w / 2}px;top:${base - h}px;height:${h}px;z-index:${z}">`;
};

/** La carte « 1 an de salle » : 640 × 404 à l'échelle 1, tournée de −8°. */
let graine = 7;
const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const BARRES = Array.from({ length: 46 }, () => `<span style="display:block;width:${1 + Math.round(hasard() * 3)}px;margin-right:${1 + Math.round(hasard() * 3)}px;background:#070707"></span>`).join("");
const carte = (left, top, echelle, z = 4) => `<div style="position:absolute;left:${left}px;top:${top}px;width:640px;height:404px;transform:rotate(-8deg) scale(${echelle});transform-origin:0 0;border-radius:28px;background:#151515;border:1.5px solid rgb(255 255 255/.16);box-shadow:0 30px 60px rgb(0 0 0/.8);overflow:hidden;z-index:${z};color:#f2f0ea">
  <div style="position:absolute;left:0;top:0;bottom:0;width:16px;background:#ff2e93"></div>
  <div style="position:absolute;inset:0;background:linear-gradient(115deg,rgb(255 255 255/.07) 0%,rgb(255 255 255/0) 38%)"></div>
  <img src="${LOGO}" style="position:absolute;left:52px;top:38px;height:46px;display:block">
  <p class="mono" style="position:absolute;right:38px;top:46px;font-size:17px;color:#ff2e93">Membre</p>
  <p class="affiche" style="position:absolute;left:52px;top:128px;font-size:104px;white-space:nowrap">1 an <span style="color:#ff2e93">de salle</span></p>
  <p class="mono" style="position:absolute;left:54px;top:236px;font-size:17px;color:#a8a59d;letter-spacing:.12em">Salle de ton choix · 365 jours</p>
  <div style="position:absolute;left:52px;bottom:40px;height:64px;padding:8px 12px;background:#f2f0ea;border-radius:6px;display:flex">${BARRES}</div>
  <img src="${SOURIRE}" style="position:absolute;right:36px;bottom:42px;width:150px">
</div>`;

// La ligne où les dents du haut rencontrent celles du bas sur le sourire (921 × 370) : components/site/ScratchTicket.tsx
const MORSURE = [[0, 24], [50, 62], [100, 100], [150, 130], [200, 157], [250, 177], [300, 196], [350, 210], [400, 220], [460, 223], [520, 219], [560, 212], [600, 203], [650, 189], [700, 170], [750, 147], [800, 120], [850, 86], [900, 32], [921, 14]];
const pct = (x, y) => `${((x / 921) * 100).toFixed(2)}% ${((y / 370) * 100).toFixed(2)}%`;
const CLIP_HAUT = `polygon(0% 0%, 100% 0%, ${[...MORSURE].reverse().map(([x, y]) => pct(x, y)).join(", ")})`;
const CLIP_BAS = `polygon(${MORSURE.map(([x, y]) => pct(x, y)).join(", ")}, 100% 100%, 0% 100%)`;

// ---------------------------------------------------------------- les visuels des campagnes (1200 × 640)
const CAMPAGNES = {
  // Le pot seul : les campagnes écrites sans gabarit
  pot: () => pot("face", 600, 608, 560),
  // C'est sorti : le compte à rebours du site (components/site/Countdown.tsx) arrivé à zéro
  sortie: () => `<p class="etiquette">Sortie · lot 001</p>
<div style="position:absolute;left:64px;top:196px;display:flex;gap:16px;z-index:3">${["jours", "heures", "min", "sec"].map((l) => `<div style="width:160px;height:190px;border-radius:20px;background:rgb(255 255 255/.08);display:grid;place-content:center;justify-items:center">
<span style="font-family:Display;font-size:106px;line-height:1;color:#f2f0ea">00</span><span class="mono" style="font-size:20px;margin-top:16px;color:#ff2e93">${l}</span></div>`).join("")}</div>
<p class="mono" style="position:absolute;left:64px;top:422px;font-size:26px;border-radius:999px;padding:.62em 1.2em;background:#ff2e93;color:#070707;z-index:3">En vente</p>
${pot("trois-quarts", 968, 608, 548)}`,
  // Ton code est là : la bouche du ticket à gratter, ouverte sur le gain, comme sur le site
  code: () => {
    const W = 780, s = W / 921, H = 370 * s, top = (640 - H) / 2 + 2, ouvre = 124 * s;
    return `<div style="position:absolute;left:${(1200 - W) / 2}px;top:${top}px;width:${W}px;height:${H}px;z-index:3">
  <img src="${SOURIRE}" style="position:absolute;inset:0;width:100%;height:100%;clip-path:${CLIP_HAUT};transform:translateY(${-ouvre}px)">
  <img src="${SOURIRE}" style="position:absolute;inset:0;width:100%;height:100%;clip-path:${CLIP_BAS};transform:translateY(${ouvre}px)">
</div>
<div style="position:absolute;left:600px;top:${top + 196 * s}px;transform:translate(-50%,-50%) rotate(-5deg);background:#f2f0ea;color:#070707;border-radius:10px;padding:16px 34px 12px;text-align:center;z-index:4;box-shadow:0 18px 40px rgb(0 0 0/.45)">
  <p class="mono" style="font-size:18px">Ticket à gratter</p>
  <p class="affiche" style="font-size:118px;margin-top:6px;padding-right:6px">Gagné.</p>
</div>`;
  },
  // 1 an de salle, à gagner : la carte de membre devant le pot qui la fait gagner
  tirage: () => `<p class="etiquette">Tirage au sort · 1 pot = 1 participation</p>${pot("trois-quarts-droit", 980, 600, 500, 2)}${carte(150, 176, 1)}`,
  // Le pack de 2 : les deux pots, ×2
  pack: () => `<p class="etiquette">2 pots · 800 g · 40 doses</p>
<p class="affiche" style="position:absolute;left:58px;top:118px;font-size:430px;line-height:.8;color:#ff2e93;z-index:1;padding-right:20px">×2</p>
${pot("trois-quarts-droit", 1012, 604, 510, 2)}${pot("trois-quarts", 702, 614, 540, 3)}`,
};

// ---------------------------------------------------------------- les bannières au titre dessiné (e-mail de la liste d'attente)
const BANNIERES = {
  // « C'est noté. » : le pot debout à droite, à la place du bouffon
  "titre-liste": `<div class="v" style="height:720px"><div class="fond">${pot("trois-quarts", 930, 668, 620)}</div><div class="voile"></div>
<div class="texte"><p class="label">Liste d'attente</p><h1 style="font-size:150px">C'est<br><span class="rose">noté.</span></h1></div><div class="filet"></div></div>`,
  // Le bloc du tirage (HERO_TIRAGE, lib/content/site.ts) : la carte d'un an de salle, à la place du bouffon aux clés
  tirage: `<div class="v" style="height:500px"><div class="fond">${carte(632, 130, 0.8)}</div><div class="voile" style="background:linear-gradient(90deg,rgb(7 7 7/.96) 0%,rgb(7 7 7/.82) 38%,rgb(7 7 7/0) 50%)"></div>
<div class="texte"><p class="pill">Tirage au sort</p><h1 style="font-size:104px">1 an de salle<br><span class="rose">offert.</span></h1><p class="petit">Chaque pot acheté = 1 participation.</p></div><div class="filet"></div></div>`,
};

const browser = await webkit.launch();
const page = await (await browser.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 })).newPage();
const shoot = async (name, html, quality) => {
  const file = resolve(TMP, `${name}.html`);
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`);
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const png = await page.locator(".v").screenshot({ type: "png" });
  await sharp(png).jpeg({ quality, mozjpeg: true }).toFile(resolve(OUT, `${name}.jpg`));
  console.log(`  ${name}.jpg`);
};
for (const [name, f] of Object.entries(CAMPAGNES)) await shoot(`campagne-${name}`, `<div class="v" style="height:640px">${f()}<div class="grain"></div></div>`, 84);
for (const [name, html] of Object.entries(BANNIERES)) await shoot(name, html, 84);
await browser.close();
rmSync(TMP, { recursive: true, force: true });
console.log("✓ public/emails");
