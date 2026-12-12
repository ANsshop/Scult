import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { button, esc, layout, p, type Mail } from "./templates";

/**
 * L'e-mail d'une campagne, écrit dans l'admin : un titre, des paragraphes, un bouton.
 * Même gabarit que les e-mails de commande, avec le pied qu'un e-mail d'information doit porter :
 * pourquoi on le reçoit, et un lien pour ne plus rien recevoir.
 *
 * Le texte s'écrit simplement : une ligne vide sépare deux paragraphes, **deux étoiles** mettent en gras.
 * Rien d'autre n'est interprété — tout le reste est du texte, échappé.
 */
export type CampaignContent = { subject: string; preheader: string; title: string; body: string; cta_label: string; cta_url: string; ref: string; audience: "waitlist" | "customers" | "all" | "tickets" };

/**
 * Les champs à remplacer, propres à chaque destinataire. Aujourd'hui ceux du ticket à gratter : `{code}` (son code
 * promo) et `{lot}` (ce qu'il a gagné), pour l'audience « tickets ». Un champ sans valeur reste écrit tel quel :
 * `missing()` (store/campaigns.ts) refuse l'envoi quand il n'a pas de sens pour l'audience.
 */
export type MergeVars = { code?: string; lot?: string };
export const MERGE_FIELDS = ["{code}", "{lot}"] as const;
export const SAMPLE_VARS: MergeVars = { code: "FOOLS5-K7QM2X", lot: "−5 % sur toute la commande" };
const fill = (text: string, vars?: MergeVars) => (vars ? text.replace(/\{(code|lot)\}/g, (m, k: "code" | "lot") => vars[k] ?? m) : text);

const REASON = {
  waitlist: "Tu reçois cet e-mail parce que tu as demandé à être prévenu de la sortie sur le site de FOOLS.",
  customers: "Tu reçois cet e-mail parce que tu as commandé chez FOOLS.",
  all: "Tu reçois cet e-mail parce que tu as commandé chez FOOLS ou demandé à être prévenu de la sortie.",
  tickets: "Tu reçois cet e-mail parce que tu as gratté un ticket sur le site de FOOLS et demandé ton code.",
};

const bold = (escaped: string) => escaped.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const paragraphs = (body: string) => body.replace(/\r/g, "").split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);

/** Ajoute la provenance de la campagne à un lien du site, pour que l'admin compte les visites qu'elle amène. */
export function tracked(url: string, ref: string): string {
  try {
    const u = new URL(url);
    if (!u.searchParams.has("utm_source")) u.searchParams.set("utm_source", ref);
    if (!u.searchParams.has("utm_medium")) u.searchParams.set("utm_medium", "email");
    return u.toString();
  } catch {
    return url;
  }
}

export function campaignEmail(raw: CampaignContent, site: string, unsubscribeUrl: string, vars?: MergeVars): Mail {
  const c = { ...raw, subject: fill(raw.subject, vars), preheader: fill(raw.preheader, vars), title: fill(raw.title, vars), body: fill(raw.body, vars) };
  const link = c.cta_url ? tracked(c.cta_url, c.ref) : "";
  const parts = paragraphs(c.body);
  const footer = `${REASON[c.audience]}<br><a href="${unsubscribeUrl}" style="color:#070707;">Ne plus recevoir d'e-mails de FOOLS</a><br>FOOLS · <a href="${site}" style="color:#070707;">${site.replace(/^https?:\/\//, "")}</a>`;
  const html = layout(site, c.preheader || parts[0]?.replace(/\*\*/g, "").slice(0, 140) || c.title, esc(c.title),
    parts.map((t) => p(bold(esc(t)).replace(/\n/g, "<br>"))).join("\n") + (link && c.cta_label ? "\n" + button(link, esc(c.cta_label)) : ""), footer, { hero: true });
  const text = [c.title, "", ...parts.flatMap((t) => [t.replace(/\*\*/g, ""), ""]), link && c.cta_label ? `${c.cta_label} : ${link}\n` : null,
    "—", REASON[c.audience], `Ne plus recevoir d'e-mails de FOOLS : ${unsubscribeUrl}`, `FOOLS · ${site}`].filter((l) => l !== null).join("\n");
  return { subject: c.subject, html, text };
}

/**
 * Le jeton du lien de désinscription : une signature de l'adresse. Personne ne peut désinscrire quelqu'un d'autre
 * en devinant un lien, et aucun jeton n'est à garder en base.
 */
function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s) throw new Error("ADMIN_SESSION_SECRET manquant : les liens de désinscription ne peuvent pas être signés.");
  return s;
}
export const optoutToken = (email: string) => createHmac("sha256", secret()).update(`desinscription:${email.trim().toLowerCase()}`).digest("base64url").slice(0, 32);
export function optoutTokenValid(email: string, token: string): boolean {
  try {
    const a = Buffer.from(optoutToken(email)), b = Buffer.from(token);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
const optoutQuery = (email: string, campaignId?: string) => `e=${encodeURIComponent(email)}&t=${optoutToken(email)}${campaignId ? `&c=${campaignId}` : ""}`;
/** Le lien du pied de l'e-mail : une page qui demande confirmation. */
export const optoutUrl = (site: string, email: string, campaignId?: string) => `${site}/desinscription?${optoutQuery(email, campaignId)}`;
/** L'adresse de l'en-tête List-Unsubscribe : la messagerie y désinscrit d'un clic (POST), sans passer par la page. */
export const optoutOneClickUrl = (site: string, email: string, campaignId?: string) => `${site}/api/desinscription?${optoutQuery(email, campaignId)}`;
