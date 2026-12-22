import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { DosePot } from "@/components/site/DosePot";
import { DoseSection, doseScenes } from "@/components/site/KeyFacts";
import { LaunchProvider } from "@/components/site/LaunchContext";
import { getLaunch } from "@/lib/launch";

export const metadata: Metadata = { title: "L'accueil avant la sortie", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : le haut de l'accueil tel qu'il est AVANT la
 * sortie — boutique fermée, liste d'attente ouverte — quel que soit le réglage de la base. En local la boutique est
 * ouverte : sans cette page, on n'y voit jamais le formulaire d'e-mail de la section du pot (2026-12-22, « au lieu
 * d'un seul bouton "Voir le produit", un formulaire d'e-mail pour avertir quand le produit sera dispo »).
 * Le formulaire est le vrai : il inscrit dans la liste d'attente de la base de la machine.
 */
export default async function AvantSortie() {
  const launch = await getLaunch();
  return (
    <LaunchProvider value={{ open: false, when: launch.when, waitlist: true }}>
      <Header overlay />
      <main>
        <Hero />
        <DosePot doses={doseScenes()} />
        <DoseSection />
      </main>
    </LaunchProvider>
  );
}
