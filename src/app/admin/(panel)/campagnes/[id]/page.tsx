import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { campaignAction } from "../../../actions";
import { AutoContinue } from "@/components/admin/AutoContinue";
import { BTN_DANGER, BTN_DARK, BTN_GHOST, BTN_PRIMARY, Card, Field, Flash, INPUT, Meter, PageHeader, Stat, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { country, dateTime, num, share } from "@/lib/admin/format";
import { SAMPLE_VARS, campaignEmail } from "@/lib/notify/campaign";
import { CAMPAIGN_VISUALS, campaignVisual, type CampaignVisual } from "@/lib/notify/templates";
import { emailReady } from "@/lib/notify/email";
import { siteOrigin } from "@/lib/seo";
import { PRIZES, type Prize } from "@/lib/content/ticket";
import { AUDIENCE_LABEL, CAMPAIGN_STATUS_LABEL, LAST_LABEL, ORDERS_LABEL, audienceCount, audienceCounts, campaignStats, cleanFilters, customerCountries, describeFilters, getCampaign, missing, type Audience } from "@/lib/store/campaigns";

export const metadata: Metadata = { title: "Campagne" };
const AREA = "w-full rounded-xl border border-texte/25 bg-white px-3 py-2.5 text-[0.9rem] leading-relaxed outline-none transition-colors placeholder:text-discret focus:border-texte";

/**
 * Une campagne. Brouillon : on écrit à gauche, on lit l'e-mail à droite tel qu'il arrivera, on s'en envoie un
 * test, puis on lance. Partie : ses chiffres, la suite de l'envoi, les échecs à relancer.
 */
export default async function CampaignPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCampaign(id);
  if (!c) notFound();
  const [sp, counts, stats, reach, countries] = await Promise.all([searchParams, audienceCounts(), campaignStats(c), audienceCount(c.audience, c.filters), customerCountries()]);
  const site = siteOrigin();
  // Gagnants du ticket : l'aperçu montre un code et un lot d'exemple à la place de {code} et {lot}.
  const preview = campaignEmail(c, site, "#", c.audience === "tickets" ? SAMPLE_VARS : undefined);
  const f = cleanFilters(c.filters);
  const filtered = describeFilters(c.audience, c.filters);
  const draft = c.status === "draft";
  const lacks = missing(c);
  const sentRatio = c.total > 0 ? stats.sent / c.total : 0;

  return (
    <>
      <PageHeader title={c.name} back={{ href: "/admin/campagnes", label: "Campagnes" }} sub={<><Tag tone={c.status === "sending" ? "rose" : "plain"}>{CAMPAIGN_STATUS_LABEL[c.status]}</Tag> <span className="ml-2">{AUDIENCE_LABEL[c.audience]}{c.started_at ? ` · lancée le ${dateTime(c.started_at)}` : ""}</span></>} />
      <Flash ok={sp.ok} erreur={sp.erreur} />

      {!draft && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <Stat hero label="Envoyés" value={`${num(stats.sent)} / ${num(c.total)}`} note={<Meter ratio={sentRatio} label={`${Math.round(sentRatio * 100)} % des destinataires`} />} />
            <Stat label="En attente" value={num(stats.left)} />
            <Stat label="Échecs" value={num(stats.failed)} note={c.total > 0 && stats.failed > 0 ? `${share(stats.failed, c.total)} des destinataires` : undefined} />
            <Stat label="Désinscrits" value={num(stats.optouts)} note={stats.sent > 0 ? `${share(stats.optouts, stats.sent)} de ceux qui l'ont reçue` : undefined} />
            <Stat label="Visites amenées" value={num(stats.visits)} note={stats.sent > 0 ? `${share(stats.visits, stats.sent)} des envois · provenance « ${c.ref} »` : `provenance « ${c.ref} »`} />
          </div>
          {(c.status === "sending" || stats.failed > 0) && (
            <Card className="mt-3" title={c.status === "sending" ? "L'envoi est en cours" : "Des envois ont échoué"} hint={c.status === "sending" ? "Il avance par lots de 50 tant que cette page reste ouverte. Page fermée, il s'arrête là où il en est et reprend avec « Continuer l'envoi »." : undefined}>
              <div className="flex flex-wrap gap-2">
                {c.status === "sending" && stats.left > 0 && <AutoContinue action={campaignAction} id={c.id} className={BTN_DARK} />}
                {stats.failed > 0 && <form action={campaignAction}><input type="hidden" name="intent" value="retry" /><input type="hidden" name="id" value={c.id} /><button type="submit" className={BTN_GHOST}>Relancer les {num(stats.failed)} échec(s)</button></form>}
                {c.status === "sending" && <form action={campaignAction}><input type="hidden" name="intent" value="cancel" /><input type="hidden" name="id" value={c.id} /><button type="submit" className={BTN_DANGER}>Arrêter l&apos;envoi</button></form>}
              </div>
              {stats.errors.length > 0 && (
                <ul className="mt-4 space-y-1 text-[0.85rem] text-doux">
                  {stats.errors.map((e) => <li key={e.error}><span className="tabular-nums text-texte">{num(e.n)}</span> · {e.error}</li>)}
                </ul>
              )}
            </Card>
          )}
        </>
      )}

      <div className={`grid items-start gap-3 xl:grid-cols-2 ${draft ? "" : "mt-3"}`}>
        <div className="grid gap-3">
          <Card title={draft ? "L'e-mail" : "L'e-mail envoyé"} hint={draft ? "Une ligne vide sépare deux paragraphes. **Deux étoiles** mettent en gras." : "Une campagne partie ne se modifie plus."}>
            <form action={campaignAction} className="space-y-4" id="campagne">
              <input type="hidden" name="id" value={c.id} />
              <fieldset disabled={!draft} className="space-y-4 disabled:opacity-70">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nom" hint="Pour vous, jamais envoyé."><input name="name" required maxLength={80} defaultValue={c.name} className={INPUT} /></Field>
                  <Field label="Audience" hint="Figée au moment de l'envoi.">
                    <select name="audience" defaultValue={c.audience} className={INPUT}>
                      {(Object.keys(AUDIENCE_LABEL) as Audience[]).map((a) => <option key={a} value={a}>{AUDIENCE_LABEL[a]} ({num(counts[a])})</option>)}
                    </select>
                  </Field>
                </div>
                {/* Les filtres : ceux des clients ne jouent que pour l'audience « Clients », ceux du ticket que pour ses gagnants */}
                <div className="rounded-xl border p-4">
                  <p className="text-[0.85rem] font-semibold">Filtres {filtered ? <span className="font-normal text-doux">· {filtered}</span> : <span className="font-normal text-doux">· aucun</span>}</p>
                  <p className="mt-1 text-[0.8rem] text-doux">Avec ces réglages enregistrés : <strong className="font-semibold text-texte tabular-nums">{num(reach)}</strong> adresse(s) aujourd&apos;hui.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Clients · commandes">
                      <select name="f_orders" defaultValue={f.orders ?? ""} className={INPUT}><option value="">Tous</option>{(Object.keys(ORDERS_LABEL) as (keyof typeof ORDERS_LABEL)[]).map((k) => <option key={k} value={k}>{ORDERS_LABEL[k]}</option>)}</select>
                    </Field>
                    <Field label="Clients · dernière commande">
                      <select name="f_last" defaultValue={f.last ?? ""} className={INPUT}><option value="">Peu importe</option>{(Object.keys(LAST_LABEL) as (keyof typeof LAST_LABEL)[]).map((k) => <option key={k} value={k}>{LAST_LABEL[k]}</option>)}</select>
                    </Field>
                    <Field label="Clients · pays de livraison">
                      <select name="f_country" defaultValue={f.country ?? ""} className={INPUT}><option value="">Tous les pays</option>{countries.map((k) => <option key={k} value={k}>{country(k)}</option>)}</select>
                    </Field>
                    <Field label="Clients · dépensé au moins (€)"><input name="f_min" inputMode="decimal" defaultValue={f.minSpentCents ? String(f.minSpentCents / 100) : ""} placeholder="100" className={INPUT} /></Field>
                    <Field label="Ticket · lot gagné">
                      <select name="f_prize" defaultValue={f.prize ?? ""} className={INPUT}><option value="">Tous les lots</option>{(Object.keys(PRIZES) as Prize[]).map((k) => <option key={k} value={k}>{PRIZES[k].big}</option>)}</select>
                    </Field>
                    <label className="flex items-center gap-2.5 self-end pb-2.5 text-[0.9rem]"><input type="checkbox" name="f_unused" value="1" defaultChecked={Boolean(f.unused)} className="h-4 w-4 accent-[#ff2e93]" />Ticket · code pas encore utilisé</label>
                  </div>
                  <p className="mt-3 text-[0.8rem] text-doux">Pour les gagnants du ticket, écrivez <code>{"{code}"}</code> et <code>{"{lot}"}</code> dans le texte : chacun reçoit les siens. <code>{"{coupon}"}</code>, seul sur sa ligne, met les deux dans le coupon de l&apos;e-mail du ticket.</p>
                </div>
                <Field label="Objet"><input name="subject" maxLength={150} defaultValue={c.subject} className={INPUT} /></Field>
                <Field label="Ligne d'aperçu" hint="Ce que la boîte de réception montre après l'objet. Vide : le début du texte."><input name="preheader" maxLength={200} defaultValue={c.preheader} className={INPUT} /></Field>
                <Field label="Visuel" hint="L'image sous le logo, au-dessus du titre.">
                  <select name="visual" defaultValue={campaignVisual(c.visual)} className={INPUT}>{(Object.keys(CAMPAIGN_VISUALS) as CampaignVisual[]).map((k) => <option key={k} value={k}>{CAMPAIGN_VISUALS[k].label}</option>)}</select>
                </Field>
                <Field label="Titre"><input name="title" maxLength={150} defaultValue={c.title} className={INPUT} /></Field>
                <Field label="Texte"><textarea name="body" rows={9} maxLength={8000} defaultValue={c.body} className={AREA} /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Texte du bouton" hint="Vide : pas de bouton."><input name="cta_label" maxLength={60} defaultValue={c.cta_label} className={INPUT} /></Field>
                  <Field label="Lien du bouton" hint={`La provenance « ${c.ref} » y est ajoutée.`}><input name="cta_url" type="url" maxLength={400} defaultValue={c.cta_url} placeholder={`${site}/produits/pre-workout`} className={INPUT} /></Field>
                </div>
              </fieldset>
              {draft && <button type="submit" name="intent" value="save" className={BTN_DARK}>Enregistrer le brouillon</button>}
            </form>
          </Card>

          {draft && (
            <>
              <Card title="S'envoyer un test" hint="Enregistre d'abord ce qui est à l'écran. L'objet est précédé de [TEST].">
                <div className="flex flex-wrap items-end gap-2">
                  <label className="min-w-0 flex-1"><span className="mb-1.5 block text-[0.8rem] text-doux">Adresse</span><input form="campagne" name="to" type="email" defaultValue={admin.email} className={INPUT} /></label>
                  <button form="campagne" type="submit" name="intent" value="test" className={BTN_GHOST} disabled={!emailReady()}>Envoyer le test</button>
                </div>
                {!emailReady() && <p className="mt-3 text-[0.85rem] text-doux">Les e-mails ne sont pas branchés (clé Resend et adresse d&apos;expédition) : ni test ni envoi pour l&apos;instant.</p>}
              </Card>

              <Card title="Envoyer la campagne" hint={`${AUDIENCE_LABEL[c.audience]}${filtered ? ` · ${filtered}` : ""} : ${num(reach)} adresse(s) aujourd'hui.`}>
                {lacks.length > 0 && <p className="mb-3 text-[0.875rem] text-[#a82424]">Il manque {lacks.join(", ")}.</p>}
                {(c.audience === "waitlist" || c.audience === "all") && <p className="mb-3 text-[0.875rem] text-doux">Le formulaire de la liste d&apos;attente promet <strong className="font-semibold text-texte">un seul e-mail</strong>, celui de la sortie : chaque inscrit ne recevra que cette campagne, il ne sera plus dans l&apos;audience ensuite.</p>}
                <label className="flex items-start gap-3 text-[0.9rem]">
                  <input form="campagne" type="checkbox" name="confirm" value="1" className="mt-1 h-4 w-4 accent-[#ff2e93]" />
                  <span>J&apos;ai relu l&apos;e-mail et je l&apos;envoie à {num(reach)} adresse(s). Un e-mail parti ne se rattrape pas.</span>
                </label>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button form="campagne" type="submit" name="intent" value="launch" className={BTN_PRIMARY} disabled={!emailReady() || lacks.length > 0 || reach === 0}>Envoyer maintenant</button>
                  <form action={campaignAction}><input type="hidden" name="intent" value="delete" /><input type="hidden" name="id" value={c.id} /><button type="submit" className={BTN_DANGER}>Supprimer le brouillon</button></form>
                </div>
              </Card>
            </>
          )}
        </div>

        <Card title="Aperçu" hint={<>Objet : <strong className="font-semibold text-texte">{preview.subject || "(vide)"}</strong></>} flush>
          <iframe title="Aperçu de l'e-mail" srcDoc={preview.html} sandbox="" className="block h-[46rem] w-full border-0 bg-[#f4f3f0]" />
        </Card>
      </div>
    </>
  );
}
