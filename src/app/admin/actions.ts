"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { LOGIN_PATH, adminReady, changePassword, login, logout, requireAdmin } from "@/lib/admin/auth";
import { fromInputDateTime, toCents } from "@/lib/admin/format";
import { submitIndexNow } from "@/lib/indexnow";
import { sendOrderEmail } from "@/lib/notify/orders";
import { CATALOGUE_TAG } from "@/lib/store/catalogue";
import { saveCustomerNote } from "@/lib/store/customers";
import { cancelParcel, createLabel, isCancelled, readParcel, sendcloudProblem } from "@/lib/sendcloud";
import { advanceOrder, attachLabel, cancelOrder, clearLabel, getOrder, noteOrder, refundOrder, setTracking, type ActionResult } from "@/lib/store/orders";
import { applyTracking } from "@/lib/store/shipping";
import { adjustStock, saveProduct, saveVariant } from "@/lib/store/products";
import { removePromo, savePromo } from "@/lib/store/promos";
import { PLATFORMS, removePartner, savePartner } from "@/lib/store/partners";
import { setRequestStatus } from "@/lib/store/requests";
import { getSettings, saveSettings } from "@/lib/store/settings";
import { LAUNCH_TAG } from "@/lib/launch";
import { getCampaignTemplate } from "@/lib/content/campaign-templates";
import { campaignVisual } from "@/lib/notify/templates";
import { cancelCampaign, cleanFilters, createCampaign, deleteDraft, getCampaign, launchCampaign, missing, retryFailed, saveCampaign, sendChunk, sendTest, type Audience } from "@/lib/store/campaigns";
import { siteOrigin } from "@/lib/seo";

/**
 * Tout ce que l'admin peut modifier passe par ici. Chaque action :
 *  1. vérifie que la personne est connectée (requireAdmin) — jamais seulement la page ;
 *  2. valide ce qui arrive du formulaire ;
 *  3. appelle la fonction métier (lib/store/) ;
 *  4. revient à la page avec un message dans l'adresse (`?ok=` ou `?erreur=`).
 */

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const uuid = z.string().uuid();

/** Revient à `path` avec le message. Ne rend jamais la main. */
function back(path: string, message: { ok?: string; erreur?: string }): never {
  const [key, value] = Object.entries(message)[0];
  redirect(`${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(String(value))}`);
}

/** Après une écriture : les pages de l'admin se recalculent ; `catalogue` : le site aussi (prix, stock). */
function refresh(catalogue = false) {
  revalidatePath("/admin", "layout");
  if (catalogue) updateTag(CATALOGUE_TAG);
}

// — Session —

export async function loginAction(form: FormData) {
  if (!adminReady()) back(LOGIN_PATH, { erreur: "L'admin n'est pas configuré : il manque la base ou le secret de session." });
  const email = str(form, "email");
  const password = String(form.get("password") ?? "");
  if (!email || !password) back(LOGIN_PATH, { erreur: "E-mail et mot de passe requis." });
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnue";
  const result = await login(email, password, ip);
  if (!result.ok) back(LOGIN_PATH, { erreur: result.error });
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect(LOGIN_PATH);
}

// — Commandes —

