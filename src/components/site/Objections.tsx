import Link from "next/link";
import { Container } from "@/components/ui/Container";
import type { FlavourOffer } from "@/lib/catalog/queries";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import type { Launch } from "@/lib/launch";
import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_ZONES } from "@/lib/shipping";
import { formatPrice } from "@/lib/utils";

/**
 * Les questions de la fiche produit, à la façon d'Arntreal (demandé le 2026-12-03 : « je veux la même ») :
 * six questions qu'on se pose avant d'acheter, écrites comme on les dit, sans titre de section, juste après
 * la description ; chaque réponse est visible d'emblée (rien à déplier), commence par sa réponse nette
 * (« Oui. », « Non. ») et tient en deux ou trois petits paragraphes.
 *
 * Ce qui diffère de leur bloc, exprès : aucune preuve par le nombre (ventes, avis, abonnés) ni stock qui
 * fond sous « Il arrive quand ? » — on n'a rien de tel. Ici, seulement ce que le site sait : la formule
 * (cri-formule.json), les prix (catalogue), la livraison (lib/shipping), la date de sortie (réglages), et les
 * réponses déjà publiées dans la FAQ (fabrication, paiement, retours, picotements, caféine).
 * Aucune promesse d'effet (scripts/gate.sh). La FAQ complète reste sur /faq (c'est elle qui porte les données
 * structurées FAQPage).
 */
type Item = { question: string; lead?: string; paragraphs: React.ReactNode[]; after?: React.ReactNode };

const dose = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");
const strong = (s: React.ReactNode) => <strong className="font-semibold text-texte">{s}</strong>;

export function Objections({ offer, launch, id, className = "" }: { offer?: FlavourOffer | null; launch: Launch; id?: string; className?: string }) {
  const perDose = (cents: number, units: number) => formatPrice(Math.round(cents / (FORMULE.doses * units)));
  // « France, 2 à 4 jours ouvrés ; Europe proche, 3 à 6 ; reste de l'Europe, 4 à 8 »
  const delays = SHIPPING_ZONES.map((z, i) => `${i === 0 ? z.label : z.label.replace(/^Reste/, "reste")}, ${z.delayDays[0]} à ${z.delayDays[1]}${i === 0 ? " jours ouvrés" : ""}`).join(" ; ");
  const shipping = (lead: string) => <>{lead} : {delays}. Offerte dès {formatPrice(FREE_SHIPPING_THRESHOLD_CENTS)}.</>;

  const items: Item[] = [
    {
      question: "SCULT, c'est fiable ?",
      lead: "Oui.",
      paragraphs: [
        "Le pot est fabriqué dans l'Union européenne, en façonnage chez un fabricant certifié. Chaque lot est numéroté sur le pot, et le tableau nutritionnel est imprimé au dos.",
        "Le paiement passe par Stripe (carte bancaire, Apple Pay, Google Pay) : tes données bancaires ne transitent jamais par nos serveurs.",
        "Tu reçois un e-mail de confirmation à la commande, puis un e-mail avec le suivi de ton colis.",
      ],
    },
    {
      question: `${FORMULE.cafeineTotale} de caféine, c'est pas trop ?`,
      lead: "C'est une dose forte.",
      paragraphs: [
        "L'équivalent de quatre à cinq expressos, en deux formes : dicaféine malate et caféine anhydre.",
        "Les premières prises, commence par une demi-dose. Une dose par jour maximum, et pas dans les 6 heures avant le coucher. Ne l'associe pas à d'autres sources de caféine ou de stimulants.",
        "Réservé à l'adulte. Déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. En cas d'hypertension, de trouble cardiaque ou de traitement médical, demande d'abord l'avis d'un professionnel de santé.",
      ],
    },
    {
      question: "Ça picote, c'est normal ?",
      lead: "Oui.",
      paragraphs: [
        "La bêta-alanine peut provoquer des picotements passagers sur la peau, et la capsaïcine une sensation de chaleur.",
        "Les premières prises, commence par une demi-dose.",
      ],
    },
    {
      question: "Pourquoi pas juste un pré-workout à 20 € ?",
      lead: "Compare les étiquettes.",
      paragraphs: [
        <>Dans une dose de {FORMULE.dose} : {dose("L-citrulline")} de citrulline, {dose("Bêta-alanine")} de bêta-alanine, {dose("Créatine")} de créatine, {FORMULE.cafeineTotale} de caféine et un complexe Focus de {FORMULE.complexe.quantite}.</>,
        offer
          ? <>Le pot fait {FORMULE.doses} doses : {strong(`${perDose(offer.unitPriceCents, 1)} la dose`)}{offer.pack && <>, {perDose(offer.pack.priceCents, offer.pack.units)} avec le pack de {offer.pack.units}</>}.</>
          : <>Le pot fait {FORMULE.poids}, soit {FORMULE.doses} doses.</>,
      ],
    },
    launch.open
      ? { question: "Il arrive quand ?", paragraphs: [<>Ta commande part sous 24 h ouvrées. {shipping("Livraison")}</>, "Tu reçois le numéro de suivi par e-mail dès l'expédition."] }
      : {
          question: "Il arrive quand ?",
          paragraphs: [
            <>Il sort en {strong(launch.when)}. Il n&apos;est pas encore en vente.</>,
            launch.waitlist ? <>Inscris-toi à la <a href="#liste" className="underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">liste d&apos;attente</a> : on t&apos;écrit le jour de la sortie.</> : null,
            shipping("Ensuite, la livraison"),
          ].filter(Boolean),
          after: <p className="label mt-4 inline-block rounded-full bg-rose px-3 py-1.5 font-bold text-noir">Sortie · {launch.when}</p>,
        },
    {
      question: "Je peux le retourner ?",
      lead: "Oui.",
      paragraphs: [
        "Tu as 14 jours après réception, tant que le pot est scellé (opercule intact). Pour des raisons d'hygiène, un pot ouvert ne peut pas être repris.",
        <>Écris-nous avec ta référence de commande. Le détail est sur la page <Link href="/livraison-retours" className="underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Livraison &amp; retours</Link>.</>,
      ],
    },
  ];

  return (
    <section id={id} aria-labelledby="questions-titre" className={`border-b bg-fond ${className}`}>
      <Container className="py-14 md:py-24">
        <h2 id="questions-titre" className="sr-only">Les questions qu&apos;on se pose avant d&apos;acheter</h2>
        <div className="divide-y border-y">
          {items.map((item) => (
            <article key={item.question} className="grid gap-3 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-16 md:py-12">
              <h3 className="display text-[clamp(1.5rem,3vw,2.5rem)] !leading-[1.18]">{item.question}</h3>
              <div className="max-w-xl text-[1rem] leading-relaxed text-doux">
                {item.paragraphs.map((p, i) => (
                  <p key={i} className={i > 0 ? "mt-3" : ""}>
                    {i === 0 && item.lead && <strong className="mr-2 rounded-[0.4rem] bg-rose px-2 py-0.5 font-semibold text-noir">{item.lead}</strong>}
                    {p}
                  </p>
                ))}
                {item.after}
              </div>
            </article>
          ))}
        </div>
        <Link href="/faq" className="label mt-8 inline-block underline decoration-rose decoration-2 underline-offset-[6px] hover:text-rose">Toutes les questions</Link>
      </Container>
    </section>
  );
}
