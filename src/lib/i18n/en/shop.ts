import { enWhen } from "./common";
import type { Rule } from "./index";

/**
 * Dictionnaire anglais — partie « shop » : le tiroir du panier, la page de paiement, la page de remerciement,
 * le ticket à gratter et le règlement des jeux. Clé : le texte français exact du code. Voir lib/i18n/core.ts.
 *
 * Les messages rendus par le serveur (lib/ticket/actions.ts, lib/orders/actions.ts, lib/orders/pricing.ts,
 * lib/store/promos.ts, lib/store/orders.ts) sont ici aussi : ces fichiers répondent en français, et le composant
 * qui affiche la réponse la passe par `t`. Changer un message là-bas demande donc de changer sa clé ici.
 *
 * Le règlement (/jeu → /en/rules) est un texte légal : traduit phrase pour phrase, mêmes chances, mêmes
 * conditions, rien d'ajouté ni de retiré. Les chiffres ne sont pas recopiés : les règles les reprennent du français.
 */
export const SHOP: Record<string, string> = {
  // ── le tiroir du panier (components/cart/CartDrawer.tsx, CartCount.tsx)
  "Fermer le panier": "Close cart",
  "article": "item",
  "articles": "items",
  "article(s)": "item(s)",
  "Ton panier est vide.": "Your cart is empty.",
  "Retirer": "Remove",
  "Ajoute un 2ᵉ pot.": "Add a 2nd tub.",
  "Ajoute un autre pot.": "Add another tub.",
  "Goût du 2ᵉ pot": "Flavour of the 2nd tub",
  "2ᵉ pot": "2nd tub",
  "Passer au pack": "Switch to the pack",
  "Sous-total": "Subtotal",
  "Tu économises": "You save",
  "Livraison": "Shipping",
  "Offerte": "Free",
  // le paiement depuis le tiroir (2026-12-20)
  "Payer": "Pay",
  "Diminuer la quantité": "Decrease quantity",
  "Augmenter la quantité": "Increase quantity",
  "Ton panier = 1 participation.": "Your cart = 1 entry.",
  "Retour sous 14 jours après réception, pot scellé.": "Returns within 14 days of delivery, tub still sealed.",

  // ── la page de paiement (app/checkout/page.tsx, components/cart/CheckoutForm.tsx)
  "Commande": "Order",
  "Presque fini.": "Almost done.",
  "Paiement annulé. Ton panier est conservé.": "Payment cancelled. Your cart is still here.",
  "Pays de livraison": "Shipping country",
  "Code promo": "Promo code",
  "Optionnel": "Optional",
  "Appliquer": "Apply",
  "Total": "Total",
  "Redirection…": "Redirecting…",
  "Payer avec Stripe": "Pay with Stripe",
  "Adresse et paiement sont saisis sur la page sécurisée Stripe. CB, Apple Pay, Google Pay.": "You enter your address and payment details on Stripe's secure page. Card, Apple Pay, Google Pay.",
  // les pays livrés et les zones de port (lib/shipping.ts)
  "France": "France",
  "Belgique": "Belgium",
  "Luxembourg": "Luxembourg",
  "Allemagne": "Germany",
  "Pays-Bas": "Netherlands",
  "Italie": "Italy",
  "Espagne": "Spain",
  "Autriche": "Austria",
  "Portugal": "Portugal",
  "Irlande": "Ireland",
  "Suède": "Sweden",
  "Danemark": "Denmark",
  "Finlande": "Finland",
  "Pologne": "Poland",
  "Grèce": "Greece",
  "Tchéquie": "Czechia",
  "Europe proche": "Nearby Europe",
  "Reste de l'Europe": "Rest of Europe",

  // ── les réponses du serveur au paiement (lib/orders/actions.ts, lib/orders/pricing.ts)
  "Panier invalide. Recharge la page.": "Invalid cart. Reload the page.",
  "La boutique n'est pas encore ouverte. Inscris-toi sur la fiche du produit pour être prévenu à la sortie.": "The shop isn't open yet. Sign up on the product page to get notified at launch.",
  "Impossible d'ouvrir le paiement.": "Couldn't open the payment page.",
  "Une erreur est survenue. Réessaie.": "Something went wrong. Try again.",
  "Saisis un code promo.": "Enter a promo code.",
  "Ce code promo n'apporte pas de remise sur ce panier.": "This promo code gives no discount on this cart.",
  "Impossible de vérifier ce code pour l'instant. Réessaie.": "We can't check this code right now. Try again.",
  "Panier vide.": "Empty cart.",
  "Nous ne livrons pas encore ce pays.": "We don't ship to this country yet.",
  // … et pourquoi un code promo est refusé (lib/store/promos.ts, lib/store/orders.ts)
  "Ce code promo n'existe pas.": "This promo code doesn't exist.",
  "Ce code promo n'est plus actif.": "This promo code is no longer active.",
  "Ce code promo n'est pas encore valable.": "This promo code isn't valid yet.",
  "Ce code promo a expiré.": "This promo code has expired.",
  "Ce code promo a déjà été utilisé le nombre de fois prévu.": "This promo code has already been used the maximum number of times.",
  "Ton pot offert : ajoute un deuxième pot au panier, il passe à 0 €.": "Your free tub: add a second tub to your cart and it drops to €0.",

  // ── la page de remerciement (app/checkout/merci/page.tsx)
  "Le bouffon applaudit, de la magnésie plein les mains, dans le sous-sol": "The jester claps, hands covered in chalk, down in the basement",
  "Merci.": "Thanks.",
  "Presque là.": "Almost there.",
  "Paiement confirmé. La confirmation arrive": "Payment confirmed. Your confirmation is on its way",
  " à ": " to ",
  "Expédition sous 24 h ouvrées.": "Ships within 24 working hours.",
  "Le paiement est en cours de confirmation. Vous recevrez un e-mail dès qu'il sera validé.": "Your payment is being confirmed. You'll get an email as soon as it goes through.",
  "Retour à l'accueil": "Back to home",

  // ── le ticket à gratter (lib/content/ticket.ts, components/site/ScratchTicket.tsx)
  "Ticket à gratter": "Scratch card",
  "Gratte.": "Scratch.",
  "Tu gagnes à tous les coups.": "You win every time.",
  "Bien joué.": "Nice one.",
  "C'est gagné.": "You won.",
  "À gagner": "Up for grabs",
  "Le gros lot": "The jackpot",
  "Gratte ici": "Scratch here",
  "Tout gratter d'un coup": "Scratch it all at once",
  "Tu as gagné": "You won",
  "Ton e-mail, pour recevoir le code": "Your email, to get the code",
  "Recevoir mon code": "Get my code",
  "Tu reçois ton code et l'e-mail de sortie, rien d'autre. Un ticket par personne.": "You get your code and the launch email, nothing else. One card per person.",
  "Règlement": "Rules",
  "Ton ticket": "Your card",
  "Un ticket a déjà été gratté depuis cette connexion : un seul par personne.": "A card has already been scratched from this connection: one per person.",
  "toi@exemple.fr": "you@example.com",
  "Offert": "Free",
  "Le ticket n'a pas pu être chargé. Referme et réessaie.": "The card couldn't load. Close it and try again.",
  // les mentions décoratives de la fenêtre (piste « Le fanzine ») : souche, fabrication, tampon et son anneau
  "Série 001 · N° 000 001": "Series 001 · No. 000 001",
  "Tiré à la photocopieuse": "Run off on a photocopier",
  "Collé main · série 001": "Glued by hand · series 001",
  "GAGNÉ": "WON",
  "FOOLS · SÉRIE 001 · N° 000 001 ·": "FOOLS · SERIES 001 · NO. 000 001 ·",
  "Ton gain est réservé : le code arrive par e-mail.": "Your prize is reserved: the code is coming by email.",
  // les lots (les « −5 % » et « −20 % » seuls n'ont que leur format à changer : core.ts s'en charge)
  "sur ta commande": "off your order",
  "1 pot offert": "1 free tub",
  "pour un pot acheté": "when you buy one",
  "−5 % sur toute la commande": "5% off your whole order",
  "−20 % sur toute la commande": "20% off your whole order",
  "un pot offert pour un pot acheté": "one free tub when you buy one",
  // les réponses du serveur au ticket (lib/ticket/actions.ts)
  "C'est noté.": "Noted.",
  "Cette adresse e-mail n'est pas valide.": "That email address isn't valid.",
  "Les tickets ne sont pas encore ouverts : reviens à la mise en ligne.": "Scratch cards aren't open yet: come back when the site goes live.",
  "Ton ticket n'a pas été retrouvé. Recharge la page et gratte à nouveau.": "We couldn't find your card. Reload the page and scratch again.",
  "Cette adresse a déjà un ticket : un seul par personne.": "That address already has a card: one per person.",
  "Ce ticket a déjà été réclamé avec une autre adresse.": "This card has already been claimed with another address.",
  "C'est ton code. Il sera déjà saisi au moment de payer.": "That's your code. It'll already be filled in at checkout.",
  "C'est ton code, il est aussi parti par e-mail. Il sera déjà saisi au moment de payer.": "That's your code, and we've emailed it to you too. It'll already be filled in at checkout.",
  "Le ticket n'a pas pu être enregistré. Réessaie dans un instant.": "We couldn't save your card. Try again in a moment.",

  // ── le règlement des jeux (app/jeu/page.tsx, components/site/LegalPage.tsx)
  "mis à jour": "updated",
  "décembre 2026": "December 2026",
  "Le ticket à gratter": "The scratch card",
  "Les lots et les chances": "Prizes and odds",
  "Chaque ticket gagne un lot, et un seul. Le lot est tiré au hasard par notre serveur à l'ouverture du ticket, avant que vous ne le grattiez ; gratter le révèle, sans le changer.": "Every card wins a prize, and only one. The prize is drawn at random by our server when the card opens, before you scratch it; scratching reveals it without changing it.",
  "Le pot offert l'est pour un pot acheté : avec deux pots au panier, le deuxième passe à 0 €.": "The free tub comes with a tub you buy: with two tubs in your cart, the second one drops to €0.",
  "Recevoir son gain": "Getting your prize",
  "Utiliser son code": "Using your code",
  "Vos données": "Your data",
  "Ce que nous gardons, et pourquoi, est décrit sur la page ": "What we keep, and why, is described on the page ",
  "Fin du jeu": "End of the game",
  "Tirage au sort : un an de salle": "Prize draw: one year of gym membership",
  "Participer": "How to enter",
  " : chaque pot acheté sur le site pendant le jeu vaut une chance (un pack de deux pots en vaut deux). L'inscription est automatique, à l'adresse e-mail de la commande. Une commande annulée, retournée ou remboursée en entier ne participe pas.": ": every tub bought on the site during the game is worth one entry (a pack of two tubs is worth two). You are entered automatically, under the email address of the order. An order that is cancelled, returned or refunded in full does not take part.",
  "Le lot": "The prize",
  "Le tirage": "The draw",
  "Qui peut jouer": "Who can play",
  " : toute personne majeure qui commande depuis un pays où la boutique livre, sous réserve que la loi de son pays l'autorise.": ": anyone of legal age who orders from a country the shop delivers to, provided the law of their country allows it.",
};

