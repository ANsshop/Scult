/**
 * Le tirage au sort « un an de salle » (demandé le 2026-12-04) : sur la fiche produit, sous le bloc d'achat.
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
  heading: ["1 an de salle", "offert."],
  sub: "Dans la salle de muscu de ton choix.",
  steps: [
    { title: "1 pot acheté", text: "= 1 chance. Rien à remplir : ta commande t'inscrit." },
    { title: "Le pack de 2", text: "= 2 chances." },
  ],
  rules: "Règlement",
  rulesPath: "/jeu#salle",
};

/** La fin du jeu : `days` jours après l'ouverture. `null` tant que la boutique n'a pas ouvert. */
export function gymDrawEnd(openedAt: string | null | undefined): Date | null {
  if (!openedAt) return null;
  const start = new Date(openedAt);
  return Number.isNaN(start.getTime()) ? null : new Date(start.getTime() + GYM_DRAW.days * 86_400_000);
}
