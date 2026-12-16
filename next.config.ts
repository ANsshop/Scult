import type { NextConfig } from "next";

// Visuels téléversés dans le dashboard : hôte déduit de PP_API_URL / PP_MEDIA_HOSTS,
// jamais écrit en dur — sinon ça marche en local et casse en prod.
const hosts = [process.env.PP_API_URL, ...(process.env.PP_MEDIA_HOSTS ?? "").split(",")]
  .filter(Boolean)
  .map((u) => { try { return new URL(u as string); } catch { return null; } })
  .filter((u): u is URL => u !== null);

/**
 * Les en-têtes de sécurité (2026-12-16, revue des routes de l'admin). Rien ne manquait côté accès — chaque page,
 * chaque action et chaque route de l'admin vérifie la session — mais le site n'envoyait aucun de ces en-têtes :
 *  - `Strict-Transport-Security` : le navigateur ne revient plus jamais en http sur ce domaine ;
 *  - `X-Content-Type-Options` : un fichier n'est pas réinterprété comme un autre type ;
 *  - `Referrer-Policy` : les autres sites ne reçoivent que le nom de domaine, pas l'adresse de la page quittée ;
 *  - `X-Frame-Options` / `frame-ancestors` : le site ne s'affiche pas dans le cadre d'un autre site (un faux site ne
 *    peut pas poser l'admin sous un bouton piégé) ; l'admin, lui, ne s'affiche dans aucun cadre.
 */
const SECURITY = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  // Ne pas annoncer la technique du site à qui le sonde.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: [...SECURITY, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] },
      // Plus strict pour l'admin (la règle la plus précise est appliquée en dernier : elle remplace celle du dessus).
      { source: "/admin/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  // Le pré-workout a changé d'adresse avec la marque (2026-12-04) : /produits/cri → /produits/pre-workout (lib/catalog/paths.ts).
  async redirects() {
    return [{ source: "/produits/cri", destination: "/produits/pre-workout", permanent: true }];
  },
  images: {
    remotePatterns: hosts.map((u) => ({ protocol: u.protocol.replace(":", "") as "http" | "https", hostname: u.hostname, port: u.port || undefined, pathname: "/media/**" })),
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
