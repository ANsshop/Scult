import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Vidéo TikTok longue · brouillons", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les brouillons de la vidéo TikTok longue
 * (2026-12-17, « fais une seule vidéo travaillée […] le pot qui s'ouvre et de la poudre rose qui éclate en slow
 * motion »). Le plan 3D est fabriqué par scripts/3d/poudre_scene.py dans la salle de scripts/3d/casier_scene.py.
 * Un lecteur dans une page : un lien direct vers le fichier ne s'ouvrait pas chez lui (2026-12-18).
 */
export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Vidéo TikTok longue.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          Le brouillon du plan en 3D : le pot tremble, le couvercle saute, la poudre rose jaillit, puis le ralenti pendant que la caméra tourne autour. Demi-taille et basse qualité, sans texte ni son : c&apos;est le mouvement qu&apos;il faut juger.
        </p>

        <section className="mt-12">
          <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">Brouillon · le pot éclate</h2>
          <div className="mt-5 grid items-start gap-6 sm:grid-cols-3">
            <figure>
              <video src="/apercu/tiktok/brouillon-poudre.mp4" poster="/apercu/tiktok/brouillon-poudre.jpg" controls autoPlay muted loop playsInline preload="auto" style={{ aspectRatio: "9 / 16" }} className="block w-full rounded-card border bg-black" />
              <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="label text-doux">7 secondes · brouillon</span>
                <a href="/apercu/tiktok/brouillon-poudre.mp4" download className="label underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Télécharger</a>
              </figcaption>
            </figure>
            <figure className="sm:col-span-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- image de travail, à voir telle quelle */}
              <img src="/apercu/tiktok/essai-poudre.jpg" alt="Quatre images du plan : le pot fermé, le couvercle qui saute, la gerbe de poudre rose, le nuage au ralenti" loading="lazy" className="block w-full rounded-card border" />
              <figcaption className="label mt-2.5 text-doux">Quatre images du même plan, si la vidéo ne se lance pas</figcaption>
            </figure>
          </div>
        </section>
      </Container>
    </main>
  );
}
