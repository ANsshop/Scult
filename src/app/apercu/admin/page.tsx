import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Admin : traçabilité et audience", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les nouveaux écrans de l'admin (2026-12-16,
 * « dans le dashboard admin tout doit être traçable »), en captures. L'admin lui-même demande une connexion et une
 * base de données : l'aperçu n'en a pas, d'où ces images. Elles sont prises sur la base locale, remplie d'un jeu
 * d'essai : tous les noms et tous les chiffres y sont inventés.
 */
const SHOTS = [
  { file: "audience", title: "Audience", text: "Les visiteurs en ligne sur la carte, les visites par jour, téléphone ou ordinateur, les plateformes, les pays, les moyens de paiement, les influenceurs et les campagnes." },
  { file: "commande", title: "Une commande : sa provenance", text: "Sur chaque commande : la plateforme, la campagne, l'influenceur, le code promo, l'appareil, le pays de la visite et le moyen de paiement." },
  { file: "commandes", title: "La liste des commandes", text: "Une colonne « Provenance » : la plateforme, le partenaire et l'appareil." },
  { file: "influenceurs", title: "Influenceurs", text: "Chaque partenaire, son lien à lui donner, ses codes, et ce qu'il a amené." },
  { file: "influenceur", title: "La fiche d'un influenceur", text: "Son lien, ses codes promo, ses visites, ses commandes et ses ventes." },
];

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Admin : traçabilité et audience.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">Les nouveaux écrans de l&apos;admin, en captures. Les noms et les chiffres sont un jeu d&apos;essai inventé, pas les vôtres.</p>
        {SHOTS.map((s) => (
          <section key={s.file} className="mt-14">
            <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">{s.title}</h2>
            <p className="mt-2 max-w-2xl text-doux">{s.text}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- capture d'écran, à voir telle quelle */}
            <img src={`/apercu/admin/${s.file}.jpg`} alt={`Capture de l'admin : ${s.title}`} loading="lazy" className="mt-5 block w-full rounded-card border" />
          </section>
        ))}
      </Container>
    </main>
  );
}
