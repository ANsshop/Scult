import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { LegalPage } from "@/components/site/LegalPage";
import { MAX_PER_VISITOR, PRIZES, VALID_DAYS, WINDOW_DAYS, chanceOf, type Prize } from "@/lib/content/ticket";
import { GYM_DRAW } from "@/lib/content/tirage";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/seo";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Règlement des jeux : ticket à gratter, tirage au sort", alternates: { canonical: "/jeu" }, robots: { index: false } };

const ORDER: Prize[] = ["p5", "p20", "pot"];

/**
 * Le règlement du ticket à gratter. Les lots et leurs chances sont lus dans lib/content/ticket.ts, le fichier
 * dont se sert le tirage : ce qui est écrit ici est ce que fait le serveur.
 * ⚠ Rédigé sans juriste (ASSUMPTIONS.md) : à faire relire avant une campagne de publicité autour du jeu.
 */
export default function Page() {
  return (
    <>
      <Header />
      <main>
        <LegalPage eyebrow="Légal" title="Règlement des jeux" updated="décembre 2026">
          <section><h2>Le ticket à gratter</h2><p>{SITE_NAME} propose à chaque visiteur de son site un ticket à gratter. Le jeu est gratuit et sans obligation d&apos;achat : gratter le ticket ne coûte rien et n&apos;engage à rien. Il est réservé aux personnes majeures.</p></section>
          <section>
            <h2>Les lots et les chances</h2>
            <p>Chaque ticket gagne un lot, et un seul. Le lot est tiré au hasard par notre serveur à l&apos;ouverture du ticket, avant que vous ne le grattiez ; gratter le révèle, sans le changer.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {ORDER.map((k) => <li key={k}><strong>{PRIZES[k].line}</strong> : {chanceOf(k)} des tickets.</li>)}
            </ul>
            <p>Le pot offert l&apos;est pour un pot acheté : avec deux pots au panier, le deuxième passe à 0 €.</p>
          </section>
          <section><h2>Recevoir son gain</h2><p>Le gain prend la forme d&apos;un code promo personnel, envoyé à l&apos;adresse e-mail que vous indiquez après avoir gratté. Un ticket par personne : une adresse e-mail ne peut réclamer qu&apos;un gain, et une même connexion ne peut pas gratter plus de {MAX_PER_VISITOR} tickets en {WINDOW_DAYS} jours.</p></section>
          <section><h2>Utiliser son code</h2><p>Le code se saisit au moment de payer. Il sert une fois, pendant {VALID_DAYS} jours : à partir du jour du gain si la boutique vend déjà, à partir de son ouverture sinon. Il se cumule avec le prix du pack ; il ne se cumule pas avec un autre code promo. Il n&apos;est ni échangeable ni remboursable en argent.</p></section>
          <section><h2>Vos données</h2><p>Ce que nous gardons, et pourquoi, est décrit sur la page <Link href="/confidentialite" className="underline underline-offset-4 hover:text-rose">Confidentialité</Link>. Une question, ou une réclamation sur un gain : {CONTACT_EMAIL}.</p></section>
          <section><h2>Fin du jeu</h2><p>{SITE_NAME} peut arrêter le jeu ou en changer les lots à tout moment. Les codes déjà gagnés restent valables aux conditions ci-dessus.</p></section>
          <section id="salle" className="scroll-mt-(--entete)">
            <h2>Tirage au sort : un an de salle</h2>
            <p>{SITE_NAME} organise un tirage au sort avec obligation d&apos;achat. Il dure {GYM_DRAW.days} jours à partir de l&apos;ouverture de la boutique ; la date de fin est affichée sur la fiche du produit dès l&apos;ouverture.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li><strong>Participer</strong> : chaque pot acheté sur le site pendant le jeu vaut une chance (un pack de deux pots en vaut deux). L&apos;inscription est automatique, à l&apos;adresse e-mail de la commande. Une commande annulée, retournée ou remboursée en entier ne participe pas.</li>
              <li><strong>Le lot</strong> : un an d&apos;abonnement dans la salle de sport choisie par le gagnant, pris en charge jusqu&apos;à {formatPrice(GYM_DRAW.capCents)} TTC, sur présentation du contrat ou des factures de la salle. Le lot n&apos;est pas versé en argent sans abonnement, et ne se cède pas. Les enseignes montrées sur le site (Basic-Fit, Fitness Park, On Air) sont des exemples : elles ne sont ni partenaires ni organisatrices du jeu, et le gagnant choisit la salle qu&apos;il veut.</li>
              <li><strong>Le tirage</strong> : {GYM_DRAW.winners === 1 ? "un gagnant est tiré" : `${GYM_DRAW.winners} gagnants sont tirés`} au hasard, par un programme, dans les sept jours qui suivent la fin du jeu, avec des suppléants. Le gagnant est prévenu par e-mail ; sans réponse sous {GYM_DRAW.answerDays} jours, le lot passe au suppléant suivant.</li>
              <li><strong>Qui peut jouer</strong> : toute personne majeure qui commande depuis un pays où la boutique livre, sous réserve que la loi de son pays l&apos;autorise.</li>
            </ul>
            <p>Les données utilisées sont celles de la commande ; elles ne servent à rien d&apos;autre pour ce jeu. Une question : {CONTACT_EMAIL}.</p>
          </section>
        </LegalPage>
      </main>
      <Footer />
    </>
  );
}