export async function orderAction(form: FormData) {
  const admin = await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  if (!id.success) back("/admin/commandes", { erreur: "Commande introuvable." });
  const page = `/admin/commandes/${id.data}`;
  const intent = str(form, "intent");
  const tracking = { carrier: str(form, "carrier") || null, number: str(form, "tracking") || null };
  const notify = form.get("notify") === "on";
  let result: ActionResult;
  let done = "";
  // L'e-mail à envoyer au client une fois l'action réussie, s'il y en a un.
  let mail: Parameters<typeof sendOrderEmail>[1] | null = null;
  let refundCents: number | undefined;
  switch (intent) {
    case "prepare": result = await advanceOrder(id.data, "preparing", admin.name); done = "Commande passée en préparation."; break;
    case "ship": result = await advanceOrder(id.data, "shipped", admin.name, tracking); done = tracking.number ? "Commande expédiée, suivi enregistré." : "Commande expédiée (sans numéro de suivi)."; mail = "shipped"; break;
    case "deliver": result = await advanceOrder(id.data, "delivered", admin.name); done = "Commande marquée livrée."; break;
    case "tracking": result = await setTracking(id.data, admin.name, tracking); done = "Suivi mis à jour."; if (notify) mail = "shipped"; break;
    case "cancel": result = await cancelOrder(id.data, admin.name, { restock: form.get("restock") === "on", reason: str(form, "reason") || null }); done = "Commande annulée."; if (notify) mail = "cancelled"; break;
    case "refund": {
      const amount = toCents(str(form, "amount"));
      if (amount === null) back(page, { erreur: "Montant à rembourser invalide." });
      result = await refundOrder(id.data, admin.name, { amountCents: amount, restock: form.get("restock") === "on", reason: str(form, "reason") || null });
      done = "Remboursement consigné. Pensez à le faire dans Stripe : cet écran ne déplace pas d'argent.";
      refundCents = amount;
      if (notify) mail = "refunded";
      break;
    }
    case "note": result = await noteOrder(id.data, admin.name, str(form, "note")); done = "Note enregistrée."; break;
    // Renvoyer un e-mail déjà parti (client qui ne l'a pas reçu, adresse corrigée)
    case "email-confirmation": result = { ok: true }; mail = "confirmation"; break;
    case "email-shipped": result = { ok: true }; mail = "shipped"; break;
    default: result = { ok: false, error: "Action inconnue." };
  }
  if (!result.ok) back(page, { erreur: result.error });
  if (mail) {
    const sent = await sendOrderEmail(id.data, mail, { actor: admin.name, refundCents });
    done = `${done} ${sent.message}.`.trim();
    // Un renvoi qui échoue est une erreur ; ailleurs, l'action a réussi et on signale seulement l'e-mail.
    if (!sent.ok && intent.startsWith("email-")) { refresh(); back(page, { erreur: `${sent.message}.` }); }
  }
  // Annuler ou rembourser peut remettre du stock en rayon : le site doit le voir.
  refresh(intent === "cancel" || intent === "refund");
  back(str(form, "retour") === "liste" ? "/admin/commandes" : page, { ok: done });
}

// — Étiquettes Sendcloud —

export async function labelAction(form: FormData) {
  const admin = await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  if (!id.success) back("/admin/commandes", { erreur: "Commande introuvable." });
  const page = `/admin/commandes/${id.data}`;
  const intent = str(form, "intent");
  const data = await getOrder(id.data);
  if (!data) back("/admin/commandes", { erreur: "Commande introuvable." });
  const { order, lines } = data;
  const problem = sendcloudProblem();
  if (problem) back(page, { erreur: `Sendcloud n'est pas branché : ${problem}.` });

  if (intent === "create") {
    if (order.status !== "paid" && order.status !== "preparing") back(page, { erreur: "L'étiquette se crée sur une commande à préparer." });
    if (order.sendcloud_parcel_id) back(page, { erreur: "Cette commande a déjà une étiquette." });
    const weight = Number(str(form, "weight").replace(",", "."));
    if (!Number.isFinite(weight) || weight <= 0 || weight > 30) back(page, { erreur: "Poids du colis invalide (en kilos, 30 au plus)." });
    // « code|contrat » : le mode d'envoi choisi dans la liste donnée par Sendcloud.
    const [optionCode, contract] = str(form, "option").split("|");
    if (!optionCode) back(page, { erreur: "Choisissez un mode d'envoi." });
    let label;
    try {
      label = await createLabel({
        reference: order.reference, name: order.name || order.email, email: order.email, line1: order.address_line1, line2: order.address_line2, postalCode: order.postal_code,
        city: order.city, countryCode: order.country_code, totalCents: order.total_cents, weightKg: weight, optionCode, contractId: Number(contract) || null,
        items: lines.map((l) => ({ name: l.name, sku: l.sku, quantity: l.quantity, unitCents: l.unit_price_cents })),
      });
    } catch (e) {
      back(page, { erreur: e instanceof Error ? e.message : "Sendcloud a refusé l'étiquette." });
    }
    const saved = await attachLabel(id.data, admin.name, label);
    // L'étiquette existe chez Sendcloud mais n'a pas pu être notée ici : on le dit avec son numéro, pour ne pas en créer une seconde.
    if (!saved.ok) back(page, { erreur: `${saved.error} Le colis ${label.parcelId} a pourtant été créé chez Sendcloud : annulez-le là-bas.` });
    refresh();
    back(page, { ok: `Étiquette créée${label.trackingNumber ? ` · suivi ${label.trackingNumber}` : ""}. Imprimez-la, collez-la : la commande passera à « expédiée » toute seule quand le transporteur prendra le colis.` });
  }

  const parcelId = Number(order.sendcloud_parcel_id);
  if (!parcelId) back(page, { erreur: "Cette commande n'a pas d'étiquette." });

  if (intent === "sync") {
    try {
      const result = await applyTracking(parcelId, await readParcel(parcelId));
      refresh();
      back(page, { ok: result?.became === "shipped" ? "Le colis est parti : commande expédiée, client prévenu." : result?.became === "delivered" ? "Le colis est livré." : "Suivi à jour : rien de nouveau chez le transporteur." });
    } catch (e) {
      if (e instanceof Error && "digest" in e) throw e; // la redirection de `back`
      back(page, { erreur: e instanceof Error ? e.message : "Sendcloud ne répond pas." });
    }
  }

  if (intent === "cancel") {
    try {
      const state = await readParcel(parcelId);
      if (!isCancelled(state.statusCode)) await cancelParcel(parcelId);
    } catch (e) {
      back(page, { erreur: `${e instanceof Error ? e.message : "Sendcloud ne répond pas."} L'étiquette n'a pas été annulée.` });
    }
    const cleared = await clearLabel(id.data, admin.name);
    if (!cleared.ok) back(page, { erreur: cleared.error });
    refresh();
    back(page, { ok: "Étiquette annulée chez Sendcloud. Vous pouvez en créer une autre." });
  }
  back(page, { erreur: "Action inconnue." });
}

