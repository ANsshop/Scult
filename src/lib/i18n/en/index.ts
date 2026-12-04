import { COMMON, COMMON_RULES } from "./common";
import { HOME, HOME_RULES } from "./home";
import { PRODUCT, PRODUCT_RULES } from "./product";
import { SHOP, SHOP_RULES } from "./shop";

/**
 * Le dictionnaire anglais : texte français (tel qu'il est écrit dans le code) → texte anglais.
 * Un fichier par partie du site ; ils sont réunis ici. Deux fichiers ne doivent pas traduire la même clé
 * différemment : la dernière l'emporterait sans prévenir.
 * Mêmes règles que le français : aucune promesse d'effet (scripts/gate.sh passe aussi sur ces fichiers).
 */
export type Rule = [RegExp, string | ((...m: string[]) => string)];

export const DICT: Record<string, string> = { ...COMMON, ...HOME, ...PRODUCT, ...SHOP };
export const RULES: Rule[] = [...COMMON_RULES, ...HOME_RULES, ...PRODUCT_RULES, ...SHOP_RULES];
