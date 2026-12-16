import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" }, robots: { index: false } };

/* ⚠️ BLOQUANT AVANT VENTE — voir ASSUMPTIONS.md */
export default function Page() {
  return (
    <>
      <Header />
      <main>
        <LegalPage eyebrow="Légal" title="Mentions légales" updated="décembre 2026">
          {/* 2026-12-16, à sa demande : la société vend depuis les États-Unis, où est son siège ; le stock est dans des
              entrepôts de l'Union européenne. Raison sociale et adresse données par lui le même jour (« LLC ptm guiz holings, 30 north gould street sheridan wy 82801 », « made in usa ») ;
              puis l'EIN (« ein 384395968 ») ; il ne veut communiquer ni le nom du directeur de la publication ni la personne
              responsable dans l'UE (« le nom ne le communique pas et la personne responsable eu non plus ») : ces deux lignes sont retirées.
              Le champ entre crochets qui reste est à lui : rien n'est inventé. */}
          <section><h2>Éditeur</h2><p>FOOLS est une marque de PTM Guiz Holdings LLC, société de droit américain (limited liability company)<br />Immatriculée dans l&apos;État du Wyoming<br />Numéro d&apos;identification fiscale américain (EIN) : 38-4395968<br />Siège social : 30 North Gould Street, Sheridan, WY 82801, États-Unis<br />E-mail : contact@foolslabs.com</p></section>
          <section><h2>Vente et expédition</h2><p>Les produits sont fabriqués aux États-Unis et vendus par cette société, depuis les États-Unis, où se trouve son siège social. Le stock, lui, est dans des entrepôts situés dans l&apos;Union européenne : c&apos;est de là que partent les colis, et c&apos;est ce qui permet les délais indiqués sur la page <Link href="/livraison-retours" className="underline underline-offset-4 hover:text-rose">Livraison &amp; retours</Link>.</p></section>
          <section><h2>Compléments alimentaires</h2><p>Les produits vendus sont des compléments alimentaires déclarés auprès de la DGCCRF (téléprocédure Teleicare) — [numéro de déclaration à compléter].</p></section>
          <section><h2>Hébergement</h2><p>ALEXHOST SRL, Chișinău, République de Moldavie — alexhost.com<br />[adresse postale et téléphone de l&apos;hébergeur à compléter]</p></section>
          <section><h2>Propriété intellectuelle</h2><p>Les contenus du site (textes, visuels, marque FOOLS) sont protégés. Toute reproduction sans autorisation écrite est interdite.</p></section>
        </LegalPage>
      </main>
      <Footer />
    </>
  );
}
