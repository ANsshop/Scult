import "server-only";
import { db } from "@/lib/db";
import { bucketKeys, funnel, resolvePeriod } from "./stats";

/**
 * Les chiffres de la page Audience de l'admin : qui est sur le site en ce moment, combien de visites par jour, d'où
 * elles viennent (plateforme, campagne, pays, appareil), et ce que chacune de ces provenances achète.
 *
 * Les définitions, pour qu'un chiffre veuille toujours dire la même chose :
 *  - Une visite = un onglet ouvert sur le site (table `visits`), comptée à son heure d'arrivée.
 *  - En ligne = une visite qui a donné signe de vie depuis moins de 2 minutes (le site en envoie un toutes les
 *    30 secondes tant que l'onglet est à l'écran).
 *  - Une commande compte à la date de son paiement, sauf si elle est annulée ; ses ventes sont nettes des remboursements.
 *  - Taux d'achat d'une provenance = ses commandes ÷ ses visites, sur la même période. Une commande est rattachée
 *    à la visite qui l'a payée ; celles d'avant le 2026-12-16, et celles d'un navigateur qui refuse le suivi, n'ont
 *    pas de provenance : elles sont comptées à part (« Non suivie »), jamais réparties au hasard.
 *  - Les jours et les heures sont ceux de Paris.
 */
const TZ = "Europe/Paris";
const LIVE = "2 minutes";

export type LiveVisit = { session_id: string; started_at: Date; last_seen_at: Date; source: string; ref: string | null; path: string | null; device: "mobile" | "desktop" | null; country: string | null; pages: number; in_cart: boolean };
export type DayPoint = { key: string; label: string; visits: number; orders: number };
export type Row = { key: string | null; visits: number; orders: number; revenue: number };
export type SourceRow = Row & { carts: number };

const sum = <T>(rows: T[], pick: (r: T) => number) => rows.reduce((s, r) => s + pick(r), 0);

/** Les visites et les commandes d'une période, rangées par une même clé (appareil, pays, plateforme…). */
async function breakdown(visitKey: string, orderKey: string, from: Date, to: Date, limit = 50): Promise<SourceRow[]> {
  return db.query<SourceRow>(
    `with v as (
       select coalesce(${visitKey}, '') as key, count(*)::int as visits,
              count(*) filter (where exists (select 1 from events e where e.session_id = visits.session_id and e.type = 'add_to_cart'))::int as carts
         from visits where started_at >= $1 and started_at < $2 group by 1),
     o as (
       select coalesce(${orderKey}, '') as key, count(*)::int as orders, coalesce(sum(total_cents - refund_cents), 0)::int as revenue
         from orders where status <> 'cancelled' and paid_at >= $1 and paid_at < $2 group by 1)
     -- Une provenance inconnue (nulle) est jointe comme une chaîne vide, puis rendue nulle : une jointure complète
     -- ne sait pas rapprocher deux nuls.
     select nullif(coalesce(v.key, o.key), '') as key, coalesce(v.visits, 0)::int as visits, coalesce(v.carts, 0)::int as carts,
            coalesce(o.orders, 0)::int as orders, coalesce(o.revenue, 0)::int as revenue
       from v full outer join o on v.key = o.key
      order by coalesce(v.visits, 0) desc, coalesce(o.revenue, 0) desc limit ${limit}`,
    [from, to],
  );
}

