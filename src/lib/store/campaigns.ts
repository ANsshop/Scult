import "server-only";
import { db } from "@/lib/db";
import { emailReady, sendEmail, sendEmails } from "@/lib/notify/email";
import { PRIZES, type Prize } from "@/lib/content/ticket";
import { MERGE_FIELDS, SAMPLE_VARS, campaignEmail, optoutOneClickUrl, optoutUrl, type MergeVars } from "@/lib/notify/campaign";
import { campaignVisual } from "@/lib/notify/templates";

export type Audience = "waitlist" | "customers" | "all" | "tickets";

/**
 * Les filtres d'une audience, choisis dans l'admin (2026-12-04). Clients : nombre de commandes, ancienneté de la
 * dernière, pays de livraison, montant dépensé. Tickets à gratter : le lot gagné, et si le code a déjà servi.
 * Un filtre absent ne filtre pas. Tout est validé par `cleanFilters` avant d'entrer dans une requête.
 */
export type Filters = {
  orders?: "1" | "2+";
  last?: "30-" | "30+" | "60+" | "90+";
  country?: string;
  minSpentCents?: number;
  prize?: Prize;
  unused?: boolean;
};
export const ORDERS_LABEL: Record<NonNullable<Filters["orders"]>, string> = { "1": "une seule commande", "2+": "deux commandes ou plus" };
export const LAST_LABEL: Record<NonNullable<Filters["last"]>, string> = { "30-": "a commandé dans les 30 derniers jours", "30+": "pas de commande depuis 30 jours", "60+": "pas de commande depuis 60 jours", "90+": "pas de commande depuis 90 jours" };

export function cleanFilters(raw: unknown): Filters {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: Filters = {};
  if (r.orders === "1" || r.orders === "2+") out.orders = r.orders;
  if (r.last === "30-" || r.last === "30+" || r.last === "60+" || r.last === "90+") out.last = r.last;
  if (typeof r.country === "string" && /^[A-Z]{2}$/.test(r.country)) out.country = r.country;
  if (typeof r.minSpentCents === "number" && Number.isInteger(r.minSpentCents) && r.minSpentCents > 0 && r.minSpentCents < 10_000_000) out.minSpentCents = r.minSpentCents;
  if (r.prize === "p5" || r.prize === "p20" || r.prize === "pot") out.prize = r.prize;
  if (r.unused === true) out.unused = true;
  return out;
}

/** Les filtres qui comptent pour une audience, en clair : « une seule commande · France ». Vide : pas de filtre. */
export function describeFilters(a: Audience, raw: unknown): string {
  const f = cleanFilters(raw), out: string[] = [];
  if (a === "customers") {
    if (f.orders) out.push(ORDERS_LABEL[f.orders]);
    if (f.last) out.push(LAST_LABEL[f.last]);
    if (f.country) out.push(`livrés en ${f.country}`);
    if (f.minSpentCents) out.push(`au moins ${(f.minSpentCents / 100).toLocaleString("fr-FR")} € dépensés`);
  }
  if (a === "tickets") {
    if (f.prize) out.push(`lot « ${PRIZES[f.prize].big} »`);
    if (f.unused) out.push("code pas encore utilisé");
  }
  return out.join(" · ");
}
export type CampaignStatus = "draft" | "sending" | "sent" | "cancelled";
export type Campaign = {
  id: string; name: string; ref: string; subject: string; preheader: string; title: string; body: string; cta_label: string; cta_url: string;
  /** L'image au-dessus du titre : une clé de CAMPAIGN_VISUALS (lib/notify/templates.ts). */
  visual: string;
  audience: Audience; filters: Filters; status: CampaignStatus; total: number; created_at: Date; updated_at: Date; started_at: Date | null; finished_at: Date | null;
};
export const AUDIENCE_LABEL: Record<Audience, string> = { waitlist: "Liste d'attente, pas encore prévenus", customers: "Clients", all: "Liste d'attente et clients", tickets: "Gagnants du ticket à gratter" };
export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = { draft: "Brouillon", sending: "Envoi en cours", sent: "Envoyée", cancelled: "Arrêtée" };

