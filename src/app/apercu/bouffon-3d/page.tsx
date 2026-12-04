import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { ModelPreview } from "@/components/site/ModelPreview";

export const metadata: Metadata = { title: "Essai : le bouffon en 3D", robots: { index: false, follow: false } };

/**
 * Page d'essai, hors du site (aucun lien n'y mène, hors index) : le premier modèle 3D de la mascotte (2026-12-04),
 * à côté de la vue de référence dont il est tiré. Sert à décider si on continue dans cette voie.
 */
export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Essai · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Le bouffon en 3D.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">Premier essai : un modèle fabriqué automatiquement à partir d&apos;une seule vue de face. Fais-le tourner au doigt ou à la souris. Le dos, que la vue de face ne montre pas, a été inventé par le générateur.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="overflow-hidden rounded-card border bg-[#1b1b1d]">
            <p className="label border-b px-4 py-2.5 text-doux">Le modèle 3D</p>
            <ModelPreview src="/models/bouffon-fools-essai.glb" alt="Le bouffon de FOOLS, modèle 3D d'essai" className="h-[70vh] min-h-[28rem]" />
          </div>
          <div className="overflow-hidden rounded-card border bg-[#bdbdbd]">
            <p className="label border-b border-black/15 px-4 py-2.5 text-noir/70">La vue de référence</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- image d'essai, fichier fixe */}
            <img src="/apercu/bouffon-3d-reference.jpg" alt="Le bouffon de face, corps entier, sur fond gris" className="block h-[70vh] min-h-[28rem] w-full object-contain" />
          </div>
        </div>
      </Container>
    </main>
  );
}
