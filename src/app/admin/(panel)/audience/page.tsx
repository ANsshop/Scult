import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/admin/LiveRefresh";
import { VisitsChart } from "@/components/admin/VisitsChart";
import { WorldMap } from "@/components/admin/WorldMap";
import { Card, Delta, PageHeader, ROW, Split, Stat, TABLE, TD, TH, TableWrap, Tabs, Tag } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { countryName, eur, flag, num, pct, share, span } from "@/lib/admin/format";
import { getAudience, type SourceRow } from "@/lib/store/audience";
import { listPartners, platformLabel } from "@/lib/store/partners";
import { PERIODS, change } from "@/lib/store/stats";
import { paymentName, platformName } from "@/lib/track/attribution";

export const metadata: Metadata = { title: "Audience" };
export const dynamic = "force-dynamic";

const DEVICES: Record<string, string> = { mobile: "Téléphone", desktop: "Ordinateur" };

/** Une étape de l'entonnoir : sa barre, sa valeur, et ce qu'elle garde de l'étape d'avant. */
function Step({ label, value, max, from }: { label: string; value: number; max: number; from: number | null }) {
  const width = max > 0 ? Math.max(value > 0 ? 1 : 0, (value / max) * 100) : 0;
  return (
    <li className="grid grid-cols-[8.5rem_1fr] items-center gap-x-4 gap-y-1 sm:grid-cols-[10rem_1fr_7.5rem]">
      <span className="text-[0.85rem]">{label}</span>
      <span className="flex items-center gap-3">
        <span className="h-3 rounded-r-[4px] bg-rose" style={{ width: `${width}%`, minWidth: value > 0 ? 3 : 0 }} />
        <span className="shrink-0 text-[0.9rem] font-semibold tabular-nums">{num(value)}</span>
      </span>
      <span className="col-start-2 text-[0.78rem] text-discret sm:col-start-3 sm:text-right">{from === null ? "" : `${share(value, from)} de l'étape d'avant`}</span>
    </li>
  );
}

/**
 * Le tableau commun des provenances : visites (et leur part du total), commandes, taux d'achat, ventes.
 * `carts` ajoute la part des visites qui mettent au panier ; `compact` retire le taux d'achat (cartes étroites).
 */
function Breakdown({ rows, total, head, name, carts = false, compact = false }: { rows: SourceRow[]; total: number; head: string; name: (key: string | null) => React.ReactNode; carts?: boolean; compact?: boolean }) {
  const NUM = `${TD} whitespace-nowrap text-right tabular-nums`;
  return (
    <TableWrap>
      <table className={TABLE}>
        <thead>
          <tr>
            <th className={TH}>{head}</th><th className={`${TH} text-right`}>Visites</th>
            {carts && <th className={`${TH} text-right`}>Ajout au panier</th>}
            <th className={`${TH} text-right`}>Commandes</th>{!compact && <th className={`${TH} text-right`}>Taux d&apos;achat</th>}<th className={`${TH} text-right`}>Ventes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key ?? "—"} className={ROW}>
              <td className={TD}>{name(r.key)}</td>
              <td className={NUM}>{num(r.visits)}<span className="block text-[0.76rem] text-discret">{share(r.visits, total, 0)}</span></td>
              {carts && <td className={NUM}>{share(r.carts, r.visits)}</td>}
              <td className={NUM}>{num(r.orders)}</td>
              {!compact && <td className={`${NUM} font-medium`}>{r.key === null ? "—" : share(r.orders, r.visits)}</td>}
              <td className={NUM}>{eur(r.revenue, true)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td className={`${TD} text-doux`} colSpan={4 + (carts ? 1 : 0) + (compact ? 0 : 1)}>Rien sur la période.</td></tr>}
        </tbody>
      </table>
    </TableWrap>
  );
}

