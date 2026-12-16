import type { Metadata } from "next";
import Link from "next/link";
import { requestAction } from "../../actions";
import { BTN_GHOST, BTN_PRIMARY, Card, Empty, Flash, PageHeader, ROW, TABLE, TD, TH, TableWrap, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { dateShort, dateTime, eur, num, share } from "@/lib/admin/format";
import { listRequests } from "@/lib/store/requests";
import { platformName } from "@/lib/track/attribution";
import { listPartners, platformLabel } from "@/lib/store/partners";
import { siteOrigin } from "@/lib/seo";

export const metadata: Metadata = { title: "Influenceurs" };

export default async function PartnersPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [partners, requests] = await Promise.all([listPartners(), listRequests()]);
  const waiting = requests.filter((r) => r.status === "new").length;
  const origin = siteOrigin();

  return (
    <>
      <PageHeader title="Influenceurs" sub="Chaque partenaire a un lien et, s'il en a, des codes promo. Ce qu'il a amené, depuis toujours.">
        <Link href="/admin/influenceurs/nouveau" className={BTN_PRIMARY}>Nouveau partenaire</Link>
      </PageHeader>
      <Flash ok={sp.ok} erreur={sp.erreur} />
      {/* Les demandes reçues par les pages /b2b et /affiliation : à lire, à répondre par e-mail, puis à marquer traitées */}
      {requests.length > 0 && (
        <Card title={`Demandes reçues${waiting > 0 ? ` · ${waiting} à traiter` : ""}`} hint="Envoyées depuis les pages Revendeurs en ligne et Programme d'affiliation du site. On y répond par e-mail." className="mb-3" flush>
          <ul className="divide-y">
            {requests.map((r) => {
              const create = `/admin/influenceurs/nouveau?nom=${encodeURIComponent(r.company ?? r.name)}&compte=${encodeURIComponent(r.handle ?? "")}&plateforme=${encodeURIComponent(r.kind === "b2b" ? "autre" : r.platform ?? "autre")}`;
              return (
                <li key={r.id} className={`flex flex-wrap items-start gap-x-6 gap-y-3 px-5 py-4 ${r.status === "done" ? "opacity-55" : ""}`}>
                  <div className="min-w-0 flex-1 basis-[22rem]">
                    <p className="flex flex-wrap items-center gap-2 text-[0.9rem]">
                      <Tag tone={r.status === "new" ? "rose" : "plain"}>{r.kind === "b2b" ? "Revendeur" : "Affiliation"}</Tag>
                      <span className="font-semibold">{r.company ?? r.name}</span>
                      {r.company && <span className="text-doux">{r.name}</span>}
                    </p>
                    <p className="mt-1 text-[0.8rem] text-discret">
                      <a href={`mailto:${r.email}`} className="underline underline-offset-2 hover:text-texte">{r.email}</a>
                      {r.handle && <> · {r.platform ? `${platformLabel(r.platform)} · ` : ""}{r.handle}</>}
                      {r.country && <> · {r.country}</>}
                      <> · {dateTime(r.created_at)}</>
                      {r.source && <> · arrivé par {platformName(r.source)}</>}
                    </p>
                    {r.message && <p className="mt-2 whitespace-pre-line text-[0.875rem] leading-relaxed text-doux">{r.message}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {r.status === "new" && <Link href={create} className={`${BTN_GHOST} !h-9 !px-3.5 !text-[0.78rem]`}>Créer le partenaire</Link>}
                    <form action={requestAction}><input type="hidden" name="id" value={r.id} />{r.status === "done" && <input type="hidden" name="intent" value="reopen" />}<button type="submit" className={`${BTN_GHOST} !h-9 !px-3.5 !text-[0.78rem]`}>{r.status === "new" ? "Marquer traitée" : "Rouvrir"}</button></form>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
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
