// La carte du monde de l'admin (page Audience : visiteurs en ligne, visites par pays). Fabrique un fichier que la
// page lit telle quelle : le tracé de chaque pays et le point où poser sa pastille.
//
//   node scripts/admin/world-map.mjs   → src/components/admin/world-map.json
//
// Sources : Natural Earth par world-atlas (tracés au 1:110 000 000, légers ; centres pris au 1:50 000 000 pour que
// les petits pays — Luxembourg, Malte, Singapour — aient un point même sans tracé). Projection « Natural Earth »,
// sans l'Antarctique. Les paquets ne servent qu'ici (devDependencies) : le site n'embarque que le fichier produit.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoNaturalEarth1, geoPath, geoCentroid } from "d3-geo";
import { feature } from "topojson-client";
import countries from "i18n-iso-countries";

const require = createRequire(import.meta.url);
const load = (file) => JSON.parse(readFileSync(require.resolve(`world-atlas/${file}`), "utf8"));
const W = 960, H = 470;
const small = feature(load("countries-110m.json"), load("countries-110m.json").objects.countries).features;
const fine = feature(load("countries-50m.json"), load("countries-50m.json").objects.countries).features;
const alpha2 = (id) => (id == null ? null : countries.numericToAlpha2(String(id).padStart(3, "0")) ?? null);

const shown = { type: "FeatureCollection", features: small.filter((f) => alpha2(f.id) !== "AQ") };
const projection = geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], shown);
const path = geoPath(projection).digits(1);

// Quelques pays ont des terres très éloignées (la France et la Guyane, les États-Unis et l'Alaska) : le centre
// géométrique tomberait en mer. On pose la pastille sur la plus grande de leurs terres.
const biggest = (f) => {
  if (f.geometry.type !== "MultiPolygon") return f;
  let best = null, area = -1;
  for (const coordinates of f.geometry.coordinates) {
    const part = { type: "Feature", geometry: { type: "Polygon", coordinates } };
    const a = geoPath(projection).area(part);
    if (a > area) { area = a; best = part; }
  }
  return best;
};
const point = (f) => { const p = projection(geoCentroid(biggest(f))); return p ? [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10] : null; };

const out = {};
for (const f of fine) {
  const code = alpha2(f.id);
  if (!code || code === "AQ") continue;
  const c = point(f);
  if (c) out[code] = { c };
}
for (const f of shown.features) {
  const code = alpha2(f.id);
  const d = path(f);
  if (!d) continue;
  if (code) out[code] = { ...(out[code] ?? { c: point(f) }), d };
  else (out._ ??= { d: "" }).d += d; // terres sans code (territoires disputés) : tracées, jamais comptées
}
writeFileSync("src/components/admin/world-map.json", JSON.stringify({ width: W, height: H, countries: out }));
const n = Object.keys(out).length;
console.log(`✓ src/components/admin/world-map.json : ${n} pays, ${Object.values(out).filter((c) => c.d).length} tracés`);
