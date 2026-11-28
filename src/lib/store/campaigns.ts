import "server-only";
import { db } from "@/lib/db";
import { emailReady, sendEmail, sendEmails } from "@/lib/notify/email";
import { campaignEmail, optoutOneClickUrl, optoutUrl } from "@/lib/notify/campaign";

export type Audience = "waitlist" | "customers" | "all";
export type CampaignStatus = "draft" | "sending" | "sent" | "cancelled";
export type Campaign = {
  id: string; name: string; ref: string; subject: string; preheader: string; title: string; body: string; cta_label: string; cta_url: string;
  audience: Audience; status: CampaignStatus; total: number; created_at: Date; updated_at: Date; started_at: Date | null; finished_at: Date | null;
};
export const AUDIENCE_LABEL: Record<Audience, string> = { waitlist: "Liste d'attente, pas encore prévenus", customers: "Clients", all: "Liste d'attente et clients" };
export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = { draft: "Brouillon", sending: "Envoi en cours", sent: "Envoyée", cancelled: "Arrêtée" };

/** Combien d'adresses par lot : un appel au service d'envoi par lot. */
const BATCH = 50;

/**
 * Qui reçoit une campagne. Jamais une adresse désinscrite. La liste d'attente ne compte que ceux à qui on n'a
 * pas encore écrit : le formulaire leur promet un seul e-mail, celui de la sortie.
 */
const AUDIENCE_SQL: Record<Audience, string> = {
  waitlist: "select email from waitlist where notified_at is null",
  customers: "select c.email from customers c where exists (select 1 from orders o where o.customer_id = c.id and o.status <> 'cancelled')",
  all: "select email from waitlist where notified_at is null union select c.email from customers c where exists (select 1 from orders o where o.customer_id = c.id and o.status <> 'cancelled')",
};
const audienceQuery = (a: Audience) => `select distinct lower(a.email) as email from (${AUDIENCE_SQL[a]}) a where not exists (select 1 from email_optouts x where x.email = lower(a.email))`;

export async function audienceCounts(): Promise<Record<Audience, number>> {
  const out = {} as Record<Audience, number>;
  for (const a of Object.keys(AUDIENCE_SQL) as Audience[]) out[a] = Number((await db.one<{ n: string }>(`select count(*) as n from (${audienceQuery(a)}) q`))?.n ?? 0);
  return out;
}

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "campagne";

export async function createCampaign(input: Partial<Pick<Campaign, "name" | "subject" | "preheader" | "title" | "body" | "cta_label" | "cta_url" | "audience">>): Promise<string> {
  const name = input.name?.trim() || "Nouvelle campagne";
  // La provenance doit être unique : « mail-lancement », puis « mail-lancement-2 »…
  const base = `mail-${slug(name)}`;
  let ref = base;
  for (let i = 2; await db.one("select 1 from campaigns where ref = $1", [ref]); i++) ref = `${base}-${i}`;
  const row = await db.one<{ id: string }>(
    "insert into campaigns (name, ref, subject, preheader, title, body, cta_label, cta_url, audience) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id",
    [name, ref, input.subject ?? "", input.preheader ?? "", input.title ?? "", input.body ?? "", input.cta_label ?? "", input.cta_url ?? "", input.audience ?? "waitlist"],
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
export async function saveCampaign(id: string, f: Pick<Campaign, "name" | "subject" | "preheader" | "title" | "body" | "cta_label" | "cta_url" | "audience">): Promise<boolean> {
  const rows = await db.query(
    "update campaigns set name = $2, subject = $3, preheader = $4, title = $5, body = $6, cta_label = $7, cta_url = $8, audience = $9, updated_at = now() where id = $1 and status = 'draft' returning id",
    [id, f.name, f.subject, f.preheader, f.title, f.body, f.cta_label, f.cta_url, f.audience],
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
  return out;
}

export async function sendTest(c: Campaign, to: string, site: string) {
  const mail = campaignEmail(c, site, optoutUrl(site, to));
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
  await db.query(`insert into campaign_recipients (campaign_id, email) select $1, q.email from (${audienceQuery(c.audience)}) q on conflict do nothing`, [id]);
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
    const result = await sendEmails(lot.map((r) => {
      const mail = campaignEmail(c, site, optoutUrl(site, r.email, id));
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
