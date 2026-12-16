import type { Rule } from "./index";

/** Ce qui sert partout : navigation, en-tête, pied de page, mots du panier, mois. */
const MONTHS: Record<string, string> = { janvier: "January", février: "February", mars: "March", avril: "April", mai: "May", juin: "June", juillet: "July", août: "August", septembre: "September", octobre: "October", novembre: "November", décembre: "December" };
/** « janvier 2027 » → « January 2027 » ; tout autre libellé de sortie reste tel quel. */
export const enWhen = (when: string) => when.replace(/^([a-zéû]+)( \d{4})?$/i, (m, month: string, year = "") => (MONTHS[month.toLowerCase()] ? `${MONTHS[month.toLowerCase()]}${year}` : m));

export const COMMON: Record<string, string> = {
  // navigation
  "Pre-workout": "Pre-workout",
  "Pochons": "Pouches",
  "La formule": "The formula",
  "Le bouffon": "The jester",
  "Navigation principale": "Main navigation",
  "Menu": "Menu",
  "Fermer": "Close",
  "FOOLS — accueil": "FOOLS — home",
  "Panier": "Cart",
  "−30 % sur le deuxième pot": "30% off the second tub",
  "Langue": "Language",
  "Livraison offerte": "Free shipping",
  "Accueil": "Home",
  // données structurées de la fiche produit
  "Portion": "Serving size",
  "Doses par pot": "Servings per tub",
  "Caféine totale par dose": "Total caffeine per serving",
  // pied de page
  "Pied de page": "Footer",
  "Boutique": "Shop",
  "Comprendre": "Learn",
  "Aide": "Help",
  "Légal": "Legal",
  "FOOLS · pré-workout": "FOOLS · pre-workout",
  "Pochons de caféine": "Caffeine pouches",
  "Guide du pré-workout": "Pre-workout guide",
  "Dangers et effets secondaires": "Risks and side effects",
  "Bien choisir son pré-workout": "How to choose a pre-workout",
  "DMAA": "DMAA",
  "Tous les ingrédients": "All ingredients",
  "Citrulline": "Citrulline",
  "Bêta-alanine": "Beta-alanine",
  "Caféine": "Caffeine",
  "Guarana": "Guarana",
  "Tyrosine": "Tyrosine",
  "La formule, ligne par ligne": "The formula, line by line",
  "Questions fréquentes": "FAQ",
  "Livraison & retours": "Shipping & returns",
  "Nous écrire": "Contact us",
  "Revendeurs en ligne (B2B)": "Online resellers (B2B)",
  "Programme d'affiliation": "Affiliate programme",
  "CGV": "Terms of sale",
  "Mentions légales": "Legal notice",
  "Confidentialité": "Privacy",
  "Règlement des jeux": "Game rules",
  "Complément alimentaire. Ne remplace pas une alimentation variée et équilibrée ni un mode de vie sain. Ne pas dépasser la dose journalière recommandée. Tenir hors de portée des jeunes enfants.": "Food supplement. Not a substitute for a varied, balanced diet and a healthy lifestyle. Do not exceed the recommended daily serving. Keep out of reach of young children.",
  "Paiement sécurisé": "Secure payment",
  "Fabriqué aux États-Unis": "Made in USA",
  "Lot 001": "Batch 001",
};

/** Les zones de livraison (lib/shipping.ts). */
const ZONES: Record<string, string> = { "France": "France", "Europe proche": "nearby Europe", "Reste de l'Europe": "rest of Europe" };

export const COMMON_RULES: Rule[] = [
  // Le libellé de la livraison sur la page de paiement : « Livraison Europe proche »
  [/^Livraison (France|Europe proche|Reste de l'Europe)$/, (_m, zone) => `Shipping · ${ZONES[zone] ?? zone}`],
  [/^Commander · (\d+)(?:,(\d+))? €$/, (_m, euros, cents) => `Order · €${euros}${cents ? `.${cents}` : ""}`],
  [/^Sortie en (.+) · Inscris-toi$/, (_m, when) => `Out in ${enWhen(when)} · Sign up`],
  [/^Sortie en (.+)$/, (_m, when) => `Out in ${enWhen(when)}`],
  [/^Sortie · (.+)$/, (_m, when) => `Launch · ${enWhen(when)}`],
  [/^Être prévenu · (.+)$/, (_m, when) => `Notify me · ${enWhen(when)}`],
];
