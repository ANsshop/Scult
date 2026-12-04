import type { Metadata } from "next";
import CheckoutPage from "../../checkout/page";
import { setLang } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/** Le paiement en anglais : la page française, dans l'autre langue. */
export default function EnglishCheckout({ searchParams }: { searchParams: Promise<{ annule?: string }> }) {
  setLang("en");
  return <CheckoutPage searchParams={searchParams} />;
}
