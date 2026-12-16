import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { RequestForm } from "./RequestForm";

/**
 * Le gabarit commun des pages /b2b et /affiliation : un titre en deux couleurs, le texte d'introduction, les étapes
 * numérotées, deux blocs libres (`children` avant les étapes : à qui ça s'adresse ; `after` après : les règles), puis
 * le formulaire sur fond noir.
 * Les textes viennent de lib/content/partners.ts.
 */
export function PartnerPage({ kind, eyebrow, title, intro, stepsTitle, steps, children, after, form }: {
  kind: "b2b" | "affiliation";
  eyebrow: string;
  title: { main: string; accent: string };
  intro: string;
  stepsTitle: string;
  steps: string[][];
  children?: React.ReactNode;
  after?: React.ReactNode;
  form: { title: string; note: string };
}) {
  return (
    <>
      <section className="border-b">
        <Container className="py-16 md:py-24">
          <nav aria-label="Fil d'Ariane" className="label text-discret"><Link href="/" className="hover:text-rose">Accueil</Link> <span aria-hidden>/</span> <span aria-current="page" className="text-texte">{eyebrow}</span></nav>
          <p className="label mt-8 text-rose">{eyebrow}</p>
          <h1 className="display ombre-titre mt-4 text-[clamp(2.8rem,9vw,7.5rem)] !leading-[0.9]">{title.main} <span className="text-rose">{title.accent}</span></h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-doux">{intro}</p>
          <a href="#demande" className="label mt-8 inline-flex items-center gap-2 text-texte underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">{form.title} <span aria-hidden className="text-rose">↓</span></a>
        </Container>
      </section>

      {children}

      <section className="border-b">
        <Container className="py-16 md:py-24">
          <h2 className="display text-[clamp(1.8rem,4vw,3rem)] !leading-[0.95]">{stepsTitle}</h2>
          <ol className={`mt-8 grid gap-4 ${steps.length > 3 ? "sm:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
            {steps.map(([name, text], i) => (
              <li key={name} className="carte-reflet rounded-card border bg-surface p-6 md:p-7">
                <p className="label text-rose">{String(i + 1).padStart(2, "0")}</p>
                <p className="display mt-4 text-[1.35rem] !leading-none">{name}</p>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-doux">{text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {after}

      <section id="demande" className="sombre scroll-mt-24 bg-fond text-texte">
        <Container className="py-16 md:py-24">
          <div className="max-w-3xl">
            <h2 className="display text-[clamp(1.8rem,4vw,3rem)] !leading-[0.95]">{form.title}</h2>
            <div className="mt-8"><RequestForm kind={kind} note={form.note} /></div>
          </div>
        </Container>
      </section>
    </>
  );
}
