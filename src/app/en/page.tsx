import type { Metadata } from "next";
import Home from "../page";
import { setLang } from "@/lib/i18n/server";

export const revalidate = 60;

const TITLE = "FOOLS — High-dose pre-workout: 520 mg caffeine, 8 g citrulline";
const DESCRIPTION = "FOOLS Pre-Workout, a high-caffeine pre-workout: 520 mg per serving, with 8 g citrulline, 3.2 g beta-alanine and 1 g tyrosine. No creatine. 400 g tub, 20 servings, spicy strawberry flavour.";
const SHARE = "FOOLS — the pre-workout. What did you expect?";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/en", languages: { fr: "/", en: "/en", "x-default": "/" } },
  openGraph: { siteName: "FOOLS", type: "website", locale: "en_GB", url: "/en", title: SHARE, description: DESCRIPTION, images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: SHARE, description: DESCRIPTION },
};

/** L'accueil en anglais : la page française, dans l'autre langue. */
export default function EnglishHome() {
  setLang("en");
  return <Home />;
}
