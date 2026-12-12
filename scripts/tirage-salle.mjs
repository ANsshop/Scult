/**
 * Le tirage au sort « un an de salle » (règlement : /jeu, chiffres : src/lib/content/tirage.ts).
 *   node scripts/tirage-salle.mjs               montre qui participe et avec combien de chances, sans tirer
 *   node scripts/tirage-salle.mjs --tirer       tire le gagnant et trois suppléants, et l'écrit dans les réglages
 *
 * Participent : les commandes payées pendant les 30 jours qui suivent la première ouverture de la boutique
 * (réglage `shopOpenedAt`), ni annulées ni remboursées en entier. Une chance par pot (le pack de 2 en vaut deux).
 * Le hasard est celui du système (`crypto.randomInt`). Le tirage ne se fait qu'une fois : le résultat est gardé
 * (réglage `gymDraw`) et relancer le script le réaffiche au lieu de retirer.
 */
import { randomInt } from "node:crypto";
import pg from "pg";
import { pgOptions } from "./db/_env.mjs";

const DAYS = 30, ALTERNATES = 3;
const draw = process.argv.includes("--tirer");
const client = new pg.Client(pgOptions());
await client.connect();
const q = (text, params) => client.query(text, params).then((r) => r.rows);
const mask = (email) => email.replace(/^(.{2}).*(@.*)$/, "$1…$2");

try {
  const settings = Object.fromEntries((await q("select key, value from settings where key in ('shopOpenedAt', 'gymDraw')")).map((r) => [r.key, r.value]));
  if (settings.gymDraw) {
    console.log(`Tirage déjà fait le ${settings.gymDraw.drawnAt} :`);
    console.log(`  gagnant    ${settings.gymDraw.winner.reference} · ${settings.gymDraw.winner.email}`);
    settings.gymDraw.alternates.forEach((a, i) => console.log(`  suppléant ${i + 1} ${a.reference} · ${a.email}`));
    process.exit(0);
  }
  if (!settings.shopOpenedAt) { console.error("✗ La boutique n'a pas encore ouvert : pas de date de début, pas de tirage."); process.exit(1); }
  const start = new Date(settings.shopOpenedAt), end = new Date(start.getTime() + DAYS * 86_400_000);
  const entries = await q(
    `select o.id, o.reference, o.email, o.country_code, sum(l.units)::int as chances
       from orders o join order_lines l on l.order_id = o.id
      where o.status <> 'cancelled' and o.refund_cents < o.total_cents and o.created_at >= $1 and o.created_at < $2
      group by o.id order by o.created_at`,
    [start, end],
  );
  const total = entries.reduce((s, e) => s + e.chances, 0);
  console.log(`Jeu du ${start.toISOString().slice(0, 10)} au ${end.toISOString().slice(0, 10)} : ${entries.length} commande(s), ${total} chance(s).`);
  if (!draw) { console.log("Rien n'a été tiré. Pour tirer : node scripts/tirage-salle.mjs --tirer"); process.exit(0); }
  if (new Date() < end) { console.error("✗ Le jeu n'est pas fini : le tirage se fait après la date de fin."); process.exit(1); }
  if (total === 0) { console.error("✗ Aucune participation."); process.exit(1); }

  // Un tirage pondéré par le nombre de pots, sans remise : une même adresse ne sort qu'une fois.
  const pool = [...entries], picked = [];
  while (picked.length < 1 + ALTERNATES && pool.length) {
    let n = randomInt(pool.reduce((s, e) => s + e.chances, 0));
    const hit = pool.find((e) => (n -= e.chances) < 0);
    picked.push(hit);
    for (let i = pool.length - 1; i >= 0; i--) if (pool[i].email === hit.email) pool.splice(i, 1);
  }
  const pack = (e) => ({ orderId: e.id, reference: e.reference, email: e.email, country: e.country_code, chances: e.chances });
  const result = { drawnAt: new Date().toISOString(), from: start.toISOString(), to: end.toISOString(), orders: entries.length, chances: total, winner: pack(picked[0]), alternates: picked.slice(1).map(pack) };
  await q("insert into settings (key, value) values ('gymDraw', $1::jsonb)", [JSON.stringify(result)]);
  console.log(`✓ Gagnant : commande ${picked[0].reference} · ${mask(picked[0].email)} (${picked[0].chances} chance(s) sur ${total})`);
  picked.slice(1).forEach((a, i) => console.log(`  suppléant ${i + 1} : ${a.reference} · ${mask(a.email)}`));
  console.log("Le résultat est gardé dans les réglages (gymDraw). Écrire au gagnant à l'adresse de sa commande.");
} finally {
  await client.end();
}
