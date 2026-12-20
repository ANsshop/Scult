import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "UGC refaites avec Soul", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les quatre photos « façon téléphone » de la section
 * « Le pot, partout. » (ancienne src/lib/content/ugc.ts, section retirée du site le 2026-12-20) refaites avec Soul (2026-12-19, « maintenant refais les UGC avec
 * Soul »). Les personnes et les décors viennent de Soul. Deuxième version (même jour, après « le pot est disproportionné,
 * il se chevauche, l'angle n'est pas bon, il est aplati ») : le pot simple de Soul est remplacé par le vrai produit,
 * redessiné par Nano Banana 2.1 (édition masquée, vues du vrai pot en référence) pour avoir sa vraie forme, son angle et
 * la lumière de la scène ; ses petits textes faux sont ensuite remplacés par ceux de la vraie étiquette (N°001,
 * CITRULLINE 8 G, BÊTA-ALANINE 3,2 G, CAFÉINE 520 MG), et les tons de la photo d'origine rétablis. À côté : la photo
 * actuelle du site (faite en décembre avec Nano Banana). Rien n'est remplacé sur le
 * site avant son accord. Ce sont des images de personnes faites par IA (voir la note de ugc.ts sur la mention).
 */
const UGC = [
  { id: "miroir", label: "Dans le miroir", pret: true },
  { id: "vestiaire", label: "Au vestiaire", pret: true },
  { id: "dose", label: "La dose", pret: true },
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
