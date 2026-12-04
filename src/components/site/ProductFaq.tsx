import Link from "next/link";
import { Fragment } from "react";
import type { FlavourOffer } from "@/lib/catalog/queries";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import type { Launch } from "@/lib/launch";
import { getLang, lp, money, t } from "@/lib/i18n/server";
import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_ZONES } from "@/lib/shipping";

/**
 * Les volets de la fiche produit, repris de la fiche d'Arntreal (demandé le 2026-12-03 : « la même FAQ, la
 * section et le design ») — vus cette fois dans un navigateur, pas devinés :
 *  – ils sont dans la colonne d'achat, juste sous le bouton et les moyens de paiement ;
 *  – une pile de cases séparées, chacune cernée d'un filet gris, à angles droits, 12 px entre deux ;
 *  – la question en gras à gauche, un « + » à droite qui tourne en « × » quand la case est ouverte ;
 *  – la première case est « Description » (une phrase en gras, le texte, des listes à puces), puis six
 *    questions d'avant achat écrites comme on les dit ; les réponses commencent par « Oui. » / « Non. ».
 * Mêmes mesures que chez eux : question 15 px / 20 px gras, 18 px × 16 px de marge ; réponse 13,5 px / 20 px.
 *
 * Ce qui diffère, exprès : aucune preuve par le nombre (ventes, avis, abonnés), et sous « Il arrive quand ? »
 * pas de compteur de stock — à la place, l'état réel : la date de sortie tant que la boutique est fermée.
 * Le fond ne vient que de ce que le site sait : formule (cri-formule.json), prix (catalogue), livraison
 * (lib/shipping), date de sortie (réglages). Aucune promesse d'effet (scripts/gate.sh).
 * Balises <details> natives : clavier, sans JavaScript, réponses lisibles par les moteurs.
 *
 * Version anglaise (lib/i18n) : chaque phrase passe par `t()`, entière, pour se traduire d'un bloc ; celles qui
 * portent un chiffre calculé ont leur règle dans lib/i18n/en/product.ts.
 */
type Item = { question: string; body: React.ReactNode };

const dose = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");
const LINK = "underline underline-offset-2 hover:text-rose";

/**
 * Une phrase dont quelques mots sont un lien ou en gras : ils sont entre crochets dans le texte (« la [liste
 * d'attente] »), pour que la phrase reste entière à la traduction ; `wrap` habille chaque passage, dans l'ordre.
 */
export function rich(text: string, wrap: (label: string, index: number) => React.ReactNode): React.ReactNode[] {
  return text.split(/\[([^\]]+)\]/).map((part, i) => (i % 2 ? <Fragment key={i}>{wrap(part, (i - 1) / 2)}</Fragment> : part));
}

/** En anglais, un lien vers une page restée en français le dit : « (FR) » après son nom, comme dans le pied de page. */
export const frOnly = (href: string) => (getLang() === "en" && lp(href) === href ? " (FR)" : null);

function Box({ question, children, open = false }: { question: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-[18px] text-[15px] font-bold leading-5 [&::-webkit-details-marker]:hidden">
        {question}
        <svg aria-hidden viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-45"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" /></svg>
      </summary>
      <div className="px-4 pb-[18px] text-[13.5px] leading-5 text-doux [&_p+p]:mt-2.5 [&_strong]:font-bold [&_strong]:text-texte [&_ul]:mt-2.5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-[18px] [&_ul+p]:mt-2.5">{children}</div>
    </details>
  );
}