// — Produits et stock —

export async function productAction(form: FormData) {
  await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  if (!id.success) back("/admin/produits", { erreur: "Produit introuvable." });
  const page = `/admin/produits/${id.data}`;
  const name = str(form, "name");
  if (!name) back(page, { erreur: "Le nom est requis." });
  await saveProduct(id.data, { name, description: str(form, "description"), seoTitle: str(form, "seoTitle") || null, seoDescription: str(form, "seoDescription") || null, isActive: form.get("isActive") === "on" });
  refresh(true);
  await submitIndexNow(["/", "/produits/pre-workout"]);
  back(page, { ok: "Produit enregistré. Le site se met à jour dans la minute." });
}

export async function variantAction(form: FormData) {
  await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  const page = `/admin/produits/${str(form, "productId")}`;
  if (!id.success) back("/admin/produits", { erreur: "Article introuvable." });
  const price = toCents(str(form, "price"));
  if (price === null) back(page, { erreur: "Prix de vente invalide." });
  const compareRaw = str(form, "compareAt"), costRaw = str(form, "cost");
  const compareAt = compareRaw ? toCents(compareRaw) : null;
  const cost = costRaw ? toCents(costRaw) : null;
  if (compareRaw && compareAt === null) back(page, { erreur: "Prix barré invalide." });
  if (costRaw && cost === null) back(page, { erreur: "Prix de revient invalide." });
  if (compareAt !== null && compareAt <= price) back(page, { erreur: "Le prix barré doit être plus haut que le prix de vente." });
  const lowStockAt = z.coerce.number().int().min(0).max(100000).safeParse(str(form, "lowStockAt") || "0");
  if (!lowStockAt.success) back(page, { erreur: "Seuil d'alerte invalide." });
  await saveVariant(id.data, { priceCents: price, compareAtCents: compareAt, costCents: cost, lowStockAt: lowStockAt.data, isActive: form.get("isActive") === "on" });
  refresh(true);
  await submitIndexNow(["/", "/produits/pre-workout"]);
  back(page, { ok: "Article enregistré. Le prix de revient s'applique aux prochaines commandes." });
}

export async function stockAction(form: FormData) {
  const admin = await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  const page = `/admin/produits/${str(form, "productId")}`;
  if (!id.success) back("/admin/produits", { erreur: "Article introuvable." });
  const quantity = z.coerce.number().int().min(1).max(100000).safeParse(str(form, "quantity"));
  if (!quantity.success) back(page, { erreur: "Quantité invalide : un nombre entier, au moins 1." });
  const kind = str(form, "kind"); // restock : entrée ; remove : sortie (casse, écart d'inventaire)
  const result = await adjustStock(id.data, kind === "remove" ? -quantity.data : quantity.data, kind === "restock" ? "restock" : "adjust", str(form, "note") || null, admin.name);
  if (!result.ok) back(page, { erreur: result.error });
  refresh(true);
  back(page, { ok: `Stock mis à jour : ${result.stock} en rayon.` });
}

// — Clients —

export async function customerNoteAction(form: FormData) {
  await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  if (!id.success) back("/admin/clients", { erreur: "Client introuvable." });
  await saveCustomerNote(id.data, str(form, "note"));
  refresh();
  back(`/admin/clients/${id.data}`, { ok: "Note enregistrée." });
}

