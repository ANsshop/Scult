import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/site/JsonLd";
import { FAQ_ITEMS } from "@/lib/content/faq";
import { FaqList } from "@/components/site/FaqList";
import { breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";
import { lp, t, tr } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "FAQ pre workout : caféine, picotements, DMAA, livraison",
  description: "Les questions qu'on pose avant d'acheter un pre workout : ce que c'est, combien de caféine, pourquoi ça picote, DMAA, créatine, quand le prendre. Et pour FOOLS : livraison en Europe, retours, paiement.",
  alternates: { canonical: "/faq", languages: { fr: "/faq", en: "/en/faq", "x-default": "/faq" } },
};

export default function FaqPage() {
  return (
    <>
      {/* Les données lues par les moteurs suivent la langue de la page ; la liste affichée est traduite par FaqList */}
      <JsonLd data={faqPageJsonLd(tr(FAQ_ITEMS))} />
      <JsonLd data={breadcrumbJsonLd([{ name: t("Accueil"), path: lp("/") }, { name: t("FAQ"), path: lp("/faq") }])} />
      <Header />
      <main>
        <Container className="py-16 md:py-24">
          <p className="label text-rose">{t("FAQ")}</p>
          <h1 className="display ombre-titre mt-4 text-[clamp(2.4rem,7vw,6rem)]">{t("Questions fréquentes.")}</h1>
          <FaqList items={FAQ_ITEMS} group="faq" className="mt-12 max-w-3xl text-lg" />
        </Container>
      </main>
      <Footer />
    </>
  );
}
