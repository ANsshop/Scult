import { country, eur } from "@/lib/admin/format";
import type { OrderDetail, OrderLine } from "@/lib/store/orders";
import FORMULE from "@/lib/content/cri-formule.json";
import { HERO, HERO_TIRAGE, TIRAGE_SECTION } from "@/lib/content/site";
import { trackingUrl } from "./tracking";

/**
 * Les e-mails envoyés aux clients. Chacun existe en HTML (tableaux et styles
 * en ligne : c'est ce que les messageries affichent correctement) et en texte
 * brut. Ton de la marque, mais factuel : aucune promesse d'effet, comme le
 * reste du site (scripts/gate.sh passe aussi sur ce fichier).
 */

export type OrderEmailKind = "confirmation" | "shipped" | "cancelled" | "refunded";
export type Mail = { subject: string; html: string; text: string };

// Tout l'e-mail est sombre : le noir et le rose du site, un blanc cassé pour le texte, un gris pour le secondaire.
const ROSE = "#ff2e93", NOIR = "#070707", CLAIR = "#f2f0ea", DOUX = "#a8a59d", LIGNE = "#2a2a2a", CARTE = "#121212";
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const first = (name: string) => name.trim().split(/\s+/)[0] || "";

/** Les bannières : une image par e-mail automatique, avec son titre dessiné dans la police de la marque (scripts/emails-images.mjs ; « liste » : scripts/emails-visuels.mjs). */
export type Banner = "liste" | "ticket" | "confirmee" | "expediee" | "annulee" | "remboursee";

/**
 * Les visuels des campagnes, au-dessus de leur titre écrit en texte (2026-12-25 : « je suis pas fan du bouffon, de
 * l'image du bouffon dessus […] faut revoir la créa ») : un par gabarit, le pot pour les autres, choisi dans l'admin.
 * Images `campagne-<clé>.jpg`, faites par scripts/emails-visuels.mjs ; `alt` : leur texte de remplacement.
 */
export const CAMPAIGN_VISUALS = {
  pot: { label: "Le pot", alt: "Le pot FOOLS Pre-Workout" },
  sortie: { label: "Sortie : le compte à rebours arrivé à zéro", alt: "Le compte à rebours de la sortie arrivé à zéro, à côté du pot FOOLS Pre-Workout" },
  code: { label: "Ticket : la bouche ouverte sur « Gagné. »", alt: "La bouche du ticket à gratter, ouverte sur un ticket « Gagné »" },
  tirage: { label: "Tirage : la carte « 1 an de salle »", alt: "Une carte de membre « 1 an de salle » devant le pot FOOLS Pre-Workout" },
  pack: { label: "Pack : les deux pots", alt: "Deux pots FOOLS Pre-Workout côte à côte, « ×2 » en grand" },
  aucun: { label: "Aucun visuel", alt: "" },
} as const;
export type CampaignVisual = keyof typeof CAMPAIGN_VISUALS;
/** Le visuel d'une campagne lue en base ou dans un formulaire ; inconnu : le pot. */
export const campaignVisual = (v: unknown): CampaignVisual => (typeof v === "string" && Object.hasOwn(CAMPAIGN_VISUALS, v) ? (v as CampaignVisual) : "pot");
/** Les titres écrits en texte (campagnes, alerte boutique) : la police « affiche » du site. Apple Mail la charge ; Gmail et Outlook prennent la suivante. */
const TITRE = "'Barlow Condensed','Arial Narrow','Helvetica Neue',Arial,sans-serif";
const MONO = "ui-monospace,Menlo,Consolas,'Courier New',monospace";

