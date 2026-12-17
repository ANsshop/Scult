import { t } from "@/lib/i18n/server";
import { FREE_SHIPPING_THRESHOLD_CENTS } from "@/lib/shipping";
import { formatPrice } from "@/lib/utils";

export const REASSURANCE_ITEMS = [
  ["Livraison Europe", `2–8 jours ouvrés. Offerte dès ${formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}.`],
  ["Pot scellé", "Opercule intact = jamais ouvert. Retour 14 jours tant qu'il l'est."],
  ["Paiement", "Stripe — CB, Apple Pay, Google Pay. Aucune donnée bancaire chez nous."],
];

/** Un pictogramme par garantie, dans l'ordre de la liste : le camion, le sceau, le cadenas. Tracés au trait, couleur du texte. */
const ICONS = [
  "M2.5 6.5h10v9h-10zM12.5 9.5h4l3 3v3h-7M6.5 18.5a2 2 0 100-4 2 2 0 000 4zM16 18.5a2 2 0 100-4 2 2 0 000 4z",
  "M11 2.5l2.2 1.6 2.7-.2 1 2.5 2.3 1.4-.7 2.6.7 2.6-2.3 1.4-1 2.5-2.7-.2L11 19.9l-2.2-1.6-2.7.2-1-2.5-2.3-1.4.7-2.6-.7-2.6 2.3-1.4 1-2.5 2.7.2zM7.8 11.3l2.2 2.2 4.2-4.4",
  "M5.5 10.5h11v9h-11zM8 10.5V7.5a3 3 0 016 0v3M11 14v2.5",
];

/**
 * Les garanties restent écrites en français (la fiche des pochons les relit telles quelles) ; elles se traduisent à
 * l'affichage. Trois cases côte à côte, chacune avec son pictogramme (2026-12-17, à la façon du bloc d'achat de Kosmetik).
 */
export function Reassurance({ className = "" }: { className?: string }) {
  return (
    <ul aria-label={t("Garanties")} className={`grid gap-2.5 sm:grid-cols-3 ${className}`}>
      {REASSURANCE_ITEMS.map(([title, body], i) => (
        <li key={title} className="flex gap-3 rounded-chip border bg-white/60 p-3.5 text-[0.82rem] leading-snug sm:block">
          <svg aria-hidden viewBox="0 0 22 22" className="h-6 w-6 shrink-0 text-rose" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[i]} /></svg>
          <p className="sm:mt-2.5"><strong className="block font-semibold text-texte">{t(title)}</strong><span className="mt-0.5 block text-doux">{t(body)}</span></p>
        </li>
      ))}
    </ul>
  );
}
