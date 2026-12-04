/**
 * Le tirage au sort « un an de salle » (demandé le 2026-12-04) : un encart dans la colonne d'achat de la fiche produit.
 * Pour participer, il faut acheter : chaque pot acheté pendant les 30 jours qui suivent l'ouverture de la boutique
 * vaut une chance. Décidé avec le fondateur : 30 jours après la sortie, lot plafonné à 600 €, tous les pays livrés,
 * une chance par pot. Ce fichier est lu par la section du site, par le règlement (/jeu) et par l'outil de tirage
 * (scripts/tirage-salle.mjs reprend les mêmes chiffres) : un seul endroit à changer.
 */
export const GYM_DRAW = {
  id: "tirage",
  /** Durée du jeu, en jours, à partir de l'ouverture de la boutique. */
  days: 30,
  /** Ce que la marque prend en charge au plus, sur l'année d'abonnement, en centimes. */
  capCents: 60000,
  winners: 1,
  /** Délai laissé au gagnant pour répondre, en jours, avant de passer au suivant. */
  answerDays: 15,
  eyebrow: "Tirage au sort",
  /** La règle, en une phrase (en gras), puis ce qu'on gagne. */
  rule: "Chaque pot acheté = 1 participation",
  prize: "pour gagner 1 an dans la salle de ton choix.",
  /**
   * Trois enseignes, en exemple de « la salle de ton choix » (demandé par le fondateur). Elles ne sont pas
   * partenaires : `disclaimer` le dit dans l'encart, et le règlement aussi. `dark` : logo clair, case sombre.
   */
  gyms: [
    { name: "Basic-Fit", logo: "/marques/basic-fit.svg", dark: false },
    { name: "Fitness Park", logo: "/marques/fitness-park.svg", dark: true },
    { name: "On Air", logo: "/marques/on-air.svg", dark: false },
  ],
  tile: "1 an offert",
  other: "Ou n'importe quelle autre salle",
  disclaimer: "Enseignes citées à titre d'exemple : elles ne sont pas partenaires du jeu.",
  rules: "Voir le règlement du jeu.",
  rulesPath: "/jeu#salle",
};

/** La fin du jeu : `days` jours après l'ouverture. `null` tant que la boutique n'a pas ouvert. */
export function gymDrawEnd(openedAt: string | null | undefined): Date | null {
  if (!openedAt) return null;
  const start = new Date(openedAt);
  return Number.isNaN(start.getTime()) ? null : new Date(start.getTime() + GYM_DRAW.days * 86_400_000);
}