export async function getAudience(periodId: string | undefined) {
  const now = new Date();
  const period = resolvePeriod(periodId, now);
  const range = [period.from, period.to];
  const prevRange = [period.prevFrom, period.prevTo];
  const visitTotals = (r: Date[]) => db.one<{ visits: number; single: number; pages: number }>(
    "select count(*)::int as visits, count(*) filter (where pages <= 1)::int as single, coalesce(sum(pages), 0)::int as pages from visits where started_at >= $1 and started_at < $2", r);
  const orderTotals = (r: Date[]) => db.one<{ orders: number; revenue: number; tracked: number }>(
    "select count(*)::int as orders, coalesce(sum(total_cents - refund_cents), 0)::int as revenue, count(*) filter (where source is not null)::int as tracked from orders where status <> 'cancelled' and paid_at >= $1 and paid_at < $2", r);

  const [live, recent, cur, prev, orders, prevOrders, fun, prevFun, visitSeries, orderSeries, devices, countries, sources, payments, campaigns, landings, loyalty, split] = await Promise.all([
    db.query<LiveVisit>(
      `select v.session_id, v.started_at, v.last_seen_at, v.source, v.ref, v.path, v.device, v.country, v.pages,
              exists (select 1 from events e where e.session_id = v.session_id and e.type = 'add_to_cart') as in_cart
         from visits v where v.last_seen_at > now() - interval '${LIVE}' order by v.last_seen_at desc limit 300`),
    db.one<{ n: number }>("select count(*)::int as n from visits where last_seen_at > now() - interval '30 minutes'"),
    visitTotals(range), visitTotals(prevRange), orderTotals(range), orderTotals(prevRange),
    funnel(period.from, period.to), funnel(period.prevFrom, period.prevTo),
    db.query<{ key: string; n: number }>(
      `select to_char(date_trunc('${period.unit}', started_at at time zone '${TZ}'), 'YYYY-MM-DD"T"HH24') as key, count(*)::int as n
         from visits where started_at >= $1 and started_at < $2 group by 1`, range),
    db.query<{ key: string; n: number }>(
      `select to_char(date_trunc('${period.unit}', paid_at at time zone '${TZ}'), 'YYYY-MM-DD"T"HH24') as key, count(*)::int as n
         from orders where status <> 'cancelled' and paid_at >= $1 and paid_at < $2 group by 1`, range),
    breakdown("device", "device", period.from, period.to),
    breakdown("country", "coalesce(visit_country, country_code)", period.from, period.to, 40),
    breakdown("source", "source", period.from, period.to, 20),
    db.query<{ key: string | null; brand: string | null; orders: number; revenue: number }>(
      `select payment_type as key, case when payment_type = 'card' then card_brand end as brand, count(*)::int as orders, coalesce(sum(total_cents - refund_cents), 0)::int as revenue
         from orders where status <> 'cancelled' and paid_at >= $1 and paid_at < $2 group by 1, 2 order by revenue desc`, range),
    breakdown("case when campaign is null then null else source || ' · ' || campaign end", "case when campaign is null then null else source || ' · ' || campaign end", period.from, period.to, 12),
    db.query<{ key: string; visits: number }>("select coalesce(landing, '/') as key, count(*)::int as visits from visits where started_at >= $1 and started_at < $2 group by 1 order by visits desc limit 8", range),
    // Le réachat, depuis l'ouverture : la part des clients qui ont commandé au moins deux fois.
    db.one<{ customers: number; repeaters: number }>(
      `with per as (select customer_id, count(*) as n from orders where status <> 'cancelled' and customer_id is not null group by 1)
       select count(*)::int as customers, count(*) filter (where n >= 2)::int as repeaters from per`),
    // …et sur la période : la part des commandes passées par un client qui avait déjà commandé.
    db.one<{ first_orders: number; repeat_orders: number }>(
      `with ranked as (select paid_at, row_number() over (partition by customer_id order by paid_at, id) as rank from orders where status <> 'cancelled' and customer_id is not null)
       select count(*) filter (where rank = 1)::int as first_orders, count(*) filter (where rank > 1)::int as repeat_orders from ranked where paid_at >= $1 and paid_at < $2`, range),
  ]);

  const visitsBy = new Map(visitSeries.map((r) => [r.key, r.n])), ordersBy = new Map(orderSeries.map((r) => [r.key, r.n]));
  const days: DayPoint[] = bucketKeys(period.from, period.to, period.unit).map((b) => ({ ...b, visits: visitsBy.get(b.key) ?? 0, orders: ordersBy.get(b.key) ?? 0 }));
  // Le nombre de jours écoulés dans la période, pour la moyenne par jour (au moins un).
  const elapsedDays = Math.max(1, (period.to.getTime() - period.from.getTime()) / 86_400_000);
  const liveCountries = [...live.reduce((m, v) => m.set(v.country ?? "", (m.get(v.country ?? "") ?? 0) + 1), new Map<string, number>())].map(([key, n]) => ({ key: key || null, n })).sort((a, b) => b.n - a.n);

  return {
    period, now, live, liveCountries, recent: recent!.n, cur: cur!, prev: prev!, orders: orders!, prevOrders: prevOrders!, fun, prevFun, days, elapsedDays,
    devices, countries, sources, payments, campaigns: campaigns.filter((c) => c.key !== null), landings, loyalty: loyalty!, split: split!,
    untracked: orders!.orders - orders!.tracked,
    totalVisits: sum(sources, (s) => s.visits),
  };
}
export type Audience = Awaited<ReturnType<typeof getAudience>>;
