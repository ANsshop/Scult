import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page from "../../../guide/[slug]/page";
import { getGuide } from "@/lib/content/guides";
import { EN_GUIDE_SLUGS } from "@/lib/i18n/core";
import { pageMeta } from "@/lib/i18n/meta";
import { setLang } from "@/lib/i18n/server";

/** L'adresse anglaise porte un slug anglais (lib/i18n/core.ts) : on retrouve le guide par son slug français. */
const FR = Object.fromEntries(Object.entries(EN_GUIDE_SLUGS).map(([fr, en]) => [en, fr]));

export function generateStaticParams() {
  return Object.keys(FR).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = getGuide(FR[(await params).slug] ?? "");
  if (!g) return {};
  return pageMeta("en", `/guide/${g.slug}`, { title: g.seoTitle, description: g.description });
}

/** Un guide en anglais : la page française, dans l'autre langue. Une adresse inconnue rend une vraie 404. */
export default async function EnglishGuide({ params }: { params: Promise<{ slug: string }> }) {
  const slug = FR[(await params).slug];
  if (!slug) notFound();
  setLang("en");
  return <Page params={Promise.resolve({ slug })} />;
}
