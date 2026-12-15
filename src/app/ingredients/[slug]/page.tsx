import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Article, IngredientLinks, ingredientCards } from "@/components/site/Article";
import { JsonLd } from "@/components/site/JsonLd";
import { GUIDE, GUIDES, INGREDIENTS, PUBLISHED, UPDATED, getIngredient } from "@/lib/content/guides";
import { pageMeta } from "@/lib/i18n/meta";
import { getLang, lp, t, tr } from "@/lib/i18n/server";
import { articleJsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";

/**
 * Une page par ingrédient, toutes prégénérées ; une adresse inconnue rend une vraie 404 (`notFound()` plus bas).
 * Pas de `dynamicParams = false` : le gabarit du site lit l'état du lancement, et quand l'admin le change, ces pages
 * doivent pouvoir se refaire à la demande — avec ce réglage, elles répondaient 404 jusqu'à la mise en ligne suivante
 * (constaté le 2026-11-27).
 *
 * Version anglaise (app/en/ingredients/[slug]) : la même page, après `setLang("en")`. La fiche reste écrite en
 * français (lib/content/guides.ts) ; `tr()` la rend dans la langue de la page.
 */
export function generateStaticParams() {
  return INGREDIENTS.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const i = getIngredient((await params).slug);
  if (!i) return {};
  return pageMeta("fr", `/ingredients/${i.slug}`, { title: i.seoTitle, description: i.description });
}

export default async function IngredientPage({ params }: { params: Promise<{ slug: string }> }) {
  const source = getIngredient((await params).slug);
  if (!source) notFound();
  const i = tr(source);
  const path = lp(`/ingredients/${source.slug}`);
  const crumbs = [{ name: t("Accueil"), path: lp("/") }, { name: t("Guide du pré-workout"), path: lp(GUIDE.path) }, { name: i.name, path }];
  // Les guides, en lien depuis chaque fiche (audit du 2026-12-16 : pousser les guides par des liens internes).
  const guides = [{ path: lp(GUIDE.path), name: t(GUIDE.title) }, ...GUIDES.map((g) => ({ path: lp(`/guide/${g.slug}`), name: t(g.title) }))];
  return (
    <>
      <JsonLd data={articleJsonLd({ path, title: i.title, description: i.description, published: PUBLISHED, modified: UPDATED, lang: getLang() })} />
      <JsonLd data={faqPageJsonLd(i.questions)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Header />
      <main>
        <Article crumbs={crumbs} eyebrow={t("Ingrédient")} title={i.title} intro={i.intro} facts={i.facts} sections={i.sections} questions={i.questions} sources={i.sources} updated={UPDATED}>
          <nav aria-label={t("Les guides")} className="mt-12">
            <h2 className="display text-[clamp(1.5rem,3.2vw,2.2rem)] !leading-[0.95]">{t("Les guides")}</h2>
            <ul className="mt-5 space-y-2 text-[1.05rem]">
              {guides.map((g) => (
                <li key={g.path}><Link href={g.path} className="font-semibold underline underline-offset-4 hover:text-rose">{g.name}</Link></li>
              ))}
            </ul>
          </nav>
          <IngredientLinks title={t("Les autres ingrédients")} items={ingredientCards(INGREDIENTS.filter((o) => o.slug !== source.slug))} />
        </Article>
      </main>
      <Footer />
    </>
  );
}
