"use client";

import { productPath } from "@/lib/catalog/paths";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAX_QUANTITY, useCart } from "./CartProvider";
import { PotStack } from "./PotStack";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { FlavourOffer } from "@/lib/catalog/queries";
import { getFlavour, isFlavourId, packKey, type FlavourId } from "@/lib/content/flavours";
import { HERO } from "@/lib/content/site";
import { GYM_DRAW } from "@/lib/content/tirage";
import { MARKS } from "@/components/site/payment-marks";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/shipping";
import { useI18n } from "@/lib/i18n/client";
import { useCheckout } from "./useCheckout";
import { CountryField, PromoBox } from "./CheckoutFields";

/** Le goût d'une ligne dans la langue de la page : « 2 × Fraise piquante », « Fraise piquante + … » — chaque nom se traduit à part. */
export const flavourText = (detail: string, t: (text: string) => string) =>
  detail.split(" + ").map((part) => { const m = /^(\d+ × )(.+)$/.exec(part); return m ? m[1] + t(m[2]) : t(part); }).join(" + ");

/**
 * Le tiroir du panier. `offer` (préparée côté serveur, dans le layout) sert à
 * proposer le pack : s'il reste un pot seul dans le panier, on propose d'en
 * ajouter un deuxième, du goût de son choix, au prix du pack. Deux pots
 * ajoutés à l'unité sont déjà regroupés en pack par le panier lui-même.
 *
 * Depuis le 2026-12-20 (« améliore l'UX du panier pour la conversion ») on paie depuis le tiroir : pays de livraison
 * et code promo dedans (le code mis en évidence au-dessus du total, à sa demande), le bouton part droit sur Stripe
 * (la page /checkout reste, pour le retour d'un paiement annulé). En haut, la barre vers la livraison offerte ; le
 * pack juste sous la ligne ; le rappel du tirage pendant le jeu (`drawEnd`, venu du layout) ; sous le bouton,
 * le paiement sécurisé ; près du pays, les délais et les retours tels que la FAQ les décrit. `vatRate` : celle du
 * catalogue, pour un total identique à celui de la page de commande.
 */
