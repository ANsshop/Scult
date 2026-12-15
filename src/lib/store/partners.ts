import "server-only";
import { db } from "@/lib/db";

/**
 * Les partenaires de FOOLS : influenceurs, salles, médias. Chacun a un lien (`?ref=slug`) et, s'il en a, un ou
 * plusieurs codes promo. Une commande lui revient si elle est passée avec un de ses codes, sinon si la visite qui
 * l'a payée est arrivée par son lien (voir `createOrderInDb`, store/orders.ts).
 */
export const PLATFORMS = [["tiktok", "TikTok"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["snapchat", "Snapchat"], ["twitch", "Twitch"], ["salle", "Salle de sport"], ["autre", "Autre"]] as const;
export const platformLabel = (id: string) => PLATFORMS.find(([k]) => k === id)?.[1] ?? id;

export type Partner = { id: string; name: string; slug: string; platform: string; handle: string | null; note: string | null; is_active: boolean; created_at: Date };
export type PartnerWithStats = Partner & { codes: string[]; visits: number; orders: number; code_orders: number; revenue_cents: number; discount_cents: number; last_order_at: Date | null };

/** Les partenaires et ce qu'ils ont amené. `from`/`to` : sur une période ; sans, depuis toujours. */
export const listPartners = (from?: Date, to?: Date) =>
  db.query<PartnerWithStats>(
    `select p.*,
            coalesce((select array_agg(c.code order by c.code) from promo_codes c where c.partner_id = p.id), '{}') as codes,
            (select count(*)::int from visits v where v.ref = p.slug and ($1::timestamptz is null or (v.started_at >= $1 and v.started_at < $2))) as visits,
            coalesce(o.orders, 0)::int as orders, coalesce(o.code_orders, 0)::int as code_orders,
            coalesce(o.revenue, 0)::int as revenue_cents, coalesce(o.discount, 0)::int as discount_cents, o.last_order_at
       from partners p
       left join lateral (
         select count(*) as orders, count(*) filter (where promo_code is not null) as code_orders, sum(total_cents - refund_cents) as revenue,
                sum(discount_cents) as discount, max(paid_at) as last_order_at
           from orders where partner_id = p.id and status <> 'cancelled' and ($1::timestamptz is null or (paid_at >= $1 and paid_at < $2))) o on true
      order by p.is_active desc, coalesce(o.revenue, 0) desc, p.created_at desc`,
    [from ?? null, to ?? null],
  );

export const getPartner = (id: string) => db.one<Partner>("select * from partners where id = $1", [id]);
/** Pour le choix d'un partenaire sur la fiche d'un code promo. */
export const partnerOptions = () => db.query<Pick<Partner, "id" | "name" | "platform" | "is_active">>("select id, name, platform, is_active from partners order by is_active desc, name");

export type PartnerInput = { name: string; slug: string; platform: string; handle: string | null; note: string | null; isActive: boolean };

/** Crée (`id` nul) ou modifie un partenaire. Rend `null` si le lien est déjà pris par un autre. */
export async function savePartner(id: string | null, input: PartnerInput): Promise<string | null> {
  const clash = await db.one<{ id: string }>("select id from partners where slug = $1", [input.slug]);
  if (clash && clash.id !== id) return null;
  const values = [input.name, input.slug, input.platform, input.handle, input.note, input.isActive];
  if (id) {
    await db.query("update partners set name = $1, slug = $2, platform = $3, handle = $4, note = $5, is_active = $6, updated_at = now() where id = $7", [...values, id]);
    return id;
  }
  return (await db.one<{ id: string }>("insert into partners (name, slug, platform, handle, note, is_active) values ($1, $2, $3, $4, $5, $6) returning id", values))!.id;
}

/** Un partenaire sans commande ni code se supprime ; sinon il est seulement désactivé, pour garder l'historique. */
export async function removePartner(id: string): Promise<"deleted" | "disabled"> {
  const used = await db.one<{ n: number }>("select (select count(*) from orders where partner_id = $1)::int + (select count(*) from promo_codes where partner_id = $1)::int as n", [id]);
  if ((used?.n ?? 0) > 0) {
    await db.query("update partners set is_active = false, updated_at = now() where id = $1", [id]);
    return "disabled";
  }
  await db.query("delete from partners where id = $1", [id]);
  return "deleted";
}

/** Les commandes d'un partenaire, les plus récentes d'abord. */
export const partnerOrders = (id: string) =>
  db.query<{ id: string; reference: string; paid_at: Date; total_cents: number; refund_cents: number; discount_cents: number; promo_code: string | null; source: string | null; status: string }>(
    "select id, reference, paid_at, total_cents, refund_cents, discount_cents, promo_code, source, status from orders where partner_id = $1 order by paid_at desc limit 100", [id]);
