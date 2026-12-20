"use client";

import { useEffect, useRef } from "react";
import { SHIPPABLE_COUNTRY_CODES } from "@/lib/shipping";
import { useI18n } from "@/lib/i18n/client";
import { COUNTRY_NAMES, type Checkout } from "./useCheckout";

/*
 * Les deux champs du passage en caisse, communs au tiroir du panier et à la page /checkout (2026-12-20).
 * Police à 16 px dans les champs : en dessous, Safari sur iPhone zoome la page au toucher.
 */

export function CountryField({ checkout, className = "" }: { checkout: Checkout; className?: string }) {
  const { t } = useI18n();
  return (
    <label className={`block text-sm ${className}`}>
      <span className="label text-stone">{t("Pays de livraison")}</span>
      <select value={checkout.country} onChange={(e) => checkout.setCountry(e.target.value)} className="input mt-2 !text-base">
        {SHIPPABLE_COUNTRY_CODES.map((c) => <option key={c} value={c}>{COUNTRY_NAMES[c] ? t(COUNTRY_NAMES[c]) : c}</option>)}
      </select>
    </label>
  );
}

/** Le champ de la page /checkout. `id` : unique dans la page (le tiroir y est aussi monté) ; « code-promo », que lit scripts/admin-e2e.mjs. */
export function PromoField({ checkout, id, className = "" }: { checkout: Checkout; id: string; className?: string }) {
  const { t, money } = useI18n();
  const { promo, setPromo, applyPromo, checking, promoError, applied, discountCents } = checkout;
  // Un refus doit se voir, même si le champ est sorti de l'écran quand on clique « Payer ».
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (promoError) status.current?.scrollIntoView({ block: "nearest" }); }, [promoError]);
  return (
    <div className={`block text-sm ${className}`}>
      <label htmlFor={id} className="label text-stone">{t("Code promo")}</label>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          value={promo}
          onChange={(e) => setPromo(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && promo.trim()) { e.preventDefault(); applyPromo(); } }}
          className="input !text-base"
          placeholder={t("Optionnel")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={promoError ? true : undefined}
          aria-describedby={`${id}-etat`}
        />
        <button type="button" onClick={applyPromo} disabled={!promo.trim() || checking} className="label shrink-0 rounded-chip border border-ink/30 px-4 transition-colors hover:border-ink disabled:opacity-40">{checking ? "…" : t("Appliquer")}</button>
      </div>
      <p ref={status} id={`${id}-etat`} aria-live="polite" className="mt-2 min-h-5 text-sm">
        {promoError ? <span className="inline-flex items-start gap-1.5 font-medium"><svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-ruby" fill="currentColor"><path d="M8 1.5a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3a.9.9 0 00-.9.9v3.2a.9.9 0 001.8 0V5.4A.9.9 0 008 4.5zm0 6.1a1 1 0 100 2 1 1 0 000-2z" /></svg>{t(promoError)}</span> : applied && discountCents > 0 ? <span className="font-medium">{t(`Code ${applied.code} appliqué : −${money(discountCents)}`)}</span> : null}
      </p>
    </div>
  );
}

/**
 * Le code promo du tiroir, mis en évidence (2026-12-20, « le code promo dans le panier doit être mis en évidence ») :
 * un cadre rose toujours visible au-dessus du total, plutôt qu'un lien replié en bas de la liste. Une fois le code
 * appliqué, le cadre devient une pastille rose avec la remise, et de quoi le retirer.
 */
export function PromoBox({ checkout, id }: { checkout: Checkout; id: string }) {
  const { t, money } = useI18n();
  const { promo, setPromo, applyPromo, checking, rechecking, promoError, applied, discountCents } = checkout;
  const on = !!applied && discountCents > 0;
  const pill = on || rechecking;
  const status = useRef<HTMLDivElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  // Le client vient de demander l'application : quand la pastille remplace le champ, le focus passe sur « Retirer ».
  const asked = useRef(false);
  const ask = () => { asked.current = true; applyPromo(); };
  useEffect(() => { if (promoError) { asked.current = false; status.current?.scrollIntoView({ block: "nearest" }); } }, [promoError]);
  useEffect(() => { if (on && asked.current) { asked.current = false; undo.current?.focus({ preventScroll: true }); } }, [on]);
  return (
    <div>
      {!pill && (
        <div className="flex items-center gap-2 rounded-chip border-2 border-dashed border-rose bg-rose/[0.07] py-1 pl-3 pr-1 transition-colors focus-within:border-solid focus-within:bg-rose/[0.12]">
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-ruby" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2.5 8.6V3.2c0-.4.3-.7.7-.7h5.4l5 5a1 1 0 010 1.4l-4.6 4.6a1 1 0 01-1.4 0z" strokeLinejoin="round" /><circle cx="5.6" cy="5.6" r="1.1" fill="currentColor" stroke="none" /></svg>
          <label htmlFor={id} className="sr-only">{t("Code promo")}</label>
          <input
            id={id}
            value={promo}
            onChange={(e) => setPromo(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && promo.trim()) { e.preventDefault(); ask(); } }}
            placeholder={t("Code promo")}
            className="h-10 min-w-0 flex-1 bg-transparent !text-base font-medium uppercase tracking-wide outline-none placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-stone"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={promoError ? true : undefined}
            aria-describedby={`${id}-etat`}
          />
          <button type="button" onClick={ask} disabled={!promo.trim() || checking} className="label h-9 shrink-0 rounded-full bg-ink px-4 !text-[0.7rem] font-bold text-white transition-opacity disabled:opacity-35">{checking ? "…" : t("Appliquer")}</button>
        </div>
      )}
      <div ref={status} id={`${id}-etat`} aria-live="polite">
        {pill ? (
          // Le code en gras et la remise, sur une ligne même à 375 px ; la phrase entière pour les lecteurs d'écran
          <div className="flex items-center gap-2 rounded-chip bg-rose py-2 pl-3 pr-2 text-sm text-ink">
            <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {on && applied ? (
              <>
                <span className="sr-only">{t(`Code ${applied.code} appliqué : −${money(discountCents)}`)}</span>
                <span aria-hidden className="min-w-0 flex-1 truncate"><strong className="tracking-wide">{applied.code}</strong><span className="ml-2 tabular-nums">−{money(discountCents)}</span></span>
              </>
            ) : (
              <span className="min-w-0 flex-1 truncate"><strong className="tracking-wide">{promo.trim()}</strong><span aria-hidden className="ml-2">…</span></span>
            )}
            <button ref={undo} type="button" onClick={() => { setPromo(""); requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true })); }} className="label shrink-0 px-1.5 py-2 !text-[0.65rem] underline underline-offset-2">{t("Retirer")}</button>
          </div>
        ) : promoError ? <p className="mt-1.5 flex items-start gap-1.5 text-sm font-medium"><svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-ruby" fill="currentColor"><path d="M8 1.5a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3a.9.9 0 00-.9.9v3.2a.9.9 0 001.8 0V5.4A.9.9 0 008 4.5zm0 6.1a1 1 0 100 2 1 1 0 000-2z" /></svg>{t(promoError)}</p> : null}
      </div>
    </div>
  );
}
