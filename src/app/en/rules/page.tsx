import type { Metadata } from "next";
import RulesPage from "../../jeu/page";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Game rules: scratch card, prize draw", alternates: { canonical: "/en/rules", languages: { fr: "/jeu", en: "/en/rules" } }, robots: { index: false } };

/** Le règlement des jeux en anglais : la page française, dans l'autre langue. */
export default function EnglishRules() {
  setLang("en");
  return <RulesPage />;
}
