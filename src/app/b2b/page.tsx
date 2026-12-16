import type { Metadata } from "next";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { PartnerPage } from "@/components/site/PartnerPage";
import { Container } from "@/components/ui/Container";
import { B2B } from "@/lib/content/partners";
import { HERO } from "@/lib/content/site";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = { title: B2B.seo.title, description: B2B.seo.description, alternates: { canonical: B2B.path } };

/**
 * La page des revendeurs en ligne (2026-12-16, « rajoute une page B2B », puis « quand je dis B2B, les revendeurs sur
 * internet » : le produit ne se vend ni en magasin ni en salle). Pas de tarif ni de minimum affichés — ils sont envoyés en réponse à la demande (lib/content/partners.ts).
 * Les faits sur le produit sont ceux du site : la ligne de doses du hero, le lieu de fabrication des mentions légales.
 */
const FACTS = [
  ["Le produit", "FOOLS Pre-Workout, goût fraise piquante. Pot de 400 g, 20 doses."],
  ["Les doses, sur le pot", HERO.text],
  ["D'où il vient", "Fabriqué aux États-Unis, expédié depuis des entrepôts de l'Union européenne. Lots numérotés."],
];

export default function B2BPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Accueil", path: "/" }, { name: B2B.eyebrow, path: B2B.path }])} />
      <Header />
      <main>
        <PartnerPage kind="b2b" eyebrow={B2B.eyebrow} title={B2B.title} intro={B2B.intro} stepsTitle="Comment ça se passe" steps={B2B.steps} form={B2B.form}>
          <section className="border-b">
            <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-2">
              <div>
                <h2 className="display text-[clamp(1.8rem,4vw,3rem)] !leading-[0.95]">Pour qui</h2>
                <ul className="mt-8 divide-y border-y">
                  {B2B.who.map(([name, text]) => <li key={name} className="py-5"><p className="display text-[1.2rem] !leading-none">{name}</p><p className="mt-2 text-[0.95rem] text-doux">{text}</p></li>)}
                </ul>
              </div>
              <div>
                <h2 className="display text-[clamp(1.8rem,4vw,3rem)] !leading-[0.95]">Ce que vous vendez</h2>
                <dl className="mt-8 divide-y border-y">
                  {FACTS.map(([name, text]) => <div key={name} className="py-5"><dt className="label text-discret">{name}</dt><dd className="mt-2 leading-relaxed">{text}</dd></div>)}
                </dl>
              </div>
            </Container>
          </section>
        </PartnerPage>
      </main>
      <Footer />
    </>
  );
}
