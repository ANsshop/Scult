/**
 * Le ticket à gratter (demandé le 2026-12-04) : à son arrivée, le visiteur gratte un ticket et gagne un coupon.
 *
 * Les lots et leurs probabilités sont ICI et nulle part ailleurs : le tirage (lib/store/tickets.ts), le ticket
 * (components/site/ScratchTicket.tsx) et le règlement publié (/jeu) lisent ce fichier. Changer un chiffre ici
 * change donc aussi le règlement — c'est voulu : les chances affichées sont les vraies.
 *
 * Décidé avec le fondateur : tout le monde gagne au moins −5 % ; un seul lot par ticket, le meilleur ;
 * le pot offert l'est pour un pot acheté ; les remises se cumulent avec le prix du pack ; il faut laisser son
 * adresse e-mail pour recevoir le code, et il n'y a qu'un ticket par adresse.
 */
export type Prize = "p5" | "p20" | "pot";

/** Chances sur 1 000 tickets. Le reste (942) gagne `p5`. */
export const ODDS: Record<Exclude<Prize, "p5">, number> = { pot: 8, p20: 50 };

/** Le lot d'un tirage : `n` est un entier au hasard de 0 à 999. */
export function prizeOf(n: number): Prize {
  if (n < ODDS.pot) return "pot";
  if (n < ODDS.pot + ODDS.p20) return "p20";
  return "p5";
}

/** « 0,8 % », « 5 % », « 94,2 % » : la chance d'un lot, telle qu'on l'écrit dans le règlement. */
export function chanceOf(prize: Prize): string {
  const n = prize === "p5" ? 1000 - ODDS.pot - ODDS.p20 : ODDS[prize];
  return `${String(n / 10).replace(".", ",")} %`;
}

export const PRIZES: Record<Prize, { big: string; small: string; line: string; codePrefix: string; discount: { type: "percent" | "free_pot"; value: number } }> = {
  p5: { big: "−5 %", small: "sur ta commande", line: "−5 % sur toute la commande", codePrefix: "FOOLS5", discount: { type: "percent", value: 5 } },
  p20: { big: "−20 %", small: "sur ta commande", line: "−20 % sur toute la commande", codePrefix: "FOOLS20", discount: { type: "percent", value: 20 } },
  pot: { big: "1 pot offert", small: "pour un pot acheté", line: "un pot offert pour un pot acheté", codePrefix: "POT", discount: { type: "free_pot", value: 1 } },
};

/** Le nom interne des codes créés par le ticket : c'est à lui que l'admin les reconnaît. */
export const TICKET_PROMO_LABEL = "Ticket à gratter";
/** Durée de validité d'un code, en jours : à partir du gain si la boutique vend, à partir de son ouverture sinon. */
export const VALID_DAYS = 30;
/**
 * Depuis une même connexion : pas plus de tickets que ça sur la période. C'était 3 (un foyer, un bureau) : on pouvait
 * alors réclamer son lot, rouvrir le site dans un autre navigateur et regratter (2026-12-08 : « l'utilisateur peut
 * retenter sa chance s'il change de navigateur »). Un seul, donc : le cookie retrouve le ticket dans son navigateur,
 * l'empreinte de connexion le retrouve dans les autres.
 */
export const MAX_PER_VISITOR = 1;
export const WINDOW_DAYS = 30;

export const TICKET = {
  path: "/jeu",
  eyebrow: "Ticket à gratter",
  /** Le titre en deux morceaux : le premier en blanc, le second en rose (condensé italique, comme le hero). */
  title: ["Gratte.", "Tu gagnes à tous les coups."],
  titleWon: ["Bien joué.", "C'est gagné."],
  /** Plus de ticket pour cette connexion, ou ticket pas chargé : rien n'y est promis. */
  titleLimit: ["Plus de ticket.", "Un seul par personne."],
  titleError: ["Bouche fermée.", "Pour l'instant."],
  /** La bande collée sur la bouche fermée, quand le ticket de cette connexion est déjà gratté. */
  scratched: "Déjà gratté",
  loadError: "Le ticket n'a pas pu être chargé. Referme et réessaie.",
  yourCode: "Ton code",
  toWin: "À gagner",
  jackpot: "Le gros lot",
  scratch: "Gratte ici",
  skip: "Tout gratter d'un coup",
  won: "Tu as gagné",
  emailLabel: "Ton e-mail, pour recevoir le code",
  submit: "Recevoir mon code",
  consent: "Tu reçois ton code et l'e-mail de sortie, rien d'autre. Un ticket par personne.",
  rules: "Règlement",
  tab: "Ton ticket",
  played: "Un ticket a déjà été gratté depuis cette connexion : un seul par personne.",
  close: "Fermer",
};
