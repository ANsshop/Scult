/**
 * Les photos verticales « le pot, partout » (accueil et fiche produit).
 *
 * Quatre images fixes façon téléphone, fabriquées par IA le 2026-12-04, avant que le produit n'existe : ce ne sont
 * PAS des photos de clients. La scène vient de Nano Banana (rendu téléphone, sans retouche) ; le pot y est remis
 * à l'identique du modèle 3D par GPT Image (nom FOOLS, dosages, cartouche caféine ; étiquette relue en gros
 * plan). Le tout via Higgsfield. Les vidéos qu'elles remplacent ont été retirées à la demande du fondateur
 * (« juste des images, pas des vidéos »), comme la mention « Généré par IA » avant elles (2026-12-03) — le
 * risque lui a été dit : depuis août 2026, le règlement européen sur l'IA (article 50) demande de signaler les
 * images réalistes de personnes fabriquées par IA. `ai: true` garde la trace de ce que sont ces fichiers.
 * ⚠ Avant l'ouverture au public : les remplacer par de vraies photos, ou remettre la mention.
 * Ce qui reste, et doit rester : aucun mot d'avis, aucune note, aucun prénom de « cliente » (un faux avis est une
 * pratique trompeuse) ; aucune promesse d'effet dans les textes (scripts/gate.sh) : des lieux, rien d'autre.
 *
 * Les fichiers sont dans `public/ugc/v3/` : `<id>.webp` (720 × 1280). Une liste vide fait disparaître la section.
 */
export type UgcClip = { id: string; label: string; alt: string; ai: boolean };

export const UGC: { eyebrow: string; heading: string; clips: UgcClip[] } = {
  eyebrow: "En photo",
  heading: "Le pot, partout.",
  clips: [
    { id: "salle", label: "Au vestiaire", alt: "Un homme en sweat gris, assis dans un vestiaire de salle de sport, montre le pot FOOLS à son téléphone.", ai: true },
    { id: "cuisine", label: "Dans la cuisine", alt: "Une femme ferme un shaker rempli d'une boisson rouge dans sa cuisine ; le pot FOOLS est posé sur le plan de travail.", ai: true },
    { id: "deballage", label: "Au déballage", alt: "Une main sort le pot FOOLS d'un colis en carton, filmé au flash.", ai: true },
    { id: "voiture", label: "Avant la séance", alt: "Un homme assis au volant d'une voiture à l'arrêt montre le pot FOOLS en riant.", ai: true },
  ],
};
