import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { ModelPreview } from "@/components/site/ModelPreview";
import { TirageScene } from "@/components/site/TirageScene";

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
        {/* Le pot tendu vers l'objectif (scripts/3d/bouffon_pot_avant.py puis bouffon-pot-pose.mjs) : le pot est le rendu
            du modèle 3D de la fiche produit, reposé tel quel sur la photo — son étiquette n'est pas redessinée. */}
        <h2 id="pot" className="display mt-14 scroll-mt-6 text-[clamp(1.6rem,3.6vw,2.6rem)] !leading-[0.95]">Le pot en avant.</h2>
        <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-doux">Le pot est le vrai modèle 3D, celui de la fiche produit : il est rendu au premier plan, au grand-angle, puis reposé tel quel sur la photo. L&apos;étiquette est donc exacte, jusqu&apos;aux petits textes. Le bouffon, son bras et la salle viennent de la finition photo.</p>
        <figure className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- image d'essai, fichier fixe */}
          <img src="/apercu/bouffon-3d-pot-avant-banniere.jpg" alt="Le bouffon tend le pot FOOLS Pre-Workout vers l'objectif ; le pot est net au premier plan, lui flou derrière, la gauche du cadre libre pour un titre" loading="lazy" className="block w-full rounded-card border" />
          <figcaption className="label mt-2.5 text-doux">Format bannière</figcaption>
        </figure>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
            <img src="/apercu/bouffon-3d-pot-avant-serre.jpg" alt="Le bouffon tend le pot FOOLS Pre-Workout vers l'objectif, en contre-plongée sous la lampe du sous-sol" loading="lazy" className="block w-full rounded-card border" />
            <figcaption className="label mt-2.5 text-doux">Format 4:5</figcaption>
          </figure>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
            <img src="/apercu/bouffon-3d-pot-avant-guide-serre.jpg" alt="Le guide 3D : le pot du modèle au premier plan, le bouffon 3D flou derrière" loading="lazy" className="block w-full rounded-card border" />
            <figcaption className="label mt-2.5 text-doux">Le guide 3D dont elle part : le même pot, déjà à sa place</figcaption>
          </figure>
        </div>
        <div className="mt-6 overflow-hidden rounded-card border bg-[#1b1b1d]">
          <p className="label border-b px-4 py-2.5 text-doux">Les deux modèles 3D réunis : le pot dans le poing</p>
          <ModelPreview src="/models/bouffon-fools-pot-essai.glb" alt="Le bouffon de FOOLS avec le pot dans la main droite, modèle 3D d'essai" className="h-[60vh] min-h-[24rem]" />
        </div>
        {/* La scène du tirage, en vraie 3D (scripts/3d/scene_tirage.py) : essayée dans la section de l'accueil le
            2026-12-04, remplacée le jour même par son image finie en photo. */}
        <h2 id="scene" className="display mt-14 scroll-mt-6 text-[clamp(1.6rem,3.6vw,2.6rem)] !leading-[0.95]">La scène du tirage, à faire tourner.</h2>
        <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-doux">Le bouffon, un banc, le pot et les clés de la salle, dans une vraie scène 3D. C&apos;est elle qui sert de guide à l&apos;image de la section du tirage, sur l&apos;accueil.</p>
        <p className="label mt-8 text-doux">L&apos;image de la section, en deux décors : la pièce blanche (en place) et le sous-sol</p>
        <div className="mt-3 grid gap-6 md:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- images d'essai, fichiers fixes */}
          <img src="/bouffon/tirage-scene-blanc-1200.webp" alt="Le pot et les clés sur le banc, le bouffon assis derrière, dans une pièce blanche" loading="lazy" className="block w-full rounded-card border" />
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/bouffon/tirage-scene-1200.webp" alt="Le pot et les clés sur le banc, le bouffon assis derrière, dans le sous-sol" loading="lazy" className="block w-full rounded-card border" />
        </div>
        <TirageScene alt="Scène 3D : le bouffon debout derrière un banc ; sur le banc, le pot FOOLS Pre-Workout et un trousseau de clés à l'étiquette rose" hint="Scène 3D · fais-la tourner" className="mt-6 h-[80vh] min-h-[30rem] rounded-card border" />
      </Container>
    </main>
  );
}