// — Codes promo —

export async function promoAction(form: FormData) {
  await requireAdmin();
  const rawId = str(form, "id");
  const id = rawId ? uuid.safeParse(rawId) : null;
  const page = `/admin/promos/${id?.success ? id.data : "nouveau"}`;
  if (str(form, "intent") === "delete" && id?.success) {
    const outcome = await removePromo(id.data);
    refresh();
    back("/admin/promos", { ok: outcome === "deleted" ? "Code supprimé." : "Ce code a déjà servi : il est désactivé, pas supprimé, pour garder l'historique." });
  }
  const code = str(form, "code").toUpperCase();
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) back(page, { erreur: "Code invalide : 3 à 24 lettres, chiffres ou tirets, sans espace." });
  const rawType = str(form, "type");
  const type = rawType === "fixed" ? "fixed" : rawType === "free_pot" ? "free_pot" : "percent";
  // « Pot offert » n'a pas de valeur : un pot gratuit pour un pot acheté.
  const value = type === "free_pot" ? 1 : type === "percent" ? Number(str(form, "value").replace(",", ".")) : toCents(str(form, "value"));
  if (value === null || !Number.isFinite(value) || value <= 0) back(page, { erreur: "Valeur de la remise invalide." });
  if (type === "percent" && (!Number.isInteger(value) || value > 90)) back(page, { erreur: "Un pourcentage entier, 90 au plus." });
  const min = str(form, "min") ? toCents(str(form, "min")) : 0;
  if (min === null) back(page, { erreur: "Minimum d'achat invalide." });
  const maxRaw = str(form, "maxUses");
  const maxUses = maxRaw ? z.coerce.number().int().min(1).safeParse(maxRaw) : null;
  if (maxUses && !maxUses.success) back(page, { erreur: "Nombre d'utilisations invalide." });
  const startsAt = fromInputDateTime(str(form, "startsAt")), endsAt = fromInputDateTime(str(form, "endsAt"));
  if (startsAt && endsAt && endsAt <= startsAt) back(page, { erreur: "La fin doit être après le début." });
  const saved = await savePromo(id?.success ? id.data : null, {
    code, label: str(form, "label") || null, partnerId: uuid.safeParse(str(form, "partnerId")).success ? str(form, "partnerId") : null, discountType: type, discountValue: value, minSubtotalCents: min, maxUses: maxUses?.success ? maxUses.data : null, startsAt, endsAt, isActive: form.get("isActive") === "on",
  });
  if (!saved) back(page, { erreur: `Le code ${code} existe déjà.` });
  refresh();
  back("/admin/promos", { ok: `Code ${code} enregistré.` });
}

// — Partenaires (influenceurs) —

export async function partnerAction(form: FormData) {
  await requireAdmin();
  const rawId = str(form, "id");
  const id = rawId ? uuid.safeParse(rawId) : null;
  const page = `/admin/influenceurs/${id?.success ? id.data : "nouveau"}`;
  if (str(form, "intent") === "delete" && id?.success) {
    const outcome = await removePartner(id.data);
    revalidatePath("/admin", "layout");
    back("/admin/influenceurs", { ok: outcome === "deleted" ? "Partenaire supprimé." : "Ce partenaire a des commandes ou des codes : il est désactivé, pas supprimé, pour garder l'historique." });
  }
  const name = str(form, "name").slice(0, 80);
  if (name.length < 2) back(page, { erreur: "Donnez un nom au partenaire." });
  const slug = str(form, "slug").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,38}$/.test(slug)) back(page, { erreur: "Lien invalide : 2 à 39 minuscules, chiffres ou tirets, sans espace ni accent." });
  const platform = PLATFORMS.some(([k]) => k === str(form, "platform")) ? str(form, "platform") : "autre";
  const saved = await savePartner(id?.success ? id.data : null, { name, slug, platform, handle: str(form, "handle").slice(0, 120) || null, note: str(form, "note").slice(0, 1000) || null, isActive: form.get("isActive") === "on" });
  if (!saved) back(page, { erreur: `Le lien « ${slug} » est déjà pris par un autre partenaire.` });
  revalidatePath("/admin", "layout");
  back(`/admin/influenceurs/${saved}`, { ok: `${name} enregistré.` });
}