/** Combien d'adresses par lot : un appel au service d'envoi par lot. */
const BATCH = 50;

/**
 * Qui reçoit une campagne. Jamais une adresse désinscrite. La liste d'attente ne compte que ceux à qui on n'a
 * pas encore écrit : le formulaire leur promet un seul e-mail, celui de la sortie.
 */
const CUSTOMERS = "select c.email from customers c where exists (select 1 from orders o where o.customer_id = c.id and o.status <> 'cancelled')";

/** Les clients, filtrés. Les valeurs viennent de `cleanFilters` : des énumérations, un code pays à deux lettres, un entier. */
function customersSql(f: Filters): string {
  const where: string[] = ["s.n > 0"];
  if (f.orders === "1") where.push("s.n = 1");
  if (f.orders === "2+") where.push("s.n >= 2");
  if (f.last === "30-") where.push("s.last >= now() - interval '30 days'");
  if (f.last === "30+" || f.last === "60+" || f.last === "90+") where.push(`s.last < now() - interval '${parseInt(f.last, 10)} days'`);
  if (f.country) where.push(`s.country = '${f.country}'`);
  if (f.minSpentCents) where.push(`s.spent >= ${f.minSpentCents}`);
  return `select c.email from customers c
    join lateral (select count(*) as n, max(o.created_at) as last, coalesce(sum(o.total_cents - o.refund_cents), 0) as spent,
                         (array_agg(o.country_code order by o.created_at desc))[1] as country
                    from orders o where o.customer_id = c.id and o.status <> 'cancelled') s on true
   where ${where.join(" and ")}`;
}

/** Ceux qui ont réclamé un gain au ticket à gratter, filtrés par lot et par code encore inutilisé. */
function ticketsSql(f: Filters): string {
  const where: string[] = ["t.email is not null"];
  if (f.prize) where.push(`t.prize = '${f.prize}'`);
  if (f.unused) where.push("exists (select 1 from promo_codes p where p.code = t.promo_code and p.uses_count = 0 and p.is_active)");
  return `select t.email from scratch_tickets t where ${where.join(" and ")}`;
}

function audienceSql(a: Audience, f: Filters): string {
  if (a === "waitlist") return "select email from waitlist where notified_at is null";
  if (a === "customers") return customersSql(f);
  if (a === "tickets") return ticketsSql(f);
  return `select email from waitlist where notified_at is null union ${CUSTOMERS}`;
}
const audienceQuery = (a: Audience, raw?: unknown) => `select distinct lower(a.email) as email from (${audienceSql(a, cleanFilters(raw))}) a where not exists (select 1 from email_optouts x where x.email = lower(a.email))`;

const count = async (sql: string) => Number((await db.one<{ n: string }>(`select count(*) as n from (${sql}) q`))?.n ?? 0);

/** Combien d'adresses dans chaque audience, sans filtre. */
export async function audienceCounts(): Promise<Record<Audience, number>> {
  const out = {} as Record<Audience, number>;
  for (const a of Object.keys(AUDIENCE_LABEL) as Audience[]) out[a] = await count(audienceQuery(a));
  return out;
}

/** Combien d'adresses recevraient une campagne aujourd'hui, avec ses filtres. */
export const audienceCount = (a: Audience, filters: unknown) => count(audienceQuery(a, filters));

/** Les pays où des clients ont été livrés : les choix du filtre « pays ». */
export async function customerCountries(): Promise<string[]> {
  return (await db.query<{ country_code: string }>("select distinct country_code from orders where status <> 'cancelled' order by 1")).map((r) => r.country_code);
}

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "campagne";

