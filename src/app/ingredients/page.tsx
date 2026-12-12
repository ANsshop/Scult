import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { IngredientLinks, ingredientCards } from "@/components/site/Article";
import { JsonLd } from "@/components/site/JsonLd";
import { GUIDE, GUIDES, INGREDIENTS } from "@/lib/content/guides";
import { INGREDIENTS_INDEX as PAGE } from "@/lib/content/guides-pages";
import { pageMeta } from "@/lib/i18n/meta";
import { lp, t } from "@/lib/i18n/server";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMeta("fr", PAGE.path, PAGE, false);

/**
 * Le sommaire des fiches d'ingrédients : une seule adresse d'où toutes les fiches et tous les guides sont liés.
 * Version anglaise (app/en/ingredients) : la même page, après `setLang("en")`.
 */
export default function IngredientsPage() {
  const crumbs = [{ name: t("Accueil"), path: lp("/") }, { name: t("Ingrédients"), path: lp(PAGE.path) }];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Header />
      <main>
        <Container className="py-16 md:py-24">
          <div className="max-w-3xl">
            <p className="label text-rose">{t("Ingrédients")}</p>
            <h1 className="display ombre-titre mt-4 text-[clamp(2.1rem,5.4vw,3.9rem)] !leading-[0.92]">{t(PAGE.title)}.</h1>
            <p className="mt-7 text-[1.15rem] leading-relaxed text-doux">{t(PAGE.intro)}</p>
            <IngredientLinks title={t("Les fiches")} items={ingredientCards(INGREDIENTS)} />
            <section className="mt-14">
              <h2 className="display text-[clamp(1.5rem,3.2vw,2.2rem)] !leading-[0.95]">{t("Les guides")}</h2>
              <ul className="mt-5 space-y-2 text-[1.05rem]">
                {[{ path: GUIDE.path, name: GUIDE.title }, ...GUIDES.map((g) => ({ path: `/guide/${g.slug}`, name: g.title }))].map((g) => (
                  <li key={g.path}><Link href={lp(g.path)} className="font-semibold underline underline-offset-4 hover:text-rose">{t(g.name)}</Link></li>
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
