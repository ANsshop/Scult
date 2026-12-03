/**
 * Les vidéos verticales « le pot, en vidéo » (accueil et fiche produit).
 *
 * Elles ont été fabriquées par IA le 2026-11-29 (image de départ GPT Image, animation Kling, via Higgsfield),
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
 * Les fichiers sont dans `public/ugc/` : `<id>.mp4` (720 × 1280, muet) et `<id>.webp` (l'image d'attente).
 * Une liste vide fait disparaître la section.
 */
export type UgcClip = { id: string; label: string; alt: string; ai: boolean };

export const UGC: { eyebrow: string; heading: string; clips: UgcClip[] } = {
  eyebrow: "En vidéo",
  heading: "Le pot, partout.",
  clips: [
    { id: "salle", label: "À la salle", alt: "Un homme en t-shirt noir tient le pot SCULT à côté de son visage, dans une salle de sport.", ai: true },
    { id: "cuisine", label: "Dans la cuisine", alt: "Une femme secoue un shaker noir dans une cuisine ; le pot SCULT est posé sur le plan de travail.", ai: true },
    { id: "deballage", label: "Au déballage", alt: "Deux mains sortent le pot SCULT d'un carton d'expédition.", ai: true },
    { id: "voiture", label: "Avant la séance", alt: "Une femme assise dans une voiture à l'arrêt montre le pot SCULT à la caméra.", ai: true },
  ],
};
