import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Reader, type Response } from "mmdb-lib";

/**
 * Le pays d'un visiteur, d'après l'adresse d'où arrive sa requête. L'adresse sert à cette lecture et n'est gardée
 * nulle part. La table est celle d'ip-location-db (« geo-whois-asn-country », domaine public), lue dans node_modules :
 * précise au pays près pour une connexion de particulier, moins pour un VPN ou un hébergeur.
 *
 * Quand l'hébergeur donne déjà le pays dans un en-tête (Vercel, Cloudflare), on le prend : pas de table à lire.
 */
// La table d'ip-location-db ne suit pas le format MaxMind : une ligne est { country_code: "FR" }.
let reader: Reader<Response> | null | undefined;
function table() {
  if (reader !== undefined) return reader;
  try {
    reader = new Reader(readFileSync(join(process.cwd(), "node_modules", "@ip-location-db", "geo-whois-asn-country-mmdb", "geo-whois-asn-country.mmdb")));
  } catch (error) {
    console.error("[pays] table introuvable :", error instanceof Error ? error.message : error);
    reader = null;
  }
  return reader;
}

const CODE = /^[A-Z]{2}$/;

export function countryOf(headers: Headers): string | null {
  const given = (headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry") ?? "").toUpperCase();
  if (CODE.test(given) && given !== "XX") return given;
  const ip = (headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || headers.get("x-real-ip") || "";
  if (!ip) return null;
  try {
    const row = table()?.get(ip.replace(/^::ffff:/, "")) as { country_code?: string } | null | undefined;
    const code = row?.country_code?.toUpperCase();
    return code && CODE.test(code) ? code : null;
  } catch {
    return null; // adresse illisible
  }
}