/**
 * Le gabarit de tous les e-mails (2026-12-08 : « il faut qu'on travaille le pattern de mail », puis « je pense que tu
 * peux mieux faire »). Noir et rose d'un bout à l'autre, comme le hero du site : une bande rose au slogan, le logo,
 * une bannière (le visuel et le titre de l'e-mail, dessiné dans la police de la marque pour être le même dans toutes
 * les messageries), le message en clair sur noir, puis des blocs (`after` : le tirage, le produit) et un pied à la
 * bouche du logo. Tableaux et styles en ligne ; images servies par le site (`${site}/emails/…`).
 * `footer` : le pied, quand ce n'est pas celui des e-mails de commande (campagnes : la désinscription).
 * `opts.banner` : la bannière au titre dessiné (le titre n'est alors pas réécrit dessous ; il est son texte de
 * remplacement) ; `opts.visual` : le visuel d'une campagne (CAMPAIGN_VISUALS), au-dessus d'un titre libre écrit en
 * texte ; `opts.after` : des rangées de tableau ajoutées sous le message.
 */
export function layout(site: string, preheader: string, title: string, body: string, footer?: string, opts: { banner?: Banner; visual?: CampaignVisual; after?: string } = {}): string {
  const host = site.replace(/^https?:\/\//, "");
  // Les pieds sont écrits ailleurs avec des liens noirs (fond clair d'avant) : sur le pied noir, ils passent en clair.
  const foot = (footer ?? `Une question ? Répondez à cet e-mail, ou écrivez à <a href="mailto:contact@foolslabs.com" style="color:${NOIR};">contact@foolslabs.com</a>.<br>
FOOLS · <a href="${site}" style="color:${NOIR};">${host}</a>`).replaceAll(`color:${NOIR}`, `color:${CLAIR}`).replaceAll("color:#070707", `color:${CLAIR}`);
  const slogan = `${HERO.title.main} ${HERO.title.accent}`;
  const visual = opts.visual && opts.visual !== "aucun" ? opts.visual : null;
  const h1 = `<tr><td bgcolor="${NOIR}" style="padding:${visual ? 26 : 4}px 28px 22px;border-bottom:6px solid ${ROSE};">
<h1 style="margin:0;font-family:${TITRE};font-style:italic;font-weight:800;font-size:46px;line-height:0.95;letter-spacing:-0.01em;text-transform:uppercase;color:${CLAIR};">${title}</h1>
</td></tr>`;
  const image = (file: string, alt: string) => `<tr><td style="font-size:0;line-height:0;"><a href="${site}" style="text-decoration:none;"><img src="${site}/emails/${file}" width="600" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;background:${NOIR};color:${CLAIR};font-family:${TITRE};font-style:italic;font-weight:800;font-size:40px;line-height:1.3;text-transform:uppercase;"></a></td></tr>`;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(title.replace(/<[^>]+>/g, ""))}</title>
<style>@font-face{font-family:'Barlow Condensed';font-style:italic;font-weight:800;src:url(${site}/emails/barlow-condensed-800-italic.woff2) format('woff2');}</style></head>
<body style="margin:0;padding:0;background:${NOIR};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${CLAIR};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${NOIR}" style="background:${NOIR};"><tr><td align="center" style="padding:20px 10px 28px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" bgcolor="${NOIR}" style="width:100%;max-width:600px;background:${NOIR};border:1px solid ${LIGNE};border-radius:20px;overflow:hidden;">
<tr><td bgcolor="${ROSE}" align="center" style="background:${ROSE};padding:9px 12px;font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:${NOIR};">${esc(slogan)} &nbsp;●&nbsp; ${esc(slogan)}</td></tr>
<tr><td bgcolor="${NOIR}" align="center" style="padding:26px 28px 22px;"><a href="${site}" style="text-decoration:none;"><img src="${site}/emails/fools-logo.png" width="126" height="45" alt="FOOLS" style="display:block;margin:0 auto;border:0;color:${CLAIR};font-size:26px;font-weight:900;letter-spacing:0.14em;"></a></td></tr>
${opts.banner ? image(`titre-${opts.banner}.jpg`, esc(title.replace(/<[^>]+>/g, ""))) : `${visual ? image(`campagne-${visual}.jpg`, esc(CAMPAIGN_VISUALS[visual].alt)) : ""}${h1}`}
<tr><td bgcolor="${NOIR}" style="background:${NOIR};padding:30px 28px 12px;color:${CLAIR};">
${body}
</td></tr>
${opts.after ?? ""}
<tr><td bgcolor="${NOIR}" align="center" style="padding:28px 28px 30px;border-top:1px solid ${LIGNE};font-size:12px;line-height:1.7;color:${DOUX};">
<img src="${site}/emails/fools-bouche.png" width="132" alt="" style="display:block;margin:0 auto 18px;border:0;">
${foot}
<p style="margin:16px 0 0;font-family:${MONO};font-size:10px;line-height:1.6;letter-spacing:0.12em;text-transform:uppercase;color:#6f6c66;">${esc(HERO.legal)}</p>
</td></tr>
</table></td></tr></table></body></html>`;
}

/** Le bloc du tirage, sous le message : sa bannière (HERO_TIRAGE) et le lien du règlement. */
export function tirageBlock(site: string): string {
  const alt = `${HERO_TIRAGE.badge}. ${HERO_TIRAGE.title.main} ${HERO_TIRAGE.title.accent} ${HERO_TIRAGE.text.split(". ")[0]}.`;
  return `<tr><td style="font-size:0;line-height:0;border-top:1px solid ${LIGNE};"><a href="${site}${HERO_TIRAGE.secondary.href}" style="text-decoration:none;"><img src="${site}/emails/tirage.jpg" width="600" alt="${esc(alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;background:${NOIR};color:${CLAIR};font-family:${TITRE};font-size:22px;line-height:1.4;"></a></td></tr>
<tr><td bgcolor="${NOIR}" align="center" style="padding:14px 28px 26px;font-size:13px;"><a href="${site}${HERO_TIRAGE.secondary.href}" style="color:${CLAIR};text-decoration:underline;">${esc(HERO_TIRAGE.secondary.label)}</a></td></tr>`;
}

/** Le bloc du produit, sous le message : le pot, son nom, le dosage en caféine, un bouton vers la fiche. */
export function productBlock(site: string): string {
  const href = `${site}${TIRAGE_SECTION.cta.href}`;
  return `<tr><td bgcolor="${NOIR}" style="padding:4px 28px 30px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CARTE}" style="background:${CARTE};border:1px solid ${LIGNE};border-radius:16px;overflow:hidden;"><tr>
<td width="108" valign="middle" style="width:108px;font-size:0;line-height:0;"><a href="${href}"><img src="${site}/emails/pot.jpg" width="108" alt="Le pot FOOLS Pre-Workout" style="display:block;width:108px;height:auto;border:0;"></a></td>
<td valign="middle" style="padding:18px 16px 18px 6px;">
<p style="margin:0 0 6px;font-family:${MONO};font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${ROSE};">${esc(HERO.eyebrow)}</p>
<p style="margin:0 0 8px;font-family:${TITRE};font-style:italic;font-weight:800;font-size:26px;line-height:1;text-transform:uppercase;color:${CLAIR};">FOOLS Pre-Workout</p>
<p style="margin:0 0 4px;font-size:14px;line-height:1.5;color:${CLAIR};">${esc(HERO.badge)}</p>
<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:${DOUX};">Pot de ${esc(FORMULE.poids)} · ${FORMULE.doses} doses</p>
<a href="${href}" style="display:inline-block;background:${ROSE};color:${NOIR};text-decoration:none;font-weight:800;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap;padding:11px 18px;border-radius:999px;">${esc(TIRAGE_SECTION.cta.label)}</a>
</td></tr></table></td></tr>`;
}

export const p = (html: string) => `<p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:${CLAIR};">${html}</p>`;
/** Le coupon du ticket à gratter : le lot, puis le code, dans un cadre pointillé rose (ticketEmail, et `{coupon}` des campagnes). */
export const coupon = (line: string, code: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CARTE}" style="margin:0 0 22px;background:${CARTE};border:2px dashed ${ROSE};border-radius:16px;"><tr><td align="center" style="padding:24px 16px 26px;">
<p style="margin:0 0 8px;font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${DOUX};">Ton lot</p>
<p style="margin:0 0 18px;font-family:${TITRE};font-style:italic;font-weight:800;font-size:34px;line-height:1.05;text-transform:uppercase;color:${CLAIR};">${esc(line)}</p>
<p style="margin:0 0 8px;font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${DOUX};">Ton code</p>
<p style="margin:0;font-family:${MONO};font-size:24px;font-weight:800;letter-spacing:0.04em;white-space:nowrap;color:${ROSE};">${esc(code)}</p>
</td></tr></table>`;
export const button = (href: string, label: string) => `<p style="margin:8px 0 26px;"><a href="${href}" style="display:inline-block;background:${ROSE};color:${NOIR};text-decoration:none;font-weight:800;font-size:14px;letter-spacing:0.06em;text-transform:uppercase;padding:16px 30px;border-radius:999px;">${esc(label)}</a></p>`;
/** Une petite étiquette au-dessus d'un bloc (« Livraison à »). */
const tag = (text: string) => `<p style="margin:0 0 8px;font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${ROSE};">${text}</p>`;

function summary(order: OrderDetail, lines: OrderLine[]): string {
  const row = (label: string, value: string, strong = false) => `<tr><td style="padding:7px 0;font-size:14px;color:${strong ? CLAIR : DOUX};${strong ? "font-weight:700;font-size:16px;" : ""}">${label}</td><td align="right" style="padding:7px 0;font-size:14px;color:${strong ? ROSE : CLAIR};${strong ? "font-weight:800;font-size:18px;" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CARTE}" style="margin:4px 0 24px;background:${CARTE};border:1px solid ${LIGNE};border-radius:16px;"><tr><td style="padding:8px 20px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${lines.map((l) => `<tr><td style="padding:14px 0;font-size:15px;color:${CLAIR};border-bottom:1px solid ${LIGNE};"><strong>${esc(l.name)}</strong><br><span style="font-size:13px;color:${DOUX};">Quantité : ${l.quantity}</span></td><td align="right" style="padding:14px 0;font-size:15px;color:${CLAIR};border-bottom:1px solid ${LIGNE};white-space:nowrap;">${eur(l.line_cents)}</td></tr>`).join("")}
${row("Articles", eur(order.subtotal_cents))}
${order.discount_cents > 0 ? row(`Remise${order.promo_code ? ` (${esc(order.promo_code)})` : ""}`, `−${eur(order.discount_cents)}`) : ""}
${row("Livraison", order.shipping_cents === 0 ? "Offerte" : eur(order.shipping_cents))}
${row("Total payé", eur(order.total_cents), true)}
</table></td></tr></table>`;
}

const address = (o: OrderDetail) => [o.name, o.address_line1, o.address_line2, `${o.postal_code} ${o.city}`, country(o.country_code)].filter(Boolean) as string[];

function textSummary(order: OrderDetail, lines: OrderLine[]): string {
  return [
    ...lines.map((l) => `- ${l.name} × ${l.quantity} : ${eur(l.line_cents)}`),
    order.discount_cents > 0 ? `Remise : −${eur(order.discount_cents)}` : null,
    `Livraison : ${order.shipping_cents === 0 ? "offerte" : eur(order.shipping_cents)}`,
    `Total payé : ${eur(order.total_cents)}`,
  ].filter(Boolean).join("\n");
}

export function orderEmail(kind: OrderEmailKind, data: { order: OrderDetail; lines: OrderLine[]; site: string; refundCents?: number }): Mail {
  const { order: o, lines, site } = data;
  const hello = first(o.name) ? `Bonjour ${esc(first(o.name))},` : "Bonjour,";
  const helloText = first(o.name) ? `Bonjour ${first(o.name)},` : "Bonjour,";
  const footerText = `\n\nUne question ? Répondez à cet e-mail ou écrivez à contact@foolslabs.com.\nFOOLS · ${site}`;

  if (kind === "confirmation") {
    const html = layout(site, `Commande ${o.reference} confirmée. On prépare votre colis.`, "Commande confirmée.", [
      p(hello),
      p(`Paiement reçu, merci. Votre commande <strong>${esc(o.reference)}</strong> est enregistrée et part en préparation. Expédition sous 24 h ouvrées ; vous recevrez un e-mail avec le numéro de suivi dès que le colis sera parti.`),
      summary(o, lines),
      tag("Livraison à"),
      p(address(o).map(esc).join("<br>")),
      p(`<span style="font-size:13px;color:${DOUX};">Une erreur dans l'adresse ? Répondez tout de suite à cet e-mail, avant le départ du colis.</span>`),
    ].join("\n"), undefined, { banner: "confirmee" });
    const text = `${helloText}\n\nPaiement reçu, merci. Votre commande ${o.reference} est enregistrée et part en préparation. Expédition sous 24 h ouvrées ; vous recevrez un e-mail avec le numéro de suivi dès que le colis sera parti.\n\n${textSummary(o, lines)}\n\nLivraison à :\n${address(o).join("\n")}\n\nUne erreur dans l'adresse ? Répondez tout de suite à cet e-mail, avant le départ du colis.${footerText}`;
    return { subject: `Commande ${o.reference} confirmée`, html, text };
  }

  if (kind === "shipped") {
    const url = o.tracking_url || trackingUrl(o.tracking_carrier, o.tracking_number);
    const carrier = o.tracking_carrier && o.tracking_carrier !== "Autre" ? o.tracking_carrier : null;
    const html = layout(site, `Votre commande ${o.reference} est partie.`, "C'est parti.", [
      p(hello),
      p(`Votre commande <strong>${esc(o.reference)}</strong> a quitté l'entrepôt${carrier ? `, confiée à ${esc(carrier)}` : ""}.`),
      o.tracking_number ? p(`Numéro de suivi : <strong style="font-family:ui-monospace,Menlo,monospace;">${esc(o.tracking_number)}</strong>`) : p("Ce colis part sans numéro de suivi."),
      url ? button(url, "Suivre mon colis") : "",
      o.tracking_number ? p(`<span style="font-size:13px;color:${DOUX};">Le suivi peut mettre quelques heures à s'activer chez le transporteur.</span>`) : "",
      tag("Livraison à"),
      p(address(o).map(esc).join("<br>")),
    ].join("\n"), undefined, { banner: "expediee" });
    const text = `${helloText}\n\nVotre commande ${o.reference} a quitté l'entrepôt${carrier ? `, confiée à ${carrier}` : ""}.\n${o.tracking_number ? `Numéro de suivi : ${o.tracking_number}${url ? `\nSuivre le colis : ${url}` : ""}\nLe suivi peut mettre quelques heures à s'activer chez le transporteur.` : "Ce colis part sans numéro de suivi."}\n\nLivraison à :\n${address(o).join("\n")}${footerText}`;
    return { subject: `Votre commande ${o.reference} est partie`, html, text };
  }

  if (kind === "cancelled") {
    const html = layout(site, `Votre commande ${o.reference} est annulée.`, "Commande annulée.", [
      p(hello),
      p(`Votre commande <strong>${esc(o.reference)}</strong> a été annulée et ne sera pas expédiée.`),
      p("Le remboursement est traité à part : vous recevrez un e-mail dès qu'il sera effectué."),
      summary(o, lines),
    ].join("\n"), undefined, { banner: "annulee" });
    const text = `${helloText}\n\nVotre commande ${o.reference} a été annulée et ne sera pas expédiée.\nLe remboursement est traité à part : vous recevrez un e-mail dès qu'il sera effectué.\n\n${textSummary(o, lines)}${footerText}`;
    return { subject: `Votre commande ${o.reference} est annulée`, html, text };
  }

  const amount = eur(data.refundCents ?? o.refund_cents);
  const html = layout(site, `Remboursement de ${amount} sur votre commande ${o.reference}.`, "Remboursement effectué.", [
    p(hello),
    p(`Nous avons remboursé <strong>${amount}</strong> sur votre commande <strong>${esc(o.reference)}</strong>, sur le moyen de paiement utilisé à l'achat.`),
    p("Selon votre banque, le montant apparaît sur votre compte sous 5 à 10 jours ouvrés."),
  ].join("\n"), undefined, { banner: "remboursee" });
  const text = `${helloText}\n\nNous avons remboursé ${amount} sur votre commande ${o.reference}, sur le moyen de paiement utilisé à l'achat.\nSelon votre banque, le montant apparaît sur votre compte sous 5 à 10 jours ouvrés.${footerText}`;
  return { subject: `Remboursement de ${amount} · commande ${o.reference}`, html, text };
}

