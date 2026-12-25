import type { CampaignVisual } from "@/lib/notify/templates";
import type { Audience, Filters } from "@/lib/store/campaigns";

/**
 * Les gabarits de campagne (2026-12-04) : des brouillons prêts à compléter, qu'on choisit dans l'admin au lieu de
 * partir d'une page blanche. Un gabarit ne s'envoie jamais tel quel : là où il faut un fait qu'on ne connaît pas
 * encore (une date, un prix), il laisse « TODO », et une campagne qui contient « TODO » ne part pas.
 * Mêmes règles que le site : aucune promesse d'effet, aucun avis, aucun chiffre de ventes (scripts/gate.sh passe ici).
 * `{site}` est remplacé par l'adresse du site ; `{code}` et `{lot}` par le code et le lot de chaque gagnant du ticket,
 * `{coupon}` (seul dans son paragraphe) par les deux dans le coupon de l'e-mail du ticket.
 * `visual` : l'image au-dessus du titre (CAMPAIGN_VISUALS, lib/notify/templates.ts ; 2026-12-25, à la place du bouffon).
 */
export type CampaignTemplate = {
  key: string; name: string; when: string; audience: Audience; filters?: Filters; visual: CampaignVisual;
  subject: string; preheader: string; title: string; body: string; cta_label: string; cta_url: string;
};

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    key: "sortie", name: "Sortie · liste d'attente", when: "Le jour de l'ouverture, à ceux qui ont demandé à être prévenus.", audience: "waitlist", visual: "sortie",
    subject: "FOOLS : c'est sorti", preheader: "Tu avais demandé à être prévenu.", title: "C'est sorti.",
    body: "Tu avais demandé à être prévenu : le pré-workout FOOLS est en vente depuis aujourd'hui.\n\nTODO : compléter (prix, contenance, livraison) avant d'envoyer.",
    cta_label: "Voir le produit", cta_url: "{site}/produits/pre-workout",
  },
  {
    key: "sortie-ticket", name: "Sortie · le code du ticket", when: "Le jour de l'ouverture, à ceux qui ont gratté un ticket : chacun reçoit son code.", audience: "tickets", filters: { unused: true }, visual: "code",
    subject: "FOOLS : ton code du ticket à gratter", preheader: "C'est sorti, et ton gain t'attend.", title: "Ton code est là.",
    body: "Tu as gratté un ticket sur le site, et tu as gagné.\n\n{coupon}\n\nIl se saisit au moment de payer, dans « Code promo ». Il sert une fois, pendant 30 jours, et se cumule avec le prix du pack.\n\nLe pré-workout FOOLS est en vente depuis aujourd'hui.",
    cta_label: "Utiliser mon code", cta_url: "{site}/produits/pre-workout",
  },
  {
    key: "tirage", name: "Tirage au sort · rappel", when: "Pendant les 30 jours du jeu « 1 an de salle », aux clients et aux inscrits.", audience: "all", visual: "tirage",
    // L'espace insécable garde « à gagner » ensemble : sur téléphone, le « à » restait seul en bout de ligne.
    subject: "1 an de salle : le tirage approche", preheader: "Chaque pot acheté = une participation.", title: "1 an de salle, à\u00a0gagner.",
    body: "Chaque pot acheté sur le site vaut une participation au tirage au sort : un an d'abonnement dans la salle de ton choix.\n\nLe jeu se termine le TODO (date de fin, affichée sur la fiche produit).\n\nLe règlement est sur le site.",
    cta_label: "Voir le tirage", cta_url: "{site}/produits/pre-workout#tirage",
  },
  {
    key: "pack", name: "Clients · le pack de 2", when: "À ceux qui n'ont commandé qu'une fois, un mois après.", audience: "customers", filters: { orders: "1", last: "30+" }, visual: "pack",
    subject: "Le deuxième pot coûte moins cher", preheader: "Le pack de 2, sur le site.", title: "Le pack de 2.",
    body: "Tu as déjà commandé un pot. En pack de 2, le deuxième est moins cher, et la livraison est offerte.\n\nTODO : vérifier les prix du jour sur la fiche avant d'envoyer.",
    cta_label: "Voir le pack", cta_url: "{site}/produits/pre-workout",
  },
];

export const getCampaignTemplate = (key: string) => CAMPAIGN_TEMPLATES.find((t) => t.key === key) ?? null;
