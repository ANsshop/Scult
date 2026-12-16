import "server-only";
import { db } from "@/lib/db";

/** Les demandes reçues par les formulaires des pages /b2b et /affiliation (table `partner_requests`). */
export type RequestKind = "b2b" | "affiliation";
export type PartnerRequest = {
  id: string; kind: RequestKind; name: string; email: string; company: string | null; platform: string | null; handle: string | null;
  country: string | null; message: string | null; source: string | null; status: "new" | "done"; created_at: Date;
};
export type RequestInput = { kind: RequestKind; name: string; email: string; company?: string | null; platform?: string | null; handle?: string | null; country?: string | null; message?: string | null; source?: string | null };

/**
 * Enregistre une demande. La même personne qui renvoie le même formulaire dans l'heure n'en crée pas une seconde
 * (double clic, page rechargée) : `false` dans ce cas.
 */
export async function createRequest(r: RequestInput): Promise<boolean> {
  const again = await db.one<{ id: string }>("select id from partner_requests where kind = $1 and email = $2 and created_at > now() - interval '1 hour'", [r.kind, r.email]);
  if (again) return false;
  await db.query(
    "insert into partner_requests (kind, name, email, company, platform, handle, country, message, source) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
    [r.kind, r.name, r.email, r.company ?? null, r.platform ?? null, r.handle ?? null, r.country ?? null, r.message ?? null, r.source ?? null],
  );
  return true;
}

/** Les demandes, celles à traiter d'abord, puis les plus récentes. */
export const listRequests = (limit = 100) =>
  db.query<PartnerRequest>("select * from partner_requests order by (status = 'new') desc, created_at desc limit $1", [limit]);

export const setRequestStatus = (id: string, status: "new" | "done") => db.query("update partner_requests set status = $2 where id = $1", [id, status]);

/** Combien attendent une réponse (pour la pastille du menu). */
export async function pendingRequests(): Promise<number> {
  return (await db.one<{ n: number }>("select count(*)::int as n from partner_requests where status = 'new'"))?.n ?? 0;
}
