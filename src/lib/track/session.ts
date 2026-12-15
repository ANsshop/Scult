import { readArrival, type Attribution } from "./attribution";

/**
 * La visite en cours, côté navigateur : son identifiant et sa provenance, gardés dans l'onglet (sessionStorage) et
 * oubliés à sa fermeture. Lus par la mesure d'audience (components/site/Suivi.tsx) et par le paiement
 * (components/cart/CheckoutForm.tsx), qui les joint à la commande.
 *
 * Rien n'est lu ni écrit si le navigateur demande à ne pas être suivi : `currentVisit()` rend alors `null`.
 */
const SID = "scult_sid";
const ARRIVAL = "fools_arrivee";

export type Visit = { sid: string; device: "mobile" | "desktop" } & Attribution;

export function currentVisit(): Visit | null {
  if (typeof window === "undefined") return null;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl || nav.webdriver) return null;
  try {
    const sid = sessionStorage.getItem(SID) ?? crypto.randomUUID();
    const kept = sessionStorage.getItem(ARRIVAL);
    const arrival: Attribution = kept ? JSON.parse(kept) : readArrival(window.location.search, document.referrer, window.location.hostname, window.location.pathname);
    sessionStorage.setItem(SID, sid);
    if (!kept) sessionStorage.setItem(ARRIVAL, JSON.stringify(arrival));
    return { ...arrival, sid, device: window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop" };
  } catch {
    return null; // stockage bloqué : pas de mesure
  }
}
