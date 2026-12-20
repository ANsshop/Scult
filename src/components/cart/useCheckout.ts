"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useCart } from "./CartProvider";
import { checkPromoAction, startCheckoutAction } from "@/lib/orders/actions";
import { SHIPPABLE_COUNTRY_CODES, shippingCentsFor } from "@/lib/shipping";
import { vatCents } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/client";
import { currentVisit } from "@/lib/track/session";

/** Le nom de chaque pays livré, en français : l'affichage le passe par `t`. */
export const COUNTRY_NAMES: Record<string, string> = { FR: "France", BE: "Belgique", LU: "Luxembourg", DE: "Allemagne", NL: "Pays-Bas", IT: "Italie", ES: "Espagne", AT: "Autriche", PT: "Portugal", IE: "Irlande", SE: "Suède", DK: "Danemark", FI: "Finlande", PL: "Pologne", GR: "Grèce", CZ: "Tchéquie" };

/** Le message d'un appel serveur qui n'a pas abouti (réseau coupé, erreur du serveur) ; traduit dans lib/i18n/en/shop.ts. */
const FAILED = "Une erreur est survenue. Réessaie.";

/**
 * Les deux appels au serveur, sans jamais lever d'erreur : dans une transition, React renverrait l'erreur à la
 * frontière d'erreur, et le tiroir est monté dans le gabarit de tout le site.
 */
const safeCheckPromo = (input: Parameters<typeof checkPromoAction>[0]) => checkPromoAction(input).catch(() => ({ ok: false as const, error: FAILED }));
const safeStartCheckout = (input: Parameters<typeof startCheckoutAction>[0]) => startCheckoutAction(input).catch(() => ({ ok: false as const, error: FAILED }));

/** Le code gagné au ticket à gratter (components/site/ScratchTicket.tsx). */
const WON_KEY = "fools-promo";

/**
 * Le pays de livraison : un seul pour toute la page (le tiroir et la page /checkout sont montés ensemble sur
 * /checkout), gardé d'une visite à l'autre. Côté serveur, et au premier rendu, la France.
 */