const STOP = "Tu ne veux plus de cet e-mail ? Réponds « stop » à ce message, ton adresse est effacée.";
const stopFooter = (site: string) => `${STOP}<br>FOOLS · <a href="${site}" style="color:${NOIR};">${site.replace(/^https?:\/\//, "")}</a>`;

/** L'accusé de réception de la liste d'attente : un seul e-mail suivra, celui de la sortie. */
export function waitlistEmail(data: { when: string; site: string }): Mail {
  const { when, site } = data;
  const html = layout(site, `On t'écrit une fois, le jour de la sortie (${when}).`, "C'est noté.", [
    p(`On t'écrit une fois, le jour de la sortie (${esc(when)}). Rien d'autre d'ici là.`),
  ].join("\n"), stopFooter(site), { banner: "liste", after: tirageBlock(site) + productBlock(site) });
  return { subject: "FOOLS : tu es sur la liste", html, text: `C'est noté.\n\nOn t'écrit une fois, le jour de la sortie (${when}). Rien d'autre d'ici là.\n\n${STOP}\n— FOOLS · ${site}` };
}

/**
 * Le code du ticket à gratter. `open` : la boutique vend, le code sert tout de suite ; sinon il servira à la sortie.
 * `days` : la durée de validité du code.
 */
export function ticketEmail(data: { line: string; code: string; open: boolean; when: string; days: number; site: string }): Mail {
  const { line, code, open, when, days, site } = data;
  const validity = open ? `Il est valable ${days} jours, une fois.` : `Il servira à la sortie (${when}), pendant ${days} jours, une fois. On t'écrit ce jour-là.`;
  const html = layout(site, `Ton code : ${code}`, "Tu as gagné.", [
    coupon(line, code),
    p(esc(validity)),
    p("Il se saisit au moment de payer, dans « Code promo ». Il se cumule avec le prix du pack."),
    open ? button(`${site}/produits/pre-workout`, "Utiliser mon code") : "",
  ].join("\n"), stopFooter(site), { banner: "ticket", after: productBlock(site) });
  return { subject: "FOOLS : ton code du ticket à gratter", html, text: `Tu as gagné : ${line}.\n\nTon code : ${code}\n${validity}\n\nIl se saisit au moment de payer, dans « Code promo ». Il se cumule avec le prix du pack.\n\n${site}\n\n${STOP}\n— FOOLS` };
}

/** L'alerte envoyée à la boutique à chaque nouvelle commande. */
export function shopAlert(data: { order: OrderDetail; lines: OrderLine[]; site: string }): Mail {
  const { order: o, lines, site } = data;
  const units = lines.reduce((s, l) => s + l.units, 0);
  const link = `${site}/admin/commandes/${o.id}`;
  const html = layout(site, `${eur(o.total_cents)} · ${units} pot${units > 1 ? "s" : ""} · ${o.city}`, `Nouvelle commande ${esc(o.reference)}`, [
    p(`<strong>${eur(o.total_cents)}</strong> · ${units} pot${units > 1 ? "s" : ""} · ${esc(o.name || o.email)} · ${esc(o.city)}, ${esc(country(o.country_code))}`),
    summary(o, lines),
    button(link, "Ouvrir la commande"),
  ].join("\n"));
  return { subject: `Nouvelle commande ${o.reference} · ${eur(o.total_cents)}`, html, text: `Nouvelle commande ${o.reference}\n${eur(o.total_cents)} · ${units} pot(s) · ${o.name || o.email} · ${o.city}, ${country(o.country_code)}\n\n${textSummary(o, lines)}\n\n${link}` };
}
