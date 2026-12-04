import type { Metadata } from "next";
import FaqPage from "../../faq/page";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Pre-workout FAQ: caffeine, tingling, DMAA, shipping",
  description: "What people ask before buying a pre-workout: what it is, how much caffeine, why it tingles, DMAA, creatine, when to take it. And for FOOLS: shipping across Europe, returns, payment.",
  alternates: { canonical: "/en/faq", languages: { fr: "/faq", en: "/en/faq", "x-default": "/faq" } },
  openGraph: { locale: "en_GB", url: "/en/faq" },
};

/** La FAQ en anglais : la page française, dans l'autre langue. */
export default function EnglishFaq() {
  setLang("en");
  return <FaqPage />;
}
