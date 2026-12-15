import "server-only";
import { db } from "@/lib/db";
import type { Attribution } from "@/lib/track/attribution";

/**
 * Les visites (table `visits`) : une ligne par onglet ouvert sur le site, tenue à jour tant qu'il reste à l'écran.
 * Comme `recordEvent`, rien ici ne fait échouer l'appelant : une mesure perdue ne doit rien casser.
 */
const safe = async (work: () => Promise<unknown>) => { try { await work(); } catch (error) { console.error("[visites]", error instanceof Error ? error.message : error); } };

/** L'arrivée : la ligne est créée avec sa provenance. Si elle existe déjà (page rechargée), seule l'heure avance. */
export const startVisit = (sid: string, a: Attribution, path: string | null, country: string | null) =>
  safe(() => db.query(
    `insert into visits (session_id, source, medium, campaign, ref, landing, path, device, country)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (session_id) do update set last_seen_at = now(), country = coalesce(visits.country, excluded.country)`,
    [sid, a.source || "direct", a.medium ?? null, a.campaign ?? null, a.ref ?? null, a.landing ?? path, path, a.device ?? null, country],
  ));

/** Une page de plus dans la visite. */
export const pageVisit = (sid: string, path: string | null) =>
  safe(() => db.query("update visits set last_seen_at = now(), pages = pages + 1, path = coalesce($2, path) where session_id = $1", [sid, path]));

/** L'onglet est toujours à l'écran. */
export const pingVisit = (sid: string, path: string | null) =>
  safe(() => db.query("update visits set last_seen_at = now(), path = coalesce($2, path) where session_id = $1", [sid, path]));

/** Le pays relevé à l'arrivée d'une visite, pour le noter sur la commande qu'elle passe. */
export async function visitCountry(sid: string): Promise<string | null> {
  try { return (await db.one<{ country: string | null }>("select country from visits where session_id = $1", [sid]))?.country ?? null; } catch { return null; }
}
