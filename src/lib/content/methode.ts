/**
 * Le bénéfice de FOOLS qu'on écrit sur le site, rattaché à un actif et à sa
 * dose, avec sa source en petit ; jamais comme « ce qu'on a le droit de dire ».
 * Avec la formule du 2026-11-14 (marché USA), il n'en reste qu'un : la
 * créatine. Le potassium et les vitamines B5 et B6 ne sont plus dans la
 * formule, leurs phrases ont donc été retirées.
 */
const REG_432 = "https://eur-lex.europa.eu/eli/reg/2012/432/oj";

export type Claim = {
  id: string;
  /** Produit concerné — la fiche produit affiche les allégations de son slug. */
  slug: string;
  ingredient: string;
  claim: string;
  condition: string;
  source: string;
  url: string;
};

/**
 * Recette du 2026-12-03 : la créatine a quitté la formule, et avec elle la seule allégation de santé
 * autorisée qu'on écrivait. Aucun des ingrédients restants n'en porte : la liste est vide, et le site ne
 * donne que des doses. Si un ingrédient à allégation autorisée revient, il se déclare ici.
 */
export const CLAIMS: Claim[] = [];