/** Une demande reçue par /b2b ou /affiliation : la marquer traitée, ou la rouvrir. */
export async function requestAction(form: FormData) {
  await requireAdmin();
  const id = uuid.safeParse(str(form, "id"));
  if (!id.success) back("/admin/influenceurs", { erreur: "Demande introuvable." });
  const done = str(form, "intent") !== "reopen";
  await setRequestStatus(id.data!, done ? "done" : "new");
  revalidatePath("/admin", "layout");
  back("/admin/influenceurs", { ok: done ? "Demande marquée traitée." : "Demande rouverte." });
}

// — Réglages —

export async function settingsAction(form: FormData) {
  await requireAdmin();
  const goalRaw = str(form, "goal");
  const goal = goalRaw ? toCents(goalRaw) : 0;
  if (goal === null) back("/admin/reglages", { erreur: "Objectif du mois invalide." });
  const late = z.coerce.number().int().min(1).max(240).safeParse(str(form, "late"));
  const target = z.coerce.number().int().min(7).max(365).safeParse(str(form, "target"));
  if (!late.success) back("/admin/reglages", { erreur: "Délai avant retard invalide (1 à 240 heures)." });
  if (!target.success) back("/admin/reglages", { erreur: "Jours de stock visés invalides (7 à 365)." });
  await saveSettings({ monthlyGoalCents: goal, lateAfterHours: late.data, restockTargetDays: target.data });
  refresh();
  back("/admin/reglages", { ok: "Réglages enregistrés." });
}

/** Ouvre ou ferme la boutique (avant la sortie : liste d'attente), et dit quand sort le produit. */
export async function launchAction(form: FormData) {
  await requireAdmin();
  const label = str(form, "when").slice(0, 40);
  if (!label) back("/admin/reglages", { erreur: "Indiquez quand sort le produit (« janvier 2027 »)." });
  const open = form.get("open") === "1";
  // La première ouverture est datée une fois pour toutes : c'est le début des 30 jours du tirage « un an de salle ».
  const before = await getSettings();
  await saveSettings({ shopOpen: open, launchLabel: label, ...(open && !before.shopOpenedAt ? { shopOpenedAt: new Date().toISOString() } : {}) });
  // Les codes gagnés au ticket à gratter avant la sortie commencent leur durée de validité à l'ouverture.
  if (open) await (await import("@/lib/store/tickets")).startTicketCodes();
  updateTag(LAUNCH_TAG);
  refresh();
  back("/admin/reglages", { ok: open ? "La boutique est ouverte : le site vend." : "La boutique est fermée : le site inscrit sur la liste d'attente." });
}

/**
 * Les campagnes d'e-mails. `intent` : new (brouillon vide), new-launch (brouillon de l'e-mail de sortie), save,
 * test, launch, continue (la suite de l'envoi), retry (les échecs), cancel, delete.
 */
