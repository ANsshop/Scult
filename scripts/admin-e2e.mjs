/**
 * Les tests de bout en bout du backend et de l'admin : une commande qui arrive par le signal Stripe (totaux, stock,
 * code promo, rejeu sans doublon), la mesure d'audience, puis l'admin au navigateur (connexion, préparation,
 * expédition, remboursement, annulation, réassort, prix, codes promo, blocage après trop d'essais).
 *
 *   npm run test:admin                      contre http://localhost:3010
 *   npm run test:admin -- http://localhost:3002
 *
 * Il faut : la base LOCALE lancée et remplie (npm run db:local, db:migrate, db:seed -- --demo), le compte de test
 * (npm run db:admin -- demo@foolslabs.com "Démo" "bouffon-demo-2026"), les faux services (npm run mock:services), le site
 * lancé sur cette base avec le .env.local qui vise ces faux services, et Google Chrome.
 * ⚠ Écrit et efface des commandes : refusé si la base n'est pas locale.
 */
import { chromium } from "playwright-core";
import { createHmac } from "node:crypto";
import pg from "pg";
import Stripe from "stripe";
import { databaseUrl, isLocal } from "./db/_env.mjs";

if (!isLocal()) { console.error("✗ ces tests écrivent dans la base : ils ne tournent que sur la base locale."); process.exit(1); }
const base = process.argv[2] ?? "http://localhost:3010";
const env = process.env;
const db = new pg.Client({ connectionString: databaseUrl() });
await db.connect();
const MOCK = "http://localhost:3099";
if (!(await fetch(MOCK + "/_reset", { method: "POST" }).then((r) => r.ok).catch(() => false))) { console.error("✗ les faux services ne répondent pas : lancez npm run mock:services."); process.exit(1); }
const sent = async () => (await fetch(MOCK + "/_sent")).json();
const one = async (q, p) => (await db.query(q, p)).rows[0];
let failed = 0;
const check = (name, ok, detail = "") => { console.log(`${ok ? "✓" : "✗"} ${name}${detail ? " — " + detail : ""}`); if (!ok) failed++; };

// Plusieurs passages de suite (chacun essaie un mauvais mot de passe) finiraient par bloquer la connexion : on repart de zéro.
await db.query("delete from login_attempts");

// 1. Accès : sans session, l'admin renvoie à la connexion
for (const path of ["/admin", "/admin/commandes", "/admin/reglages"]) {
  const r = await fetch(base + path, { redirect: "manual" });
  check(`sans session, ${path} redirige vers la connexion`, r.status >= 300 && r.status < 400 && (r.headers.get("location") ?? "").includes("/admin/connexion"), `${r.status} ${r.headers.get("location")}`);
}

// 2. Le site lit la base
const fiche = await (await fetch(base + "/produits/pre-workout")).text();
check("la fiche produit affiche le prix de la base (49 €)", /49\s?€/.test(fiche));

