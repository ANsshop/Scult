/**
 * Les vidéos verticales « le pot, en vidéo » (accueil et fiche produit).
 *
 * Deuxième série, du 2026-12-03 (la première « faisait trop IA » et son pot s'écartait du vrai) : la scène
 * vient de Nano Banana (rendu téléphone, sans retouche), le pot y est ensuite remis à l'identique du modèle 3D
 * par GPT Image (vues de face, trois-quarts, couvercle en référence ; étiquette contrôlée à 100 %), et
 * l'animation est faite par Seedance 2.0 avec ces mêmes vues en référence. Le tout via Higgsfield,
 * avant que le produit n'existe : ce ne sont PAS des vidéos de clients.
 *
 * La mention « Généré par IA » (une pastille sur chaque vidéo, et les mots « générées par IA » sous le titre)
 * a été retirée le 2026-12-03 à la demande du fondateur. Le risque lui a été dit : depuis août 2026, le
 * règlement européen sur l'IA (article 50) demande de signaler les vidéos réalistes de personnes fabriquées
 * par IA. `ai: true` garde la trace de ce que sont ces fichiers ; il n'affiche plus rien. Pour remettre la
 * mention : rétablir la pastille dans UgcClips.tsx.
 * La phrase « Des vidéos de la marque. Ce ne sont pas des avis de clients. » a été retirée le même jour, à sa
 * demande aussi : ces vidéos sont provisoires, et le site sert d'abord à être présenté à l'usine.
 * ⚠ Avant l'ouverture au public : les remplacer par de vraies vidéos, ou remettre les mentions.
 * Ce qui reste, et doit rester :
 *   – aucun mot d'avis, aucune note, aucun prénom de « cliente » (un faux avis est une pratique trompeuse) ;
 *   – aucune promesse d'effet dans les textes (scripts/gate.sh) : des lieux, rien d'autre.
 * Le jour où de vraies vidéos de clients arrivent, elles remplacent celles-ci (`ai: false`), avec l'accord
 * écrit de leur auteur.
 *
 * Les fichiers sont dans `public/ugc/v2/` : `<id>.mp4` (720 × 1280, muet) et `<id>.webp` (l'image d'attente).
 * Une liste vide fait disparaître la section.
 */
export type UgcClip = { id: string; label: string; alt: string; ai: boolean };

export const UGC: { eyebrow: string; heading: string; clips: UgcClip[] } = {
  eyebrow: "En vidéo",
  heading: "Le pot, partout.",
  clips: [
    { id: "salle", label: "Au vestiaire", alt: "Un homme en sweat gris, assis dans un vestiaire de salle de sport, montre le pot SCULT à son téléphone.", ai: true },
    { id: "cuisine", label: "Dans la cuisine", alt: "Une femme ferme un shaker rempli d'une boisson rouge dans sa cuisine ; le pot SCULT est posé sur le plan de travail.", ai: true },
    { id: "deballage", label: "Au déballage", alt: "Une main sort le pot SCULT d'un colis en carton, filmé au flash.", ai: true },
    { id: "voiture", label: "Avant la séance", alt: "Un homme assis au volant d'une voiture à l'arrêt montre le pot SCULT en riant.", ai: true },
  ],
};
