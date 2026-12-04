/** Une seule liste : la page /faq et son JSON-LD FAQPage lisent la même source. */
import FORMULE from "./cri-formule.json";

export type FaqItem = { question: string; answer: string };

/** La composition, écrite à partir de cri-formule.json : la réponse suit la recette. */
const g = (q: string) => q.replace(/^(\d+) 000 mg$/, "$1 g").replace(/^(\d) (\d)00 mg$/, "$1,$2 g");
const ACTIFS = FORMULE.actifs.map((a) => `${a.nom.charAt(0).toLowerCase()}${a.nom.slice(1)} ${g(a.quantite)}`).join(", ").replace(/^l-/, "L-").replace(/, l-/g, ", L-");
const FOCUS = FORMULE.complexe.ingredients.map((a) => `${a.nom} ${a.quantite}`).join(", ");

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Qu'est-ce qu'il y a dans FOOLS ?",
    answer:
      `Par dose de ${FORMULE.dose} : ${ACTIFS}, et un complexe Focus de ${FORMULE.complexe.quantite} (${FOCUS}). Avec édulcorant. Le pot fait ${FORMULE.poids}, soit ${FORMULE.doses} doses.`,
  },
  {
    question: "FOOLS est-il compatible avec la compétition ?",
    answer:
      "On ne vous le garantit pas. La formule contient des stimulants (caféine, théacrine) et des extraits de plantes. Si vous êtes soumis aux contrôles antidopage, vérifiez chaque ingrédient sur la Liste des interdictions de l'Agence mondiale antidopage et le règlement de votre fédération avant d'en prendre.",
  },
  {
    question: "Quels goûts existent pour FOOLS ?",
    answer:
      "Un seul goût pour l'instant : fraise piquante. Le pack de 2 réunit deux pots de ce goût.",
  },
  {
    question: "Combien de caféine dans FOOLS, et pour qui est-ce déconseillé ?",
    answer:
      `Environ ${FORMULE.cafeineTotale} par dose : ${FORMULE.cafeineDetail}. C'est une dose très forte, l'équivalent de six à sept expressos, au-dessus des repères de l'Autorité européenne de sécurité des aliments pour un adulte en bonne santé (200 mg en une prise, 400 mg par jour). Une dose par jour maximum, et une demi-dose les premières prises. FOOLS est réservé à l'adulte et déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. Ne l'associez pas à d'autres sources de caféine ou de stimulants, et demandez l'avis d'un professionnel de santé en cas d'hypertension, de trouble cardiaque ou de traitement médical.`,
  },
  {
    question: "Pourquoi ça picote après avoir pris FOOLS ?",
    answer:
      "La bêta-alanine peut provoquer des picotements passagers sur la peau, et la capsaïcine une sensation de chaleur. Les premières prises, commencez par une demi-dose.",
  },
  {
    question: "Qu'est-ce que FOOLS apporte à l'entraînement ?",
    answer:
      `Des ingrédients à dose connue, pas une promesse. Par dose : 8 g de citrulline, 3,2 g de bêta-alanine, 1 g de tyrosine, 400 mg de théanine, ${FORMULE.cafeineTotale} de caféine et un complexe Focus de ${FORMULE.complexe.quantite}. Aucun de ces ingrédients ne porte d'allégation de santé autorisée dans l'Union européenne : on n'écrit donc pas ce qu'ils « font ». Le détail, ligne par ligne, est sur la page La formule.`,
  },
  {
    question: "Quels sont les délais et tarifs de livraison ?",
    answer:
      "France : 5,90 € (2–4 jours ouvrés). Belgique, Luxembourg, Allemagne, Pays-Bas, Italie, Espagne, Autriche : 8,90 € (3–6 jours ouvrés). Reste de l'Europe : 12,90 € (4–8 jours ouvrés). La livraison est offerte dès 60 € d'achat.",
  },
  {
    question: "Puis-je retourner un pot ?",
    answer:
      "Oui, sous 14 jours après réception, tant que le pot est scellé (opercule intact). Pour des raisons d'hygiène, un pot ouvert ne peut pas être repris. Écrivez-nous avec votre référence de commande.",
  },
  {
    question: "Quels moyens de paiement acceptez-vous ?",
    answer:
      "Carte bancaire, Apple Pay et Google Pay, via Stripe. Vos données bancaires ne transitent jamais par nos serveurs.",
  },
  {
    question: "Où sont fabriqués les produits ?",
    answer:
      "Dans l'Union européenne, en façonnage chez un fabricant certifié. Chaque lot est numéroté sur le pot (LOT 001 pour la première série) et le tableau nutritionnel est imprimé au dos.",
  },
];
