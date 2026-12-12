import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Article, IngredientLinks, ingredientCards } from "@/components/site/Article";
import { JsonLd } from "@/components/site/JsonLd";
import { GUIDE, GUIDES, INGREDIENTS, PUBLISHED, UPDATED } from "@/lib/content/guides";
import { pageMeta } from "@/lib/i18n/meta";
import { getLang, lp, t, tr } from "@/lib/i18n/server";
import { articleJsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMeta("fr", GUIDE.path, { title: GUIDE.seoTitle, description: GUIDE.description });

/**
 * Le guide du pré-workout : la page de fond du site, celle qui répond aux questions qu'on pose avant d'acheter.
 * Version anglaise (app/en/guide/pre-workout) : la même page, après `setLang("en")`.
 */
export default function GuidePage() {
  const g = tr(GUIDE);
  const crumbs = [{ name: t("Accueil"), path: lp("/") }, { name: t("Guide du pré-workout"), path: g.path }];
  return (
    <>
      <JsonLd data={articleJsonLd({ path: g.path, title: g.title, description: g.description, published: PUBLISHED, modified: UPDATED, image: "/opengraph-image.jpg", lang: getLang() })} />
      <JsonLd data={faqPageJsonLd(g.questions)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Header />
      <main>
        <Article crumbs={crumbs} eyebrow={g.eyebrow} title={g.title} intro={g.intro} summaryTitle="L'essentiel" summary={g.summary} sections={g.sections} questions={g.questions} sources={g.sources} updated={UPDATED}>
          <nav aria-label={t("À lire aussi")} className="mt-12">
            <h2 className="display text-[clamp(1.5rem,3.2vw,2.2rem)] !leading-[0.95]">{t("À lire aussi")}</h2>
            <ul className="mt-5 space-y-2 text-[1.05rem]">
              {GUIDES.map((o) => (
                <li key={o.slug}><Link href={lp(`/guide/${o.slug}`)} className="font-semibold underline underline-offset-4 hover:text-rose">{t(o.title)}</Link></li>
              ))}
            </ul>
          </nav>
          <IngredientLinks title={t("Les ingrédients, un par un")} items={ingredientCards(INGREDIENTS)} />
        </Article>
      </main>
      <Footer />
    </>
  );
}
