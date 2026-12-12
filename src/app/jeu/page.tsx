import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { LegalPage } from "@/components/site/LegalPage";
import { MAX_PER_VISITOR, PRIZES, VALID_DAYS, WINDOW_DAYS, chanceOf, type Prize } from "@/lib/content/ticket";
import { GYM_DRAW } from "@/lib/content/tirage";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/seo";
import { lp, money, t } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Règlement des jeux : ticket à gratter, tirage au sort", alternates: { canonical: "/jeu" }, robots: { index: false } };

const ORDER: Prize[] = ["p5", "p20", "pot"];

/**
 * Le règlement du ticket à gratter. Les lots et leurs chances sont lus dans lib/content/ticket.ts, le fichier
 * dont se sert le tirage : ce qui est écrit ici est ce que fait le serveur.
 * ⚠ Rédigé sans juriste (ASSUMPTIONS.md) : à faire relire avant une campagne de publicité autour du jeu.
 *
 * La version anglaise (/en/rules) est cette même page : chaque phrase passe par `t`, et sa traduction — fidèle,
 * mêmes chances, mêmes conditions — est dans lib/i18n/en/shop.ts. Les phrases qui portent un chiffre y sont des
 * règles : le chiffre reste lu ici. Changer une phrase ici demande donc de changer sa clé là-bas.
 */
export default function Page() {
  const winners = GYM_DRAW.winners === 1 ? "un gagnant est tiré" : `${GYM_DRAW.winners} gagnants sont tirés`;
  return (
    <>
      <Header />
      <main>
        <LegalPage eyebrow={t("Légal")} title={t("Règlement des jeux")} updated={t("décembre 2026")}>
          <section><h2>{t("Le ticket à gratter")}</h2><p>{t(`${SITE_NAME} propose à chaque visiteur de son site un ticket à gratter. Le jeu est gratuit et sans obligation d'achat : gratter le ticket ne coûte rien et n'engage à rien. Il est réservé aux personnes majeures.`)}</p></section>
          <section>
            <h2>{t("Les lots et les chances")}</h2>
            <p>{t("Chaque ticket gagne un lot, et un seul. Le lot est tiré au hasard par notre serveur à l'ouverture du ticket, avant que vous ne le grattiez ; gratter le révèle, sans le changer.")}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {ORDER.map((k) => <li key={k}><strong>{t(PRIZES[k].line)}</strong>{t(` : ${chanceOf(k)} des tickets.`)}</li>)}
            </ul>
            <p>{t("Le pot offert l'est pour un pot acheté : avec deux pots au panier, le deuxième passe à 0 €.")}</p>
          </section>
          <section><h2>{t("Recevoir son gain")}</h2><p>{t(`Le gain prend la forme d'un code promo personnel, envoyé à l'adresse e-mail que vous indiquez après avoir gratté. Un ticket par personne : une adresse e-mail ne peut réclamer qu'un gain (les variantes d'une même adresse comptent pour une seule), et une même connexion ne peut pas gratter plus de ${MAX_PER_VISITOR} ticket${MAX_PER_VISITOR > 1 ? "s" : ""} en ${WINDOW_DAYS} jours.`)}</p></section>
          <section><h2>{t("Utiliser son code")}</h2><p>{t(`Le code se saisit au moment de payer. Il sert une fois, pendant ${VALID_DAYS} jours : à partir du jour du gain si la boutique vend déjà, à partir de son ouverture sinon. Il se cumule avec le prix du pack ; il ne se cumule pas avec un autre code promo. Il n'est ni échangeable ni remboursable en argent.`)}</p></section>
          <section><h2>{t("Vos données")}</h2><p>{t("Ce que nous gardons, et pourquoi, est décrit sur la page ")}<Link href={lp("/confidentialite")} className="underline underline-offset-4 hover:text-rose">{t("Confidentialité")}</Link>{t(`. Une question, ou une réclamation sur un gain : ${CONTACT_EMAIL}.`)}</p></section>
          <section><h2>{t("Fin du jeu")}</h2><p>{t(`${SITE_NAME} peut arrêter le jeu ou en changer les lots à tout moment. Les codes déjà gagnés restent valables aux conditions ci-dessus.`)}</p></section>
          <section id="salle" className="scroll-mt-(--entete)">
            <h2>{t("Tirage au sort : un an de salle")}</h2>
            <p>{t(`${SITE_NAME} organise un tirage au sort avec obligation d'achat. Il dure ${GYM_DRAW.days} jours à partir de l'ouverture de la boutique ; la date de fin est affichée sur la fiche du produit dès l'ouverture.`)}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li><strong>{t("Participer")}</strong>{t(" : chaque pot acheté sur le site pendant le jeu vaut une chance (un pack de deux pots en vaut deux). L'inscription est automatique, à l'adresse e-mail de la commande. Une commande annulée, retournée ou remboursée en entier ne participe pas.")}</li>
              <li><strong>{t("Le lot")}</strong>{t(` : un an d'abonnement dans la salle de sport choisie par le gagnant, pris en charge jusqu'à ${money(GYM_DRAW.capCents)} TTC, sur présentation du contrat ou des factures de la salle. Le lot n'est pas versé en argent sans abonnement, et ne se cède pas.`)}</li>
              <li><strong>{t("Le tirage")}</strong>{t(` : ${winners} au hasard, par un programme, dans les sept jours qui suivent la fin du jeu, avec des suppléants. Le gagnant est prévenu par e-mail ; sans réponse sous ${GYM_DRAW.answerDays} jours, le lot passe au suppléant suivant.`)}</li>
              <li><strong>{t("Qui peut jouer")}</strong>{t(" : toute personne majeure qui commande depuis un pays où la boutique livre, sous réserve que la loi de son pays l'autorise.")}</li>
            </ul>
            <p>{t(`Les données utilisées sont celles de la commande ; elles ne servent à rien d'autre pour ce jeu. Une question : ${CONTACT_EMAIL}.`)}</p>
          </section>
        </LegalPage>
      </main>
      <Footer />
    </>
  );
}
