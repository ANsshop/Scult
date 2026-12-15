import type { Metadata } from "next";
import Link from "next/link";
import { BTN_PRIMARY, Card, Empty, Flash, PageHeader, ROW, TABLE, TD, TH, TableWrap, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { dateShort, eur, num, share } from "@/lib/admin/format";
import { listPartners, platformLabel } from "@/lib/store/partners";
import { siteOrigin } from "@/lib/seo";

export const metadata: Metadata = { title: "Influenceurs" };

export default async function PartnersPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const partners = await listPartners();
  const origin = siteOrigin();

  return (
    <>
      <PageHeader title="Influenceurs" sub="Chaque partenaire a un lien et, s'il en a, des codes promo. Ce qu'il a amené, depuis toujours.">
        <Link href="/admin/influenceurs/nouveau" className={BTN_PRIMARY}>Nouveau partenaire</Link>
      </PageHeader>
      <Flash ok={sp.ok} erreur={sp.erreur} />
      <Card flush className="[&>div]:pt-0">
        {partners.length === 0 ? (
          <Empty title="Aucun partenaire.">Ajoutez un influenceur, une salle ou un média : vous aurez son lien à lui donner, et ses commandes à part.</Empty>
        ) : (
          <TableWrap>
            <table className={TABLE}>
              <thead><tr><th className={TH}>Partenaire</th><th className={TH}>Lien et codes</th><th className={`${TH} text-right`}>Visites</th><th className={`${TH} text-right`}>Commandes</th><th className={`${TH} text-right`}>Taux d&apos;achat</th><th className={`${TH} text-right`}>Ventes</th><th className={`${TH} text-right`}>Remise donnée</th></tr></thead>
              <tbody>
                {partners.map((p) => (
                  <tr key={p.id} className={ROW}>
                    <td className={TD}>
                      <Link href={`/admin/influenceurs/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>{!p.is_active && <span className="ml-2"><Tag>inactif</Tag></span>}
                      <span className="block text-[0.76rem] text-discret">{platformLabel(p.platform)}{p.handle ? ` · ${p.handle}` : ""}</span>
                    </td>
                    <td className={TD}>
                      <span className="block select-all font-mono text-[0.78rem]">{origin}/?ref={p.slug}</span>
                      <span className="block text-[0.76rem] text-discret">{p.codes.length > 0 ? <>Codes : <span className="font-mono">{p.codes.join(", ")}</span></> : "Aucun code promo"}</span>
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{num(p.visits)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{num(p.orders)}{p.last_order_at && <span className="block text-[0.76rem] text-discret">dernière le {dateShort(p.last_order_at)}</span>}</td>
                    <td className={`${TD} text-right tabular-nums`}>{share(p.orders - p.code_orders, p.visits)}</td>
                    <td className={`${TD} text-right font-medium tabular-nums`}>{eur(p.revenue_cents, true)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{eur(p.discount_cents, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
      <p className="mt-3 max-w-3xl text-[0.8rem] leading-relaxed text-discret">
        Une commande revient à un partenaire si elle est passée avec un de ses codes promo ; sinon, si la visite qui l&apos;a payée est arrivée par son lien. Le taux d&apos;achat compare les commandes arrivées par le lien (sans code) aux visites du lien. Un visiteur arrivé par le lien qui revient un autre jour sans le lien n&apos;est pas reconnu : le code promo, lui, suit toujours.
      </p>
    </>
  );
}
