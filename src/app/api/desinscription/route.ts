import { hasDb } from "@/lib/db";
import { optoutTokenValid } from "@/lib/notify/campaign";

/**
 * La désinscription « en un clic » des messageries (bouton « Se désabonner » de Gmail ou d'Apple Mail) : elles
 * appellent en POST l'adresse donnée par l'en-tête List-Unsubscribe de nos e-mails. Même contrôle que la page
 * /desinscription : l'adresse et sa signature. Ouverte dans un navigateur (GET), cette adresse renvoie à la
 * page, qui demande confirmation.
 */
export function GET(req: Request) {
  const url = new URL(req.url);
  return Response.redirect(new URL(`/desinscription${url.search}`, url.origin), 302);
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const email = (url.searchParams.get("e") ?? "").trim().toLowerCase();
  const token = url.searchParams.get("t") ?? "";
  const campaign = url.searchParams.get("c") ?? "";
  if (!hasDb() || !email || !optoutTokenValid(email, token)) return new Response(null, { status: 400 });
  const { optOut } = await import("@/lib/store/campaigns");
  await optOut(email, /^[0-9a-f-]{36}$/i.test(campaign) ? campaign : null);
  return new Response(null, { status: 200 });
}
