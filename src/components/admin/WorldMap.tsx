import world from "./world-map.json";
import { countryName } from "@/lib/admin/format";

type Country = { c?: [number, number] | null; d?: string };
const COUNTRIES = world.countries as unknown as Record<string, Country>;
const ROSE = "#ff2e93";
const LAND = "#e6e4dd";

/**
 * La carte du monde de la page Audience. Deux lectures superposées :
 *  - `shade` : un chiffre par pays (les visites de la période) → le pays est teinté en rose, d'autant plus soutenu
 *    que sa part est grande (une seule teinte, du clair au foncé) ;
 *  - `dots` : les visiteurs en ligne par pays → une pastille rose qui bat, posée sur le pays, avec leur nombre.
 * Les tracés viennent de scripts/admin/world-map.mjs. La carte est une image : le détail chiffré est dans les
 * tableaux à côté, et chaque pays ou pastille porte son nom et son chiffre au survol.
 */
export function WorldMap({ shade = {}, dots = {}, shadeLabel = "visites", label }: { shade?: Record<string, number>; dots?: Record<string, number>; shadeLabel?: string; label: string }) {
  const max = Math.max(1, ...Object.values(shade));
  const live = Object.entries(dots).filter(([code, n]) => n > 0 && COUNTRIES[code]?.c).sort((a, b) => b[1] - a[1]);
  return (
    <svg viewBox={`0 0 ${world.width} ${world.height}`} role="img" aria-label={label} className="block h-auto w-full">
      {Object.entries(COUNTRIES).map(([code, c]) => {
        if (!c.d) return null;
        const n = code === "_" ? 0 : shade[code] ?? 0;
        // La part du pays, sur une échelle en racine : un petit pays reste visible à côté du premier.
        const fill = n > 0 ? `color-mix(in srgb, ${ROSE} ${Math.round(22 + 78 * Math.sqrt(n / max))}%, white)` : LAND;
        return <path key={code} d={c.d} fill={fill} stroke="#fff" strokeWidth="0.6" strokeLinejoin="round">{code !== "_" && <title>{`${countryName(code)}${n > 0 ? ` : ${n} ${shadeLabel}` : ""}`}</title>}</path>;
      })}
      {live.map(([code, n]) => {
        const [x, y] = COUNTRIES[code].c!;
        const r = Math.min(16, 5 + Math.sqrt(n) * 2.2);
        return (
          <g key={code}>
            <circle cx={x} cy={y} r={r} fill={ROSE} opacity="0.35" className="admin-pouls" style={{ transformOrigin: `${x}px ${y}px` }} />
            <circle cx={x} cy={y} r={r} fill={ROSE} stroke="#fff" strokeWidth="2" />
            {n > 1 && <text x={x} y={y + 3.6} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0b0b0b">{n}</text>}
            <title>{`${countryName(code)} : ${n} visiteur${n > 1 ? "s" : ""} en ligne`}</title>
          </g>
        );
      })}
    </svg>
  );
}