export async function createCampaign(input: Partial<Pick<Campaign, "name" | "subject" | "preheader" | "title" | "body" | "cta_label" | "cta_url" | "visual" | "audience" | "filters">>): Promise<string> {
  const name = input.name?.trim() || "Nouvelle campagne";
  // La provenance doit être unique : « mail-lancement », puis « mail-lancement-2 »…
  const base = `mail-${slug(name)}`;
  let ref = base;
  for (let i = 2; await db.one("select 1 from campaigns where ref = $1", [ref]); i++) ref = `${base}-${i}`;
  const row = await db.one<{ id: string }>(
    "insert into campaigns (name, ref, subject, preheader, title, body, cta_label, cta_url, visual, audience, filters) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb) returning id",
    [name, ref, input.subject ?? "", input.preheader ?? "", input.title ?? "", input.body ?? "", input.cta_label ?? "", input.cta_url ?? "", campaignVisual(input.visual), input.audience ?? "waitlist", JSON.stringify(cleanFilters(input.filters))],
  );
  return row!.id;
}

export async function getCampaign(id: string): Promise<Campaign | null> {
  return db.one<Campaign>("select * from campaigns where id = $1", [id]);
}

export async function listCampaigns() {
  return db.query<Campaign & { sent: string; failed: string }>(`
    select c.*, (select count(*) from campaign_recipients r where r.campaign_id = c.id and r.status = 'sent') as sent,
                (select count(*) from campaign_recipients r where r.campaign_id = c.id and r.status = 'failed') as failed
    from campaigns c order by c.created_at desc limit 100`);
}

/** Un brouillon se modifie ; une campagne partie ne se réécrit plus (ceux qui l'ont reçue ont lu ce texte-là). */
export async function saveCampaign(id: string, f: Pick<Campaign, "name" | "subject" | "preheader" | "title" | "body" | "cta_label" | "cta_url" | "visual" | "audience" | "filters">): Promise<boolean> {
  const rows = await db.query(
    "update campaigns set name = $2, subject = $3, preheader = $4, title = $5, body = $6, cta_label = $7, cta_url = $8, visual = $9, audience = $10, filters = $11::jsonb, updated_at = now() where id = $1 and status = 'draft' returning id",
    [id, f.name, f.subject, f.preheader, f.title, f.body, f.cta_label, f.cta_url, campaignVisual(f.visual), f.audience, JSON.stringify(cleanFilters(f.filters))],
  );
  return rows.length > 0;
}

export async function deleteDraft(id: string): Promise<boolean> {
  return (await db.query("delete from campaigns where id = $1 and status = 'draft' returning id", [id])).length > 0;
}

/** Ce qui manque à un brouillon pour partir ; liste vide : il peut partir. */
export function missing(c: Campaign): string[] {
  const out: string[] = [];
  if (!c.subject.trim()) out.push("l'objet");
  if (!c.title.trim()) out.push("le titre");
  if (!c.body.trim()) out.push("le texte");
  // Le brouillon de l'e-mail de sortie laisse un « TODO » là où il faut écrire : il ne part pas tant qu'il en reste un.
  if (/\bTODO\b/.test(`${c.subject} ${c.preheader} ${c.title} ${c.body} ${c.cta_label}`)) out.push("de remplacer le « TODO » resté dans l'e-mail");
  if (Boolean(c.cta_label.trim()) !== Boolean(c.cta_url.trim())) out.push("le bouton (il lui faut un texte et un lien, ou ni l'un ni l'autre)");
  if (c.cta_url.trim() && !/^https:\/\/|^http:\/\/localhost/.test(c.cta_url.trim())) out.push("un lien de bouton qui commence par https://");
  // {code}, {lot} et {coupon} n'existent que pour les gagnants du ticket : ailleurs, ils partiraient écrits tels quels.
  if (c.audience !== "tickets" && MERGE_FIELDS.some((m) => `${c.subject} ${c.preheader} ${c.title} ${c.body}`.includes(m))) out.push("de retirer {code}, {lot} ou {coupon}, qui ne valent que pour l'audience « Gagnants du ticket à gratter »");
  // {coupon} se remplace seul dans son paragraphe : collé à une phrase, ou dans l'objet, il partirait écrit tel quel.
  if (`${c.subject} ${c.preheader} ${c.title}`.includes("{coupon}")) out.push("de garder {coupon} dans le texte : l'objet, la ligne d'aperçu et le titre prennent {code} et {lot}");
  if (c.body.includes("{coupon}") && !c.body.replace(/\r/g, "").split(/\n\s*\n/).some((t) => t.trim() === "{coupon}")) out.push("de mettre {coupon} seul sur sa ligne, entre deux lignes vides");
  return out;
}

