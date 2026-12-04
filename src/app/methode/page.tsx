import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/site/JsonLd";
import { ButtonLink } from "@/components/ui/Button";
import { CLAIMS } from "@/lib/content/methode";
import { PRODUCT_INFO } from "@/lib/content/product-info";
import { FORMULA_PAGE as PAGE } from "@/lib/content/guides-pages";
import { Picture } from "@/components/site/Picture";
import { pageMeta } from "@/lib/i18n/meta";
import { lp, t } from "@/lib/i18n/server";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = pageMeta("fr", PAGE.path, PAGE, false);

/**
 * La formule, ligne par ligne. Les doses mises en avant et la phrase d'introduction sont dans
 * lib/content/guides-pages.ts (lues dans cri-formule.json : la phrase suit la recette).
 * Version anglaise (app/en/formula) : la même page, après `setLang("en")` ; chaque texte passe par `t()`.
 */
export default function MethodePage() {
  const info = PRODUCT_INFO.cri;
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: t("Accueil"), path: lp("/") }, { name: t("La formule"), path: lp(PAGE.path) }])} />
      <Header />
      <main>
        <section className="border-b">
          <Container className="py-20 md:py-32">
            <p className="label text-rose">{t(PAGE.eyebrow)}</p>
            <h1 className="display ombre-titre mt-5 max-w-5xl text-[clamp(2.8rem,9vw,8.5rem)]">{t("Ligne par ligne.")}</h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-doux">{t(PAGE.intro)}</p>
          </Container>
        </section>

        <section className="border-b">
          <Container className="py-20 md:py-28">
            <div className={`grid gap-4 ${CLAIMS.length > 0 ? "lg:grid-cols-2" : "max-w-3xl"}`}>
              {/* Les allégations autorisées, s'il y en a (aucune depuis la recette du 2026-12-03) */}
              {CLAIMS.map((c) => (
                <article key={c.id} className="carte-reflet flex flex-col rounded-card border bg-surface p-6 md:p-8">
                  <p className="label text-rose">{t(c.ingredient)}</p>
                  <p className="display mt-5 text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.05]">{t(c.claim)}</p>
                  <p className="mt-5 text-[0.95rem] leading-relaxed text-doux">{t(c.condition)}</p>
                  <p className="label mt-auto pt-8 normal-case tracking-normal text-discret">
                    {t("Source :")} <a href={c.url} target="_blank" rel="noopener" className="underline">{t(c.source)}</a>
                  </p>
                </article>
              ))}
              {/* La formule, ligne par ligne : même tableau que la fiche produit et le dos du pot */}
              {info && (
                <article className="carte-reflet rounded-card border bg-surface p-6 md:p-8">
                  <p className="label text-rose">{t(`La formule · ${info.serving.toLowerCase()}`)}</p>
                  <ul className="mt-5 divide-y tabular-nums">
                    {info.nutrition.map((n) => (
                      <li key={n.name} className="flex items-baseline justify-between gap-4 py-2.5"><span>{t(n.name)}</span><span className="display text-lg text-rose">{t(n.amount)}</span></li>
                    ))}
                  </ul>
                  {info.blend && (
                    <div className="mt-5 rounded-chip bg-texte p-5 text-fond">
                      <p className="flex items-baseline justify-between gap-4"><span className="display text-lg">{t(info.blend.name)}</span><span className="display text-lg tabular-nums">{t(info.blend.amount)}</span></p>
                      <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[0.9rem] text-fond/85 sm:grid-cols-2">
                        {info.blend.items.map((i) => (
                          <li key={i.name} className="flex justify-between gap-3"><span>{t(i.name)}</span>{i.amount && <span className="tabular-nums">{t(i.amount)}</span>}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              )}
            </div>
            <ButtonLink href={lp("/produits/pre-workout")} className="mt-10">{t("Voir FOOLS · la fiche complète")}</ButtonLink>
          </Container>
        </section>

        <section className="border-b">
          <Container className="grid gap-10 py-20 md:grid-cols-2 md:gap-16 md:py-28">
            <Picture name="pre-workout-fools-detail-dos" alt={t("Gros plan sur le dos du pot FOOLS : le tableau de composition par dose, les ingrédients et les conseils d'utilisation")} sizes="(min-width: 768px) 28rem, 100vw" className="mx-auto block h-auto w-full max-w-[28rem] rounded-card border" />
            <div className="md:py-10">
              <p className="label text-discret">{t("Transparence")}</p>
              <h2 className="display mt-4 text-[clamp(2rem,5vw,4rem)]">{t("Le tableau au dos. Le lot sur le pot.")}</h2>
              <dl className="mt-10 divide-y border-y">
                {[
                  ["Composition", PAGE.composition],
                  ["Traçabilité", "Numéro de lot imprimé sur chaque pot. Sur demande, la fiche d'analyse du lot."],
                  ["Fabrication", "Façonnage chez un fabricant certifié, lots numérotés."],
                  ["Mention", "Les compléments alimentaires ne remplacent pas une alimentation variée et équilibrée ni un mode de vie sain."],
                ].map(([title, body]) => (
                  <div key={title} className="grid gap-1.5 py-5 sm:grid-cols-[9rem_1fr] sm:gap-8">
                    <dt className="display text-lg">{t(title)}</dt>
                    <dd className="leading-relaxed text-doux">{t(body)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}
