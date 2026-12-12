import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "La tête du fou", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : la nouvelle tête du bouffon (2026-12-08, « il faut
 * qu'on revoie la tête du fou », d'après son image de référence : le visage craquelé à la fissure de liquide rose),
 * validée (« parfait ») puis mise en place le même jour. Chaque image du site où il apparaît est montrée avant et après.
 * Seule la tête change : le corps, les mains, le pot et le décor sont ceux de l'image d'origine.
 * Les images de cette page sont fabriquées par scripts/fou-tete-apercu.mjs (à lancer avant de remplacer les sources).
 */
const IMAGES = [
  { id: "hero-dark-desktop", label: "Accueil, première affiche · ordinateur", large: true },
  { id: "hero-dark-mobile", label: "Accueil, première affiche · téléphone", large: false },
  { id: "hero-tirage-blanc-desktop", label: "Accueil, affiche du tirage · ordinateur", large: true },
  { id: "hero-tirage-blanc-mobile", label: "Accueil, affiche du tirage · téléphone", large: false },
  { id: "tirage-scene-blanc", label: "Section « Les clés de la salle. »", large: false },
  { id: "pot-avant-serre-net", label: "E-mail « C'est parti. » et créas", large: false },
  { id: "hero-tirage-desktop", label: "Affiche du tirage, version sombre · ordinateur (en réserve)", large: true },
  { id: "hero-tirage-mobile", label: "Affiche du tirage, version sombre · téléphone (en réserve)", large: false },
  { id: "tirage-scene", label: "Section du tirage, version sombre (en réserve)", large: false },
];

function Vue({ src, alt, label }: { src: string; alt: string; label: string }) {
  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element -- image de travail, à voir telle quelle */}
      <img src={src} alt={alt} loading="lazy" className="block w-full rounded-card border" />
      <figcaption className="label mt-2 text-doux">{label}</figcaption>
    </figure>
  );
}

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">La tête du fou.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          La nouvelle tête, d&apos;après l&apos;image de référence. Seule la tête change : le corps, les mains, le pot et le décor restent ceux des images d&apos;avant. Validée le 8 décembre 2026 : elle est en place sur le site, dans les e-mails et dans la vidéo de la section du tirage.
        </p>

        <section className="mt-12">
          <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">La fiche de la tête</h2>
          <p className="mt-2 text-doux">En haut à gauche, l&apos;image de référence. Les autres vues sont la tête telle qu&apos;elle est dans les images ci-dessous.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/apercu/fou/fiche-tete.jpg" alt="La nouvelle tête du bouffon sous cinq angles, à côté de l'image de référence" className="mt-5 block w-full rounded-card border" />
        </section>

        {IMAGES.map((image) => (
          <section key={image.id} className="mt-14">
            <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">{image.label}</h2>
            <div className={`mt-5 grid gap-6 ${image.large ? "" : "sm:grid-cols-2 lg:max-w-4xl"}`}>
              <Vue src={`/apercu/fou/apres/${image.id}.jpg`} alt={`${image.label} : avec la nouvelle tête`} label="Après" />
              <Vue src={`/apercu/fou/avant/${image.id}.jpg`} alt={`${image.label} : l'image actuelle`} label="Avant" />
            </div>
          </section>
        ))}
      </Container>
    </main>
  );
}
