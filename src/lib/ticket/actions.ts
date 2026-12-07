"use server";

import { createHash, randomInt } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { hasDb } from "@/lib/db";
import { PRIZES, VALID_DAYS, prizeOf, type Prize } from "@/lib/content/ticket";
import { getLaunch } from "@/lib/launch";
import { emailReady, sendEmail } from "@/lib/notify/email";
import { ticketEmail } from "@/lib/notify/templates";
import { siteOrigin } from "@/lib/seo";

/**
 * Le ticket à gratter, vu du navigateur : deux actions.
 *  - `drawTicketAction` : rend le lot du visiteur. Le tirage est fait et gardé par le serveur ; le navigateur ne
 *    reçoit que le résultat, et un cookie illisible par les scripts qui retrouve son ticket.
 *  - `claimTicketAction` : échange le ticket contre un code promo, sur une adresse e-mail.
 * Sans base (aperçu Vercel) : le ticket se gratte pour voir, mais rien n'est gardé et rien ne se réclame.
 */
const COOKIE = "fools-ticket";
const off = () => process.env.TICKET_OFF === "1";

/** Une adresse IPv4 telle quelle ; d'une adresse IPv6, son réseau : les quatre premiers groupes, « :: » déplié. */
function network(raw: string): string {
  const ip = raw.toLowerCase();
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [], t = tail ? tail.split(":") : [];
  const groups = ip.includes("::") ? [...h, ...Array<string>(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

/**
 * L'empreinte de la connexion : l'adresse IP hachée avec un secret. L'adresse elle-même n'est gardée nulle part.
 * En IPv6 on ne garde que le réseau (les quatre premiers groupes) : un appareil y change d'adresse à volonté, pas de
 * réseau. (Le site n'est joignable qu'en IPv4 aujourd'hui ; c'est pour le jour où il le sera aussi en IPv6.)
 */
async function visitorHash(): Promise<string> {
  const h = await headers();
  const raw = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "inconnu";
  const ip = network(raw);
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
    jar.set(COOKIE, ticket.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 400 });   // 400 jours, le plus long qu'un navigateur accepte : le ticket reste retrouvé bien après les 30 jours de l'empreinte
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
      if (emailReady()) await sendEmail({ to: parsed.data.email, ...ticketEmail({ line: prize.line, code: result.code, open: launch.open, when: launch.when, days: VALID_DAYS, site: siteOrigin() }) });
    }
    if (launch.open) return { ok: true, message: `C'est ton code${emailReady() ? ", il est aussi parti par e-mail" : ""}. Il sera déjà saisi au moment de payer.`, code: result.code };
    return { ok: true, message: `C'est réservé. Ton code arrive par e-mail le jour de la sortie (${launch.when}).`, code: null };
  } catch (error) {
    console.error("[ticket]", error instanceof Error ? error.message : error);
    return { ok: false, message: "Le ticket n'a pas pu être enregistré. Réessaie dans un instant." };
  }
}
