import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "UGC vidéo · Muse", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les UGC en vidéo (2026-12-20, « pour les UGC vidéo
 * utilise le modèle Muse sur Higgsfield, sans oublier la fiche du produit », fait en autonomie pendant sa nuit).
 * Muse Video 2.0 (Meta), 10 s en 9:16 avec le son de la salle, sans voix ; en références : la photo UGC validée de la
 * scène (public/apercu/ugc-soul), la feuille de référence du pot (public/apercu/feuille-pot-fools.jpg) et deux vues du
 * vrai pot 3D. Deux variantes par scène. Les vidéos (public/apercu/ugc-video/) ne sont pas versionnées : elles partent
 * avec le déploiement de l'aperçu.
 */
const SCENES = [
  { id: "miroir", nom: "Le miroir", idee: "Selfie au flash dans le miroir de la salle, il montre le pot puis contracte le bras." },
  { id: "vestiaire", nom: "Le vestiaire", idee: "Assis dans le vestiaire, il montre le pot à la caméra, le shaker à côté." },
  { id: "dose", nom: "La dose", idee: "Vue de dessus : le pot ouvert, une dose de poudre rose versée dans le shaker." },
  { id: "seance", nom: "Avant la séance", idee: "Selfie dans une salle claire, le pot à côté du visage, puis direction le rack." },
];

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Les UGC, en vidéo.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          Faites avec Muse sur Higgsfield, à partir des photos UGC validées et de la fiche du pot. 10 secondes, format TikTok et Reels, avec le son de la salle et sans voix. Deux variantes par scène : touche une vidéo pour la lancer, avec le son.
        </p>
        {SCENES.map((s) => (
          <section key={s.id} className="mt-12">
            <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">{s.nom}</h2>
            <p className="mt-2 max-w-2xl text-[0.95rem] text-doux">{s.idee}</p>
            <div className="mt-5 grid max-w-3xl grid-cols-2 items-start gap-5">
              {["a", "b"].map((v) => (
                <figure key={v}>
                  <video src={`/apercu/ugc-video/${s.id}-${v}.mp4`} poster={`/apercu/ugc-video/${s.id}-${v}.jpg`} controls playsInline preload="none" className="block aspect-[9/16] w-full rounded-card border bg-black object-cover" />
                  <figcaption className="label mt-2 text-doux">Variante {v.toUpperCase()}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}
      </Container>
    </main>
  );
}
