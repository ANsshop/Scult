import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Article, IngredientLinks } from "@/components/site/Article";
import { JsonLd } from "@/components/site/JsonLd";
import { GUIDE, GUIDES, INGREDIENTS, PUBLISHED, UPDATED, getGuide } from "@/lib/content/guides";
import { articleJsonLd, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";

/**
 * Les guides autres que le guide principal (/guide/pre-workout, qui garde sa page) : dangers et effets
 * secondaires, DMAA. Même gabarit que les fiches d'ingrédients, même règle : des faits et leurs sources.
 * Une adresse inconnue rend une vraie 404.
 */
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  const path = `/guide/${g.slug}`;
  return {
    title: g.seoTitle,
    description: g.description,
    alternates: { canonical: path },
    openGraph: { type: "article", url: path, title: g.seoTitle, description: g.description, publishedTime: PUBLISHED, modifiedTime: UPDATED, images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630 }] },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const path = `/guide/${g.slug}`;
  const crumbs = [{ name: "Accueil", path: "/" }, { name: "Guide du pré-workout", path: GUIDE.path }, { name: g.name, path }];
  const others = [{ path: GUIDE.path, name: "Le guide du pré-workout" }, ...GUIDES.filter((o) => o.slug !== g.slug).map((o) => ({ path: `/guide/${o.slug}`, name: o.title }))];
  return (
    <>
      <JsonLd data={articleJsonLd({ path, title: g.title, description: g.description, published: PUBLISHED, modified: UPDATED, image: "/opengraph-image.jpg" })} />
      <JsonLd data={faqPageJsonLd(g.questions)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Header />
      <main>
        <Article crumbs={crumbs} eyebrow="Guide" title={g.title} intro={g.intro} summaryTitle="L'essentiel" summary={g.summary} sections={g.sections} questions={g.questions} sources={g.sources} updated={UPDATED}>
          <nav aria-label="À lire aussi" className="mt-12">
            <h2 className="display text-[clamp(1.5rem,3.2vw,2.2rem)] !leading-[0.95]">À lire aussi</h2>
            <ul className="mt-5 space-y-2 text-[1.05rem]">
              {others.map((o) => (
                <li key={o.path}><Link href={o.path} className="font-semibold underline underline-offset-4 hover:text-rose">{o.name}</Link></li>
              ))}
            </ul>
          </nav>
          <IngredientLinks title="Les ingrédients, un par un" items={INGREDIENTS.map((i) => ({ slug: i.slug, name: i.name, note: i.facts.find(([k]) => k === "Dans FOOLS")?.[1] ?? "" }))} />
        </Article>
      </main>
      <Footer />
    </>
  );
}
