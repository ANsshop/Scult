/**
 * Les photos verticales « le pot, partout » (accueil et fiche produit).
 *
 * Quatre images façon téléphone, fabriquées par IA le 2026-12-04, avant que le produit n'existe : ce ne sont PAS
 * des photos de clients. Troisième série : les deux premières (des vidéos, puis des photos) ont été refusées —
 * « trop IA », mauvais profils, pot pas à la bonne taille. Celle-ci suit ce que le fondateur a demandé : des mecs
 * de salle, un gros gabarit, une femme sportive ; un rendu iPhone brut (flash, selfie miroir, cadrage approximatif) ;
 * un pot d'environ 9,5 × 15 cm, la hauteur d'un téléphone. Fabriquées avec Nano Banana (via Higgsfield) d'après la
 * feuille de référence du pot qu'il a validée (public/apercu/feuille-pot-fools.jpg) ; étiquettes relues en gros plan.
 * Sur le selfie miroir, l'étiquette est à l'envers : c'est le miroir, pas une erreur.
 * La mention « Généré par IA » a été retirée à sa demande (2026-12-03) — le risque lui a été dit : depuis août 2026,
 * le règlement européen sur l'IA (article 50) demande de signaler les images réalistes de personnes fabriquées par
 * IA. `ai: true` garde la trace de ce que sont ces fichiers.
 * ⚠ Avant l'ouverture au public : les remplacer par de vraies photos, ou remettre la mention.
 * Ce qui reste, et doit rester : aucun mot d'avis, aucune note, aucun prénom de « client » (un faux avis est une
 * pratique trompeuse) ; aucune promesse d'effet dans les textes (scripts/gate.sh) : des lieux, rien d'autre.
 *
 * Les fichiers sont dans `public/ugc/v4/` : `<file>.webp` (720 × 1280). Une liste vide fait disparaître la section.
 */
/** `file` : le nom du fichier, écrit pour la recherche d'images (le produit, puis la scène). */
export type UgcClip = { id: string; file: string; label: string; alt: string; ai: boolean };

export const UGC: { eyebrow: string; heading: string; clips: UgcClip[] } = {
  eyebrow: "En photo",
  heading: "Le pot, partout.",
  clips: [
    { id: "miroir", file: "fools-pre-workout-selfie-miroir-salle", label: "Dans le miroir", alt: "Un homme en débardeur gris se prend en photo dans le miroir d'une salle de sport, le pot FOOLS à la main.", ai: true },
    { id: "vestiaire", file: "fools-pre-workout-vestiaire-salle", label: "Au vestiaire", alt: "Un homme très musclé assis sur le banc d'un vestiaire ; le pot FOOLS et un shaker rouge sont posés à côté de lui.", ai: true },
    { id: "dose", file: "fools-pre-workout-dose-shaker", label: "La dose", alt: "Une main verse une dose de poudre rouge du pot FOOLS dans un shaker, sur un banc de musculation.", ai: true },
    { id: "seance", file: "fools-pre-workout-avant-la-seance", label: "Avant la séance", alt: "Une femme en tenue de sport se prend en photo dans une salle de musculation, le pot FOOLS à la main.", ai: true },
  ],

};
