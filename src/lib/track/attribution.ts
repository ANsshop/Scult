/**
 * La provenance d'une visite, dans les mêmes mots côté navigateur (components/site/Suivi.tsx, le paiement) et côté
 * serveur (api/suivi, les commandes) : une plateforme (`source`), et s'il y en a un le type de lien (`medium`), la
 * campagne (`campaign`) et le lien d'un partenaire (`ref`). Rien ici ne lit le navigateur ni la base : des fonctions pures.
 */
export type Attribution = { source: string; medium?: string; campaign?: string; ref?: string; landing?: string; device?: "mobile" | "desktop" };

/** Un mot de provenance : minuscules, chiffres, points, tirets, 40 caractères au plus. */
export const clean = (value: string | null | undefined, max = 40) => (value ?? "").toLowerCase().normalize("NFD").replace(/[^a-z0-9._-]/g, "").slice(0, max);

/** Les noms sous lesquels une même plateforme arrive (domaines courts, applications, abréviations des liens). */
const ALIASES: Record<string, string> = {
  t: "x", twitter: "x", youtu: "youtube", fb: "facebook", ig: "instagram", insta: "instagram", tt: "tiktok", snap: "snapchat",
  googleadservices: "google", doubleclick: "google", bing: "bing", duckduckgo: "duckduckgo", "l.instagram": "instagram",
};
export const platform = (raw: string) => { const name = clean(raw); return ALIASES[name] ?? name; };

/** Le nom d'un site d'après son adresse : « l.instagram.com » → « instagram », « t.co » → « x ». */
export function hostPlatform(host: string): string {
  const parts = host.toLowerCase().replace(/^(www|m|l|lm|out|away)\./, "").split(".");
  // « google.co.uk », « amazon.com.br » : le nom est avant le suffixe à deux étages.
  const name = parts.length >= 3 && /^(co|com|org|net)$/.test(parts[parts.length - 2]) ? parts[parts.length - 3] : parts[parts.length - 2] ?? parts[0];
  return platform(name ?? "");
}

/**
 * D'où vient une arrivée sur le site : `utm_source` d'abord ; sinon l'identifiant de clic d'une régie (un lien
 * publicitaire sans étiquette) ; sinon le site d'où on arrive ; sinon « direct ».
 */
export function readArrival(search: string, referrer: string, ownHost: string, path: string): Attribution {
  const q = new URLSearchParams(search);
  let host = "";
  try { host = referrer ? new URL(referrer).hostname : ""; } catch { /* référent illisible */ }
  const click = q.has("ttclid") ? "tiktok" : q.has("fbclid") ? "facebook" : q.has("gclid") || q.has("gbraid") || q.has("wbraid") ? "google" : q.has("sccid") || q.has("ScCid") ? "snapchat" : q.has("msclkid") ? "bing" : "";
  const source = platform(q.get("utm_source") ?? "") || click || (host && host !== ownHost ? hostPlatform(host) : "") || "direct";
  const medium = clean(q.get("utm_medium")) || (click ? "pub" : "");
  return {
    source,
    ...(medium ? { medium } : {}),
    ...(clean(q.get("utm_campaign"), 60) ? { campaign: clean(q.get("utm_campaign"), 60) } : {}),
    ...(clean(q.get("ref"), 40) ? { ref: clean(q.get("ref"), 40) } : {}),
    landing: path.slice(0, 200),
  };
}

/** Le nom affiché d'une plateforme dans l'admin. */
const NAMES: Record<string, string> = {
  direct: "Accès direct", tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook", google: "Google", youtube: "YouTube", snapchat: "Snapchat",
  x: "X (Twitter)", bing: "Bing", duckduckgo: "DuckDuckGo", whatsapp: "WhatsApp", telegram: "Telegram", linkedin: "LinkedIn", pinterest: "Pinterest", reddit: "Reddit",
  chatgpt: "ChatGPT", perplexity: "Perplexity", claude: "Claude",
};
export const platformName = (source: string | null | undefined) => (source ? NAMES[source] ?? (source.startsWith("mail") ? `E-mail (${source})` : source.charAt(0).toUpperCase() + source.slice(1)) : "Non suivie");

/** Le nom affiché d'un moyen de paiement lu chez Stripe. */
const PAYMENTS: Record<string, string> = {
  card: "Carte bancaire", apple_pay: "Apple Pay", google_pay: "Google Pay", link: "Link", paypal: "PayPal", klarna: "Klarna", bancontact: "Bancontact", ideal: "iDEAL",
  sepa_debit: "Prélèvement SEPA", revolut_pay: "Revolut Pay", amazon_pay: "Amazon Pay", manual: "Enregistré à la main",
};
export const paymentName = (type: string | null | undefined) => (type ? PAYMENTS[type] ?? type : "Non relevé");
