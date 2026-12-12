import type { Metadata } from "next";
import IngredientsPage from "../../ingredients/page";
import { INGREDIENTS_INDEX } from "@/lib/content/guides-pages";
import { pageMeta } from "@/lib/i18n/meta";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = pageMeta("en", INGREDIENTS_INDEX.path, INGREDIENTS_INDEX, false);

/** Le sommaire des ingrédients en anglais : la page française, dans l'autre langue. */
export default function EnglishIngredients() {
  setLang("en");
  return <IngredientsPage />;
}
