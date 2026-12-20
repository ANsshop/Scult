/**
 * Les moyens de paiement, en pied de page : Visa, Mastercard, Apple Pay, Google Pay — ceux que la page de
 * paiement Stripe propose. Des pictogrammes d'une seule couleur, celle du texte du pied (tracés du jeu
 * Simple Icons, licence CC0 ; les marques restent celles de leurs propriétaires).
 *
 * À tenir vrai : n'afficher ici que ce qui est réellement activé dans Stripe. Apple Pay demande en plus
 * que le domaine du site soit déclaré dans Stripe.
 */
import { t } from "@/lib/i18n/server";
import { MARKS } from "./payment-marks";

export function PaymentMarks({ className = "" }: { className?: string }) {
  return (
    <ul aria-label={t("Moyens de paiement acceptés")} className={`flex flex-wrap items-center gap-2 ${className}`}>
      {MARKS.map((m) => (
        <li key={m.name} className="flex h-8 w-[3.25rem] items-center justify-center rounded-md border border-texte/25 text-texte">
          <svg role="img" aria-label={m.name} viewBox="0 0 24 24" className="h-[1.6rem] w-[1.6rem]" fill="currentColor"><path d={m.d} /></svg>
        </li>
      ))}
    </ul>
  );
}
