// L'image fixe de la scène 3D du tirage (src/components/site/TirageScene.tsx) : la scène elle-même, affichée par
// la visionneuse dans Chrome et photographiée sous l'angle de départ — l'image et la 3D se superposent donc
// exactement quand l'une remplace l'autre. Deux formats : en hauteur (ordinateur), carré (téléphone).
//
//   node scripts/3d/scene-tirage-poster.mjs        (sert public/ le temps de la prise de vue)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const TYPES = { ".glb": "model/gltf-binary", ".js": "text/javascript", ".html": "text/html", ".jpg": "image/jpeg" };
const VIEWER = "node_modules/@google/model-viewer/dist/model-viewer.min.js";
// Les mêmes réglages que TirageScene.tsx (cible, orbite, champ resserré quand le cadre est en hauteur).
const fov = (aspect) => (aspect >= 1 ? 70 : (2 * Math.atan(Math.tan((35 * Math.PI) / 180) * aspect ** 0.7) * 180) / Math.PI).toFixed(1) + "deg";
const page = (w, h) => `<!doctype html><meta charset="utf8"><style>html,body{margin:0;background:#070707}model-viewer{width:${w}px;height:${h}px;background:#070707}</style>
<script type="module" src="/viewer.js"></script>
<model-viewer id="v" src="/models/scene-tirage-fools.glb" interaction-prompt="none" camera-target="0m 0.79m 0.61m" camera-orbit="${process.env.THETA ?? 0}deg 98.8deg 0.95m"
 field-of-view="${fov(w / h)}" max-field-of-view="${fov(w / h)}" min-field-of-view="${fov(w / h)}" min-camera-orbit="-38deg 82deg 0.95m" max-camera-orbit="38deg 106deg 0.95m"
 shadow-intensity="1.2" shadow-softness="0.8" exposure="1" environment-image="neutral"></model-viewer>
<script>document.getElementById("v").addEventListener("load", () => { document.title = "ok"; });</script>`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname === "/") return res.writeHead(200, { "content-type": "text/html" }).end(page(Number(url.searchParams.get("w")), Number(url.searchParams.get("h"))));
    const file = url.pathname === "/viewer.js" ? VIEWER : join("public", url.pathname);
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });
for (const [name, w, h] of [["haut", 720, 960], ["carre", 640, 640]]) {
  const tab = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await tab.goto(`${base}/?w=${w}&h=${h}`);
  await tab.waitForFunction(() => document.title === "ok", null, { timeout: 60000 });
  await tab.waitForTimeout(2500);
  const out = `public/models/scene-tirage-fools-poster-${name}.webp`;
  const info = await sharp(await tab.screenshot()).webp({ quality: 84 }).toFile(out);
  console.log(`✓ ${out}  ${info.width} × ${info.height}  ${Math.round(info.size / 1024)} Ko`);
  await tab.close();
}
await browser.close();
server.close();
