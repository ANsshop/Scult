import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Confidentialité", alternates: { canonical: "/confidentialite" }, robots: { index: false } };

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <LegalPage eyebrow="Légal" title="Confidentialité" updated="décembre 2026">
          <section><h2>Données collectées</h2><p>Pour traiter une commande : nom, e-mail, adresse de livraison, collectés par Stripe au moment du paiement et transmis à notre outil de gestion des commandes. Aucune donnée bancaire ne transite par nos serveurs.</p></section>
          <section><h2>Liste d&apos;attente</h2><p>Si vous demandez à être prévenu de la sortie d&apos;un produit, nous gardons votre adresse e-mail, la date de votre inscription et la provenance de votre visite (par exemple le nom du site ou du réseau d&apos;où vous arrivez). Elle sert à vous envoyer un seul e-mail, le jour de la sortie, et à rien d&apos;autre : elle n&apos;est ni vendue ni transmise. Elle est effacée sur simple demande.</p></section>
          <section><h2>Demandes des revendeurs et des affiliés</h2><p>Si vous nous écrivez par le formulaire de la page Revendeurs en ligne ou de la page Programme d&apos;affiliation, nous gardons ce que vous y indiquez (nom, adresse e-mail, société et site, ou compte, pays, message) et la provenance de votre visite, pour vous répondre et, si un accord est conclu, pour le suivre. Ces informations ne sont ni vendues ni transmises. Pour les faire effacer : contact@foolslabs.com.</p></section>
          <section><h2>Ticket à gratter</h2><p>Si vous grattez le ticket du site, nous gardons le lot tiré, la date, et une empreinte de votre connexion (votre adresse IP hachée, jamais l&apos;adresse elle-même) pendant 30 jours, pour qu&apos;un même visiteur ne puisse pas rejouer sans fin. Si vous réclamez votre gain, nous gardons aussi votre adresse e-mail, pour vous envoyer le code et, avant la sortie, l&apos;e-mail de lancement. Un cookie (<code>fools-ticket</code>) retrouve votre ticket ; il ne sert à rien d&apos;autre. Pour faire effacer ces données : contact@foolslabs.com.</p></section>
          {/* Ce que mesure le site (components/site/Suivi.tsx, api/suivi) : à tenir à jour avec le code. */}
          <section><h2>Mesure d&apos;audience</h2><p>Pour savoir combien de personnes visitent le site et d&apos;où elles viennent, nous notons chaque visite : les pages vues, le site ou le réseau d&apos;où vous arrivez (et, s&apos;il y en a une, l&apos;étiquette du lien que vous avez suivi), le type d&apos;appareil (téléphone ou ordinateur) et votre pays. Le pays est déduit de votre adresse IP à votre arrivée ; l&apos;adresse elle-même n&apos;est pas gardée. La visite est repérée par un identifiant tiré au hasard, gardé dans l&apos;onglet de votre navigateur et oublié à sa fermeture : pas de cookie, pas de compte, pas de suivi d&apos;un site à l&apos;autre. Si vous passez commande, la provenance de la visite est notée sur la commande. Rien de tout cela n&apos;est mesuré si votre navigateur demande à ne pas être suivi (« Do Not Track » ou « Global Privacy Control »).</p></section>
          <section><h2>Cookies</h2><p>Le site n&apos;utilise aucun cookie de suivi publicitaire. Le panier est conservé dans le stockage local de votre navigateur.</p></section>
          <section><h2>Vos droits</h2><p>Accès, rectification, effacement, portabilité : écrivez à contact@foolslabs.com. Responsable de traitement : PTM Guiz Holdings LLC, 30 North Gould Street, Sheridan, WY 82801, États-Unis.</p></section>
        </LegalPage>
      </main>
      <Footer />
    </>
  );
}