/** Un prix tel que `money` l'écrit en anglais : « €83.30 », « €600 », « €1,200 ». */
const EUR = "€\\d[\\d,]*(?:\\.\\d{2})?";

/**
 * Une phrase à trous : chaque « {} » tient la place d'une valeur calculée (un chiffre, un prix, le nom du site).
 * Rend l'expression régulière qui reconnaît la phrase entière, une parenthèse par trou.
 */
const phrase = (text: string) => new RegExp(`^${text.split("{}").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.+?)")}$`);

export const SHOP_RULES: Rule[] = [
  // ── le tiroir du panier
  [/^Pack de (\d+)$/, "$1-pack"],
  [new RegExp(`^(${EUR}) au lieu de (${EUR}) : tu économises (${EUR})(, et la livraison est offerte)?\\.$`), (_m, price, full, saving, free) => `${price} instead of ${full}: you save ${saving}${free ? ", and you get free shipping" : ""}.`],
  [new RegExp(`^Plus que (${EUR}) pour la livraison offerte\\.$`), "Only $1 to go for free shipping."],
  [/^Ton panier = (\d+) participations\.$/, "Your cart = $1 entries."],
  [/^Et (\d+) participations au tirage\.$/, "And $1 entries in the prize draw."],
  [/^−(\d+) % sur le 2ᵉ pot$/, "$1% off the 2nd tub"],
  [/^Livraison en (\d+)–(\d+) jours ouvrés$/, "Delivery in $1–$2 business days"],

  // ── la page de paiement
  [new RegExp(`^Code (\\S+) appliqué : −(${EUR})$`), "Code $1 applied: −$2"],
  [/^TVA ([\d.,]+) %$/, "VAT $1%"],
  // lib/store/promos.ts : le montant y est écrit à la française (« 60 € », « 59,90 € »)
  [/^Ce code promo demande (\d+)(?:,(\d{2}))? € d'achat au minimum\.$/, (_m, euros, cents) => `This promo code requires a minimum purchase of €${euros}${cents ? `.${cents}` : ""}.`],

  // ── le ticket à gratter
  [/^Ton gain est réservé : le code arrive par e-mail le jour de la sortie \((.+)\)\.$/, (_m, when) => `Your prize is reserved: the code is coming by email on launch day (${enWhen(when)}).`],
  // lib/ticket/actions.ts
  [/^C'est réservé\. Ton code arrive par e-mail le jour de la sortie \((.+)\)\.$/, (_m, when) => `It's reserved. Your code is coming by email on launch day (${enWhen(when)}).`],

  // ── le règlement des jeux : le ticket à gratter
  [phrase("{} propose à chaque visiteur de son site un ticket à gratter. Le jeu est gratuit et sans obligation d'achat : gratter le ticket ne coûte rien et n'engage à rien. Il est réservé aux personnes majeures."),
    (_m, site) => `${site} offers every visitor to its website a scratch card. The game is free and no purchase is necessary: scratching the card costs nothing and commits you to nothing. It is reserved for people of legal age.`],
  // « 0,8 % », « 5 % », « 94,2 % » (chanceOf, lib/content/ticket.ts) : les chances sont celles du français, au format anglais
  [/^ : (\d+)(?:,(\d+))? % des tickets\.$/, (_m, whole, tenths) => `: ${whole}${tenths ? `.${tenths}` : ""}% of cards.`],
  // (« 1 ticket » ou « 3 tickets » : le « s » est facultatif, d'où le motif retouché à la main)
  [new RegExp(phrase("Le gain prend la forme d'un code promo personnel, envoyé à l'adresse e-mail que vous indiquez après avoir gratté. Un ticket par personne : une adresse e-mail ne peut réclamer qu'un gain (les variantes d'une même adresse comptent pour une seule), et une même connexion ne peut pas gratter plus de {} TICKETS en {} jours.").source.replace("TICKETS", "tickets?")),
    (_m, max, days) => `The prize takes the form of a personal promo code, sent to the email address you give after scratching. One card per person: an email address can claim only one prize (variants of the same address count as one), and a single internet connection cannot scratch more than ${max} card${max === "1" ? "" : "s"} in ${days} days.`],
  [phrase("Le code se saisit au moment de payer. Il sert une fois, pendant {} jours : à partir du jour du gain si la boutique vend déjà, à partir de son ouverture sinon. Il se cumule avec le prix du pack ; il ne se cumule pas avec un autre code promo. Il n'est ni échangeable ni remboursable en argent."),
    (_m, days) => `You enter the code at checkout. It can be used once, for ${days} days: starting from the day you win if the shop is already selling, or from the day it opens otherwise. It can be combined with the pack price; it cannot be combined with another promo code. It cannot be exchanged or redeemed for cash.`],
  [phrase(". Une question, ou une réclamation sur un gain : {}."), (_m, email) => `. A question, or a complaint about a prize: ${email}.`],
  [phrase("{} peut arrêter le jeu ou en changer les lots à tout moment. Les codes déjà gagnés restent valables aux conditions ci-dessus."),
    (_m, site) => `${site} may stop the game or change its prizes at any time. Codes already won remain valid under the conditions above.`],

  // ── le règlement des jeux : le tirage au sort
  [phrase("{} organise un tirage au sort avec obligation d'achat. Il dure {} jours à partir de l'ouverture de la boutique ; la date de fin est affichée sur la fiche du produit dès l'ouverture."),
    (_m, site, days) => `${site} is running a prize draw that requires a purchase. It lasts ${days} days from the day the shop opens; the end date is shown on the product page as soon as the shop opens.`],
  [phrase(" : un an d'abonnement dans la salle de sport choisie par le gagnant, pris en charge jusqu'à {} TTC, sur présentation du contrat ou des factures de la salle. Le lot n'est pas versé en argent sans abonnement, et ne se cède pas."),
    (_m, cap) => `: a one-year membership at the gym chosen by the winner, covered up to ${cap} including all taxes, on presentation of the gym's contract or invoices. The prize is not paid out in cash without a membership, and cannot be transferred.`],
  [phrase(" : un gagnant est tiré au hasard, par un programme, dans les sept jours qui suivent la fin du jeu, avec des suppléants. Le gagnant est prévenu par e-mail ; sans réponse sous {} jours, le lot passe au suppléant suivant."),
    (_m, days) => `: one winner is drawn at random, by a computer program, within the seven days following the end of the game, along with reserve winners. The winner is notified by email; with no reply within ${days} days, the prize goes to the next reserve winner.`],
  [phrase(" : {} gagnants sont tirés au hasard, par un programme, dans les sept jours qui suivent la fin du jeu, avec des suppléants. Le gagnant est prévenu par e-mail ; sans réponse sous {} jours, le lot passe au suppléant suivant."),
    (_m, winners, days) => `: ${winners} winners are drawn at random, by a computer program, within the seven days following the end of the game, along with reserve winners. The winner is notified by email; with no reply within ${days} days, the prize goes to the next reserve winner.`],
  [phrase("Les données utilisées sont celles de la commande ; elles ne servent à rien d'autre pour ce jeu. Une question : {}."),
    (_m, email) => `The data used is the data from the order; it is used for nothing else for this game. A question: ${email}.`],
];