const COUNTRY_KEY = "fools-pays";
const countryStore = (() => {
  let value: string | null = null;
  const listeners = new Set<() => void>();
  return {
    get() {
      if (value === null) {
        try { const saved = localStorage.getItem(COUNTRY_KEY); value = saved && SHIPPABLE_COUNTRY_CODES.includes(saved) ? saved : "FR"; } catch { value = "FR"; }
      }
      return value;
    },
    server: () => "FR",
    set(code: string) {
      value = code;
      try { localStorage.setItem(COUNTRY_KEY, code); } catch { /* plein ou bloqué */ }
      listeners.forEach((fn) => fn());
    },
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
})();

/**
 * Le passage en caisse, commun au tiroir du panier et à la page /checkout (2026-12-20) : pays de livraison, code promo
 * vérifié par le serveur, estimation du total avec les mêmes chiffres que le serveur (le montant facturé vient du
 * socle), puis la redirection vers Stripe.
 *
 * `active` : le panier est à l'écran (tiroir ouvert, page de commande). On relit alors le code du ticket — il a pu être
 * gagné pendant la visite — et on le vérifie tout seul, pour que la remise s'affiche sans clic ; jamais en arrière-plan.
 */
export function useCheckout({ vatRate, active }: { vatRate: number; active: boolean }) {
  const { items, subtotalCents } = useCart();
  const { lang } = useI18n();
  const country = useSyncExternalStore(countryStore.subscribe, countryStore.get, countryStore.server);
  const setCountry = countryStore.set;
  const [promo, setPromoState] = useState("");
  const [won, setWon] = useState<string | null>(null);
  // Le dernier code accepté par le serveur : il suit les changements du panier et du pays (revérifié tout seul).
  const [okCode, setOkCode] = useState<string | null>(null);
  // Le client a touché au champ : le code du ticket ne s'applique plus tout seul (sauf s'il en gagne un nouveau).
  const [touched, setTouched] = useState(false);

  // Un code nouveau (gagné pendant la visite) prend place dans le champ, sans écraser un code déjà saisi ; un code déjà
  // connu que le client a retiré ne revient pas.
  useEffect(() => {
    if (!active) return;
    let code: string | undefined;
    try { code = localStorage.getItem(WON_KEY)?.trim().toUpperCase() || undefined; } catch { /* stockage indisponible */ }
    if (code && code !== won) { setWon(code); setTouched(false); setPromoState((p) => p || code); }
  }, [active, won]);

  // Le code vérifié par le serveur et sa remise ; ne vaut plus dès que le code, le pays ou le panier change.
  const [applied, setApplied] = useState<{ key: string; code: string; discountCents: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [checking, check] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [paying, startPaying] = useTransition();
  // Après le feu vert du serveur, le temps que la page de Stripe arrive : le bouton reste pris (pas de seconde session).
  const [redirecting, setRedirecting] = useState(false);
  useEffect(() => {
    // Retour arrière depuis Stripe : la page revient du cache du navigateur, le bouton doit redevenir cliquable.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) setRedirecting(false); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const code = promo.trim();
  const cartKey = `${country}|${code}|${items.map((i) => `${i.sku}x${i.quantity}`).join(",")}`;
  // L'état du panier au moment où une réponse arrive : une réponse à une question périmée est ignorée.
  const keyRef = useRef(cartKey);
  useEffect(() => { keyRef.current = cartKey; }, [cartKey]);
  const valid = applied?.key === cartKey ? applied : null;
  const discountCents = valid?.discountCents ?? 0;
  const lines = useCallback(() => items.map((i) => ({ sku: i.sku, quantity: i.quantity })), [items]);

  // Toute saisie oublie la réponse précédente : retaper un code retiré ne doit pas le réappliquer sans clic.
  const setPromo = useCallback((value: string) => { setPromoState(value.toUpperCase()); setPromoError(null); setApplied(null); setOkCode(null); setTouched(true); }, []);

  const applyPromo = useCallback(() => {
    if (!code) return;
    const key = cartKey;
    setPromoError(null);
    check(async () => {
      const r = await safeCheckPromo({ countryCode: country, items: lines(), promoCode: code });
      if (keyRef.current !== key) return;
      if (r.ok) { setApplied({ key, code: r.code, discountCents: r.discountCents }); setOkCode(code); }
      else { setApplied(null); setPromoError(r.error); }
    });
  }, [code, country, cartKey, lines]);

  // Le code du ticket, et un code déjà accepté, se revérifient tout seuls, une fois par état du panier. Le code du
  // ticket refusé (expiré, déjà servi) reste dans le champ sans message : le client n'a rien demandé, et rien ne
  // l'empêche de payer. Un code tapé et accepté, puis refusé pour le nouveau panier, dit pourquoi.
  const autoTried = useRef<string | null>(null);
  const auto = !!code && ((code === won && !touched) || code === okCode);
  useEffect(() => {
    if (!active || !auto || items.length === 0 || valid || checking || autoTried.current === cartKey) return;
    const key = cartKey;
    const typed = code === okCode;
    autoTried.current = key;
    check(async () => {
      const r = await safeCheckPromo({ countryCode: country, items: lines(), promoCode: code });
      if (keyRef.current !== key) return;
      if (r.ok) setApplied({ key, code: r.code, discountCents: r.discountCents });
      else if (typed) { setOkCode(null); setPromoError(r.error); }
    });
  }, [active, auto, code, won, items.length, valid, checking, cartKey, country, lines]);
  // Pendant cette revérification (ou juste avant qu'elle parte), la pastille du code reste affichée, sans montant,
  // plutôt que de rouvrir le champ une fraction de seconde.
  const rechecking = active && auto && items.length > 0 && !valid && (checking || autoTried.current !== cartKey);

  const shipping = shippingCentsFor(country, subtotalCents - discountCents);
  const base = subtotalCents - discountCents + (shipping?.cents ?? 0);
  const vat = vatCents(base, vatRate);

  const pay = useCallback(() => {
    const key = cartKey;
    setError(null);
    startPaying(async () => {
      // Le code part s'il est vérifié. Saisi et pas encore vérifié : on le vérifie d'abord, et un refus se dit à côté
      // du champ, sans payer. Le code du ticket, lui, ne bloque jamais : refusé, on paie sans.
      let promoCode: string | undefined = valid?.code;
      if (code && !valid) {
        const r = await safeCheckPromo({ countryCode: country, items: lines(), promoCode: code });
        if (r.ok) { setApplied({ key, code: r.code, discountCents: r.discountCents }); promoCode = r.code; }
        else if (code !== won || touched) { if (keyRef.current === key) { setApplied(null); setPromoError(r.error); } return; }
      }
      // La visite en cours part avec la commande : c'est ce qui dit à l'admin d'où elle vient (nul si le navigateur refuse le suivi).
      const r = await safeStartCheckout({ countryCode: country, items: lines(), promoCode, lang, visit: currentVisit() ?? undefined });
      if (r.ok) { setRedirecting(true); window.location.href = r.url; }
      else setError(r.error);
    });
  }, [valid, code, won, touched, country, cartKey, lines, lang]);

  return {
    country, setCountry,
    promo, setPromo, applyPromo, checking, rechecking, promoError, applied: valid, discountCents,
    shipping, vatCents: vat, totalCents: base + vat,
    pay, paying: paying || redirecting, error,
  };
}

export type Checkout = ReturnType<typeof useCheckout>;
