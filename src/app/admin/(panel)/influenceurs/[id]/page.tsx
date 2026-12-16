import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerAction } from "../../../actions";
import { BTN_DANGER, BTN_PRIMARY, Card, Field, Flash, INPUT, PageHeader, ROW, StatusBadge, TABLE, TD, TH, TableWrap } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { dateShort, eur } from "@/lib/admin/format";
import { siteOrigin } from "@/lib/seo";
import type { OrderStatus } from "@/lib/store/orders";
import { PLATFORMS, getPartner, listPartners, partnerOrders } from "@/lib/store/partners";
import { platformName } from "@/lib/track/attribution";

export const metadata: Metadata = { title: "Partenaire" };

export default async function PartnerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erreur?: string; nom?: string; compte?: string; plateforme?: string }> }) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const isNew = id === "nouveau";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const partner = isNew ? null : await getPartner(id);
  if (!isNew && !partner) notFound();
  const [stats, orders] = partner ? await Promise.all([listPartners().then((all) => all.find((p) => p.id === partner.id) ?? null), partnerOrders(partner.id)]) : [null, []];
  const origin = siteOrigin();
  // Depuis une demande (Influenceurs → Demandes → « Créer le partenaire ») : le nom, le compte et la plateforme arrivent déjà saisis.
  const draft = isNew ? { name: (sp.nom ?? "").slice(0, 80), handle: (sp.compte ?? "").slice(0, 120), platform: PLATFORMS.some(([k]) => k === sp.plateforme) ? sp.plateforme! : "tiktok", slug: (sp.nom ?? "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 39) } : null;

  return (
    <>
      <PageHeader title={partner ? partner.name : "Nouveau partenaire"} back={{ href: "/admin/influenceurs", label: "Influenceurs" }} sub={partner ? "Son lien, ses codes, et ce qu'il a amené." : "Un influenceur, une salle, un média : quelqu'un dont on veut suivre les ventes."} />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <form action={partnerAction} className="grid gap-4 sm:grid-cols-2">
            {partner && <input type="hidden" name="id" value={partner.id} />}
            <Field label="Nom"><input name="name" required defaultValue={partner?.name ?? draft?.name ?? ""} placeholder="Le nom de l'influenceur, de la salle" className={INPUT} /></Field>
            <Field label="Plateforme"><select name="platform" defaultValue={partner?.platform ?? draft?.platform ?? "tiktok"} className={INPUT}>{PLATFORMS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select></Field>
            <Field label="Lien" hint="Ce qui suit « ?ref= » : minuscules, chiffres, tirets."><input name="slug" required defaultValue={partner?.slug ?? draft?.slug ?? ""} placeholder="son-nom" autoCapitalize="none" className={`${INPUT} font-mono lowercase`} /></Field>
            <Field label="Compte" hint="Facultatif. Son @ ou l'adresse de sa page."><input name="handle" defaultValue={partner?.handle ?? draft?.handle ?? ""} placeholder="@soncompte" className={INPUT} /></Field>
            <Field label="Note" hint="Facultatif. Pour vous : l'accord passé, le contact." className="sm:col-span-2"><textarea name="note" rows={3} defaultValue={partner?.note ?? ""} className={`${INPUT} h-auto py-2`} /></Field>
            <label className="flex items-center gap-2.5 text-[0.875rem] sm:col-span-2"><input type="checkbox" name="isActive" defaultChecked={partner?.is_active ?? true} className="accent-[#ff2e93]" />Partenaire actif</label>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 sm:col-span-2">
              <button type="submit" className={BTN_PRIMARY}>{partner ? "Enregistrer" : "Créer le partenaire"}</button>
              {partner && <button type="submit" name="intent" value="delete" formNoValidate className={BTN_DANGER}>{(stats?.orders ?? 0) > 0 || (stats?.codes.length ?? 0) > 0 ? "Désactiver" : "Supprimer"}</button>}
            </div>
          </form>
        </Card>

        {partner && stats && (
          <div className="grid content-start gap-3">
            <Card title="Son lien" hint="À lui donner tel quel. Il peut y ajouter une page : /produits/pre-workout?ref=…">
              <p className="select-all break-all rounded-xl border bg-[#f4f3f0] px-3 py-2.5 font-mono text-[0.85rem]">{origin}/?ref={partner.slug}</p>
              <p className="mt-3 text-[0.82rem] text-doux">Ses codes promo : {stats.codes.length > 0 ? <><span className="font-mono text-texte">{stats.codes.join(", ")}</span>.</> : "aucun."} Un code se rattache à lui sur la fiche du code, dans <Link href="/admin/promos" className="underline underline-offset-2">Codes promo</Link>.</p>
            </Card>
            <Card title="Ce qu'il a amené" hint="Depuis toujours.">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
                <div><dt className="text-[0.8rem] text-doux">Visites par son lien</dt><dd className="mt-1 text-[1.5rem] font-semibold leading-none tabular-nums">{stats.visits}</dd></div>
                <div><dt className="text-[0.8rem] text-doux">Commandes</dt><dd className="mt-1 text-[1.5rem] font-semibold leading-none tabular-nums">{stats.orders}</dd><dd className="mt-1.5 text-[0.76rem] text-discret">dont {stats.code_orders} avec un code</dd></div>
                <div><dt className="text-[0.8rem] text-doux">Ventes</dt><dd className="mt-1 text-[1.5rem] font-semibold leading-none tabular-nums">{eur(stats.revenue_cents, true)}</dd><dd className="mt-1.5 text-[0.76rem] text-discret">Payé par les clients, remboursements déduits.</dd></div>
                <div><dt className="text-[0.8rem] text-doux">Remise donnée</dt><dd className="mt-1 text-[1.5rem] font-semibold leading-none tabular-nums">{eur(stats.discount_cents, true)}</dd></div>
              </dl>
            </Card>
          </div>
        )}
      </div>

      {partner && (
        <Card title="Ses commandes" className="mt-3" flush>
          <TableWrap>
            <table className={TABLE}>
              <thead><tr><th className={TH}>Commande</th><th className={TH}>Date</th><th className={TH}>État</th><th className={TH}>Arrivée par</th><th className={TH}>Code</th><th className={`${TH} text-right`}>Total</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className={ROW}>
                    <td className={TD}><Link href={`/admin/commandes/${o.id}`} className="font-medium hover:underline">{o.reference}</Link></td>
                    <td className={`${TD} whitespace-nowrap`}>{dateShort(o.paid_at)}</td>
                    <td className={TD}><StatusBadge status={o.status as OrderStatus} /></td>
                    <td className={TD}>{platformName(o.source)}</td>
                    <td className={`${TD} font-mono text-[0.82rem]`}>{o.promo_code ?? "—"}</td>
                    <td className={`${TD} text-right font-medium tabular-nums`}>{eur(o.total_cents - o.refund_cents)}</td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td className={`${TD} text-doux`} colSpan={6}>Aucune commande pour l&apos;instant.</td></tr>}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      )}
    </>
  );
}