export async function campaignAction(form: FormData) {
  const admin = await requireAdmin();
  const intent = str(form, "intent");
  const site = siteOrigin();
  if (intent === "new-template") {
    // Un brouillon parti d'un gabarit (lib/content/campaign-templates.ts) : il reste à le relire et à le compléter.
    const tpl = getCampaignTemplate(str(form, "template"));
    if (!tpl) back("/admin/campagnes", { erreur: "Gabarit inconnu." });
    const id = await createCampaign({ name: tpl.name, audience: tpl.audience, filters: tpl.filters ?? {}, visual: tpl.visual, subject: tpl.subject, preheader: tpl.preheader, title: tpl.title, body: tpl.body, cta_label: tpl.cta_label, cta_url: tpl.cta_url.replace("{site}", site) });
    back(`/admin/campagnes/${id}`, { ok: "Brouillon créé à partir du gabarit : relisez-le avant d'envoyer." });
  }
  if (intent === "new" || intent === "new-launch") {
    const id = await createCampaign(intent === "new-launch"
      ? {
          name: "Sortie", audience: "waitlist", visual: "sortie", subject: "FOOLS : c'est sorti", preheader: "Tu avais demandé à être prévenu.",
          title: "C'est sorti.", body: "Tu avais demandé à être prévenu : le pré-workout FOOLS est en vente depuis aujourd'hui.\n\nTODO : compléter (prix, contenance, livraison) avant d'envoyer.",
          cta_label: "Voir le produit", cta_url: `${site}/produits/pre-workout`,
        }
      : { name: str(form, "name") || "Nouvelle campagne" });
    back(`/admin/campagnes/${id}`, { ok: "Brouillon créé." });
  }
  const id = uuid.safeParse(str(form, "id"));
  if (!id.success) back("/admin/campagnes", { erreur: "Campagne introuvable." });
  const here = `/admin/campagnes/${id.data}`;
  const fields = () => ({
    name: str(form, "name").slice(0, 80) || "Sans nom", subject: str(form, "subject").slice(0, 150), preheader: str(form, "preheader").slice(0, 200), title: str(form, "title").slice(0, 150),
    body: String(form.get("body") ?? "").slice(0, 8000), cta_label: str(form, "cta_label").slice(0, 60), cta_url: str(form, "cta_url").slice(0, 400),
    visual: campaignVisual(str(form, "visual")),
    audience: (["waitlist", "customers", "all", "tickets"].includes(str(form, "audience")) ? str(form, "audience") : "waitlist") as Audience,
    // Les filtres de l'audience : `cleanFilters` ne garde que des valeurs connues.
    filters: cleanFilters({
      orders: str(form, "f_orders") || undefined, last: str(form, "f_last") || undefined, country: str(form, "f_country") || undefined,
      minSpentCents: str(form, "f_min") ? toCents(str(form, "f_min")) ?? undefined : undefined,
      prize: str(form, "f_prize") || undefined, unused: form.get("f_unused") === "1",
    }),
  });
  if (intent === "save" || intent === "test" || intent === "launch") {
    // On enregistre toujours ce qui est à l'écran avant de tester ou de lancer : ce qui part est ce qu'on vient de lire.
    if (form.has("subject") && !(await saveCampaign(id.data, fields()))) back(here, { erreur: "Cette campagne est déjà partie : elle ne se modifie plus." });
    if (intent === "save") back(here, { ok: "Brouillon enregistré." });
  }
  const c = await getCampaign(id.data);
  if (!c) back("/admin/campagnes", { erreur: "Campagne introuvable." });
  if (intent === "test") {
    const to = z.string().trim().toLowerCase().email().safeParse(str(form, "to") || admin.email);
    if (!to.success) back(here, { erreur: "Adresse de test invalide." });
    const lacks = missing(c);
    if (lacks.length) back(here, { erreur: `Il manque ${lacks.join(", ")}.` });
    const r = await sendTest(c, to.data, site);
    back(here, r.ok ? { ok: `E-mail de test envoyé à ${to.data}.` } : { erreur: `Le test n'est pas parti : ${r.reason}.` });
  }
  if (intent === "launch") {
    if (form.get("confirm") !== "1") back(here, { erreur: "Cochez la case de confirmation avant d'envoyer : un e-mail parti ne se rattrape pas." });
    const r = await launchCampaign(id.data);
    if (!r.ok) back(here, { erreur: r.error });
    const first = await sendChunk(id.data, site);
    refresh();
    back(here, { ok: first.done ? `Campagne envoyée à ${first.sent} adresse(s).${first.failed ? ` ${first.failed} échec(s).` : ""}` : `Envoi lancé : ${first.sent} parti(s), ${first.left} en attente.` });
  }
  if (intent === "continue") {
    const r = await sendChunk(id.data, site);
    refresh();
    back(here, { ok: r.done ? "Envoi terminé." : `${r.sent} de plus, ${r.left} en attente.` });
  }
  if (intent === "retry") {
    const n = await retryFailed(id.data);
    if (n === 0) back(here, { erreur: "Aucun échec à relancer." });
    const r = await sendChunk(id.data, site);
    refresh();
    back(here, { ok: `${n} adresse(s) relancée(s) : ${r.sent} partie(s), ${r.failed} échec(s), ${r.left} en attente.` });
  }
  if (intent === "cancel") {
    const ok = await cancelCampaign(id.data);
    refresh();
    back(here, ok ? { ok: "Envoi arrêté. Ce qui est parti est parti." } : { erreur: "Rien à arrêter." });
  }
  if (intent === "delete") {
    const ok = await deleteDraft(id.data);
    back(ok ? "/admin/campagnes" : here, ok ? { ok: "Brouillon supprimé." } : { erreur: "Seul un brouillon se supprime." });
  }
  back(here, { erreur: "Action inconnue." });
}

export async function passwordAction(form: FormData) {
  const admin = await requireAdmin();
  const next = String(form.get("next") ?? "");
  if (next !== String(form.get("confirm") ?? "")) back("/admin/reglages", { erreur: "Les deux mots de passe ne sont pas identiques." });
  const result = await changePassword(admin.id, String(form.get("current") ?? ""), next);
  if (!result.ok) back("/admin/reglages", { erreur: result.error });
  back("/admin/reglages", { ok: "Mot de passe changé." });
}
