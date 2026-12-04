#!/usr/bin/env node
// L'image fixe du pot 3D (public/models/pre-workout-fools-3d-poster.webp) : ce qu'on voit avant que le modèle ne soit
// chargé, et à sa place sans WebGL. C'est une capture de la visionneuse elle-même, pot de face, sur fond
// transparent — donc exactement le pot qui apparaîtra ensuite, étiquette comprise.
//
//   node scripts/3d/pot-bouffon-poster.mjs [adresse du site]     (défaut : http://localhost:3010)
//
// À relancer après `bash scripts/3d/build-bouffon.sh`, le site tournant avec le nouveau modèle.
import { chromium } from "playwright-core";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3010";
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-webgl", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const page = await ctx.newPage();
await page.goto(`${base}/produits/pre-workout`, { waitUntil: "networkidle" });
await page.waitForFunction(() => document.querySelector("model-viewer")?.loaded === true, null, { timeout: 30000 });
await page.waitForTimeout(2500);
// Fond transparent partout, rien d'autre que le pot dans le cadre
await page.addStyleTag({ content: `html, body, body * { background: transparent !important; box-shadow: none !important; border-color: transparent !important; }
  [data-barre-achat], header { display: none !important; }` });
const box = page.locator("model-viewer").first().locator("xpath=..");
await box.evaluate((el) => { for (const n of el.parentElement.querySelectorAll("p, span, img")) if (!n.closest("model-viewer")) n.style.visibility = "hidden"; });
await page.waitForTimeout(400);
const shot = await box.screenshot({ omitBackground: true });
await browser.close();
const out = "public/models/pre-workout-fools-3d-poster.webp";
const info = await sharp(shot).resize(900, 1096, { fit: "fill" }).webp({ quality: 80, alphaQuality: 85 }).toFile(out);
console.log(`✓ ${out} (${info.width} × ${info.height}, ${Math.round(info.size / 1024)} ko)`);
