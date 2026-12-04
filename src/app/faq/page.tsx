import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/site/JsonLd";
import { FAQ_ITEMS } from "@/lib/content/faq";
import { FaqList } from "@/components/site/FaqList";
import { breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Questions fréquentes",
  description: "Composition et dosages de FOOLS, caféine, picotements, délais et tarifs de livraison en Europe, retours, paiement, fabrication.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <>
      <JsonLd data={faqPageJsonLd(FAQ_ITEMS)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Accueil", path: "/" }, { name: "FAQ", path: "/faq" }])} />
      <Header />
      <main>
        <Container className="py-16 md:py-24">
          <p className="label text-rose">FAQ</p>
          <h1 className="display ombre-titre mt-4 text-[clamp(2.4rem,7vw,6rem)]">Questions fréquentes.</h1>
          <FaqList items={FAQ_ITEMS} group="faq" className="mt-12 max-w-3xl text-lg" />
        </Container>
      </main>
      <Footer />
    </>
  );
}