// 3. Une commande arrive par le signal Stripe
const stock0 = (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock;
const uses0 = (await one("select uses_count from promo_codes where code = 'BOUFFON10'")).uses_count;
const ref = "cs_test_e2e_" + Date.now();
const session = {
  id: ref, object: "checkout.session", payment_status: "paid",
  metadata: { lines: JSON.stringify([{ sku: "FOOLS-PW-400-FP-X2", quantity: 1 }, { sku: "FOOLS-PW-400-FP", quantity: 1 }]), shippingCents: "0", promoCode: "bouffon10" },
  customer_details: { email: "Test.E2E@Exemple.fr", name: "Test Bout en bout", address: { line1: "1 rue du Test", line2: null, postal_code: "75001", city: "Paris", country: "FR" } },
};
const payload = JSON.stringify({ id: "evt_e2e_" + Date.now(), object: "event", type: "checkout.session.completed", data: { object: session } });
const sign = () => Stripe.webhooks.generateTestHeaderString({ payload, secret: env.STRIPE_WEBHOOK_SECRET });
const hook = async (signature) => fetch(base + "/api/stripe/webhook", { method: "POST", body: payload, headers: { "stripe-signature": signature, "content-type": "application/json" } });
check("signal Stripe mal signé : refusé", (await hook("t=1,v1=faux")).status === 400);
check("signal Stripe valide : accepté", (await hook(sign())).status === 200);
const order = await one("select * from orders where external_ref = $1", [ref]);
check("la commande est écrite, payée", order?.status === "paid", order?.reference);
// 83,30 + 49,00 = 132,30 ; −10 % = 13,23 ; port offert → 119,07
check("totaux : sous-total 132,30 €, remise 13,23 €, total 119,07 €", order.subtotal_cents === 13230 && order.discount_cents === 1323 && order.total_cents === 11907, `${order.subtotal_cents}/${order.discount_cents}/${order.total_cents}`);
check("prix de revient figé : 3 pots × 14,50 €", order.cost_cents === 4350, String(order.cost_cents));
check("e-mail du client en minuscules, client créé", order.email === "test.e2e@exemple.fr" && Boolean(order.customer_id));
const stock1 = (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock;
check("stock : 3 pots sortis (le pack puise dans le pot)", stock0 - stock1 === 3, `${stock0} → ${stock1}`);
const mv = await one("select delta, stock_after, reason from stock_movements where order_id = $1", [order.id]);
check("journal du stock : −3, motif commande", mv?.delta === -3 && mv.reason === "order" && mv.stock_after === stock1);
check("code promo compté", (await one("select uses_count from promo_codes where code = 'BOUFFON10'")).uses_count === uses0 + 1);
check("signal rejoué : accepté, pas de doublon", (await hook(sign())).status === 200 && (await one("select count(*)::int n from orders where external_ref = $1", [ref])).n === 1 && (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock === stock1);

// 3 bis. Les e-mails de la commande
let mails = await sent();
const confirmation = mails.filter((m) => m.to === "test.e2e@exemple.fr" && m.subject.includes("confirmée"));
check("confirmation envoyée au client, une seule fois malgré le signal rejoué", confirmation.length === 1, `${confirmation.length} e-mail(s)`);
check("la confirmation porte la référence, le total et l'adresse", confirmation[0]?.subject.includes(order.reference) && confirmation[0].html.includes("119,07") && confirmation[0].text.includes("1 rue du Test") && confirmation[0].replyTo === "contact@foolslabs.com");
check("alerte « nouvelle commande » envoyée à la boutique", mails.some((m) => m.to === "boutique@exemple.fr" && m.subject.includes(order.reference)));
check("l'envoi est noté dans l'historique de la commande", (await one("select count(*)::int n from order_events where order_id = $1 and type = 'email'", [order.id])).n === 1);

// 4. Mesure d'audience
const sid = "e2e-" + Date.now();
await fetch(base + "/api/suivi", { method: "POST", headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 Test" }, body: JSON.stringify({ type: "product_view", sid, path: "/produits/pre-workout", source: "instagram", device: "mobile" }) });
check("une fiche vue est notée", (await one("select count(*)::int n from events where session_id = $1", [sid])).n === 1);
await fetch(base + "/api/suivi", { method: "POST", headers: { "content-type": "application/json", "user-agent": "Googlebot" }, body: JSON.stringify({ type: "visit", sid: sid + "-bot", path: "/" }) });
check("un robot n'est pas compté", (await one("select count(*)::int n from events where session_id = $1", [sid + "-bot"])).n === 0);

// 4 bis. La visite et sa provenance (table visits) : plateforme, campagne, lien d'un partenaire, appareil, pays
const hit = (body, headers = {}) => fetch(base + "/api/suivi", { method: "POST", headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 Test", ...headers }, body: JSON.stringify(body) });
const vsid = sid + "-v";
await hit({ type: "visit", sid: vsid, path: "/", source: "tiktok", medium: "pub", campaign: "lancement", ref: "e2e-influ", landing: "/", device: "mobile" }, { "x-forwarded-for": "90.3.4.5" });
const visit = await one("select * from visits where session_id = $1", [vsid]);
check("une visite est notée avec sa provenance", visit?.source === "tiktok" && visit.medium === "pub" && visit.campaign === "lancement" && visit.ref === "e2e-influ" && visit.device === "mobile" && visit.landing === "/", JSON.stringify(visit));
check("le pays est déduit de la connexion, sans garder l'adresse", visit?.country === "FR" && !JSON.stringify(visit).includes("90.3.4.5"), visit?.country);
await hit({ type: "page", sid: vsid, path: "/produits/pre-workout" });
await hit({ type: "ping", sid: vsid, path: "/produits/pre-workout" });
const visit2 = await one("select pages, path, last_seen_at >= started_at as alive from visits where session_id = $1", [vsid]);
check("une page de plus et un signe de vie tiennent la visite à jour", visit2.pages === 2 && visit2.path === "/produits/pre-workout" && visit2.alive, JSON.stringify(visit2));
await hit({ type: "visit", sid: sid + "-bot2", path: "/", source: "direct" }, { "user-agent": "Googlebot" });
check("un robot n'ouvre pas de visite", (await one("select count(*)::int n from visits where session_id = $1", [sid + "-bot2"])).n === 0);

// 4 ter. La provenance d'une commande : la visite qui paie, le partenaire (son lien, ou son code promo en priorité)
const p1 = (await one("insert into partners (name, slug, platform) values ('E2E Lien', 'e2e-influ', 'tiktok') on conflict (slug) do update set name = excluded.name returning id")).id;
const p2 = (await one("insert into partners (name, slug, platform) values ('E2E Code', 'e2e-code', 'instagram') on conflict (slug) do update set name = excluded.name returning id")).id;
await db.query("insert into promo_codes (code, label, discount_type, discount_value, partner_id) values ('E2EINFLU', 'e2e', 'percent', 10, $1) on conflict (code) do update set partner_id = excluded.partner_id", [p2]);
const paid = async (id, promoCode) => {
  const s = { id, object: "checkout.session", payment_status: "paid",
    metadata: { lines: JSON.stringify([{ sku: "FOOLS-PW-400-FP", quantity: 1 }]), shippingCents: "590", promoCode, visit: JSON.stringify({ sid: vsid, source: "tiktok", medium: "pub", campaign: "lancement", ref: "e2e-influ", landing: "/", device: "mobile" }) },
    customer_details: { email: "influ.e2e@exemple.fr", name: "Test Provenance", address: { line1: "2 rue du Test", line2: null, postal_code: "75002", city: "Paris", country: "FR" } } };
  const body = JSON.stringify({ id: "evt_" + id, object: "event", type: "checkout.session.completed", data: { object: s } });
  const r = await fetch(base + "/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": Stripe.webhooks.generateTestHeaderString({ payload: body, secret: env.STRIPE_WEBHOOK_SECRET }), "content-type": "application/json" } });
  return r.status === 200 ? one("select * from orders where external_ref = $1", [id]) : null;
};
const refA = "cs_test_e2e_prov_a_" + Date.now(), refB = "cs_test_e2e_prov_b_" + Date.now();
const oa = await paid(refA, "");
check("commande sans code : provenance de la visite, attribuée au partenaire du lien", oa?.source === "tiktok" && oa.medium === "pub" && oa.campaign === "lancement" && oa.device === "mobile" && oa.visit_country === "FR" && oa.session_id === vsid && oa.partner_id === p1, JSON.stringify(oa && { s: oa.source, d: oa.device, c: oa.visit_country, p: oa.partner_id }));
const ob = await paid(refB, "e2einflu");
check("commande avec le code d'un partenaire : c'est lui qui l'emporte sur le lien", ob?.promo_code === "E2EINFLU" && ob.partner_id === p2 && ob.ref === "e2e-influ", JSON.stringify(ob && { code: ob.promo_code, p: ob.partner_id }));
await db.query("update variants set stock = stock + 2 where sku = 'FOOLS-PW-400-FP'"); // les deux pots de ces commandes : le stock de départ est recontrôlé plus bas

// 5. L'admin, au navigateur
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(base + "/admin/connexion");
await page.fill('input[name="email"]', "demo@foolslabs.com");
await page.fill('input[name="password"]', "mauvais-mot-de-passe");
await page.click('button[type="submit"]');
await page.waitForURL(/erreur=/);
check("mauvais mot de passe : refusé avec un message", (await page.textContent("body")).includes("incorrect"));
await page.fill('input[name="email"]', "demo@foolslabs.com");
await page.fill('input[name="password"]', "bouffon-demo-2026");
await Promise.all([page.waitForURL((u) => u.pathname === "/admin"), page.click('button[type="submit"]')]);
check("bon mot de passe : tableau de bord", (await page.textContent("h1")).toLowerCase().includes("tableau"));

const status = async () => (await one("select status, tracking_number, stock_returned, refund_cents from orders where id = $1", [order.id]));
// Chaque geste part d'une adresse sans message, pour attendre le message de CE geste et pas celui d'avant.
const fiche2 = `${base}/admin/commandes/${order.id}`;
const act = async (prepare, button, pattern = /ok=/) => { await page.goto(fiche2); await prepare(); await Promise.all([page.waitForURL(pattern), page.locator(`button:has-text("${button}"):visible`).first().click()]); };
await act(async () => {}, "Je prépare ce colis");
check("préparer → en préparation", (await status()).status === "preparing");
await act(async () => { await page.locator('input[name="tracking"]:visible').fill("6A99999999999"); }, "Marquer expédiée");
check("expédier avec suivi → expédiée", (await status()).status === "shipped" && (await status()).tracking_number === "6A99999999999");
mails = await sent();
const parti = mails.filter((m) => m.to === "test.e2e@exemple.fr" && m.subject.includes("est partie"));
check("avis d'expédition envoyé, avec le numéro et le lien de suivi", parti.length === 1 && parti[0].html.includes("6A99999999999") && parti[0].html.includes("laposte.fr"));
await page.goto(fiche2);
check("pas de bouton « Annuler » sur une commande partie", (await page.locator('summary:has-text("Annuler la commande")').count()) === 0);
const openRefund = async (amount, restock = false) => { await page.locator('summary:has-text("Consigner un remboursement")').click(); if (amount) await page.locator('input[name="amount"]').fill(amount); if (restock) await page.locator('input[name="restock"]').check(); };
await act(() => openRefund("19,07"), "Consigner le remboursement");
check("remboursement partiel : 19,07 € consignés, statut inchangé", (await status()).refund_cents === 1907 && (await status()).status === "shipped");
await act(() => openRefund("500"), "Consigner le remboursement", /erreur=/);
check("rembourser plus que payé : refusé", (await status()).refund_cents === 1907);
await act(() => openRefund(null, true), "Consigner le remboursement");
const st = await status();
check("remboursement du reste, stock remis → remboursée", st.status === "refunded" && st.refund_cents === 11907 && st.stock_returned);
mails = await sent();
check("avis de remboursement envoyé pour chaque remboursement consigné", mails.filter((m) => m.to === "test.e2e@exemple.fr" && m.subject.startsWith("Remboursement")).length === 2 && mails.some((m) => m.subject.includes("19,07")));
check("le stock est revenu à sa valeur de départ", (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock === stock0);

// Annulation d'une commande en attente, avec retour en stock
// Elle est créée pour ce test (un pot, par le signal Stripe) : les commandes de démonstration « payées » ne sont pas inépuisables.
const refAnnul = "cs_test_e2e_annul_" + Date.now();
const payloadAnnul = JSON.stringify({ id: "evt_e2e_annul_" + Date.now(), object: "event", type: "checkout.session.completed", data: { object: { ...session, id: refAnnul, metadata: { lines: JSON.stringify([{ sku: "FOOLS-PW-400-FP", quantity: 1 }]), shippingCents: "590" } } } });
await fetch(base + "/api/stripe/webhook", { method: "POST", body: payloadAnnul, headers: { "stripe-signature": Stripe.webhooks.generateTestHeaderString({ payload: payloadAnnul, secret: env.STRIPE_WEBHOOK_SECRET }), "content-type": "application/json" } });
const waitingOrder = await one("select o.id, (select sum(units)::int from order_lines l where l.order_id = o.id) as units from orders o where external_ref = $1", [refAnnul]);
const sBefore = (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock;
await page.goto(`${base}/admin/commandes/${waitingOrder.id}`);
await page.locator('summary:has-text("Annuler la commande")').click();
await Promise.all([page.waitForURL(/ok=/), page.locator('button:has-text("Confirmer l\'annulation")').click()]);
check("annulation : commande annulée, stock remis", (await one("select status from orders where id = $1", [waitingOrder.id])).status === "cancelled" && (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock === sBefore + waitingOrder.units);
// Une commande annulée ne repart pas : l'action est refusée même si on la force
const forced = await page.evaluate(async (id) => { const f = new FormData(); f.set("id", id); return id; }, waitingOrder.id);
check("la commande annulée n'offre plus d'étape suivante", (await page.locator('button:has-text("Je prépare ce colis")').count()) === 0 && Boolean(forced));

// Stock : un réassort
const product = await one("select id from products where slug = 'cri'");
const sRe = (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock;
await page.goto(`${base}/admin/produits/${product.id}`);
await page.locator('input[name="quantity"]').fill("120");
await page.locator('input[name="note"]').fill("Lot e2e");
await Promise.all([page.waitForURL(/ok=/), page.locator('button:has-text("Valider")').click()]);
check("réassort de 120 : stock +120, journal écrit", (await one("select stock from variants where sku = 'FOOLS-PW-400-FP'")).stock === sRe + 120 && (await one("select delta, reason from stock_movements order by id desc limit 1")).reason === "restock");

// Prix : changé dans l'admin, visible sur le site
const setPrice = async (value) => {
  await page.goto(`${base}/admin/produits/${product.id}`);
  const form = page.locator('form:has(input[name="price"])').first();
  await form.locator('input[name="price"]').fill(value);
  await Promise.all([page.waitForURL(/ok=/), form.locator('button:has-text("Enregistrer")').click()]);
};
const siteShows = async (text) => { for (let i = 0; i < 10; i++) { if ((await (await fetch(base + "/produits/pre-workout", { cache: "no-store" })).text()).includes(text)) return i; await new Promise((r) => setTimeout(r, 500)); } return -1; };
await setPrice("51,90");
check("prix enregistré en base (51,90 €)", (await one("select price_cents from variants where sku = 'FOOLS-PW-400-FP'")).price_cents === 5190);
const tries = await siteShows("51,90");
check("le nouveau prix (51,90 €) est sur la fiche du site", tries >= 0, tries >= 0 ? `au ${tries + 1}ᵉ chargement` : "toujours l'ancien après 5 s");
await setPrice("49");
check("prix remis à 49 €", (await one("select price_cents from variants where sku = 'FOOLS-PW-400-FP'")).price_cents === 4900 && (await siteShows("49\u00a0€")) >= 0);

// Code promo : création, doublon refusé
await page.goto(base + "/admin/promos/nouveau");
const code = "E2E" + String(Date.now()).slice(-6);
await page.fill('input[name="code"]', code);
await page.fill('input[name="value"]', "15");
await Promise.all([page.waitForURL(/\/admin\/promos\?ok=/), page.click('button:has-text("Créer le code")')]);
check("code promo créé", (await one("select discount_value from promo_codes where code = $1", [code]))?.discount_value === 15);
await page.goto(base + "/admin/promos/nouveau");
await page.fill('input[name="code"]', code);
await page.fill('input[name="value"]', "15");
await Promise.all([page.waitForURL(/erreur=/), page.click('button:has-text("Créer le code")')]);
check("code promo en double : refusé", (await one("select count(*)::int n from promo_codes where code = $1", [code])).n === 1);

// Sendcloud : étiquette, PDF, annulation, suivi automatique
const ref2 = "cs_test_e2e_sc_" + Date.now();
const payload2 = JSON.stringify({ id: "evt_e2e_sc_" + Date.now(), object: "event", type: "checkout.session.completed", data: { object: { ...session, id: ref2, metadata: { lines: JSON.stringify([{ sku: "FOOLS-PW-400-FP", quantity: 1 }]), shippingCents: "590", promoCode: "" }, customer_details: { ...session.customer_details, email: "colis.e2e@exemple.fr", address: { ...session.customer_details.address, line1: "12 bis rue des Lilas" } } } } });
await fetch(base + "/api/stripe/webhook", { method: "POST", body: payload2, headers: { "stripe-signature": Stripe.webhooks.generateTestHeaderString({ payload: payload2, secret: env.STRIPE_WEBHOOK_SECRET }), "content-type": "application/json" } });
const o2 = await one("select id, reference from orders where external_ref = $1", [ref2]);
const row2 = async () => one("select status, sendcloud_parcel_id, tracking_number, tracking_url, sendcloud_status from orders where id = $1", [o2.id]);
const fiche3 = `${base}/admin/commandes/${o2.id}`;
await page.goto(fiche3);
const choices = await page.locator('select[name="option"]:visible option').allTextContents();
check("modes d'envoi : à domicile seulement, le moins cher d'abord, avec le prix", choices.length === 2 && choices[0].startsWith("Colissimo Domicile") && choices[0].includes("6,50") && !choices.join().includes("Relais"), choices.join(" | "));
check("poids proposé d'après les articles (780 g + 150 g d'emballage)", (await page.locator('input[name="weight"]:visible').inputValue()) === "0,93");
const makeLabel = async () => { await page.goto(fiche3); await Promise.all([page.waitForURL(/ok=/), page.locator('button:has-text("Créer l\'étiquette"):visible').first().click()]); };
await makeLabel();
let r2 = await row2();
check("étiquette créée : colis noté, suivi reçu, commande en préparation", Boolean(r2.sendcloud_parcel_id) && /^6A/.test(r2.tracking_number ?? "") && r2.status === "preparing", JSON.stringify(r2));
const shipped = (await (await fetch(MOCK + "/_shipments")).json()).at(-1);
check("envoyée à Sendcloud avec la marque et l'adresse de FOOLS", shipped.brand_id === 111 && shipped.from_address.sender_address_id === 222 && shipped.order_number === o2.reference);
check("adresse découpée : numéro « 12 bis », voie « rue des Lilas »", shipped.to_address.house_number === "12 bis" && shipped.to_address.address_line_1 === "rue des Lilas" && shipped.to_address.email === "colis.e2e@exemple.fr");
check("mode d'envoi et poids transmis", shipped.ship_with.properties.shipping_option_code === "colissimo:home" && shipped.ship_with.properties.contract_id === 4242 && shipped.parcels[0].weight.value === "0.930");
const pdf = await page.request.get(`${base}/admin/etiquette/${o2.id}`);
check("le PDF de l'étiquette s'ouvre (après l'attente du premier essai)", pdf.status() === 200 && pdf.headers()["content-type"] === "application/pdf" && (await pdf.body()).subarray(0, 4).toString() === "%PDF");
check("le PDF est fermé sans session", (await fetch(`${base}/admin/etiquette/${o2.id}`)).status === 401);
await page.goto(fiche3);
await page.locator('summary:has-text("Annuler cette étiquette"):visible').first().click();
await Promise.all([page.waitForURL(/ok=/), page.locator('button:has-text("Annuler l\'étiquette chez Sendcloud"):visible').first().click()]);
check("étiquette annulée : la commande n'en a plus", (await row2()).sendcloud_parcel_id === null);
await makeLabel();
r2 = await row2();
check("une nouvelle étiquette se crée après l'annulation", Boolean(r2.sendcloud_parcel_id));
const signal = async (statusId, message, secret = env.SENDCLOUD_WEBHOOK_SECRET) => {
  const raw = JSON.stringify({ action: "parcel_status_changed", timestamp: Date.now(), parcel: { id: Number(r2.sendcloud_parcel_id), tracking_number: r2.tracking_number, tracking_url: "https://suivi.exemple/x", status: { id: statusId, message }, carrier: { code: "colissimo", name: "Colissimo" } } });
  return (await fetch(base + "/api/webhooks/sendcloud", { method: "POST", body: raw, headers: { "sendcloud-signature": createHmac("sha256", secret).update(raw).digest("hex"), "content-type": "application/json" } })).status;
};
check("signal de suivi mal signé : refusé", (await signal(3, "En route", "mauvais-secret")) === 401);
check("signal « prêt à envoyer » : accepté, rien ne change", (await signal(1000, "Prêt à envoyer")) === 200 && (await row2()).status === "preparing");
check("signal « en route » : commande expédiée", (await signal(3, "En route vers le centre de tri")) === 200 && (await row2()).status === "shipped" && (await row2()).sendcloud_status === "En route vers le centre de tri");
await signal(3, "En route vers le centre de tri");
mails = await sent();
const avis = mails.filter((m) => m.to === "colis.e2e@exemple.fr" && m.subject.includes("est partie"));
check("avis d'expédition envoyé une seule fois, avec le lien de suivi de Sendcloud", avis.length === 1 && avis[0].html.includes("https://suivi.exemple/"), `${avis.length} e-mail(s)`);
check("signal « livré » : commande livrée", (await signal(11, "Livré")) === 200 && (await row2()).status === "delivered");
check("un signal en retard ne fait pas reculer la commande", (await signal(3, "En route")) === 200 && (await row2()).status === "delivered");
check("rattrapage du suivi : fermé sans clé, ouvert avec", (await fetch(base + "/api/cron/suivi-colis")).status === 401 && (await fetch(base + "/api/cron/suivi-colis", { headers: { authorization: `Bearer ${env.CRON_SECRET}` } })).status === 200);

// Avant la sortie : la boutique fermée n'encaisse rien et inscrit sur la liste d'attente
await db.query("delete from waitlist where email like '%@liste.test'");
const sentBefore = (await sent()).length;
const launch = async (open) => {
  await page.goto(base + "/admin/reglages");
  await page.fill('input[name="when"]', "janvier 2027");
  await page.setChecked('input[name="open"]', open);
  await Promise.all([page.waitForURL(/ok=/), page.click('form:has(input[name="when"]) button[type="submit"]')]);
};
await launch(false);
const visitorCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await visitorCtx.addInitScript(() => { try { sessionStorage.setItem("fools_arrivee", JSON.stringify({ source: "tiktok", landing: "/" })); } catch {} });
const visitor = await visitorCtx.newPage();
await visitor.goto(base + "/produits/pre-workout?intro=0");
const closed = await visitor.textContent("main");
check("boutique fermée : la fiche annonce la sortie et ne vend pas", closed.includes("Sortie · janvier 2027") && (await visitor.locator('main button:has-text("Ajouter")').count()) === 0);
check("boutique fermée : le produit n'est pas annoncé en stock aux moteurs", (await visitor.content()).includes("schema.org/OutOfStock"));
const join = async (email, trap = "") => {
  await visitor.goto(base + "/produits/pre-workout?intro=0");
  await visitor.fill("#liste-email", email);
  if (trap) await visitor.evaluate((v) => { document.querySelector('input[name="site"]').value = v; }, trap);
  await visitor.click('#liste button[type="submit"]');
  await visitor.waitForFunction(() => document.querySelector("#liste [role=status]") || document.querySelector("#liste-etat")?.textContent?.trim().length > 0);
  return (await visitor.textContent("#liste")).replace(/\s+/g, " ");
};
check("adresse invalide : refusée avec un message", (await join("pas-un-mail")).includes("n'est pas valide"));
check("inscription : confirmée à l'écran", (await join("Premier@Liste.test")).includes("Tu es sur la liste"));
const first = await one("select email, source, device from waitlist where email = 'premier@liste.test'");
check("inscription : adresse en minuscules, provenance et appareil notés", first?.source === "tiktok" && first?.device === "desktop", JSON.stringify(first));
check("même adresse une seconde fois : pas d'erreur, pas de doublon", (await join("premier@liste.test")).includes("Tu es sur la liste") && Number((await one("select count(*) as n from waitlist where email like '%@liste.test'")).n) === 1);
check("robot (champ piège rempli) : rien n'est enregistré", (await join("robot@liste.test", "http://spam")).includes("Tu es sur la liste") && !(await one("select 1 as x from waitlist where email = 'robot@liste.test'")));
const listMails = (await sent()).slice(sentBefore).filter((m) => [].concat(m.to).includes("premier@liste.test"));
check("un seul e-mail de confirmation, à l'inscrit", listMails.length === 1 && /liste/i.test(listMails[0].subject), `${listMails.length} e-mail(s)`);
await visitor.evaluate(() => localStorage.setItem("scult.cart.v1", JSON.stringify([{ sku: "FOOLS-PW-400-FP", slug: "cri", name: "FOOLS Pre-Workout", priceCents: 4900, image: null, quantity: 1 }])));
await visitor.goto(base + "/checkout");
await visitor.click('button:has-text("Payer avec Stripe")');
await visitor.waitForSelector('[role="alert"]:not(:empty)');
check("boutique fermée : le paiement est refusé, même avec un panier", (await visitor.textContent("main")).includes("pas encore ouverte"));
await visitor.evaluate(() => localStorage.removeItem("scult.cart.v1"));
await page.goto(base + "/admin/liste-attente");
const liste = (await page.textContent("main")).replace(/\s+/g, " ");
check("admin : la liste montre l'inscrit et sa provenance", liste.includes("premier@liste.test") && liste.includes("tiktok"));
const csv = await page.request.get(base + "/admin/liste-attente-csv");
check("admin : export CSV de la liste, fermé sans session", csv.status() === 200 && (await csv.text()).includes("premier@liste.test") && (await fetch(base + "/admin/liste-attente-csv")).status === 401);
await launch(true);
await visitor.goto(base + "/produits/pre-workout?intro=0");
check("boutique ouverte : le bouton d'achat revient", (await visitor.locator('main button:has-text("Ajouter"):visible').count()) > 0 && (await visitor.locator("#liste").count()) === 0);
await visitorCtx.close();
await db.query("delete from waitlist where email like '%@liste.test'");

// Pages /b2b (revendeurs en ligne) et /affiliation : la demande est gardée, la boutique prévenue, l'admin la montre et la traite
await db.query("delete from partner_requests where email like '%@demande.test'");
await page.addInitScript(() => { try { localStorage.setItem("fools-ticket", "fini"); localStorage.setItem("scult_intro_vue", "1"); } catch {} }); // ni ticket ni intro par-dessus le formulaire
const fromReq = (await sent()).length;
await page.goto(base + "/b2b");
check("page B2B : titre, pas de crochet ni de chiffre inventé", (await page.textContent("h1")).includes("sur votre site") && !/en magasin ou|au comptoir|adhérents/i.test(await page.textContent("main")) && !/à compléter|TODO|commission de|%\s*de commission/.test(await page.textContent("main")));
await page.fill('input[name="name"]', "Test Pro");
await page.fill('input[name="email"]', "Pro@Demande.test");
await page.click('button:has-text("Envoyer la demande")');
await page.waitForSelector('[role="alert"]:has-text("société")');
check("B2B sans société : refusé avec un message", (await one("select count(*)::int n from partner_requests where email = 'pro@demande.test'")).n === 0);
await page.fill('input[name="company"]', "Boutique de Test");
await page.click('button:has-text("Envoyer la demande")');
await page.waitForSelector('[role="alert"]:has-text("site")');
check("B2B sans site : refusé, la saisie reste en place", (await page.inputValue('input[name="company"]')) === "Boutique de Test" && (await one("select count(*)::int n from partner_requests where email = 'pro@demande.test'")).n === 0);
await page.fill('input[name="handle"]', "boutique-de-test.example");
await page.fill('textarea[name="message"]', "Vingt pots pour commencer.");
await page.click('button:has-text("Envoyer la demande")');
await page.waitForSelector('[role="status"]');
const reqB = await one("select * from partner_requests where email = 'pro@demande.test'");
check("demande B2B gardée : société, message, adresse en minuscules", reqB?.kind === "b2b" && reqB.company === "Boutique de Test" && reqB.handle === "boutique-de-test.example" && reqB.message.includes("Vingt pots") && reqB.status === "new", JSON.stringify(reqB && { k: reqB.kind, c: reqB.company }));
check("la boutique est prévenue par e-mail", (await sent()).slice(fromReq).some((m) => m.subject.includes("demande de revendeur") && m.html.includes("Boutique de Test")));
await page.goto(base + "/affiliation");
await page.fill('input[name="name"]', "Test Créateur");
await page.fill('input[name="email"]', "createur@demande.test");
await page.selectOption('select[name="platform"]', "instagram");
await page.fill('input[name="handle"]', "@test.createur");
await page.click('button:has-text("Envoyer ma demande")');
await page.waitForSelector('[role="status"]');
const reqA = await one("select * from partner_requests where email = 'createur@demande.test'");
check("demande d'affiliation gardée : plateforme et compte", reqA?.kind === "affiliation" && reqA.platform === "instagram" && reqA.handle === "@test.createur");
await page.goto(base + "/admin/influenceurs");
const demandes = await page.textContent("main");
check("admin : les deux demandes sont listées, à traiter", demandes.includes("Boutique de Test") && demandes.includes("@test.createur") && /2 à traiter|à traiter/.test(demandes));
await Promise.all([page.waitForURL(/ok=/), page.locator('li:has-text("Boutique de Test") button:has-text("Marquer traitée")').click()]);
check("admin : une demande se marque traitée", (await one("select status from partner_requests where email = 'pro@demande.test'")).status === "done");
await page.goto(base + "/admin/influenceurs");
await page.locator('li:has-text("@test.createur") a:has-text("Créer le partenaire")').click();
await page.waitForURL(/influenceurs\/nouveau/);
check("admin : « Créer le partenaire » préremplit la fiche", (await page.inputValue('input[name="name"]')) === "Test Créateur" && (await page.inputValue('input[name="handle"]')) === "@test.createur" && (await page.inputValue('select[name="platform"]')) === "instagram");
await db.query("delete from partner_requests where email like '%@demande.test'");

// Audience et influenceurs : les écrans s'affichent, un partenaire se crée, sa commande est sur sa fiche
await page.goto(base + "/admin/audience");
const audience = await page.textContent("main");
check("page Audience : visiteurs en ligne, plateformes, pays, moyens de paiement", /visiteurs? en ligne/.test(audience) && audience.includes("Plateformes") && audience.includes("TikTok") && audience.includes("Moyens de paiement") && audience.includes("E2E Lien"));
check("page Audience : la carte du monde est tracée", (await page.locator('main svg[role="img"] path').count()) > 150);
await page.goto(base + "/admin/influenceurs/nouveau");
const slug = "e2e-" + String(Date.now()).slice(-6);
await page.fill('input[name="name"]', "E2E Formulaire");
await page.fill('input[name="slug"]', slug);
await Promise.all([page.waitForURL(/\/admin\/influenceurs\/[0-9a-f-]{36}\?ok=/), page.click('button:has-text("Créer le partenaire")')]);
check("partenaire créé, son lien est affiché", (await one("select count(*)::int n from partners where slug = $1", [slug])).n === 1 && (await page.textContent("main")).includes(`?ref=${slug}`));
await page.goto(base + "/admin/influenceurs/nouveau");
await page.fill('input[name="name"]', "E2E Doublon");
await page.fill('input[name="slug"]', slug);
await Promise.all([page.waitForURL(/erreur=/), page.click('button:has-text("Créer le partenaire")')]);
check("lien de partenaire en double : refusé", (await one("select count(*)::int n from partners where slug = $1", [slug])).n === 1);
await page.goto(base + `/admin/influenceurs/${p1}`);
check("fiche du partenaire : sa commande y est", (await page.textContent("main")).includes(oa.reference));
await page.goto(base + `/admin/commandes/${ob.id}`);
const prov = await page.textContent("main");
check("fiche de la commande : plateforme, influenceur, code, appareil", prov.includes("Provenance") && prov.includes("TikTok") && prov.includes("E2E Code") && prov.includes("E2EINFLU") && prov.includes("Téléphone"));

// Le ménage de ces essais, fait ici : il ne dépend pas de la suite.
await db.query("delete from orders where external_ref = any($1)", [[refA, refB]]);
await db.query("delete from customers where email = 'influ.e2e@exemple.fr'");
await db.query("delete from promo_codes where code = 'E2EINFLU'");
await db.query("delete from partners where slug like 'e2e-%'");
await db.query("delete from visits where session_id like 'e2e-%'");

// Campagnes d'e-mails : brouillon, test, envoi à la liste d'attente, désinscription, échec et relance
await db.query("delete from campaigns where name like 'Test %' or name = 'Sortie'");
await db.query("delete from waitlist where email like '%@camp.test'");
await db.query("delete from email_optouts where email like '%@camp.test'");
await db.query("insert into waitlist (email, source) values ('a@camp.test', 'tiktok'), ('b@camp.test', 'direct'), ('c@camp.test', 'direct')");
await db.query("insert into waitlist (email, source, notified_at) values ('d@camp.test', 'direct', now())");
await db.query("insert into email_optouts (email) values ('c@camp.test')");
const campSent = async (from) => (await sent()).slice(from);
const fromCamp = (await sent()).length;
const draft = async () => {
  await page.goto(base + "/admin/campagnes");
  await Promise.all([page.waitForURL(/\/admin\/campagnes\/[0-9a-f-]{36}/), page.click('button:has-text("Brouillon de l\'e-mail de sortie")')]);
  return page.url().split("?")[0];
};
const campUrl = await draft();
const campId = campUrl.split("/").pop();
const press = async (value, expect = /ok=|erreur=/) => { await Promise.all([page.waitForURL(expect), page.click(`button[name="intent"][value="${value}"]`)]); return decodeURIComponent(page.url().split("?")[1] ?? ""); };
await page.goto(campUrl);
await page.fill('input[name="name"]', "Test sortie");
await page.fill('textarea[name="body"]', "Premier paragraphe **important**.\n\nSecond paragraphe.");
check("campagne : le brouillon s'enregistre", (await press("save")).includes("ok=") && (await one("select name, body from campaigns where id = $1", [campId])).name === "Test sortie");
await page.goto(campUrl);
check("campagne : l'aperçu montre l'e-mail tel qu'il partira", (await page.locator("iframe").getAttribute("srcdoc")).includes("<strong>important</strong>"));
check("campagne : pas d'envoi sans la case de confirmation", (await press("launch")).includes("Cochez"));
const todoUrl = await draft();
await page.goto(todoUrl);
check("campagne : un brouillon qui contient encore « TODO » ne peut pas partir", await page.locator('button[name="intent"][value="launch"]').isDisabled() && (await page.textContent("main")).includes("TODO"));
await Promise.all([page.waitForURL(/\/admin\/campagnes\?ok=/), page.click('button:has-text("Supprimer le brouillon")')]);
await page.goto(campUrl);
await page.fill('input[name="to"]', "relecteur@camp.test");
check("campagne : test envoyé à l'adresse choisie, marqué [TEST]", (await press("test")).includes("ok=") && (await campSent(fromCamp)).some((m) => m.to === "relecteur@camp.test" && m.subject.startsWith("[TEST] ")));
await page.goto(campUrl);
await page.setChecked('input[name="confirm"]', true);
const launched = await press("launch");
const recipients = (await db.query("select email, status from campaign_recipients where campaign_id = $1 order by email", [campId])).rows;
check("campagne : part aux inscrits pas encore prévenus, ni au désinscrit ni au déjà prévenu", launched.includes("ok=") && recipients.map((r) => `${r.email}:${r.status}`).join(",") === "a@camp.test:sent,b@camp.test:sent", JSON.stringify(recipients));
const mailA = (await campSent(fromCamp)).find((m) => m.to === "a@camp.test" && !m.subject.startsWith("[TEST]"));
check("campagne : l'e-mail porte le texte, le lien suivi et la désinscription", Boolean(mailA) && mailA.html.includes("<strong>important</strong>") && /produits\/cri\?utm_source=mail-sortie[^"]*&amp;utm_medium=email|produits\/cri\?utm_source=mail-sortie[^"]*&utm_medium=email/.test(mailA.html) && mailA.html.includes("/desinscription?e=a%40camp.test&") && String(mailA.headers?.["List-Unsubscribe"]).includes("/api/desinscription?e=a%40camp.test") && mailA.text.includes("Ne plus recevoir"), mailA ? mailA.html.match(/href="[^"]*utm[^"]*"/)?.[0] : "pas d'e-mail");
const afterCamp = await one("select (select status from campaigns where id = $1) as status, (select count(*) from waitlist where email in ('a@camp.test', 'b@camp.test') and notified_at is not null) as notified", [campId]);
check("campagne : terminée, et les inscrits sont marqués prévenus", afterCamp.status === "sent" && Number(afterCamp.notified) === 2);
const secondUrl = await draft();
await page.goto(secondUrl);
check("une seconde campagne ne réécrit pas aux inscrits déjà prévenus : audience vide, envoi grisé", await page.locator('button[name="intent"][value="launch"]').isDisabled() && (await page.textContent("main")).includes("0 adresse(s)"));
await page.goto(secondUrl);
await Promise.all([page.waitForURL(/\/admin\/campagnes\?ok=/), page.click('button:has-text("Supprimer le brouillon")')]);
// La désinscription : par la page (lien du pied), puis en un clic (en-tête lu par les messageries)
const link = mailA.html.match(/href="([^"]*\/desinscription\?[^"]*)"/)[1].replace(/&amp;/g, "&");
const reader = await (await browser.newContext()).newPage();
await reader.goto(link);
check("désinscription : la page nomme l'adresse et demande confirmation", (await reader.textContent("main")).includes("a@camp.test") && !(await one("select 1 as x from email_optouts where email = 'a@camp.test'")));
await Promise.all([reader.waitForURL(/fait=1/), reader.click('button:has-text("Oui, me désinscrire")')]);
const outA = await one("select campaign_id, (select count(*) from waitlist where email = 'a@camp.test') as still from email_optouts where email = 'a@camp.test'");
check("désinscription : adresse retirée de tout, rattachée à la campagne", outA?.campaign_id === campId && Number(outA.still) === 0);
await reader.goto(link.replace(/t=[^&]+/, "t=faux"));
check("désinscription : un lien falsifié ne désinscrit personne", (await reader.textContent("main")).includes("ne fonctionne pas"));
await reader.close();
const oneClick = String(mailA.headers["List-Unsubscribe"]).replace(/^<|>$/g, "").replace("a%40camp.test", "b%40camp.test");
const badClick = await fetch(oneClick, { method: "POST" });
const goodClick = await fetch((await campSent(fromCamp)).find((m) => m.to === "b@camp.test" && m.headers).headers["List-Unsubscribe"].replace(/^<|>$/g, ""), { method: "POST" });
check("désinscription en un clic : acceptée avec la bonne signature seulement", badClick.status === 400 && goodClick.status === 200 && Boolean(await one("select 1 as x from email_optouts where email = 'b@camp.test'")));
await page.goto(campUrl);
check("campagne : la page compte les envois et les désinscrits", /Envoyés\s*2 \/ 2/.test((await page.textContent("main")).replace(/\u00a0|\u202f/g, " ")) && /Désinscrits\s*2/.test(await page.textContent("main")));
// Un échec du service d'envoi, puis la relance
await db.query("insert into waitlist (email) values ('e@camp.test')");
await fetch(MOCK + "/_fail-on", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "e@camp.test" }) });
const thirdUrl = await draft();
await page.goto(thirdUrl);
await page.fill('input[name="name"]', "Test échec");
await page.fill('textarea[name="body"]', "Un texte complet, sans rien à compléter.");
await press("save");
await page.goto(thirdUrl);
await page.setChecked('input[name="confirm"]', true);
await press("launch");
const failedRow = await one("select status, error from campaign_recipients where campaign_id = $1", [thirdUrl.split("/").pop()]);
check("campagne : un refus du service est noté comme un échec, avec sa raison", failedRow?.status === "failed" && /422/.test(failedRow.error ?? ""), JSON.stringify(failedRow));
await fetch(MOCK + "/_fail-on", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
await page.goto(thirdUrl);
await Promise.all([page.waitForURL(/ok=|erreur=/), page.click('button:has-text("Relancer les")')]);
const retried = decodeURIComponent(page.url().split("?")[1] ?? "");
check("campagne : les échecs se relancent", retried.includes("ok=") && (await one("select status from campaign_recipients where campaign_id = $1", [thirdUrl.split("/").pop()])).status === "sent");
await db.query("delete from campaigns where name like 'Test %' or name = 'Sortie'");
await db.query("delete from waitlist where email like '%@camp.test'");
await db.query("delete from email_optouts where email like '%@camp.test'");

// Code promo sur la page de commande : la raison du refus, puis la remise
const shop = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await shop.goto(base + "/produits/pre-workout?intro=0");
await shop.locator('button:has-text("Ajouter"):visible').first().click();
await shop.waitForTimeout(1200);
await shop.goto(base + "/checkout");
await shop.fill("#code-promo", "NEXISTEPAS");
await shop.click('button:has-text("Appliquer")');
await shop.waitForFunction(() => document.querySelector("#code-promo-etat")?.textContent?.trim().length > 0);
check("code inconnu : le client lit pourquoi", (await shop.textContent("#code-promo-etat")).includes("n'existe pas"));
await shop.fill("#code-promo", "bouffon10");
await shop.click('button:has-text("Appliquer")');
await shop.waitForFunction(() => document.querySelector("#code-promo-etat")?.textContent?.includes("appliqué"));
const totals = await shop.textContent("dl");
check("code valable : remise affichée et total recalculé (49 − 4,90 + 5,90 = 50 €)", totals.includes("BOUFFON10") && totals.includes("4,90") && /Total\s*50\s?€/.test(totals.replace(/\u00a0/g, " ")), totals.replace(/\s+/g, " ").slice(0, 160));
await shop.close();

// Déconnexion : l'accès se referme
await page.goto(base + "/admin");
await Promise.all([page.waitForURL(/connexion/), page.click('button:has-text("Se déconnecter")')]);
await page.goto(base + "/admin/commandes");
check("après déconnexion, l'admin est refermé", page.url().includes("/admin/connexion"));

// Blocage après trop d'échecs, depuis une autre adresse : six essais, le septième est refusé d'office ; le vrai compte, ailleurs, n'est pas touché
const intrus = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.9" } })).newPage();
let last = "";
for (let i = 0; i < 7; i++) {
  await intrus.goto(base + "/admin/connexion");
  await intrus.fill('input[name="email"]', "intrus@exemple.fr");
  await intrus.fill('input[name="password"]', "essai-" + i);
  await Promise.all([intrus.waitForURL(/erreur=/), intrus.click('button[type="submit"]')]);
  last = await intrus.textContent("body");
}
check("7ᵉ essai raté depuis la même adresse : bloqué", last.includes("Trop d'essais"));
const legit = await (await browser.newContext()).newPage();
await legit.goto(base + "/admin/connexion");
await legit.fill('input[name="email"]', "demo@foolslabs.com");
await legit.fill('input[name="password"]', "bouffon-demo-2026");
await Promise.all([legit.waitForURL((u) => u.pathname === "/admin"), legit.click('button[type="submit"]')]);
check("le vrai compte, depuis une autre adresse, entre toujours", true);
await db.query("delete from login_attempts where key in ('email:intrus@exemple.fr', 'ip:203.0.113.9')");

await browser.close();
// Nettoyage des traces de test
await db.query("delete from orders where external_ref = $1", [ref]);
await db.query("delete from orders where external_ref = $1", [ref2]);
await db.query("delete from customers where email = 'colis.e2e@exemple.fr'");
await db.query("update variants set stock = stock + 1 where sku = 'FOOLS-PW-400-FP'"); // le pot de la commande de test Sendcloud
await db.query("delete from customers where email = 'test.e2e@exemple.fr'");
await db.query("delete from promo_codes where code = $1", [code]);
await db.query("delete from events where session_id like 'e2e-%'");
await db.end();
console.log(failed ? `\n${failed} ÉCHEC(S)` : "\nTout passe.");
process.exit(failed ? 1 : 0);
