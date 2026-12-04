"use server";

import { z } from "zod";
import { hasDb } from "@/lib/db";
import { emailReady, sendEmail } from "@/lib/notify/email";
import { getLaunch } from "@/lib/launch";
import { waitlistEmail } from "@/lib/notify/templates";
import { siteOrigin } from "@/lib/seo";

export type WaitlistState = { ok: boolean; message: string } | null;

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  source: z.string().max(80).regex(/^[a-z0-9._-]*$/).optional(),
  device: z.enum(["mobile", "desktop"]).optional(),
});

/**
 * L'inscription à la liste d'attente (formulaire WaitlistForm). Une adresse,
 * d'où venait la visite, et rien d'autre. Un champ caché que seul un robot
 * remplit (`site`) écarte les inscriptions automatiques sans rien leur dire.
 * La même adresse peut s'inscrire deux fois sans erreur : elle n'est gardée qu'une fois.
 */
export async function joinWaitlistAction(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  const done: WaitlistState = { ok: true, message: "C'est noté. Un e-mail, le jour de la sortie." };
  if (String(form.get("site") ?? "") !== "") return done;
  const parsed = schema.safeParse({ email: form.get("email"), source: form.get("source") || undefined, device: form.get("device") || undefined });
  if (!parsed.success) return { ok: false, message: "Cette adresse e-mail n'est pas valide." };
  if (!hasDb()) return { ok: false, message: "Les inscriptions ne sont pas encore ouvertes." };
  try {
    const { joinWaitlist } = await import("@/lib/store/waitlist");
    const state = await joinWaitlist({ email: parsed.data.email, source: parsed.data.source || "direct", device: parsed.data.device });
    if (state === "new" && emailReady()) {
      const { when } = await getLaunch();
      await sendEmail({ to: parsed.data.email, ...waitlistEmail({ when, site: siteOrigin() }) });
    }
    return done;
  } catch (error) {
    console.error("[liste d'attente]", error instanceof Error ? error.message : error);
    return { ok: false, message: "L'inscription n'a pas pu être enregistrée. Réessaie dans un instant." };
  }
}