export async function sendTest(c: Campaign, to: string, site: string) {
  const mail = campaignEmail(c, site, optoutUrl(site, to), c.audience === "tickets" ? SAMPLE_VARS : undefined);
  return sendEmail({ to, subject: `[TEST] ${mail.subject}`, html: mail.html, text: mail.text });
}

/** Lance la campagne : fige les destinataires d'aujourd'hui, puis l'envoi peut commencer (sendChunk). */
export async function launchCampaign(id: string): Promise<{ ok: true; total: number } | { ok: false; error: string }> {
  const c = await getCampaign(id);
  if (!c) return { ok: false, error: "Campagne introuvable." };
  if (c.status !== "draft") return { ok: false, error: "Cette campagne est déjà partie." };
  const lacks = missing(c);
  if (lacks.length) return { ok: false, error: `Il manque ${lacks.join(", ")}.` };
  if (!emailReady()) return { ok: false, error: "Les e-mails ne sont pas branchés : rien ne peut partir." };
  await db.query(`insert into campaign_recipients (campaign_id, email) select $1, q.email from (${audienceQuery(c.audience, c.filters)}) q on conflict do nothing`, [id]);
  const total = Number((await db.one<{ n: string }>("select count(*) as n from campaign_recipients where campaign_id = $1", [id]))?.n ?? 0);
  if (total === 0) {
    return { ok: false, error: "Personne à qui écrire dans cette audience." };
  }
  const started = await db.query("update campaigns set status = 'sending', total = $2, started_at = now(), updated_at = now() where id = $1 and status = 'draft' returning id", [id, total]);
  return started.length ? { ok: true, total } : { ok: false, error: "Cette campagne est déjà partie." };
}

/**
 * Envoie la suite d'une campagne en cours, par lots, pendant `budgetMs` au plus (une requête web ne dure pas).
 * Chaque lot est d'abord « pris » en base : deux envois lancés en même temps n'écrivent jamais à la même adresse.
 * Les inscrits de la liste d'attente à qui l'e-mail est parti sont marqués prévenus.
 */
