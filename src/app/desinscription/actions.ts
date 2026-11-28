"use server";

import { redirect } from "next/navigation";
import { hasDb } from "@/lib/db";
import { optoutTokenValid } from "@/lib/notify/campaign";

/** Désinscrit l'adresse du lien, si sa signature est bonne. */
export async function optOutAction(form: FormData) {
  const email = String(form.get("e") ?? "").trim().toLowerCase();
  const token = String(form.get("t") ?? "");
  const campaign = String(form.get("c") ?? "");
  if (!hasDb() || !email || !optoutTokenValid(email, token)) redirect("/desinscription");
  const { optOut } = await import("@/lib/store/campaigns");
  await optOut(email, /^[0-9a-f-]{36}$/i.test(campaign) ? campaign : null);
  redirect("/desinscription?fait=1");
}
