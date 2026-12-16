"use server";

import { z } from "zod";
import { PLATFORMS } from "@/lib/content/partners";
import { hasDb } from "@/lib/db";
import { emailReady, sendEmail } from "@/lib/notify/email";
import { esc, layout, p, button } from "@/lib/notify/templates";
import { siteOrigin } from "@/lib/seo";

export type RequestState = { ok: boolean; message: string } | null;

const text = (max: number) => z.string().trim().max(max);
const schema = z.object({
  kind: z.enum(["b2b", "affiliation"]),
  name: text(80).min(2),
  email: z.string().trim().toLowerCase().email().max(254),
  company: text(120).optional(),
  platform: z.enum(PLATFORMS.map(([k]) => k) as [string, ...string[]]).optional(),
  handle: text(160).optional(),
  country: text(60).optional(),
  message: text(2000).optional(),
  source: z.string().max(80).regex(/^[a-z0-9._-]*$/).optional(),
});
const field = (form: FormData, key: string) => { const v = String(form.get(key) ?? "").trim(); return v === "" ? undefined : v; };

/**
 * L'envoi d'une demande depuis /b2b ou /affiliation (formulaire RequestForm). La demande est gardée pour l'admin
 * (Influenceurs → Demandes) et signalée par e-mail à la boutique (ORDERS_NOTIFY_EMAIL, la même adresse que les
 * alertes de commande). Rien n'est envoyé au demandeur : on lui répond à la main.
 * Un champ caché que seul un robot remplit (`site`) écarte les envois automatiques sans rien leur dire.
 */
export async function sendRequestAction(_prev: RequestState, form: FormData): Promise<RequestState> {
  // La page des professionnels vouvoie, celle de l'affiliation tutoie : les messages suivent.
  const vous = form.get("kind") === "b2b";
  const done: RequestState = { ok: true, message: vous ? "Demande envoyée. Nous revenons vers vous par e-mail." : "Demande envoyée. On revient vers toi par e-mail." };
  if (String(form.get("site") ?? "") !== "") return done;
  const parsed = schema.safeParse({
    kind: form.get("kind"), name: form.get("name"), email: form.get("email"), company: field(form, "company"), platform: field(form, "platform"),
    handle: field(form, "handle"), country: field(form, "country"), message: field(form, "message"), source: field(form, "source"),
  });
  if (!parsed.success) {
    const bad = parsed.error.issues[0]?.path[0];
    return { ok: false, message: bad === "email" ? "Cette adresse e-mail n'est pas valide." : bad === "name" ? (vous ? "Indiquez votre nom." : "Indique ton nom.") : "Le formulaire est incomplet ou trop long." };
  }
  const r = parsed.data;
  if (r.kind === "b2b" && !r.company) return { ok: false, message: "Indiquez le nom de votre société." };
  if (r.kind === "b2b" && !r.handle) return { ok: false, message: "Indiquez l'adresse de votre site." };
  if (r.kind === "affiliation" && !r.handle) return { ok: false, message: "Indique ton compte ou le lien de ta page." };
  if (!hasDb()) return { ok: false, message: "Les demandes ne sont pas encore ouvertes ici. Par e-mail : contact@foolslabs.com." };
  try {
    const { createRequest } = await import("@/lib/store/requests");
    const created = await createRequest({ ...r, kind: r.kind as "b2b" | "affiliation" });
    const to = process.env.ORDERS_NOTIFY_EMAIL;
    if (created && to && emailReady()) {
      const site = siteOrigin();
      const title = r.kind === "b2b" ? "Nouvelle demande de revendeur" : "Nouvelle demande d'affiliation";
      const lines = [["Nom", r.name], ["E-mail", r.email], ["Société", r.company], ["Plateforme", r.platform], [r.kind === "b2b" ? "Site" : "Compte", r.handle], ["Pays", r.country], ["Message", r.message]].filter(([, v]) => v) as [string, string][];
      await sendEmail({
        to,
        subject: `${title} · ${r.company ?? r.handle ?? r.name}`,
        html: layout(site, `${r.name} · ${r.email}`, title, [...lines.map(([k, v]) => p(`<strong>${k}</strong> : ${esc(v)}`)), button(`${site}/admin/influenceurs`, "Voir les demandes")].join("\n")),
        text: `${title}\n${lines.map(([k, v]) => `${k} : ${v}`).join("\n")}\n${site}/admin/influenceurs`,
      });
    }
    return done;
  } catch (error) {
    console.error("[demande]", error instanceof Error ? error.message : error);
    return { ok: false, message: "La demande n'a pas pu être envoyée. Par e-mail : contact@foolslabs.com." };
  }
}