export function ProductFaq({ description, offer, launch, flavour, className = "" }: { description: string; offer?: FlavourOffer | null; launch: Launch; flavour: string; className?: string }) {
  const perDose = (cents: number, units: number) => money(Math.round(cents / (FORMULE.doses * units)));
  // « France, 2 à 4 jours ouvrés ; Europe proche, 3 à 6 ; reste de l'Europe, 4 à 8 »
  const delays = SHIPPING_ZONES.map((z, i) => `${i === 0 ? z.label : z.label.replace(/^Reste/, "reste")}, ${z.delayDays[0]} à ${z.delayDays[1]}${i === 0 ? " jours ouvrés" : ""}`).join(" ; ");
  const shipping = (lead: string) => t(`${lead} : ${delays}. Offerte dès ${money(FREE_SHIPPING_THRESHOLD_CENTS)}.`);
  // La description du catalogue : sa première phrase en gras, le reste à la suite.
  const [lead, ...rest] = t(description).split(/(?<=\.)\s+/);

  const items: Item[] = [
    {
      question: t("FOOLS, c'est fiable ?"),
      body: (
        <>
          <p>{t("Oui. Le pot est fabriqué dans l'Union européenne, en façonnage chez un fabricant certifié. Chaque lot est numéroté sur le pot, et le tableau nutritionnel est imprimé au dos.")}</p>
          <p>{t("Tu paies par Stripe (carte bancaire, Apple Pay, Google Pay) : tes données bancaires ne transitent jamais par nos serveurs.")}</p>
          <p>{t("Tu reçois un e-mail de confirmation à la commande, puis un e-mail avec le suivi de ton colis. Et tu as 14 jours pour retourner un pot scellé.")}</p>
        </>
      ),
    },
    {
      question: t(`${FORMULE.cafeineTotale} de caféine, c'est pas trop ?`),
      body: (
        <>
          <p>{t("C'est une dose très forte : l'équivalent de six à sept expressos")} ({t(FORMULE.cafeineDetail)}). {t("C'est au-dessus des repères de l'Autorité européenne de sécurité des aliments pour un adulte en bonne santé : 200 mg en une prise, 400 mg par jour.")}</p>
          <p>{t("Les premières prises, commence par une demi-dose. Une dose par jour maximum, et pas dans les 6 heures avant le coucher. Ne l'associe pas à d'autres sources de caféine ou de stimulants.")}</p>
          <p>{t("Réservé à l'adulte. Déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. En cas d'hypertension, de trouble cardiaque ou de traitement médical, demande d'abord l'avis d'un professionnel de santé.")}</p>
        </>
      ),
    },
    {
      question: t("Ça picote, c'est normal ?"),
      body: (
        <>
          <p>{t("Oui. La bêta-alanine peut provoquer des picotements passagers sur la peau, et la capsaïcine une sensation de chaleur.")}</p>
          <p>{t("Les premières prises, commence par une demi-dose.")}</p>
        </>
      ),
    },
    {
      question: t("Pourquoi pas juste un pré-workout à 20 € ?"),
      body: (
        <>
          <p>{t(`Compare les étiquettes, dose par dose. Dans une dose de ${FORMULE.dose} : ${dose("L-citrulline")} de citrulline, ${dose("Bêta-alanine")} de bêta-alanine, ${dose("L-tyrosine")} de tyrosine, ${FORMULE.cafeineTotale} de caféine et un complexe Focus de ${FORMULE.complexe.quantite}, détaillé ingrédient par ingrédient.`)}</p>
          {offer
            ? <p>{rich(t(`Le pot fait ${FORMULE.doses} doses : [${perDose(offer.unitPriceCents, 1)} la dose]${offer.pack ? `, ${perDose(offer.pack.priceCents, offer.pack.units)} avec le pack de ${offer.pack.units}` : ""}.`), (label) => <strong>{label}</strong>)}</p>
            : <p>{t(`Le pot fait ${FORMULE.poids}, soit ${FORMULE.doses} doses.`)}</p>}
        </>
      ),
    },
    {
      question: t("Il arrive quand ?"),
      body: launch.open ? (
        <>
          <p>{t("Ta commande part sous 24 h ouvrées.")} {shipping("Livraison")}</p>
          <p>{t("Tu reçois le numéro de suivi par e-mail dès l'expédition.")}</p>
        </>
      ) : (
        <>
          <p>{rich(t(`Il sort en [${launch.when}]. Il n'est pas encore en vente.`), (label) => <strong>{label}</strong>)}</p>
          {launch.waitlist && <p>{rich(t("Inscris-toi à la [liste d'attente] : on t'écrit le jour de la sortie."), (label) => <a href="#liste" className={LINK}>{label}</a>)}</p>}
          <p>{shipping("Ensuite, la livraison")}</p>
          {/* Chez Arntreal : un compteur de stock. Ici, l'état réel, sans chiffre inventé. */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border bg-white px-4 py-3">
            <span className="flex items-center gap-2 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.12em] text-texte"><i aria-hidden className="h-2 w-2 rounded-full bg-rose motion-safe:animate-pulse" />{t(`Sortie · ${launch.when}`)}</span>
            <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-discret">{t("Pas encore en vente")}</span>
          </div>
        </>
      ),
    },
    {
      question: t("Je peux le retourner ?"),
      body: (
        <>
          <p>{t("Oui. Tu as 14 jours après réception, tant que le pot est scellé (opercule intact). Pour des raisons d'hygiène, un pot ouvert ne peut pas être repris.")}</p>
          <p>{rich(t("Écris-nous avec ta référence de commande. Le détail est sur la page [Livraison & retours]."), (label) => <Link href={lp("/livraison-retours")} className={LINK}>{label}{frOnly("/livraison-retours")}</Link>)}</p>
        </>
      ),
    },
  ];

  return (
    <div id="questions" className={`scroll-mt-28 space-y-3 ${className}`}>
      <Box question={t("Description")}>
        <p><strong>{lead}</strong></p>
        {rest.length > 0 && <p>{rest.join(" ")}</p>}
        <p><strong>{t("Dans le pot")}</strong></p>
        <ul>
          <li>{t(`${FORMULE.poids}, soit ${FORMULE.doses} doses de ${FORMULE.dose}`)}</li>
          <li>{t(`Goût ${flavour}`)}</li>
          <li>{t("Poudre à diluer, avec édulcorant")}</li>
        </ul>
        <p><strong>{t("Dans une dose")}</strong></p>
        <ul>
          <li>{t(`${dose("L-citrulline")} de L-citrulline, ${dose("Bêta-alanine")} de bêta-alanine`)}</li>
          <li>{t(`${dose("L-tyrosine")} de L-tyrosine, ${dose("L-théanine")} de L-théanine`)}</li>
          <li>{t(`Environ ${FORMULE.cafeineTotale} de caféine`)}</li>
          <li>{t(`Complexe Focus : ${FORMULE.complexe.quantite}, ${FORMULE.complexe.ingredients.length} ingrédients`)}</li>
        </ul>
      </Box>
      {items.map((item) => <Box key={item.question} question={item.question}>{item.body}</Box>)}
    </div>
  );
}
