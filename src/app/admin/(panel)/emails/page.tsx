import type { Metadata } from "next";
import Link from "next/link";
import { campaignAction } from "../../actions";
import { BTN_GHOST, Card, Flash, PageHeader, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { CAMPAIGN_TEMPLATES } from "@/lib/content/campaign-templates";
import { PRIZES, VALID_DAYS } from "@/lib/content/ticket";
import { getLaunch } from "@/lib/launch";
import { SAMPLE_VARS, campaignEmail } from "@/lib/notify/campaign";
import { emailFrom, emailReady } from "@/lib/notify/email";
import { orderEmail, shopAlert, ticketEmail, waitlistEmail, type Mail } from "@/lib/notify/templates";
import { siteOrigin } from "@/lib/seo";
import { AUDIENCE_LABEL, describeFilters } from "@/lib/store/campaigns";
import type { OrderDetail, OrderLine } from "@/lib/store/orders";

export const metadata: Metadata = { title: "Gabarits d'e-mails" };

/**
 * Tous les e-mails que le site peut envoyer, tels qu'ils arrivent dans une boîte (2026-12-04) : ceux qui partent
 * tout seuls (commande, expédition, liste d'attente, ticket à gratter) et les gabarits de campagne.
 * Les aperçus sont faits avec une commande d'exemple, inventée pour l'occasion : rien n'est lu dans la base.
 */
const NOW = new Date("2027-01-15T10:30:00+01:00");
const ORDER: OrderDetail = {
  id: "00000000-0000-0000-0000-000000000000", reference: "SCT-EX4MPL", status: "paid", customer_id: null, email: "camille@exemple.fr", name: "Camille Exemple",
  address_line1: "12 rue de l'Exemple", address_line2: null, postal_code: "75011", city: "Paris", country_code: "FR",
  subtotal_cents: 8330, discount_cents: 417, shipping_cents: 0, total_cents: 7913, cost_cents: null, refund_cents: 0,
  promo_code: "FOOLS5-K7QM2X", payment_method: "stripe", external_ref: null, tracking_carrier: "Colissimo", tracking_number: "6A01234567890",
  admin_note: null, stock_returned: false, paid_at: NOW, prepared_at: null, shipped_at: null, delivered_at: null, cancelled_at: null, refunded_at: null,
  sendcloud_parcel_id: null, sendcloud_status: null, tracking_url: null, label_created_at: null,
};
const LINES: OrderLine[] = [{ id: "1", sku: "FOOLS-PW-400-FP-X2", name: "FOOLS Pre-Workout — pack de 2", unit_price_cents: 8330, unit_cost_cents: null, quantity: 1, units: 2, line_cents: 8330, product_id: null }];

function Preview({ mail, title, when, tall = false }: { mail: Mail; title: string; when: string; tall?: boolean }) {
  return (
    <Card title={title} hint={<>{when}<br />Objet : <strong className="font-semibold text-texte">{mail.subject}</strong></>} flush>
      <iframe title={`Aperçu : ${title}`} srcDoc={mail.html} sandbox="" loading="lazy" className={`block w-full border-0 bg-[#f4f3f0] ${tall ? "h-[44rem]" : "h-[30rem]"}`} />
    </Card>
  );
}

export default async function EmailsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await requireAdmin();
  const [sp, launch] = await Promise.all([searchParams, getLaunch()]);
  const site = siteOrigin();
  const order = { order: ORDER, lines: LINES, site };
  return (
    <>
      <PageHeader title="Gabarits d'e-mails" sub={emailReady() ? `Expéditeur : ${emailFrom()}` : "Les e-mails ne sont pas branchés (clé Resend et adresse d'expédition) : on peut tout relire, rien ne part."} />
      <Flash ok={sp.ok} erreur={sp.erreur} />

      <h2 className="mb-3 mt-2 text-[1.05rem] font-semibold">Gabarits de campagne <span className="font-normal text-doux">· des brouillons à compléter, puis à envoyer depuis <Link href="/admin/campagnes" className="underline underline-offset-4">Campagnes</Link></span></h2>
      <div className="grid items-start gap-3 xl:grid-cols-2">
        {CAMPAIGN_TEMPLATES.map((t) => {
          const mail = campaignEmail({ ...t, cta_url: t.cta_url.replace("{site}", site), ref: `mail-${t.key}` }, site, "#", t.audience === "tickets" ? SAMPLE_VARS : undefined);
          const filters = describeFilters(t.audience, t.filters ?? {});
          return (
            <Card key={t.key} title={t.name} hint={<>{t.when}<br />Objet : <strong className="font-semibold text-texte">{mail.subject}</strong></>} flush
              action={<form action={campaignAction}><input type="hidden" name="intent" value="new-template" /><input type="hidden" name="template" value={t.key} /><button type="submit" className={BTN_GHOST}>Créer un brouillon</button></form>}>
              <p className="flex flex-wrap items-center gap-2 px-5 pb-3 text-[0.82rem] text-doux"><Tag>{AUDIENCE_LABEL[t.audience]}</Tag>{filters && <span>{filters}</span>}{/TODO/.test(t.body) && <span>· à compléter : contient « TODO »</span>}</p>
              <iframe title={`Aperçu : ${t.name}`} srcDoc={mail.html} sandbox="" loading="lazy" className="block h-[34rem] w-full border-0 bg-[#f4f3f0]" />
            </Card>
          );
        })}
      </div>

      <h2 className="mb-3 mt-8 text-[1.05rem] font-semibold">E-mails automatiques <span className="font-normal text-doux">· ils partent tout seuls, avec les vraies données ; ici, une commande d&apos;exemple</span></h2>
      <div className="grid items-start gap-3 xl:grid-cols-2">
        <Preview title="Commande confirmée" when="Au client, dès que le paiement est reçu." mail={orderEmail("confirmation", order)} tall />
        <Preview title="Commande expédiée" when="Au client, quand la commande passe à « expédiée »." mail={orderEmail("shipped", { ...order, order: { ...ORDER, status: "shipped", shipped_at: NOW } })} tall />
        <Preview title="Commande annulée" when="Au client, quand la commande est annulée." mail={orderEmail("cancelled", order)} tall />
        <Preview title="Remboursement" when="Au client, quand un remboursement est enregistré." mail={orderEmail("refunded", { ...order, refundCents: 7913 })} />
        <Preview title="Liste d'attente" when="À l'inscription sur la liste d'attente." mail={waitlistEmail({ when: launch.when, site })} />
        <Preview title="Ticket à gratter" when="Quand un visiteur réclame son gain." mail={ticketEmail({ line: PRIZES.p20.line, code: "FOOLS20-K7QM2X", open: launch.open, when: launch.when, days: VALID_DAYS, site })} />
        <Preview title="Alerte boutique" when="À la boutique, à chaque nouvelle commande." mail={shopAlert(order)} tall />
      </div>
    </>
  );
}
