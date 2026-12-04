import type { Metadata } from "next";
import MethodePage from "../../methode/page";
import { FORMULA_PAGE } from "@/lib/content/guides-pages";
import { pageMeta } from "@/lib/i18n/meta";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = pageMeta("en", FORMULA_PAGE.path, FORMULA_PAGE, false);

/** La formule, ligne par ligne, en anglais : la page française, dans l'autre langue. */
export default function EnglishFormula() {
  setLang("en");
  return <MethodePage />;
}
