import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Essais Soul : deuxième affiche du hero", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : la deuxième affiche du hero refaite avec le modèle
 * Soul de Higgsfield (2026-12-16, « si on peut générer la même mais avec le modèle Soul »). Six essais bruts, tels que
 * le modèle les sort : rien n'est retouché, rien n'est en place sur le site. Le pot y est redessiné par le modèle
 * (texte de l'étiquette faux) : sur une image retenue, le vrai pot et la tête validée seraient reposés.
 */
const ESSAIS = [1, 2, 3, 4, 5, 6];

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Essais Soul.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">La deuxième affiche du hero, redemandée au modèle Soul de Higgsfield. Six essais bruts, sans retouche. Rien n&apos;est en place sur le site.</p>
        <section className="mt-12">
          <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">L&apos;affiche actuelle</h2>
          {/* eslint-disable-next-line @next/next/no-img-element -- image de travail, à voir telle quelle */}
          <img src="/apercu/soul/actuelle.jpg" alt="L'affiche actuelle : le bouffon tend le pot et tient les clés, dans la pièce blanche" className="mt-5 block w-full rounded-card border" />
        </section>
        {ESSAIS.map((n) => (
          <section key={n} className="mt-12">
            <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">Essai {n}</h2>
            {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
            <img src={`/apercu/soul/essai-${n}.jpg`} alt={`Essai ${n} du modèle Soul`} loading="lazy" className="mt-5 block w-full rounded-card border" />
          </section>
        ))}
      </Container>
    </main>
  );
}
