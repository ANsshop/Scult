import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { db, tx } from "@/lib/db";
import { MAX_PER_VISITOR, PRIZES, TICKET_PROMO_LABEL, VALID_DAYS, WINDOW_DAYS, prizeOf, type Prize } from "@/lib/content/ticket";

/**
 * Les tickets à gratter, côté base. Le tirage se fait ici, sur le serveur, avec le hasard du système
 * (`crypto.randomInt`) : le navigateur ne choisit rien, il affiche.
 */
export type Ticket = { id: string; token: string; prize: Prize; email: string | null; promo_code: string | null; claimed_at: Date | null };

const COLS = "id, token, prize, email, promo_code, claimed_at";

/**
 * Le ticket d'un visiteur. Son cookie le retrouve ; sinon, un ticket déjà tiré depuis la même connexion et pas
 * encore réclamé lui est rendu tel quel (regratter ne change pas le lot) ; sinon on en tire un neuf, dans la
 * limite de `MAX_PER_VISITOR` par connexion sur `WINDOW_DAYS` jours. `limit` : plus de ticket pour cette connexion
 * (un ticket y a déjà été réclamé : changer de navigateur n'en donne pas un neuf).
 */
export async function drawTicket(v: { token: string | null; visitorHash: string; source?: string | null; device?: "mobile" | "desktop" | null }): Promise<Ticket | "limit"> {
  if (v.token) {
    const mine = await db.one<Ticket>(`select ${COLS} from scratch_tickets where token = $1`, [v.token]);
    if (mine) return mine;
  }
  // L'empreinte de connexion ne sert que `WINDOW_DAYS` jours : passé ce délai, elle est effacée (page Confidentialité).
  await db.query("update scratch_tickets set visitor_hash = '' where visitor_hash <> '' and created_at < now() - make_interval(days => $1)", [WINDOW_DAYS]);
  const recent = await db.query<Ticket>(
    `select ${COLS} from scratch_tickets where visitor_hash = $1 and created_at > now() - make_interval(days => $2) order by created_at desc`,
    [v.visitorHash, WINDOW_DAYS],
  );
  const pending = recent.find((t) => !t.claimed_at);
  if (pending) return pending;
  if (recent.length >= MAX_PER_VISITOR) return "limit";
  const row = await db.one<Ticket>(
    `insert into scratch_tickets (token, visitor_hash, prize, source, device) values ($1, $2, $3, $4, $5) returning ${COLS}`,
    [randomBytes(24).toString("base64url"), v.visitorHash, prizeOf(randomInt(1000)), v.source?.slice(0, 80) ?? null, v.device ?? null],
  );
  return row!;
}

/**
 * L'adresse ramenée à sa forme de base : sans ce qui suit un « + » (un alias, chez presque tous les fournisseurs), et
 * sans les points pour Gmail (qui les ignore). « jean.dupont+fools@gmail.com » et « jeandupont@gmail.com » sont la
 * même boîte : elles ne réclament qu'un ticket. Même règle, en SQL, dans db/schema.sql (reprise des lignes d'avant).
 */
export function emailKey(email: string): string {
  const [local = "", domain = ""] = email.trim().toLowerCase().split("@");
  const base = local.split("+")[0];
  return domain === "gmail.com" || domain === "googlemail.com" ? `${base.replaceAll(".", "")}@gmail.com` : `${base}@${domain}`;
}

/** FOOLS5-K7QM2X : six caractères sans ambiguïté (ni 0/O, ni 1/I). */
function newCode(prefix: string): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `${prefix}-${Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("")}`;
}

export type ClaimResult =
  | { ok: true; ticket: Ticket; code: string; fresh: boolean }
  | { ok: false; reason: "unknown" | "taken" | "email_used" };

/**
 * Remet le gain contre une adresse : crée le code promo à usage unique et l'attache au ticket.
 * Un ticket ne se réclame qu'une fois, une adresse n'a qu'un ticket. Rejouer la même demande rend le même code.
 * `shopOpen` : la boutique vend-elle ? Oui : le code vaut `VALID_DAYS` jours ; non : sa fin est fixée à l'ouverture.
 */
export async function claimTicket(token: string, rawEmail: string, shopOpen: boolean): Promise<ClaimResult> {
  const email = rawEmail.trim().toLowerCase().slice(0, 254);
  return tx(async (on) => {
    const ticket = await on.one<Ticket>(`select ${COLS} from scratch_tickets where token = $1 for update`, [token]);
    if (!ticket) return { ok: false, reason: "unknown" };
    if (ticket.email) return ticket.email === email && ticket.promo_code ? { ok: true, ticket, code: ticket.promo_code, fresh: false } : { ok: false, reason: "taken" };
    const key = emailKey(email);
    const other = await on.one<{ id: string }>("select id from scratch_tickets where (email = $1 or email_key = $2) and id <> $3", [email, key, ticket.id]);
    if (other) return { ok: false, reason: "email_used" };

    const prize = PRIZES[ticket.prize];
    let code: string | null = null;
    for (let attempt = 0; attempt < 6 && !code; attempt++) {
      const row = await on.one<{ code: string }>(
        `insert into promo_codes (code, label, discount_type, discount_value, max_uses, ends_at)
         values ($1, $2, $3, $4, 1, case when $5 then now() + make_interval(days => $6) else null end)
         on conflict (code) do nothing returning code`,
        [newCode(prize.codePrefix), TICKET_PROMO_LABEL, prize.discount.type, prize.discount.value, shopOpen, VALID_DAYS],
      );
      code = row?.code ?? null;
    }
    if (!code) throw new Error("Impossible de créer le code du ticket.");
    const done = await on.one<Ticket>(`update scratch_tickets set email = $1, email_key = $4, promo_code = $2, claimed_at = now() where id = $3 returning ${COLS}`, [email, code, ticket.id, key]);
    return { ok: true, ticket: done!, code, fresh: true };
  });
}

/** À l'ouverture de la boutique : les codes gagnés avant la sortie commencent leurs `VALID_DAYS` jours. */
export async function startTicketCodes(): Promise<void> {
  await db.query("update promo_codes set ends_at = now() + make_interval(days => $1), updated_at = now() where label = $2 and ends_at is null and uses_count = 0", [VALID_DAYS, TICKET_PROMO_LABEL]);
}

/** Les chiffres du ticket, pour l'admin : tirés, réclamés, par lot. */
export async function ticketStats() {
  const rows = await db.query<{ prize: Prize; drawn: number; claimed: number }>("select prize, count(*)::int as drawn, count(email)::int as claimed from scratch_tickets group by prize");
  return rows;
}