export async function sendChunk(id: string, site: string, budgetMs = 20000): Promise<{ sent: number; failed: number; left: number; done: boolean }> {
  const startedAt = Date.now();
  let sent = 0, failed = 0;
  for (;;) {
    const c = await getCampaign(id);
    if (!c || c.status !== "sending") break;
    const lot = await db.query<{ id: string; email: string }>(
      `update campaign_recipients set status = 'sending', claimed_at = now()
       where id in (select id from campaign_recipients where campaign_id = $1 and status = 'queued' order by id limit ${BATCH} for update skip locked)
       returning id, email`, [id]);
    if (lot.length === 0) break;
    // Gagnants du ticket : chacun reçoit son code et son lot.
    const vars = c.audience === "tickets" ? await ticketVars(lot.map((r) => r.email)) : null;
    const result = await sendEmails(lot.map((r) => {
      const mail = campaignEmail(c, site, optoutUrl(site, r.email, id), vars?.get(r.email));
      return { to: r.email, subject: mail.subject, html: mail.html, text: mail.text, headers: { "List-Unsubscribe": `<${optoutOneClickUrl(site, r.email, id)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
    }));
    const ids = lot.map((r) => r.id);
    if (result.ok) {
      await db.query("update campaign_recipients set status = 'sent', sent_at = now(), error = null where id = any($1::bigint[])", [ids]);
      if (c.audience !== "customers") await db.query("update waitlist set notified_at = now() where notified_at is null and email = any($1::text[])", [lot.map((r) => r.email)]);
      sent += lot.length;
    } else {
      await db.query("update campaign_recipients set status = 'failed', error = $2 where id = any($1::bigint[])", [ids, result.reason]);
      failed += lot.length;
    }
    if (Date.now() - startedAt > budgetMs) break;
  }
  const left = Number((await db.one<{ n: string }>("select count(*) as n from campaign_recipients where campaign_id = $1 and status in ('queued', 'sending')", [id]))?.n ?? 0);
  const done = left === 0;
  if (done) await db.query("update campaigns set status = 'sent', finished_at = now(), updated_at = now() where id = $1 and status = 'sending'", [id]);
  return { sent, failed, left, done };
}

/** Le code et le lot de chaque gagnant du ticket, par adresse. */
async function ticketVars(emails: string[]): Promise<Map<string, MergeVars>> {
  const rows = await db.query<{ email: string; prize: Prize; promo_code: string | null }>("select lower(email) as email, prize, promo_code from scratch_tickets where lower(email) = any($1::text[])", [emails]);
  return new Map(rows.map((r) => [r.email, { code: r.promo_code ?? "", lot: PRIZES[r.prize].line }]));
}

/** Remet en file les échecs, et les adresses restées « prises » par un envoi interrompu depuis plus de cinq minutes. */
export async function retryFailed(id: string): Promise<number> {
  const rows = await db.query(
    "update campaign_recipients set status = 'queued', error = null, claimed_at = null where campaign_id = $1 and (status = 'failed' or (status = 'sending' and claimed_at < now() - interval '5 minutes')) returning id", [id]);
  if (rows.length) await db.query("update campaigns set status = 'sending', finished_at = null, updated_at = now() where id = $1 and status in ('sent', 'sending')", [id]);
  return rows.length;
}

/** Arrête une campagne en cours : ce qui est parti est parti, le reste n'est pas envoyé. */
export async function cancelCampaign(id: string): Promise<boolean> {
  return (await db.query("update campaigns set status = 'cancelled', finished_at = now(), updated_at = now() where id = $1 and status = 'sending' returning id", [id])).length > 0;
}

/** Les chiffres d'une campagne : envoyés, échecs, en attente, désinscrits après l'avoir reçue, visites qu'elle a amenées sur le site. */
export async function campaignStats(c: Campaign) {
  const rows = await db.query<{ status: string; n: string }>("select status, count(*) as n from campaign_recipients where campaign_id = $1 group by status", [c.id]);
  const by = Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
  const optouts = Number((await db.one<{ n: string }>("select count(*) as n from email_optouts where campaign_id = $1", [c.id]))?.n ?? 0);
  const visits = Number((await db.one<{ n: string }>("select count(distinct session_id) as n from events where type = 'visit' and source = $1", [c.ref]))?.n ?? 0);
  const errors = await db.query<{ error: string; n: string }>("select coalesce(error, 'raison inconnue') as error, count(*) as n from campaign_recipients where campaign_id = $1 and status = 'failed' group by 1 order by 2 desc limit 5", [c.id]);
  return { sent: by.sent ?? 0, failed: by.failed ?? 0, left: (by.queued ?? 0) + (by.sending ?? 0), optouts, visits, errors: errors.map((e) => ({ error: e.error, n: Number(e.n) })) };
}

/** Désinscrit une adresse de tout : plus aucune campagne, et retirée de la liste d'attente. */
export async function optOut(email: string, campaignId: string | null) {
  const e = email.trim().toLowerCase();
  await db.query("insert into email_optouts (email, campaign_id) values ($1, $2) on conflict (email) do nothing", [e, campaignId]);
  await db.query("delete from waitlist where email = $1", [e]);
}
