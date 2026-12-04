import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { IngredientLinks } from "@/components/site/Article";
import { JsonLd } from "@/components/site/JsonLd";
import FORMULE from "@/lib/content/cri-formule.json";
import { GUIDE, GUIDES, INGREDIENTS } from "@/lib/content/guides";
import { breadcrumbJsonLd } from "@/lib/seo";

const PATH = "/ingredients";
const CRUMBS = [{ name: "Accueil", path: "/" }, { name: "Ingrédients", path: PATH }];
const TITLE = "Les ingrédients d'un pre workout, un par un";
const DESCRIPTION = `Citrulline, bêta-alanine, caféine, guarana, tyrosine, L-théanine, lion's mane, capsaïcine, mucuna, DMAE, huperzine A : ce que chaque ingrédient est, et sa dose dans une dose de ${FORMULE.dose} de FOOLS.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
};

/** Le sommaire des fiches d'ingrédients : une seule adresse d'où toutes les fiches et tous les guides sont liés. */
export default function IngredientsPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(CRUMBS)} />
      <Header />
      <main>
        <Container className="py-16 md:py-24">
          <div className="max-w-3xl">
            <p className="label text-rose">Ingrédients</p>
            <h1 className="display ombre-titre mt-4 text-[clamp(2.1rem,5.4vw,3.9rem)] !leading-[0.92]">{TITLE}.</h1>
            <p className="mt-7 text-[1.15rem] leading-relaxed text-doux">
              Une fiche par ingrédient : ce que c&apos;est, comment lire sa dose sur une étiquette, ce que la réglementation permet d&apos;en dire. Aucune promesse d&apos;effet. Les doses indiquées sont celles d&apos;une dose de {FORMULE.dose} de FOOLS.
            </p>
            <IngredientLinks title="Les fiches" items={INGREDIENTS.map((i) => ({ slug: i.slug, name: i.name, note: i.facts.find(([k]) => k === "Dans FOOLS")?.[1] ?? "" }))} />
            <section className="mt-14">
              <h2 className="display text-[clamp(1.5rem,3.2vw,2.2rem)] !leading-[0.95]">Les guides</h2>
              <ul className="mt-5 space-y-2 text-[1.05rem]">
                {[{ path: GUIDE.path, name: GUIDE.title }, ...GUIDES.map((g) => ({ path: `/guide/${g.slug}`, name: g.title }))].map((g) => (
                  <li key={g.path}><Link href={g.path} className="font-semibold underline underline-offset-4 hover:text-rose">{g.name}</Link></li>
                ))}
              </ul>
            </section>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
