import type { Metadata } from "next";
import Link from "next/link";
import { campaignAction } from "../../actions";
import { BTN_DARK, BTN_GHOST, Card, Empty, Flash, INPUT, PageHeader, ROW, TABLE, TD, TH, TableWrap, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { ago, dateTime, num } from "@/lib/admin/format";
import { emailFrom, emailReady } from "@/lib/notify/email";
import { CAMPAIGN_TEMPLATES } from "@/lib/content/campaign-templates";
import { AUDIENCE_LABEL, CAMPAIGN_STATUS_LABEL, audienceCounts, listCampaigns } from "@/lib/store/campaigns";

export const metadata: Metadata = { title: "Campagnes" };

/**
 * Les campagnes d'e-mails : écrire un e-mail, le tester, l'envoyer à la liste d'attente ou aux clients, et lire ce
 * qu'il a donné. Les désinscrits ne reçoivent jamais rien ; un inscrit de la liste d'attente ne reçoit qu'une campagne.
 */
export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await requireAdmin();
  const [sp, rows, counts] = await Promise.all([searchParams, listCampaigns(), audienceCounts()]);
  const now = new Date();
  return (
    <>
      <PageHeader title="Campagnes" sub={emailReady() ? `Expéditeur : ${emailFrom()}` : "Les e-mails ne sont pas branchés : on peut écrire et prévisualiser, rien ne peut partir."} />
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card title="Toutes les campagnes" flush>
          {rows.length === 0 ? (
            <div className="px-5 pb-5"><Empty title="Aucune campagne">Commencez par un gabarit, ou par une campagne vide.</Empty></div>
          ) : (
            <TableWrap>
              <table className={TABLE}>
                <thead><tr><th className={TH}>Campagne</th><th className={TH}>Audience</th><th className={TH}>État</th><th className={`${TH} text-right`}>Envoyés</th><th className={`${TH} text-right`}>Modifiée</th></tr></thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id} className={ROW}>
                      <td className={TD}><Link href={`/admin/campagnes/${c.id}`} className="font-semibold underline-offset-4 hover:underline">{c.name}</Link><span className="block text-[0.8rem] text-doux">{c.subject || "Sans objet"}</span></td>
                      <td className={`${TD} text-doux`}>{AUDIENCE_LABEL[c.audience]}</td>
                      <td className={TD}><Tag tone={c.status === "sending" ? "rose" : "plain"}>{CAMPAIGN_STATUS_LABEL[c.status]}</Tag></td>
                      <td className={`${TD} text-right tabular-nums`}>{c.status === "draft" ? "—" : `${num(Number(c.sent))} / ${num(c.total)}`}{Number(c.failed) > 0 && <span className="block text-[0.78rem] text-[#a82424]">{num(Number(c.failed))} échec(s)</span>}</td>
                      <td className={`${TD} whitespace-nowrap text-right text-doux`} title={dateTime(c.updated_at)}>{ago(c.updated_at, now)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>

        <div className="grid gap-3">
          <Card title="Nouvelle campagne">
            <form action={campaignAction} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="intent" value="new" />
              <label className="min-w-0 flex-1"><span className="mb-1.5 block text-[0.8rem] text-doux">Nom (pour vous, jamais envoyé)</span><input name="name" maxLength={80} placeholder="Relance de février" className={INPUT} /></label>
              <button type="submit" className={BTN_DARK}>Créer</button>
            </form>
            <div className="mt-4 border-t pt-4">
              <p className="text-[0.875rem] text-doux">Ou partir d&apos;un gabarit : un brouillon prêt à compléter. <Link href="/admin/emails" className="underline underline-offset-4">Voir tous les gabarits</Link></p>
              <ul className="mt-3 space-y-2">
                {CAMPAIGN_TEMPLATES.map((t) => (
                  <li key={t.key}>
                    <form action={campaignAction} className="flex items-center justify-between gap-3">
                      <input type="hidden" name="intent" value="new-template" /><input type="hidden" name="template" value={t.key} />
                      <span className="min-w-0"><span className="block text-[0.9rem] font-semibold">{t.name}</span><span className="block text-[0.78rem] text-doux">{t.when}</span></span>
                      <button type="submit" className={`${BTN_GHOST} shrink-0`}>Utiliser</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card title="À qui on peut écrire aujourd'hui" hint="Désinscrits exclus. La liste d'attente ne compte que ceux qui n'ont pas encore reçu leur e-mail.">
            <dl className="space-y-2 text-[0.9rem]">
              {(Object.keys(AUDIENCE_LABEL) as (keyof typeof AUDIENCE_LABEL)[]).map((a) => (
                <div key={a} className="flex items-baseline justify-between gap-4"><dt className="text-doux">{AUDIENCE_LABEL[a]}</dt><dd className="font-semibold tabular-nums">{num(counts[a])}</dd></div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
