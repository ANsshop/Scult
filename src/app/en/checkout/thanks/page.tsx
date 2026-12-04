import type { Metadata } from "next";
import MerciPage from "../../../checkout/merci/page";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export const dynamic = "force-dynamic";

/** La confirmation de commande en anglais : la page française, dans l'autre langue. */
export default function EnglishThanks({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  setLang("en");
  return <MerciPage searchParams={searchParams} />;
}
