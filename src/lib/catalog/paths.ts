/**
 * L'adresse publique d'une fiche produit.
 *
 * Le pré-workout garde `cri` comme identifiant interne (catalogue, base, commandes passées) : c'était son nom
 * avant que la marque ne devienne FOOLS, le 2026-12-04. Son adresse, elle, dit ce qu'il est — `/produits/pre-workout` —
 * et l'ancienne y redirige (next.config.ts). Tout lien vers une fiche passe par `productPath`.
 */
const PUBLIC_SLUG: Record<string, string> = { cri: "pre-workout" };
const CATALOGUE_SLUG: Record<string, string> = Object.fromEntries(Object.entries(PUBLIC_SLUG).map(([k, v]) => [v, k]));

/** Identifiant du catalogue → segment d'adresse. */
export const publicSlug = (slug: string) => PUBLIC_SLUG[slug] ?? slug;
/** Segment d'adresse → identifiant du catalogue. */
export const catalogueSlug = (segment: string) => CATALOGUE_SLUG[segment] ?? segment;
/** `/produits/pre-workout` pour `cri`. */
export const productPath = (slug: string) => `/produits/${publicSlug(slug)}`;
/** Les anciennes adresses, à rediriger : [ancien segment, nouveau]. */
export const MOVED: [string, string][] = Object.entries(PUBLIC_SLUG);
