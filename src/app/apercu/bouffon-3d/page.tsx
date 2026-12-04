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
        {/* Des créas faites avec le modèle : même bouffon, autre angle, autre lumière (scripts/3d/render_bouffon_crea.py) */}
        <h2 className="display mt-14 text-[clamp(1.6rem,3.6vw,2.6rem)] !leading-[0.95]">Des créas faites avec le modèle.</h2>
        <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-doux">Deux rendus sortis directement du modèle 3D, dans l&apos;éclairage de la marque. C&apos;est le même bouffon, vu d&apos;où on veut.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- images d'essai, fichiers fixes */}
          <img src="/apercu/bouffon-3d-crea-contre-plongee.jpg" alt="Le bouffon en contre-plongée, sous une lampe, sur fond noir" loading="lazy" className="block w-full rounded-card border" />
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/apercu/bouffon-3d-crea-banniere.jpg" alt="Le bouffon à droite d'un cadre large, la gauche laissée noire pour un titre" loading="lazy" className="block w-full self-start rounded-card border" />
        </div>
        {/* La méthode retenue pour les créas : le rendu 3D fixe la pose, l'angle et la lumière ; l'IA lui donne la matière du hero */}
        <h2 className="display mt-14 text-[clamp(1.6rem,3.6vw,2.6rem)] !leading-[0.95]">Le rendu 3D, fini en photo.</h2>
        <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-doux">Le rendu large ci-dessus a servi de guide : même pose, même angle, même lumière. Le sous-sol, le grain et la matière sont ceux du hero.</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- image d'essai, fichier fixe */}
        <img src="/apercu/bouffon-3d-crea-finition.jpg" alt="Le bouffon debout dans la salle de sport en sous-sol, à droite du cadre, poings serrés" loading="lazy" className="mt-6 block w-full rounded-card border" />
        {/* Le pot dans la main (scripts/3d/bouffon_pot.py) : le vrai modèle 3D du pot, à sa taille, posé contre le poing droit */}
        <h2 id="pot" className="display mt-14 scroll-mt-6 text-[clamp(1.6rem,3.6vw,2.6rem)] !leading-[0.95]">Avec le pot dans la main.</h2>
        <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-doux">Le pot est le vrai modèle 3D du produit, à sa taille, placé dans le poing droit. Le modèle du bouffon est une statue : ses doigts ne bougent pas, c&apos;est la finition photo qui les referme sur le pot.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="overflow-hidden rounded-card border bg-[#1b1b1d]">
            <p className="label border-b px-4 py-2.5 text-doux">Le modèle 3D, pot en main</p>
            <ModelPreview src="/models/bouffon-fools-pot-essai.glb" alt="Le bouffon de FOOLS avec le pot dans la main droite, modèle 3D d'essai" className="h-[70vh] min-h-[28rem]" />
          </div>
          <figure className="self-start">
            {/* eslint-disable-next-line @next/next/no-img-element -- image d'essai, fichier fixe */}
            <img src="/apercu/bouffon-3d-pot-finition-serre.jpg" alt="Le bouffon tient le pot FOOLS Pre-Workout dans la main droite, plan serré" loading="lazy" className="block w-full rounded-card border" />
            <figcaption className="label mt-2.5 text-doux">Fini en photo · format 4:5</figcaption>
          </figure>
        </div>
        <figure className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/apercu/bouffon-3d-pot-finition-banniere.jpg" alt="Le bouffon dans la salle en sous-sol, le pot FOOLS Pre-Workout dans la main droite, la gauche du cadre laissée libre pour un titre" loading="lazy" className="block w-full rounded-card border" />
          <figcaption className="label mt-2.5 text-doux">Fini en photo · format bannière</figcaption>
        </figure>
        <p className="label mt-10 text-doux">Les rendus 3D qui ont servi de guide</p>
        <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/apercu/bouffon-3d-pot-serre.jpg" alt="Rendu 3D : le bouffon, le pot contre le poing droit, plan serré" loading="lazy" className="block w-full rounded-card border" />
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/apercu/bouffon-3d-pot-banniere.jpg" alt="Rendu 3D : le bouffon avec le pot, cadre large" loading="lazy" className="block w-full self-start rounded-card border" />
        </div>
      </Container>
    </main>
  );
}
