import type { Metadata } from "next";
import GuidePage from "../../../guide/pre-workout/page";
import { GUIDE } from "@/lib/content/guides";
import { pageMeta } from "@/lib/i18n/meta";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = pageMeta("en", GUIDE.path, { title: GUIDE.seoTitle, description: GUIDE.description });

/** Le guide du pré-workout en anglais : la page française, dans l'autre langue (lib/i18n/en/articles.ts). */
export default function EnglishGuide() {
  setLang("en");
  return <GuidePage />;
}
