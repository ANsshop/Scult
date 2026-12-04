import { t } from "@/lib/i18n/server";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/shipping";
import { formatPrice } from "@/lib/utils";

export const REASSURANCE_ITEMS = [
  ["Livraison Europe", `2–8 jours ouvrés. Offerte dès ${formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}.`],
  ["Pot scellé", "Opercule intact = jamais ouvert. Retour 14 jours tant qu'il l'est."],
  ["Paiement", "Stripe — CB, Apple Pay, Google Pay. Aucune donnée bancaire chez nous."],
];

/** Les garanties restent écrites en français (la fiche des pochons les relit telles quelles) ; elles se traduisent à l'affichage. */
export function Reassurance({ className = "" }: { className?: string }) {
  return (
    <ul aria-label={t("Garanties")} className={`space-y-3 ${className}`}>
      {REASSURANCE_ITEMS.map(([title, body]) => (
        <li key={title} className="flex gap-3 text-sm">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose" />
          <p><strong className="font-medium">{t(title)}.</strong> <span className="text-doux">{t(body)}</span></p>
        </li>
      ))}
    </ul>
  );
}
