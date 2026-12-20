import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import * as imprime from "./imprime/Proposition";
import * as brutal from "./brutal/Proposition";
import * as tarot from "./tarot/Proposition";
import * as fanzine from "./fanzine/Proposition";

export const metadata: Metadata = { title: "Propositions pour le ticket à gratter", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : quatre pistes pour la fenêtre du ticket à gratter
 * (2026-12-20, « la carte ticket à gratter fait "trop IA", propose autre chose »). Chaque piste est dessinée en
 * statique, en trois états : à l'ouverture, à moitié grattée, gagnée. Les textes et les lots sont ceux du vrai ticket
 * (lib/content/ticket.ts). L'onglet « Ton ticket » noir chromé ne change pas. La piste choisie remplacera le dessin de
 * components/site/ScratchTicket.tsx (le tirage du lot, le grattage et l'e-mail ne bougent pas).
 */
const PISTES = [
  { id: "imprime", ...imprime },
  { id: "brutal", ...brutal },
  { id: "tarot", ...tarot },
  { id: "fanzine", ...fanzine },
];

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Le ticket à gratter, autrement.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          Quatre pistes, sans dorure ni paillettes : chacune montrée à l&apos;ouverture, à moitié grattée, puis gagnée. Les textes et les lots sont ceux du vrai ticket ; seul le dessin change. Dis-moi laquelle tu veux, et je la branche sur le vrai ticket.
        </p>
        <ol className="mt-6 flex flex-wrap gap-2">
          {PISTES.map((p, n) => (
            <li key={p.id}><a href={`#${p.id}`} className="label inline-block rounded-full border border-texte/30 px-3 py-1.5 hover:border-rose hover:text-rose">{n + 1}. {p.META.nom}</a></li>
          ))}
        </ol>
      </Container>
      {PISTES.map(({ Proposition, ...p }, n) => (
        <section key={p.id} id={p.id} className="scroll-mt-6 border-t border-texte/15 py-10 md:py-14">
          <Container>
            <p className="label text-rose">Piste {n + 1}</p>
            <h2 className="display mt-2 text-[clamp(1.6rem,3.6vw,2.4rem)] !leading-[0.95]">{p.META.nom}</h2>
            <p className="mt-2 max-w-2xl text-[0.98rem] leading-relaxed text-doux">{p.META.idee}</p>
            <Link href={`/apercu/ticket/${p.id}`} className="label mt-3 inline-block text-discret underline underline-offset-4 hover:text-rose">Voir seule</Link>
          </Container>
          <div className="mt-6">
            <Proposition />
          </div>
        </section>
      ))}
    </main>
  );
}
