"use client";

import { useCart } from "./CartProvider";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { flavourText } from "./CartDrawer";
import { useCheckout } from "./useCheckout";
import { CountryField, PromoField } from "./CheckoutFields";

/**
 * La page de commande : depuis le 2026-12-20 on paie d'abord depuis le tiroir du panier ; cette page reste pour le
 * retour d'un paiement annulé et les liens déjà partagés. Même logique que le tiroir (useCheckout) : estimation avec
 * les chiffres du serveur, le montant facturé vient du socle.
 */
export function CheckoutForm({ vatRate }: { vatRate: number }) {
  const { items, subtotalCents, savingCents } = useCart();
  const { t, money } = useI18n();
  const checkout = useCheckout({ vatRate, active: true });
  const { applied, discountCents, shipping: ship } = checkout;

  if (items.length === 0) return <p className="mt-8 text-stone">{t("Ton panier est vide.")}</p>;

  return (
    <form
      className="mt-10 space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        checkout.pay();
      }}
    >
      <ul className="divide-y border-y">
        {items.map((i) => <li key={i.sku} className="flex justify-between py-3 text-sm"><span>{t(i.name)}{i.detail ? ` · ${flavourText(i.detail, t)}` : ""} × {i.quantity}</span><span className="tabular-nums">{money(i.priceCents * i.quantity)}</span></li>)}
      </ul>
      <div className="grid gap-4 sm:grid-cols-2">
        <CountryField checkout={checkout} />
        <PromoField checkout={checkout} id="code-promo" />
      </div>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between"><dt>{t("Sous-total")}</dt><dd className="tabular-nums">{money(subtotalCents)}</dd></div>
        {applied && discountCents > 0 && <div className="flex justify-between font-medium text-ruby"><dt>Code {applied.code}</dt><dd className="tabular-nums">−{money(discountCents)}</dd></div>}
        {savingCents > 0 && <div className="flex justify-between font-medium text-ruby"><dt>{t("Tu économises")}</dt><dd className="tabular-nums">{money(savingCents)}</dd></div>}
        <div className={`flex justify-between ${ship?.cents === 0 ? "font-medium text-ruby" : ""}`}><dt>{t("Livraison")} {ship ? `· ${t(ship.zone.label)}` : ""}</dt><dd className="tabular-nums">{ship ? (ship.cents === 0 ? t("Offerte") : money(ship.cents)) : "—"}</dd></div>
        {checkout.vatCents > 0 && <div className="flex justify-between"><dt>{t(`TVA ${vatRate} %`)}</dt><dd className="tabular-nums">{money(checkout.vatCents)}</dd></div>}
        <div className="flex justify-between border-t pt-2 text-base font-medium"><dt>{t("Total")}</dt><dd className="tabular-nums">{money(checkout.totalCents)}</dd></div>
      </dl>
      {checkout.error && <p role="alert" className="text-sm text-ruby">{t(checkout.error)}</p>}
      <Button type="submit" disabled={checkout.paying} className="w-full">{checkout.paying ? t("Redirection…") : t("Payer avec Stripe")}</Button>
      <p className="text-xs text-stone">{t("Adresse et paiement sont saisis sur la page sécurisée Stripe. CB, Apple Pay, Google Pay.")}</p>
    </form>
  );
}