export default async function AudiencePage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  await requireAdmin();
  const { periode } = await searchParams;
  const a = await getAudience(periode);
  const partners = await listPartners(a.period.from, a.period.to);
  const { cur, prev, orders, prevOrders, fun, period } = a;

  const buy = cur.visits > 0 ? orders.orders / cur.visits : null;
  const prevBuy = prev.visits > 0 ? prevOrders.orders / prev.visits : null;
  const click = fun.productViews > 0 ? orders.orders / fun.productViews : null;
  const prevClick = a.prevFun.productViews > 0 ? prevOrders.orders / a.prevFun.productViews : null;
  const repeat = a.loyalty.customers > 0 ? a.loyalty.repeaters / a.loyalty.customers : null;
  const perDay = cur.visits / a.elapsedDays;
  const device = (id: string) => a.devices.find((d) => d.key === id) ?? { key: id, visits: 0, carts: 0, orders: 0, revenue: 0 };
  const mobile = device("mobile"), desktop = device("desktop");
  const shade = Object.fromEntries(a.countries.filter((c) => c.key && c.visits > 0).map((c) => [c.key!, c.visits]));
  const dots = Object.fromEntries(a.liveCountries.filter((c) => c.key).map((c) => [c.key!, c.n]));
  const activePartners = partners.filter((p) => p.visits > 0 || p.orders > 0);

  return (
    <>
      <PageHeader title="Audience" sub={<>Qui est sur le site, d&apos;où il vient, et ce qu&apos;il achète. {period.label}, {period.compare}.</>}>
        <Tabs current={period.id} items={PERIODS.map((p) => ({ id: p.id, label: p.label, href: p.id === "30j" ? "/admin/audience" : `/admin/audience?periode=${p.id}` }))} />
      </PageHeader>

      {/* En direct : les visiteurs en ligne, sur la carte et en liste */}
      <Card title="En direct" hint="Un visiteur est en ligne s'il a donné signe de vie depuis moins de 2 minutes." action={<LiveRefresh at={a.now.getTime()} />}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <p className="flex items-baseline gap-3">
              <span className="text-[clamp(2.6rem,5vw,3.5rem)] font-semibold leading-none tracking-tight tabular-nums">{num(a.live.length)}</span>
              <span className="text-[0.9rem] text-doux">visiteur{a.live.length > 1 ? "s" : ""} en ligne · {num(a.recent)} sur les 30 dernières minutes</span>
            </p>
            <div className="mt-4">
              <WorldMap shade={shade} dots={dots} label={`Carte du monde : ${a.live.length} visiteur${a.live.length > 1 ? "s" : ""} en ligne, et les visites de la période par pays. Le détail est dans les tableaux.`} />
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.78rem] text-doux">
              <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-rose ring-2 ring-white" />En ligne maintenant</li>
              <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-6 rounded-[2px]" style={{ background: "linear-gradient(90deg, color-mix(in srgb, #ff2e93 22%, white), #ff2e93)" }} />Visites de la période, du moins au plus</li>
            </ul>
          </div>
          <div className="min-w-0">
            {a.live.length === 0 ? (
              <p className="text-[0.875rem] text-doux">Personne en ligne pour l&apos;instant. La liste se met à jour toute seule.</p>
            ) : (
              <ul className="max-h-[26rem] divide-y overflow-auto rounded-xl border">
                {a.live.map((v) => (
                  <li key={v.session_id} className="flex items-start gap-3 px-3.5 py-2.5 text-[0.85rem]">
                    <span aria-hidden className="mt-0.5 text-[1.05rem] leading-none">{flag(v.country) || "🌐"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{v.path ?? "/"}</span>
                      <span className="block truncate text-[0.76rem] text-discret">{countryName(v.country)} · {platformName(v.source)}{v.ref ? ` · lien ${v.ref}` : ""} · {v.device ? DEVICES[v.device] : "Appareil inconnu"}</span>
                    </span>
                    <span className="shrink-0 text-right text-[0.76rem] text-discret">
                      {v.in_cart && <Tag tone="rose">panier</Tag>}
                      <span className="mt-0.5 block tabular-nums">{span(a.now.getTime() - new Date(v.started_at).getTime())} · {num(v.pages)} page{v.pages > 1 ? "s" : ""}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Card>

      {/* Les cinq chiffres de la période */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Visites" value={num(cur.visits)} delta={<Delta value={change(cur.visits, prev.visits)} />} note={`${num(perDay, perDay < 10 ? 1 : 0)} par jour en moyenne.`} />
        <Stat label="Taux d'achat" value={buy === null ? "—" : pct(buy, 2)} delta={buy !== null && prevBuy !== null ? <Delta value={(buy - prevBuy) * 100} suffix=" pt" /> : undefined} note={buy === null ? "Pas encore de visite mesurée." : `${num(orders.orders)} commandes pour ${num(cur.visits)} visites.`} />
        <Stat label="Clic → achat" value={click === null ? "—" : pct(click, 1)} delta={click !== null && prevClick !== null ? <Delta value={(click - prevClick) * 100} suffix=" pt" /> : undefined} note={click === null ? "Aucune fiche produit vue." : `Commandes pour ${num(fun.productViews)} visiteurs qui ont ouvert la fiche produit.`} />
        <Stat label="Taux de réachat" value={repeat === null ? "—" : pct(repeat, 0)} note={repeat === null ? "Aucun client pour l'instant." : `${num(a.loyalty.repeaters)} clients sur ${num(a.loyalty.customers)} ont recommandé, depuis l'ouverture. Sur la période : ${share(a.split.repeat_orders, a.split.first_orders + a.split.repeat_orders, 0)} des commandes sont des réachats.`} />
        <Stat label="Une seule page" value={share(cur.single, cur.visits, 0)} delta={cur.visits > 0 && prev.visits > 0 ? <Delta value={(cur.single / cur.visits - prev.single / prev.visits) * 100} suffix=" pt" goodWhenUp={false} /> : undefined} note={cur.visits > 0 ? `Visites reparties sans ouvrir une deuxième page. ${num(cur.pages / cur.visits, 1)} pages par visite.` : "Pas encore de visite mesurée."} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[2fr_1fr]">
        <Card title={period.unit === "hour" ? "Visites par heure" : "Visites par jour"} hint="À l'heure de Paris. Survolez un jour pour ses commandes et son taux d'achat.">
          {cur.visits > 0 ? <VisitsChart points={a.days} unit={period.unit} /> : <p className="text-[0.875rem] text-doux">Aucune visite mesurée sur la période.</p>}
        </Card>

        <Card title="Téléphone ou ordinateur" hint="Qui visite, et qui achète.">
          <Split label="Visites par appareil" parts={[{ name: "Téléphone", value: mobile.visits, display: share(mobile.visits, mobile.visits + desktop.visits, 0) }, { name: "Ordinateur", value: desktop.visits, display: share(desktop.visits, mobile.visits + desktop.visits, 0) }]} />
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-5">
            {[mobile, desktop].map((d) => (
              <div key={d.key}>
                <dt className="text-[0.8rem] text-doux">Taux d&apos;achat {d.key === "mobile" ? "téléphone" : "ordinateur"}</dt>
                <dd className="mt-1 text-[1.5rem] font-semibold leading-none tabular-nums">{share(d.orders, d.visits, 2)}</dd>
                <dd className="mt-1.5 text-[0.76rem] text-discret">{num(d.orders)} commande{d.orders > 1 ? "s" : ""} pour {num(d.visits)} visites · {eur(d.revenue, true)}</dd>
              </div>
            ))}
          </dl>
          {a.untracked > 0 && <p className="mt-4 border-t pt-4 text-[0.78rem] text-discret">{num(a.untracked)} commande{a.untracked > 1 ? "s" : ""} de la période sans provenance connue (passée{a.untracked > 1 ? "s" : ""} avant le suivi, ou navigateur qui le refuse) : non comptée{a.untracked > 1 ? "s" : ""} ici.</p>}
        </Card>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Plateformes" hint="D'où viennent les visites, et ce que chaque plateforme achète." flush>
          <Breakdown rows={a.sources} total={cur.visits} head="Plateforme" carts name={(k) => (k === null ? <span className="text-doux">Non suivie</span> : platformName(k))} />
        </Card>
        <Card title="Du visiteur à la commande" hint="Où les visiteurs s'arrêtent, sur la période.">
          {fun.sessions > 0 ? (
            <ul className="space-y-3.5">
              <Step label="Visites" value={fun.sessions} max={fun.sessions} from={null} />
              <Step label="Fiche produit vue" value={fun.productViews} max={fun.sessions} from={fun.sessions} />
              <Step label="Ajout au panier" value={fun.carts} max={fun.sessions} from={fun.productViews} />
              <Step label="Passage en caisse" value={fun.checkouts} max={fun.sessions} from={fun.carts} />
              <Step label="Commande payée" value={orders.orders} max={fun.sessions} from={fun.checkouts} />
            </ul>
          ) : (
            <p className="text-[0.875rem] text-doux">Aucune visite mesurée sur la période.</p>
          )}
        </Card>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Pays" hint="Le pays d'où arrive la visite ; pour une commande sans visite connue, le pays de livraison." flush>
          <Breakdown rows={a.countries} total={cur.visits} head="Pays" name={(k) => <><span aria-hidden className="mr-2">{flag(k)}</span>{countryName(k)}</>} />
        </Card>
        <div className="grid content-start gap-3">
          <Card title="Moyens de paiement" hint="Avec quoi les clients ont payé, lu chez Stripe." flush>
            <TableWrap>
              <table className={TABLE}>
                <thead><tr><th className={TH}>Moyen</th><th className={`${TH} text-right`}>Commandes</th><th className={`${TH} text-right`}>Part</th><th className={`${TH} text-right`}>Ventes</th></tr></thead>
                <tbody>
                  {a.payments.map((p) => (
                    <tr key={`${p.key}-${p.brand}`} className={ROW}>
                      <td className={TD}>{paymentName(p.key)}{p.brand && <span className="block text-[0.76rem] capitalize text-discret">{p.brand}</span>}</td>
                      <td className={`${TD} text-right tabular-nums`}>{num(p.orders)}</td>
                      <td className={`${TD} whitespace-nowrap text-right tabular-nums text-doux`}>{share(p.orders, orders.orders, 0)}</td>
                      <td className={`${TD} text-right tabular-nums`}>{eur(p.revenue, true)}</td>
                    </tr>
                  ))}
                  {a.payments.length === 0 && <tr><td className={`${TD} text-doux`} colSpan={4}>Aucune commande sur la période.</td></tr>}
                </tbody>
              </table>
            </TableWrap>
          </Card>
          <Card title="Pages d'arrivée" hint="La première page vue." flush>
            <TableWrap>
              <table className={TABLE}>
                <tbody>
                  {a.landings.map((l) => <tr key={l.key} className={ROW}><td className={`${TD} max-w-[16rem] truncate font-mono text-[0.8rem]`}>{l.key}</td><td className={`${TD} text-right tabular-nums`}>{num(l.visits)}</td><td className={`${TD} whitespace-nowrap text-right tabular-nums text-doux`}>{share(l.visits, cur.visits, 0)}</td></tr>)}
                  {a.landings.length === 0 && <tr><td className={`${TD} text-doux`}>Aucune visite sur la période.</td></tr>}
                </tbody>
              </table>
            </TableWrap>
          </Card>
        </div>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Influenceurs et partenaires" hint="Les visites arrivées par leur lien, les commandes passées avec leur code ou par leur lien." action={<Link href="/admin/influenceurs" className="text-[0.78rem] text-doux underline underline-offset-4 hover:text-texte">Gérer</Link>} flush>
          <TableWrap>
            <table className={TABLE}>
              <thead><tr><th className={TH}>Partenaire</th><th className={`${TH} text-right`}>Visites</th><th className={`${TH} text-right`}>Commandes</th><th className={`${TH} text-right`}>Ventes</th><th className={`${TH} text-right`}>Remise donnée</th></tr></thead>
              <tbody>
                {activePartners.map((p) => (
                  <tr key={p.id} className={ROW}>
                    <td className={TD}><Link href={`/admin/influenceurs/${p.id}`} className="font-medium hover:underline">{p.name}</Link><span className="block text-[0.76rem] text-discret">{platformLabel(p.platform)}{p.codes.length > 0 && <> · <span className="font-mono">{p.codes.join(", ")}</span></>}</span></td>
                    <td className={`${TD} text-right tabular-nums`}>{num(p.visits)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{num(p.orders)}</td>
                    <td className={`${TD} text-right font-medium tabular-nums`}>{eur(p.revenue_cents, true)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{eur(p.discount_cents, true)}</td>
                  </tr>
                ))}
                {activePartners.length === 0 && <tr><td className={`${TD} text-doux`} colSpan={5}>{partners.length === 0 ? <>Aucun partenaire pour l&apos;instant. <Link href="/admin/influenceurs/nouveau" className="underline underline-offset-2">Ajoutez-en un</Link> pour suivre son lien et son code.</> : "Aucune visite ni commande par un partenaire sur la période."}</td></tr>}
              </tbody>
            </table>
          </TableWrap>
        </Card>
        <Card title="Campagnes" hint="Les liens étiquetés (utm_campaign), par plateforme." flush>
          <Breakdown rows={a.campaigns} total={cur.visits} head="Campagne" compact name={(k) => <span className="break-all font-mono text-[0.8rem]">{k}</span>} />
        </Card>
      </div>

      <p className="mt-4 max-w-3xl text-[0.8rem] leading-relaxed text-discret">
        Une visite est un onglet ouvert sur le site ; elle est comptée sans cookie ni adresse IP gardée, et pas du tout si le navigateur demande à ne pas être suivi : les chiffres sont donc un peu en dessous de la réalité. Le pays est déduit de la connexion à l&apos;arrivée, au pays près. Une commande est rattachée à la visite qui l&apos;a payée.
      </p>
    </>
  );
}
