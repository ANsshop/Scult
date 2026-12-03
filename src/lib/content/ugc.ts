/**
 * Les vidéos verticales « le pot, en vidéo » (accueil et fiche produit).
 *
 * Elles ont été fabriquées par IA le 2026-11-29 (image de départ GPT Image, animation Kling, via Higgsfield),
 * avant que le produit n'existe : ce ne sont PAS des vidéos de clients. Trois règles, à tenir :
 *   – on le dit : chaque vidéo porte la mention « Généré par IA », et la section dit que ce sont des vidéos
 *     de la marque (règlement européen sur l'IA, article 50 ; et un faux avis est une pratique trompeuse) ;
 *   – aucun mot d'avis, aucune note, aucun prénom de « cliente » ;
 *   – aucune promesse d'effet dans les textes (scripts/gate.sh) : des lieux, rien d'autre.
 * Le jour où de vraies vidéos de clients arrivent, elles remplacent celles-ci et perdent la mention IA
 * (`ai: false`), avec l'accord écrit de leur auteur.
 *
 * Les fichiers sont dans `public/ugc/` : `<id>.mp4` (720 × 1280, muet) et `<id>.webp` (l'image d'attente).
 * Une liste vide fait disparaître la section.
 */
export type UgcClip = { id: string; label: string; alt: string; ai: boolean };

export const UGC: { eyebrow: string; heading: string; note: string; aiTag: string; clips: UgcClip[] } = {
  eyebrow: "En vidéo",
  heading: "Le pot, partout.",
  note: "Des vidéos de la marque, générées par IA. Ce ne sont pas des avis de clients.",
  aiTag: "Généré par IA",
  clips: [
    { id: "salle", label: "À la salle", alt: "Un homme en t-shirt noir tient le pot SCULT à côté de son visage, dans une salle de sport.", ai: true },
    { id: "cuisine", label: "Dans la cuisine", alt: "Une femme secoue un shaker noir dans une cuisine ; le pot SCULT est posé sur le plan de travail.", ai: true },
    { id: "deballage", label: "Au déballage", alt: "Deux mains sortent le pot SCULT d'un carton d'expédition.", ai: true },
    { id: "voiture", label: "Avant la séance", alt: "Une femme assise dans une voiture à l'arrêt montre le pot SCULT à la caméra.", ai: true },
  ],
};