export function CartDrawer({ offer, vatRate = 0, drawEnd = null }: { offer?: FlavourOffer | null; vatRate?: number; drawEnd?: string | null }) {
  const { items, count, subtotalCents, savingCents, isOpen, closeCart, setQuantity, add, remove } = useCart();
  const [picked, setPicked] = useState<FlavourId | null>(null);
  const { t, lp, money } = useI18n();
  const checkout = useCheckout({ vatRate, active: isOpen });
  const rootRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swatches = useRef<Record<string, HTMLButtonElement | null>>({});
  // Le rappel du tirage : seulement pendant le jeu (`drawEnd`, la fin du jeu quand la boutique vend, calculée dans le
  // layout). L'heure se lit à l'ouverture, dans le navigateur : une page mise en cache ne le montre pas après la fin.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { if (isOpen) setNow(Date.now()); }, [isOpen]);
  const tirage = drawEnd !== null && now !== null && now < Date.parse(drawEnd);

  // Ouvert, le tiroir est une vraie fenêtre : le focus y entre, Échap le ferme, la page derrière ne défile plus et
  // devient inerte (ni clavier ni lecteur d'écran n'y retombent). Fermé : tout revient, et le focus d'où il venait.
  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeCart(); };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    const others = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el !== rootRef.current && !el.inert);
    others.forEach((el) => { el.inert = true; });
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = overflow;
      others.forEach((el) => { el.inert = false; });
      before?.focus({ preventScroll: true });
    };
  }, [isOpen, closeCart]);

  // Un paiement refusé : le bouton, désactivé pendant l'appel, reprend le focus pour qu'on puisse réessayer.
  // (une fois le bouton réactivé : l'erreur arrive alors que l'appel n'est pas tout à fait fini)
  useEffect(() => { if (checkout.error && !checkout.paying && isOpen) document.getElementById("tiroir-payer")?.focus({ preventScroll: true }); }, [checkout.error, checkout.paying, isOpen]);

  // Un bouton qui fait disparaître sa ligne (−, +, Retirer, Passer au pack) : le focus reste dans le tiroir.
  const keepFocus = () => requestAnimationFrame(() => { if (!asideRef.current?.contains(document.activeElement)) asideRef.current?.focus({ preventScroll: true }); });

  // La livraison offerte se compte après la remise du code, comme au serveur (lib/shipping.ts).
  const afterDiscount = subtotalCents - checkout.discountCents;
  const missing = FREE_SHIPPING_THRESHOLD_CENTS - afterDiscount;
  const progress = Math.min(100, Math.max(0, Math.round((afterDiscount / FREE_SHIPPING_THRESHOLD_CENTS) * 100)));
  const shippingLine = missing <= 0 ? t("Livraison offerte") : t(`Plus que ${money(missing)} pour la livraison offerte.`);

  // Le pot seul du panier, s'il y en a un, et le pack qu'il formerait avec un 2ᵉ pot.
  const lone = offer?.pack ? items.find((i) => i.flavours?.length === 1 && isFlavourId(i.flavours[0]) && offer.singles[i.flavours[0]]?.item.sku === i.sku) : undefined;
  const upsell = (() => {
    if (!offer?.pack || !lone) return null;
    const base = lone.flavours![0] as FlavourId;
    const seconds = offer.flavours.filter((id) => offer.packs[packKey(base, id)]?.inStock && offer.singles[id]?.inStock);
    if (seconds.length === 0) return null;
    const second = picked && seconds.includes(picked) ? picked : seconds.includes(base) ? base : seconds[0];
    const pack = offer.packs[packKey(base, second)].item;
    const delta = pack.priceCents - lone.priceCents;
    const saving = offer.pack.fullPriceCents - pack.priceCents;
    return {
      base,
      seconds,
      second,
      pack,
      delta,
      units: offer.pack.units,
      full: offer.pack.fullPriceCents,
      saving,
      // L'offre dite comme le bandeau du site (« −30 % sur le deuxième pot ») : ce que le 2ᵉ pot coûte de moins.
      secondPercent: Math.round((saving / lone.priceCents) * 100),
      // Avec un code, la remise sur le pack n'est connue que du serveur : on ne promet alors pas la livraison offerte.
      freeShipping: checkout.discountCents === 0 && subtotalCents + delta >= FREE_SHIPPING_THRESHOLD_CENTS,
    };
  })();

  // Le tirage : une chance par pot (le pack de 2 en vaut deux), comme l'outil de tirage (scripts/tirage-salle.mjs).
  // Le nombre ne s'affiche que si chaque ligne dit ses pots.
  const chances = items.length > 0 && items.every((i) => i.flavours?.length) ? items.reduce((n, i) => n + i.flavours!.length * i.quantity, 0) : null;
  const ship = checkout.shipping;
  // Les pastilles de goût : un seul arrêt au clavier, les flèches passent d'un goût à l'autre.
  const onSwatchKey = (e: React.KeyboardEvent, id: FlavourId) => {
    if (!upsell) return;
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const list = upsell.seconds;
    const next = list[(list.indexOf(id) + step + list.length) % list.length];
    setPicked(next);
    swatches.current[next]?.focus();
  };

  return (
    <div ref={rootRef} inert={!isOpen} className={`fixed inset-0 z-50 ${isOpen ? "" : "pointer-events-none"}`}>
      <button type="button" tabIndex={-1} aria-label={t("Fermer le panier")} onClick={closeCart} className={`absolute inset-0 bg-ink/50 transition-opacity motion-reduce:transition-none ${isOpen ? "opacity-100" : "opacity-0"}`} />
      <aside ref={asideRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("Panier")} className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col overscroll-contain bg-marble text-ink outline-none transition-transform duration-500 [transition-timing-function:var(--ease-scult)] motion-reduce:transition-none ${isOpen ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between border-b py-0.5 pl-6 pr-3">
          <span className="label">{t("Panier")}{count > 0 && ` · ${count} ${t(count > 1 ? "articles" : "article")}`}</span>
          <button ref={closeRef} type="button" onClick={closeCart} className="label min-h-11 px-3 hover:text-ruby">{t("Fermer")}</button>
        </div>

        {/* Ce que les lecteurs d'écran entendent quand le panier change : le total, puis la livraison */}
        <p role="status" aria-atomic="true" className="sr-only">{items.length > 0 ? `${t("Total")} ${money(checkout.totalCents)}. ${shippingLine}` : ""}</p>

        {/* La livraison offerte : ce qu'il manque, et la barre qui se remplit */}
        {items.length > 0 && (
          <div className="border-b px-6 py-2">
            <p className={`flex items-center gap-1.5 text-sm ${missing <= 0 ? "font-medium text-ruby" : "text-stone"}`}>
              {missing <= 0 && <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              {shippingLine}
            </p>
            <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full rounded-full bg-rose transition-[width] duration-500 [transition-timing-function:var(--ease-scult)] motion-reduce:transition-none" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {/* Pendant la création du paiement, le panier ne bouge plus : Stripe reçoit ce que le client voit */}
        <div inert={checkout.paying} className="flex-1 overflow-y-auto overscroll-contain px-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center py-14 text-center">
              <p className="text-stone">{t("Ton panier est vide.")}</p>
              <ButtonLink href={lp(HERO.cta.href)} onClick={closeCart} className="mt-6">{t(HERO.cta.label)}</ButtonLink>
            </div>
          ) : (
            <>
              <ul className="divide-y">
                {items.map((i) => {
                  const pots = i.flavours?.length ? i.flavours : [undefined];
                  const name = t(i.name);
                  // Un pack : son prix, et barré celui des mêmes pots à l'unité.
                  const full = offer?.pack && pots.length === offer.pack.units && offer.pack.fullPriceCents > i.priceCents ? offer.pack.fullPriceCents : null;
                  return (
                    <li key={i.sku} className="flex gap-4 py-3">
                      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-chip bg-klein">
                        {/* Le pot sur le mur rose, à l'étiquette de son goût ; deux pots pour le pack */}
                        <PotStack flavours={pots} className={pots.length > 1 ? "h-[76%] w-[84%]" : "h-[80%]"} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link href={lp(productPath(i.slug))} onClick={closeCart} className="font-medium [text-wrap:balance] hover:underline">{name}</Link>
                        {i.detail && <p className="label mt-1 !text-[0.625rem] font-bold" style={{ color: i.flavours?.length === 1 ? getFlavour(i.flavours[0]).color : undefined }}>{flavourText(i.detail, t)}</p>}
                        <p className="mt-1 text-sm text-stone">{money(i.priceCents)}{full && <s className="ml-2">{money(full)}</s>}</p>
                        <div className="mt-2 flex items-center gap-3 text-sm">
                          {/* Des boutons de 36 px, touchables sur 48 : la zone déborde sans changer le dessin */}
                          <button type="button" aria-label={`${t("Diminuer la quantité")} · ${name}`} onClick={() => { setQuantity(i.sku, i.quantity - 1); if (i.quantity <= 1) keepFocus(); }} className="relative h-9 w-9 rounded-full border transition-colors after:absolute after:-inset-1.5 after:content-[''] hover:border-ink">−</button>
                          <span aria-label={`${t("Quantité")} ${i.quantity}`} className="min-w-4 text-center tabular-nums">{i.quantity}</span>
                          <button type="button" aria-label={`${t("Augmenter la quantité")} · ${name}`} onClick={() => { setQuantity(i.sku, i.quantity + 1); keepFocus(); }} disabled={i.quantity >= MAX_QUANTITY} className="relative h-9 w-9 rounded-full border transition-colors after:absolute after:-inset-1.5 after:content-[''] hover:border-ink disabled:opacity-40">+</button>
                          <button type="button" aria-label={`${t("Retirer")} · ${name}`} onClick={() => { remove(i.sku); keepFocus(); }} className="label -my-3 -mr-2 ml-auto px-2 py-3 hover:text-ruby">{t("Retirer")}</button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {upsell && (
                // Texte noir sur le rose, comme les boutons (le blanc n'y est pas lisible) ; l'anneau de focus passe au noir.
                <div className="focus-noir card-shine group mb-5 rounded-card bg-klein p-3.5 text-noir">
                  {/* Les deux pots du pack, à droite de l'encart : celui du panier et celui qu'on ajoute */}
                  <PotStack flavours={[upsell.base, upsell.second]} className="pointer-events-none !absolute -right-4 top-3 h-24 w-32" />
                  <div className="relative max-w-[64%]">
                    <p className="label"><span className="inline-block whitespace-nowrap rounded-full bg-noir px-2.5 py-0.5 !text-[0.62rem] font-bold text-white">{upsell.units === 2 ? t(`−${upsell.secondPercent} % sur le 2ᵉ pot`) : t(`Pack de ${upsell.units}`)}</span></p>
                    <p className="display mt-2 text-[1.1rem] leading-[0.95] min-[390px]:text-[1.2rem]">{t(upsell.units === 2 ? "Ajoute un 2ᵉ pot." : "Ajoute un autre pot.")}</p>
                    <p className="mt-1.5 text-sm leading-snug">
                      {t(`${money(upsell.pack.priceCents)} au lieu de ${money(upsell.full)} : tu économises ${money(upsell.saving)}${upsell.freeShipping ? ", et la livraison est offerte" : ""}.`)}
                      {/* Le tirage compte les pots : le pack vaut autant de participations qu'il a de pots */}
                      {tirage && <> <strong>{t(`Et ${upsell.units} participations au tirage.`)}</strong></>}
                    </p>
                  </div>
                  {upsell.seconds.length > 1 && (
                    <div className="relative mt-2.5 flex items-center gap-3" role="radiogroup" aria-label={t("Goût du 2ᵉ pot")}>
                      {upsell.seconds.map((id) => {
                        const f = getFlavour(id);
                        const on = id === upsell.second;
                        return (
                          <button
                            key={id}
                            ref={(el) => { swatches.current[id] = el; }}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            tabIndex={on ? 0 : -1}
                            aria-label={t(f.label)}
                            title={t(f.label)}
                            onClick={() => setPicked(id)}
                            onKeyDown={(e) => onSwatchKey(e, id)}
                            style={{ backgroundColor: f.color }}
                            className={`relative h-8 w-8 shrink-0 rounded-full transition-all duration-300 after:absolute after:-inset-1.5 after:content-[''] ${on ? "shadow-[0_0_0_2px_var(--color-klein),0_0_0_4px_var(--color-noir)]" : "opacity-80 shadow-[0_0_0_1.5px_rgb(7_7_7/0.45)] hover:opacity-100"}`}
                          />
                        );
                      })}
                      <span className="label ml-1 !text-[0.625rem] leading-tight">{t("2ᵉ pot")}<br /><span className="font-bold">{t(getFlavour(upsell.second).label)}</span></span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => { add(offer!.singles[upsell.second]!.item, 1, { open: false }); keepFocus(); }}
                    className="btn-shine label relative mt-2.5 flex h-11 w-full items-center justify-center rounded-btn bg-marble !text-[0.75rem] font-medium text-ink transition-colors hover:bg-white [--btn-reflet:rgb(255_46_147/0.35)]"
                  >
                    {upsell.delta > 0 ? `${t("Passer au pack")} · +${money(upsell.delta)}` : `${t("Passer au pack")} · −${money(-upsell.delta)}`}
                  </button>
                </div>
              )}

              {/* Le tirage au sort, pendant le jeu : la règle, ce que vaut ce panier, le règlement */}
              {tirage && (
                <div className="mb-5 rounded-card border border-ink/15 p-4 text-sm">
                  <p className="label !text-[0.625rem] text-ruby">{t(GYM_DRAW.eyebrow)}</p>
                  <p className="mt-1.5 leading-snug"><strong>{t(GYM_DRAW.rule)}</strong> {t(GYM_DRAW.prize)}</p>
                  {chances !== null && <p className="mt-1 text-stone">{chances === 1 ? t("Ton panier = 1 participation.") : t(`Ton panier = ${chances} participations.`)}</p>}
                  <Link href={lp(GYM_DRAW.rulesPath)} onClick={closeCart} className="-my-1.5 mt-0.5 inline-block py-3 text-xs text-stone underline underline-offset-2 hover:text-ink">{t(GYM_DRAW.rules)}</Link>
                </div>
              )}

              {/* Le pays de livraison se choisit ici, sans page de plus ; les délais et les retours, tels que la FAQ les dit */}
              <div className="border-t py-5">
                <CountryField checkout={checkout} />
                {ship && <p className="mt-2 text-xs text-stone">{t(`Livraison en ${ship.zone.delayDays[0]}–${ship.zone.delayDays[1]} jours ouvrés`)}</p>}
                <p className="mt-1 text-xs text-stone">{t("Retour sous 14 jours après réception, pot scellé.")}</p>
              </div>
            </>
          )}
        </div>

        {/* Le pied reste en bas : le code promo mis en évidence, le total, le bouton qui paie, le paiement sécurisé */}
        {items.length > 0 && (
          <div className="border-t bg-marble px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5">
            <div inert={checkout.paying}>
              <PromoBox checkout={checkout} id="tiroir-code-promo" />
            </div>
            <dl className="mt-2 space-y-0.5 text-sm">
              {/* Le sous-total ne s'affiche que s'il y a quelque chose à en déduire : sinon la ligne répète le prix */}
              {(checkout.discountCents > 0 || savingCents > 0) && <div className="flex justify-between"><dt>{t("Sous-total")}</dt><dd className="tabular-nums">{money(subtotalCents)}</dd></div>}
              {savingCents > 0 && <div className="flex justify-between font-medium text-ruby"><dt>{t("Tu économises")}</dt><dd className="tabular-nums">{money(savingCents)}</dd></div>}
              <div className={`flex justify-between ${ship?.cents === 0 ? "font-medium text-ruby" : ""}`}><dt>{t("Livraison")}{ship ? ` · ${t(ship.zone.label)}` : ""}</dt><dd className="tabular-nums">{ship ? (ship.cents === 0 ? t("Offerte") : money(ship.cents)) : "—"}</dd></div>
              {checkout.vatCents > 0 && <div className="flex justify-between"><dt>{t(`TVA ${vatRate} %`)}</dt><dd className="tabular-nums">{money(checkout.vatCents)}</dd></div>}
              <div className="flex justify-between pt-0.5 text-base font-medium"><dt>{t("Total")}</dt><dd className="tabular-nums">{money(checkout.totalCents)}</dd></div>
            </dl>
            {checkout.error && (
              <p role="alert" className="mt-2.5 flex items-start gap-1.5 text-sm font-medium">
                <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-ruby" fill="currentColor"><path d="M8 1.5a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3a.9.9 0 00-.9.9v3.2a.9.9 0 001.8 0V5.4A.9.9 0 008 4.5zm0 6.1a1 1 0 100 2 1 1 0 000-2z" /></svg>
                {t(checkout.error)}
              </p>
            )}
            <Button id="tiroir-payer" type="button" onClick={checkout.pay} disabled={checkout.paying} className="mt-2 w-full">
              {checkout.paying ? t("Redirection…") : `${t("Payer")} · ${money(checkout.totalCents)}`}
            </Button>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-stone">
                <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 015 0v2" /></svg>
                {t("Paiement sécurisé")}
              </p>
              <ul aria-label={t("Moyens de paiement acceptés")} className="flex items-center gap-1">
                {MARKS.map((m) => (
                  <li key={m.name} className="flex h-6 w-9 items-center justify-center rounded border border-ink/20 text-ink">
                    <svg role="img" aria-label={m.name} viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" fill="currentColor"><path d={m.d} /></svg>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
