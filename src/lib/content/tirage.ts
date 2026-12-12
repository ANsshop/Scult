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
  prize: "pour gagner 1 an de salle de sport.",
  /** Le lot : le chiffre en très grand, ce que c'est, et ce qu'il couvre. */
  big: "1 AN",
  name: "de salle offert",
  detail: "La salle de ton choix",
  /** Au-dessus du compte à rebours : avant le départ, puis pendant le jeu. */
  timerIdle: "Le chrono démarre à la sortie",
  timerRunning: "Fin du jeu dans",
  /** À la place du nombre de participants quand il n'y en a pas : avant la sortie, puis boutique ouverte. */
  notYet: "Participations ouvertes à la sortie",
  nobody: "Personne encore : sois le premier",
  rules: "Voir le règlement du jeu.",
  rulesPath: "/jeu#salle",
};

/** La fin du jeu : `days` jours après l'ouverture. `null` tant que la boutique n'a pas ouvert. */
export function gymDrawEnd(openedAt: string | null | undefined): Date | null {
  if (!openedAt) return null;
  const start = new Date(openedAt);
  return Number.isNaN(start.getTime()) ? null : new Date(start.getTime() + GYM_DRAW.days * 86_400_000);
}
