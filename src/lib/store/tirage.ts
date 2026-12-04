import "server-only";
import { unstable_cache } from "next/cache";
import { db, hasDb } from "@/lib/db";
import { GYM_DRAW } from "@/lib/content/tirage";

/**
 * Les vrais chiffres du tirage « un an de salle », pour l'encart de la fiche : combien de personnes participent
 * (une adresse e-mail = un participant) et avec combien de chances (une par pot). Mêmes règles que l'outil de tirage
 * (scripts/tirage-salle.mjs) : commandes payées pendant le jeu, ni annulées ni remboursées en entier.
 * Jamais un chiffre d'ambiance : sans base, ou avant l'ouverture, il n'y a pas de participant et on rend zéro.
 */
export type GymDrawStats = { participants: number; chances: number };

const read = unstable_cache(
  async (openedAt: string): Promise<GymDrawStats> => {
    const start = new Date(openedAt), end = new Date(start.getTime() + GYM_DRAW.days * 86_400_000);
    const row = await db.one<{ participants: number; chances: number }>(
      `select count(distinct o.email)::int as participants, coalesce(sum(l.units), 0)::int as chances
         from orders o join order_lines l on l.order_id = o.id
        where o.status <> 'cancelled' and o.refund_cents < o.total_cents and o.created_at >= $1 and o.created_at < $2`,
      [start, end],
    );
    return { participants: row?.participants ?? 0, chances: row?.chances ?? 0 };
  },
  ["gym-draw-stats"],
  { revalidate: 60 },
);

export async function getGymDrawStats(openedAt: string | null | undefined): Promise<GymDrawStats> {
  if (!openedAt || !hasDb()) return { participants: 0, chances: 0 };
  try {
    return await read(openedAt);
  } catch (error) {
    console.error("[tirage]", error instanceof Error ? error.message : error);
    return { participants: 0, chances: 0 };
  }
}
