import { z } from "zod";
import { hasDb } from "@/lib/db";
import { countryOf } from "@/lib/geo";
import { recordEvent } from "@/lib/store/events";
import { pageVisit, pingVisit, startVisit } from "@/lib/store/visits";

/**
 * La mesure d'audience du site (voir components/site/Suivi.tsx) : l'arrivée d'une visite et d'où elle vient, les
 * pages vues, une fiche produit vue, un ajout au panier, et un signe de vie toutes les 30 secondes tant que l'onglet
 * est à l'écran (les visiteurs en ligne de l'admin). Sert à l'audience et au taux de conversion de l'admin.
 *
 * Rien de personnel n'est gardé : ni compte, ni cookie, ni adresse IP — le pays en est déduit à l'arrivée
 * (lib/geo.ts), l'adresse n'est pas écrite. Répond toujours 204 : le site n'attend rien de cet appel.
 */
const word = z.string().max(60).regex(/^[a-z0-9._-]+$/);
const schema = z.object({
  type: z.enum(["visit", "page", "ping", "product_view", "add_to_cart"]),
  sid: z.string().min(8).max(64).regex(/^[a-zA-Z0-9-]+$/),
  path: z.string().max(200).startsWith("/").optional(),
  source: word.optional(),
  medium: word.optional(),
  campaign: word.optional(),
  ref: word.optional(),
  landing: z.string().max(200).startsWith("/").optional(),
  device: z.enum(["mobile", "desktop"]).optional(),
});
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor/i;

export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  if (!hasDb() || BOT.test(req.headers.get("user-agent") ?? "")) return done;
  let body: unknown;
  try { body = await req.json(); } catch { return done; }
  const parsed = schema.safeParse(body);
  if (!parsed.success || parsed.data.path?.startsWith("/admin")) return done;
  const { type, sid, path, source, medium, campaign, ref, landing, device } = parsed.data;
  if (type === "ping") { await pingVisit(sid, path ?? null); return done; }
  if (type === "page") { await pageVisit(sid, path ?? null); return done; }
  if (type === "visit") await startVisit(sid, { source: source ?? "direct", medium, campaign, ref, landing, device }, path ?? null, countryOf(req.headers));
  await recordEvent({ type, sessionId: sid, path, source: source ?? "direct", device });
  return done;
}
