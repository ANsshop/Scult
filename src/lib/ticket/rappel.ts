import { useSyncExternalStore } from "react";

/**
 * Le rappel du ticket à gratter, hors de sa fenêtre (2026-12-23 : « le ticket à gauche de l'écran est gênant sur
 * téléphone, propose autre chose », puis, devant les pistes : « j'aime bien l'idée du footer et du bouton à côté du
 * panier, faisons les deux »). Sur téléphone, la languette du bord gauche laisse la place à une pilule dans l'en-tête
 * (Header.tsx) et au sourire du pied de page, qui tient la bande à gratter (FooterSmile.tsx).
 *
 * Le ticket (ScratchTicket) est monté une fois, par le gabarit ; l'en-tête et le pied de page le sont par chaque
 * page. Ce petit magasin fait le pont : le ticket y publie « un ticket attend » et la façon de l'ouvrir, les rappels
 * s'y abonnent. Sur le serveur, et tant que le ticket n'a rien publié : rien n'attend.
 */
let attend = false;
let ouvreur: (() => void) | null = null;
const abonnes = new Set<() => void>();

/** Le ticket dit s'il attend (déjà vu une fois, pas encore réclamé, page où il a sa place) et comment l'ouvrir. */
export function publierTicket(v: boolean, ouvrir: (() => void) | null) {
  ouvreur = ouvrir;
  if (v === attend) return;
  attend = v;
  abonnes.forEach((f) => f());
}

/** Ouvre la fenêtre du ticket (sans effet si aucun ticket n'est monté). */
export function ouvrirTicket() {
  ouvreur?.();
}

const sAbonner = (f: () => void) => {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
};
const lire = () => attend;
const jamais = () => false;

/** Un ticket attend-il ? Faux au rendu du serveur et à l'hydratation : les rappels n'apparaissent qu'ensuite. */
export function useTicketAttend() {
  return useSyncExternalStore(sAbonner, lire, jamais);
}
