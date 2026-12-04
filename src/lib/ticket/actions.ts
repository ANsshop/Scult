"use server";

import { createHash, randomInt } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { hasDb } from "@/lib/db";
import { PRIZES, VALID_DAYS, prizeOf, type Prize } from "@/lib/content/ticket";
import { getLaunch } from "@/lib/launch";
import { emailReady, sendEmail } from "@/lib/notify/email";
import { SITE_NAME, siteOrigin } from "@/lib/seo";

/**
 * Le ticket à gratter, vu du navigateur : deux actions.
 *  - `drawTicketAction` : rend le lot du visiteur. Le tirage est fait et gardé par le serveur ; le navigateur ne
 *    reçoit que le résultat, et un cookie illisible par les scripts qui retrouve son ticket.
 *  - `claimTicketAction` : échange le ticket contre un code promo, sur une adresse e-mail.
 * Sans base (aperçu Vercel) : le ticket se gratte pour voir, mais rien n'est gardé et rien ne se réclame.
 */
const COOKIE = "fools-ticket";
const off = () => process.env.TICKET_OFF === "1";

/** L'empreinte de la connexion : l'adresse IP hachée avec un secret. L'adresse elle-même n'est gardée nulle part. */
async function visitorHash(): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "inconnu";
  const secret = process.env.TICKET_SECRET || process.env.ADMIN_SESSION_SECRET || "fools-ticket";
  return createHash("sha256").update(`${secret}|${ip}`).digest("hex").slice(0, 40);
}

export type DrawState =
  | { ok: true; prize: Prize; claimed: boolean; code: string | null; demo: boolean }
  | { ok: false; reason: "limit" | "off" | "error" };

export async function drawTicketAction(input: { source?: string; device?: string }): Promise<DrawState> {
  if (off()) return { ok: false, reason: "off" };
  if (!hasDb()) return { ok: true, prize: prizeOf(randomInt(1000)), claimed: false, code: null, demo: true };
  try {
    const jar = await cookies();
    const { drawTicket } = await import("@/lib/store/tickets");
    const source = /^[a-z0-9._-]{1,80}$/.test(input.source ?? "") ? input.source : "direct";
    const ticket = await drawTicket({ token: jar.get(COOKIE)?.value ?? null, visitorHash: await visitorHash(), source, device: input.device === "mobile" ? "mobile" : input.device === "desktop" ? "desktop" : null });
    if (ticket === "limit") return { ok: false, reason: "limit" };
    jar.set(COOKIE, ticket.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
    const { open } = await getLaunch();
    // Avant la sortie, le code n'est pas montré : il part par e-mail. Boutique ouverte : on le rend à celui qui l'a réclamé.
    return { ok: true, prize: ticket.prize, claimed: Boolean(ticket.claimed_at), code: open ? ticket.promo_code : null, demo: false };
  } catch (error) {
    console.error("[ticket]", error instanceof Error ? error.message : error);
    return { ok: false, reason: "error" };
  }
}

export type ClaimState = { ok: boolean; message: string; code?: string | null } | null;

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export async function claimTicketAction(_prev: ClaimState, form: FormData): Promise<ClaimState> {
  // Un champ caché que seul un robot remplit : on lui répond comme si tout allait bien.
  if (String(form.get("site") ?? "") !== "") return { ok: true, message: "C'est noté." };
  const parsed = schema.safeParse({ email: form.get("email") });
  if (!parsed.success) return { ok: false, message: "Cette adresse e-mail n'est pas valide." };
  if (off() || !hasDb()) return { ok: false, message: "Les tickets ne sont pas encore ouverts : reviens à la mise en ligne." };
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return { ok: false, message: "Ton ticket n'a pas été retrouvé. Recharge la page et gratte à nouveau." };
  try {
    const launch = await getLaunch();
    const { claimTicket } = await import("@/lib/store/tickets");
    const result = await claimTicket(token, parsed.data.email, launch.open);
    if (!result.ok) {
      return {
        ok: false,
        message: result.reason === "email_used" ? "Cette adresse a déjà un ticket : un seul par personne." : result.reason === "taken" ? "Ce ticket a déjà été réclamé avec une autre adresse." : "Ton ticket n'a pas été retrouvé. Recharge la page et gratte à nouveau.",
      };
    }
    const prize = PRIZES[result.ticket.prize];
    if (result.fresh) {
      // L'adresse rejoint la liste de sortie : c'est écrit sous le formulaire.
      if (!launch.open) await (await import("@/lib/store/waitlist")).joinWaitlist({ email: parsed.data.email, source: "ticket" });
      if (emailReady()) {
        const site = siteOrigin();
        const when = launch.open ? `Il est valable ${VALID_DAYS} jours, une fois.` : `Il servira à la sortie (${launch.when}), pendant ${VALID_DAYS} jours, une fois. On t'écrit ce jour-là.`;
        await sendEmail({
          to: parsed.data.email,
          subject: `${SITE_NAME} : ton code du ticket à gratter`,
          text: `Tu as gagné : ${prize.line}.\n\nTon code : ${result.code}\n${when}\n\nIl se saisit au moment de payer, dans « Code promo ». Il se cumule avec le prix du pack.\n\n${site}\n\nTu ne veux plus de nos e-mails ? Réponds « stop » à ce message, ton adresse est effacée.\n— ${SITE_NAME}`,
          html: `<div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#111"><p><strong>Tu as gagné : ${prize.line}.</strong></p><p>Ton code : <strong style="font-size:20px;letter-spacing:1px">${result.code}</strong><br>${when}</p><p>Il se saisit au moment de payer, dans « Code promo ». Il se cumule avec le prix du pack.</p><p><a href="${site}" style="color:#111">${site.replace(/^https?:\/\//, "")}</a></p><p style="color:#777;font-size:13px">Tu ne veux plus de nos e-mails ? Réponds « stop » à ce message, ton adresse est effacée.</p></div>`,
        });
      }
    }
    if (launch.open) return { ok: true, message: `C'est ton code${emailReady() ? ", il est aussi parti par e-mail" : ""}. Il sera déjà saisi au moment de payer.`, code: result.code };
    return { ok: true, message: `C'est réservé. Ton code arrive par e-mail le jour de la sortie (${launch.when}).`, code: null };
  } catch (error) {
    console.error("[ticket]", error instanceof Error ? error.message : error);
    return { ok: false, message: "Le ticket n'a pas pu être enregistré. Réessaie dans un instant." };
  }
}
