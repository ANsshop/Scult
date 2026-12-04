import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page from "../../../ingredients/[slug]/page";
import { getIngredient } from "@/lib/content/guides";
import { EN_INGREDIENT_SLUGS } from "@/lib/i18n/core";
import { pageMeta } from "@/lib/i18n/meta";
import { setLang } from "@/lib/i18n/server";

/** L'adresse anglaise porte un slug anglais (« caffeine », lib/i18n/core.ts) : on retrouve la fiche par son slug français. */
const FR = Object.fromEntries(Object.entries(EN_INGREDIENT_SLUGS).map(([fr, en]) => [en, fr]));

export function generateStaticParams() {
  return Object.keys(FR).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const i = getIngredient(FR[(await params).slug] ?? "");
  if (!i) return {};
  return pageMeta("en", `/ingredients/${i.slug}`, { title: i.seoTitle, description: i.description });
}

/** Une fiche d'ingrédient en anglais : la page française, dans l'autre langue. Une adresse inconnue rend une vraie 404. */
export default async function EnglishIngredient({ params }: { params: Promise<{ slug: string }> }) {
  const slug = FR[(await params).slug];
  if (!slug) notFound();
  setLang("en");
  return <Page params={Promise.resolve({ slug })} />;
}
