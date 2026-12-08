import { country, eur } from "@/lib/admin/format";
import type { OrderDetail, OrderLine } from "@/lib/store/orders";
import { trackingUrl } from "./tracking";

/**
 * Les e-mails envoyés aux clients. Chacun existe en HTML (tableaux et styles
 * en ligne : c'est ce que les messageries affichent correctement) et en texte
 * brut. Ton de la marque, mais factuel : aucune promesse d'effet, comme le
 * reste du site (scripts/gate.sh passe aussi sur ce fichier).
 */

export type OrderEmailKind = "confirmation" | "shipped" | "cancelled" | "refunded";
export type Mail = { subject: string; html: string; text: string };

const ROSE = "#ff2e93", NOIR = "#070707", DOUX = "#52514e", LIGNE = "#e6e4de";
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const first = (name: string) => name.trim().split(/\s+/)[0] || "";

/** Le bandeau d'image sous l'en-tête : le bouffon qui tend le pot, ou le pot en gros plan. Fabriqués par scripts/emails-images.mjs. */
export type Hero = "bouffon" | "pot";
const HERO_ALT: Record<Hero, string> = {
  bouffon: "Le bouffon au masque blanc tend le pot FOOLS Pre-Workout vers l'objectif, dans un sous-sol sombre",
  pot: "Le pot FOOLS Pre-Workout, noir et rose, en gros plan",
};
const CLAIR = "#f2f0ea", GRIS = "#a8a59d";
/** Les titres : la police « affiche » du site. Apple Mail la charge ; Gmail et Outlook prennent la suivante de la liste. */
const TITRE = "'Barlow Condensed','Arial Narrow','Helvetica Neue',Arial,sans-serif";

/**
 * Le gabarit de tous les e-mails, aux couleurs du site (2026-12-08 : « il faut qu'on travaille le pattern de mail » ;
 * avant, une carte blanche avec « FOOLS » écrit en haut) : un bloc noir — le logo, un bandeau d'image, le titre en
 * capitales italiques, un filet rose — puis le texte sur blanc, pour qu'il reste lisible partout, et un pied noir
 * avec la bouche du logo. Tableaux et styles en ligne, images servies par le site (`${site}/emails/…`).
 * `footer` : le pied, quand ce n'est pas celui des e-mails de commande (campagnes : la désinscription).
 * `hero` : le bandeau d'image ; aucun sur les e-mails de commande, qui vont droit au fait.
 */
