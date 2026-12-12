import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Article, IngredientLinks, ingredientCards } from "@/components/site/Article";
import { JsonLd } from "@/components/site/JsonLd";
import { GUIDE, GUIDES, INGREDIENTS, PUBLISHED, UPDATED, getGuide } from "@/lib/content/guides";
import { pageMeta } from "@/lib/i18n/meta";
import { getLang, lp, t, tr } from "@/lib/i18n/server";
import { articleJsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";

/**
 * Les guides autres que le guide principal (/guide/pre-workout, qui garde sa page) : dangers et effets
 * secondaires, DMAA. Même gabarit que les fiches d'ingrédients, même règle : des faits et leurs sources.
 * Une adresse inconnue rend une vraie 404.
 *
 * Version anglaise (app/en/guide/[slug]) : la même page, après `setLang("en")`. Le contenu reste écrit en français
 * (lib/content/guides.ts) ; `tr()` le rend dans la langue de la page, `lp()` donne l'adresse de la langue.
 */
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return pageMeta("fr", `/guide/${g.slug}`, { title: g.seoTitle, description: g.description });
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const source = getGuide((await params).slug);
  if (!source) notFound();
  const g = tr(source);
  const path = lp(`/guide/${source.slug}`);
  const crumbs = [{ name: t("Accueil"), path: lp("/") }, { name: t("Guide du pré-workout"), path: lp(GUIDE.path) }, { name: g.name, path }];
  const others = [{ path: lp(GUIDE.path), name: t("Le guide du pré-workout") }, ...GUIDES.filter((o) => o.slug !== source.slug).map((o) => ({ path: lp(`/guide/${o.slug}`), name: t(o.title) }))];
  return (
    <>
      <JsonLd data={articleJsonLd({ path, title: g.title, description: g.description, published: PUBLISHED, modified: UPDATED, image: "/opengraph-image.jpg", lang: getLang() })} />
      <JsonLd data={faqPageJsonLd(g.questions)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Header />
      <main>
        <Article crumbs={crumbs} eyebrow={t("Guide")} title={g.title} intro={g.intro} summaryTitle="L'essentiel" summary={g.summary} sections={g.sections} questions={g.questions} sources={g.sources} updated={UPDATED}>
          <nav aria-label={t("À lire aussi")} className="mt-12">
            <h2 className="display text-[clamp(1.5rem,3.2vw,2.2rem)] !leading-[0.95]">{t("À lire aussi")}</h2>
            <ul className="mt-5 space-y-2 text-[1.05rem]">
              {others.map((o) => (
                <li key={o.path}><Link href={o.path} className="font-semibold underline underline-offset-4 hover:text-rose">{o.name}</Link></li>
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
