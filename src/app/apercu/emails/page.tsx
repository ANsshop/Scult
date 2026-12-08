import type { Metadata } from "next";
import { headers } from "next/headers";
import { Container } from "@/components/ui/Container";
import { PRIZES, VALID_DAYS } from "@/lib/content/ticket";
import { getLaunch } from "@/lib/launch";
import { orderEmail, ticketEmail, waitlistEmail, type Mail } from "@/lib/notify/templates";
import type { OrderDetail, OrderLine } from "@/lib/store/orders";

export const metadata: Metadata = { title: "Gabarit des e-mails", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : le gabarit des e-mails (2026-12-08, « il faut
 * qu'on travaille le pattern de mail »), tel qu'il arrive dans une boîte, en largeur d'ordinateur et de téléphone.
 * Les e-mails sont faits avec une commande d'exemple, inventée pour l'occasion : rien n'est lu dans la base, rien ne
 * part. Les images sont prises sur le site qui sert cette page, pour qu'on les voie aussi sur l'aperçu.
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

function Preview({ title, when, mail, height }: { title: string; when: string; mail: Mail; height: number }) {
  return (
    <section className="mt-14">
      <h2 className="display text-[clamp(1.4rem,3vw,2rem)] !leading-[0.95]">{title}</h2>
      <p className="mt-2 text-doux">{when} Objet : <strong className="text-texte">{mail.subject}</strong></p>
      <div className="mt-5 flex flex-wrap items-start gap-6">
        <figure>
          <iframe title={`${title}, sur ordinateur`} srcDoc={mail.html} sandbox="" loading="lazy" style={{ width: 660, height }} className="block max-w-full rounded-card border bg-black" />
          <figcaption className="label mt-2 text-doux">Ordinateur</figcaption>
        </figure>
        <figure>
          <iframe title={`${title}, sur téléphone`} srcDoc={mail.html} sandbox="" loading="lazy" style={{ width: 375, height }} className="block max-w-full rounded-card border bg-black" />
          <figcaption className="label mt-2 text-doux">Téléphone</figcaption>
        </figure>
      </div>
    </section>
  );
}

export default async function Page() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "foolslabs.com";
  const site = `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
  const launch = await getLaunch();
  const order = { order: ORDER, lines: LINES, site };
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Gabarit des e-mails.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">Les e-mails que le site envoie tout seul, dans leur nouvelle mise en page. Les données sont un exemple inventé ; rien ne part d&apos;ici.</p>
        <Preview title="Liste d'attente" when="À l'inscription sur la liste d'attente." mail={waitlistEmail({ when: launch.when, site })} height={1180} />
        <Preview title="Ticket à gratter, avant la sortie" when="Quand un visiteur réclame son gain, boutique fermée." mail={ticketEmail({ line: PRIZES.p20.line, code: "FOOLS20-K7QM2X", open: false, when: launch.when, days: VALID_DAYS, site })} height={1240} />
        <Preview title="Ticket à gratter, boutique ouverte" when="Quand un visiteur réclame son gain, boutique ouverte." mail={ticketEmail({ line: PRIZES.pot.line, code: "POT-K7QM2X", open: true, when: launch.when, days: VALID_DAYS, site })} height={1320} />
        <Preview title="Commande confirmée" when="Au client, dès que le paiement est reçu." mail={orderEmail("confirmation", order)} height={1260} />
        <Preview title="Commande expédiée" when="Au client, quand le colis part." mail={orderEmail("shipped", { ...order, order: { ...ORDER, status: "shipped", shipped_at: NOW } })} height={1020} />
        <Preview title="Commande annulée" when="Au client, quand la commande est annulée." mail={orderEmail("cancelled", order)} height={900} />
        <Preview title="Remboursement" when="Au client, quand un remboursement est enregistré." mail={orderEmail("refunded", { ...order, refundCents: 7913 })} height={760} />
      </Container>
    </main>
  );
}