export function layout(site: string, preheader: string, title: string, body: string, footer?: string, hero?: Hero | null): string {
  const host = site.replace(/^https?:\/\//, "");
  // Les pieds sont écrits ailleurs avec des liens noirs (fond clair d'avant) : sur le pied noir, ils passent en clair.
  const foot = (footer ?? `Une question ? Répondez à cet e-mail, ou écrivez à <a href="mailto:contact@foolslabs.com" style="color:${NOIR};">contact@foolslabs.com</a>.<br>
FOOLS · <a href="${site}" style="color:${NOIR};">${host}</a>`).replaceAll(`color:${NOIR}`, `color:${CLAIR}`);
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(title)}</title>
<style>@font-face{font-family:'Barlow Condensed';font-style:italic;font-weight:800;src:url(${site}/emails/barlow-condensed-800-italic.woff2) format('woff2');}</style></head>
<body style="margin:0;padding:0;background:${NOIR};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${NOIR};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${NOIR}" style="background:${NOIR};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${NOIR};border:1px solid #262626;border-radius:18px;overflow:hidden;">
<tr><td bgcolor="${NOIR}" style="padding:22px 28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td align="left"><a href="${site}" style="text-decoration:none;"><img src="${site}/emails/fools-logo.png" width="132" height="28" alt="FOOLS" style="display:block;border:0;color:${CLAIR};font-size:22px;font-weight:900;letter-spacing:0.14em;"></a></td>
<td align="right" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;"><a href="${site}" style="color:${ROSE};text-decoration:none;">${host}</a></td>
</tr></table></td></tr>
${hero ? `<tr><td style="font-size:0;line-height:0;"><a href="${site}"><img src="${site}/emails/hero-${hero}.jpg" width="600" alt="${esc(HERO_ALT[hero])}" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a></td></tr>` : ""}
<tr><td bgcolor="${NOIR}" style="padding:${hero ? 26 : 6}px 28px 24px;border-bottom:6px solid ${ROSE};">
<h1 style="margin:0;font-family:${TITRE};font-style:italic;font-weight:800;font-size:44px;line-height:0.95;letter-spacing:-0.01em;text-transform:uppercase;color:${CLAIR};">${title}</h1>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:30px 28px 14px;">
${body}
</td></tr>
<tr><td bgcolor="${NOIR}" align="center" style="padding:26px 28px 30px;font-size:12px;line-height:1.7;color:${GRIS};">
<img src="${site}/emails/fools-bouche.png" width="120" alt="" style="display:block;margin:0 auto 16px;border:0;">
${foot}
</td></tr>
</table></td></tr></table></body></html>`;
}

export const p = (html: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${NOIR};">${html}</p>`;
export const button = (href: string, label: string) => `<p style="margin:8px 0 24px;"><a href="${href}" style="display:inline-block;background:${ROSE};color:${NOIR};text-decoration:none;font-weight:700;font-size:14px;padding:14px 26px;border-radius:999px;">${esc(label)}</a></p>`;

function summary(order: OrderDetail, lines: OrderLine[]): string {
  const row = (label: string, value: string, strong = false) => `<tr><td style="padding:6px 0;font-size:14px;color:${strong ? NOIR : DOUX};${strong ? "font-weight:700;" : ""}">${label}</td><td align="right" style="padding:6px 0;font-size:14px;${strong ? "font-weight:700;" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-top:1px solid ${LIGNE};border-bottom:1px solid ${LIGNE};">
${lines.map((l) => `<tr><td style="padding:12px 0;font-size:15px;border-bottom:1px solid ${LIGNE};"><strong>${esc(l.name)}</strong><br><span style="font-size:13px;color:${DOUX};">Quantité : ${l.quantity}</span></td><td align="right" style="padding:12px 0;font-size:15px;border-bottom:1px solid ${LIGNE};white-space:nowrap;">${eur(l.line_cents)}</td></tr>`).join("")}
${row("Articles", eur(order.subtotal_cents))}
${order.discount_cents > 0 ? row(`Remise${order.promo_code ? ` (${esc(order.promo_code)})` : ""}`, `−${eur(order.discount_cents)}`) : ""}
${row("Livraison", order.shipping_cents === 0 ? "Offerte" : eur(order.shipping_cents))}
${row("Total payé", eur(order.total_cents), true)}
</table>`;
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
      `<p style="margin:0 0 6px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:${DOUX};">Livraison à</p>`,
      p(address(o).map(esc).join("<br>")),
      p(`<span style="font-size:13px;color:${DOUX};">Une erreur dans l'adresse ? Répondez tout de suite à cet e-mail, avant le départ du colis.</span>`),
    ].join("\n"));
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
      `<p style="margin:0 0 6px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:${DOUX};">Livraison à</p>`,
      p(address(o).map(esc).join("<br>")),
    ].join("\n"));
    const text = `${helloText}\n\nVotre commande ${o.reference} a quitté l'entrepôt${carrier ? `, confiée à ${carrier}` : ""}.\n${o.tracking_number ? `Numéro de suivi : ${o.tracking_number}${url ? `\nSuivre le colis : ${url}` : ""}\nLe suivi peut mettre quelques heures à s'activer chez le transporteur.` : "Ce colis part sans numéro de suivi."}\n\nLivraison à :\n${address(o).join("\n")}${footerText}`;
    return { subject: `Votre commande ${o.reference} est partie`, html, text };
  }

  if (kind === "cancelled") {
    const html = layout(site, `Votre commande ${o.reference} est annulée.`, "Commande annulée.", [
      p(hello),
      p(`Votre commande <strong>${esc(o.reference)}</strong> a été annulée et ne sera pas expédiée.`),
      p("Le remboursement est traité à part : vous recevrez un e-mail dès qu'il sera effectué."),
      summary(o, lines),
    ].join("\n"));
    const text = `${helloText}\n\nVotre commande ${o.reference} a été annulée et ne sera pas expédiée.\nLe remboursement est traité à part : vous recevrez un e-mail dès qu'il sera effectué.\n\n${textSummary(o, lines)}${footerText}`;
    return { subject: `Votre commande ${o.reference} est annulée`, html, text };
  }

  const amount = eur(data.refundCents ?? o.refund_cents);
  const html = layout(site, `Remboursement de ${amount} sur votre commande ${o.reference}.`, "Remboursement effectué.", [
    p(hello),
    p(`Nous avons remboursé <strong>${amount}</strong> sur votre commande <strong>${esc(o.reference)}</strong>, sur le moyen de paiement utilisé à l'achat.`),
    p("Selon votre banque, le montant apparaît sur votre compte sous 5 à 10 jours ouvrés."),
  ].join("\n"));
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
  ].join("\n"), stopFooter(site), "bouffon");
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
    p(`Ton lot : <strong>${esc(line)}</strong>.`),
    `<p style="margin:0 0 16px;padding:18px 20px;background:${NOIR};border-radius:12px;color:#ffffff;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;">Ton code<br><span style="display:block;margin-top:6px;font-size:26px;font-weight:800;letter-spacing:0.06em;color:${ROSE};font-family:ui-monospace,Menlo,monospace;text-transform:none;">${esc(code)}</span></p>`,
    p(esc(validity)),
    p("Il se saisit au moment de payer, dans « Code promo ». Il se cumule avec le prix du pack."),
    open ? button(`${site}/produits/pre-workout`, "Utiliser mon code") : "",
  ].join("\n"), stopFooter(site), "pot");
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
