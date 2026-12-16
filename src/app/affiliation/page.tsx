import type { Metadata } from "next";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { PartnerPage } from "@/components/site/PartnerPage";
import { Container } from "@/components/ui/Container";
import { AFFILIATION } from "@/lib/content/partners";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = { title: AFFILIATION.seo.title, description: AFFILIATION.seo.description, alternates: { canonical: AFFILIATION.path } };

/**
 * Le programme d'affiliation (2026-12-16, « rajoute une page […] programme d'affiliation »). La page décrit ce que le
 * site fait vraiment : un lien personnel (`?ref=`) et un code promo par partenaire, et l'attribution des commandes
 * (store/partners.ts, store/orders.ts). Le taux de commission n'est pas affiché : il ne l'a pas donné, il est précisé
 * à l'acceptation. Les deux règles : pas d'allégation, et la mention de la collaboration commerciale.
 */
export default function AffiliationPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Accueil", path: "/" }, { name: AFFILIATION.eyebrow, path: AFFILIATION.path }])} />
      <Header />
      <main>
        <PartnerPage kind="affiliation" eyebrow={AFFILIATION.eyebrow} title={AFFILIATION.title} intro={AFFILIATION.intro} stepsTitle="Comment ça marche" steps={AFFILIATION.steps} form={AFFILIATION.form}
          after={
            <section className="border-b">
              <Container className="py-16 md:py-20">
                <h2 className="display text-[clamp(1.8rem,4vw,3rem)] !leading-[0.95]">{AFFILIATION.rules.title}</h2>
                <ul className="mt-8 max-w-3xl space-y-4">
                  {AFFILIATION.rules.items.map((r) => <li key={r} className="flex gap-3 text-[1.05rem] leading-relaxed"><span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose" /><span>{r}</span></li>)}
                </ul>
              </Container>
            </section>
          }
        />
      </main>
      <Footer />
    </>
  );
}
