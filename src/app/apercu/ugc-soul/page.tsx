import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "UGC refaites avec Soul", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les quatre photos « façon téléphone » de la section
 * « Le pot, partout. » (src/lib/content/ugc.ts) refaites avec Soul (2026-12-19, « maintenant refais les UGC avec
 * Soul »). Les personnes et les décors viennent de Soul ; sur le pot simple que Soul a photographié, la VRAIE étiquette est
 * projetée (ugc/moi/projette.mjs, scratchpad) en gardant la lumière, les reflets et le grain de la photo (2026-12-19 :
 * « le pot doit vraiment être réaliste […] on voit que c'est comme un jeu vidéo » sur la première version 3D collée). À côté : la photo actuelle du site (faite en décembre avec Nano Banana). Rien n'est remplacé sur le
 * site avant son accord. Ce sont des images de personnes faites par IA (voir la note de ugc.ts sur la mention).
 */
const UGC = [
  { id: "miroir", label: "Dans le miroir", pret: false },
  { id: "vestiaire", label: "Au vestiaire", pret: false },
  { id: "dose", label: "La dose", pret: false },
  { id: "seance", label: "Avant la séance", pret: true },
];

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Les UGC, refaites avec Soul.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          À gauche la nouvelle photo (Soul, avec le vrai pot), à droite celle du site aujourd&apos;hui. Les photos arrivent une par une.
        </p>
        {UGC.map((u) => (
          <section key={u.id} className="mt-12">
            <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">{u.label}</h2>
            <div className="mt-5 grid max-w-3xl grid-cols-2 items-start gap-5">
              <figure>
                {u.pret ? (
                  // eslint-disable-next-line @next/next/no-img-element -- image de travail, à voir telle quelle
                  <img src={`/apercu/ugc-soul/${u.id}.jpg`} alt={`${u.label} : la nouvelle photo, faite avec Soul, avec le vrai pot FOOLS`} loading="lazy" style={{ aspectRatio: "9 / 16" }} className="block w-full rounded-card border object-cover" />
                ) : (
                  <div style={{ aspectRatio: "9 / 16" }} className="grid w-full place-items-center rounded-card border text-center text-doux">
                    <span className="label px-4">En cours</span>
                  </div>
                )}
                <figcaption className="label mt-2 text-rose">Nouvelle · Soul</figcaption>
              </figure>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
                <img src={`/apercu/ugc-soul/${u.id}-avant.jpg`} alt={`${u.label} : la photo actuelle du site`} loading="lazy" style={{ aspectRatio: "9 / 16" }} className="block w-full rounded-card border object-cover" />
                <figcaption className="label mt-2 text-doux">Actuelle · site</figcaption>
              </figure>
            </div>
          </section>
        ))}
      </Container>
    </main>
  );
}
