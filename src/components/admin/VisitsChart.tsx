"use client";

import { useEffect, useRef, useState } from "react";

export type VisitPoint = { label: string; visits: number; orders: number };

const INK = { text: "#0b0b0b", soft: "#52514e", muted: "#898781", line: "#e1e0d9" };
const ROSE = "#ff2e93";
const H = 240;
const PAD = { top: 12, right: 8, bottom: 26, left: 40 };
const num = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
const rate = (orders: number, visits: number) => (visits > 0 ? `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format((orders / visits) * 100)} %` : "—");

/** Une graduation « ronde » au-dessus du maximum, en quatre pas entiers. */
function niceMax(max: number): number {
  if (max <= 4) return 4;
  const step = max / 4;
  const pow = 10 ** Math.floor(Math.log10(step));
  return [1, 2, 2.5, 5, 10].find((m) => m * pow >= step)! * pow * 4;
}

/**
 * Les visites dans le temps : une colonne rose par jour (ou par heure). Au survol ou au clavier, une bulle donne
 * les visites, les commandes et le taux d'achat du jour ; le tableau sous le graphique donne tout, sans survol.
 * Une seule série, une seule échelle : les commandes ne sont pas tracées (elles n'ont pas la même unité), elles
 * sont dans la bulle et dans le tableau.
 */
export function VisitsChart({ points, unit }: { points: VisitPoint[]; unit: "hour" | "day" }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const plotW = width - PAD.left - PAD.right, plotH = H - PAD.top - PAD.bottom;
  const max = niceMax(Math.max(...points.map((p) => p.visits), 0));
  const slot = plotW / Math.max(n, 1);
  const bar = Math.max(2, Math.min(24, slot - 2));
  const x = (i: number) => PAD.left + slot * i + slot / 2;
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 70))));
  const hit = active !== null ? points[active] : null;

  return (
    <div>
      <div ref={box} className="relative w-full min-w-0" onPointerLeave={() => setActive(null)}>
        {width === 0 && <div style={{ height: H }} />}
        {width > 0 && <svg width={width} height={H} role="img" aria-label={`Visites par ${unit === "hour" ? "heure" : "jour"}. Le détail est dans le tableau ci-dessous.`} className="block max-w-full">
          {[0, 1, 2, 3, 4].map((k) => (max / 4) * k).map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={INK.line} strokeWidth="1" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill={INK.muted} style={{ fontVariantNumeric: "tabular-nums" }}>{num(t)}</text>
            </g>
          ))}
          {points.map((p, i) => {
            const top = y(p.visits), h = PAD.top + plotH - top, r = Math.min(4, bar / 2, h), left = x(i) - bar / 2;
            return (
              <g key={i}>
                {h > 0 && <path d={`M${left},${PAD.top + plotH} V${top + r} Q${left},${top} ${left + r},${top} H${left + bar - r} Q${left + bar},${top} ${left + bar},${top + r} V${PAD.top + plotH} Z`} fill={ROSE} opacity={active === null || active === i ? 1 : 0.45} />}
                {i % every === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={INK.muted}>{p.label}</text>}
              </g>
            );
          })}
          {points.map((p, i) => (
            <rect key={i} x={PAD.left + slot * i} y={PAD.top} width={slot} height={plotH} fill="transparent" tabIndex={0} style={{ outline: "none" }}
              aria-label={`${p.label} : ${num(p.visits)} visite${p.visits > 1 ? "s" : ""}, ${num(p.orders)} commande${p.orders > 1 ? "s" : ""}`}
              onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} />
          ))}
        </svg>}
        {hit && active !== null && (
          <div role="status" className="pointer-events-none absolute top-1 z-10 w-48 rounded-xl border bg-white p-3 text-[0.8rem] shadow-[0_8px_24px_-10px_rgb(0_0_0/0.25)]" style={{ left: Math.max(0, Math.min(width - 192, x(active) - 96)) }}>
            <p className="text-doux">{hit.label}</p>
            <p className="mt-1.5 flex items-baseline justify-between gap-3"><span className="flex items-center gap-2 text-doux"><span aria-hidden className="h-2 w-2 rounded-[2px]" style={{ background: ROSE }} />Visites</span><strong className="tabular-nums">{num(hit.visits)}</strong></p>
            <p className="mt-1 flex items-baseline justify-between gap-3"><span className="text-doux">Commandes</span><strong className="tabular-nums">{num(hit.orders)}</strong></p>
            <p className="mt-1.5 flex items-baseline justify-between gap-3 border-t pt-1.5 text-doux"><span>Taux d&apos;achat</span><span className="tabular-nums">{rate(hit.orders, hit.visits)}</span></p>
          </div>
        )}
      </div>
      <details className="mt-3 text-[0.82rem]">
        <summary className="cursor-pointer text-doux hover:text-texte">Voir les chiffres en tableau</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-xl border">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-white text-discret"><tr><th className="border-b px-3 py-2 font-medium">{unit === "hour" ? "Heure" : "Date"}</th><th className="border-b px-3 py-2 text-right font-medium">Visites</th><th className="border-b px-3 py-2 text-right font-medium">Commandes</th><th className="border-b px-3 py-2 text-right font-medium">Taux d&apos;achat</th></tr></thead>
            <tbody>
              {points.map((p, i) => <tr key={i}><td className="border-b px-3 py-1.5">{p.label}</td><td className="border-b px-3 py-1.5 text-right">{num(p.visits)}</td><td className="border-b px-3 py-1.5 text-right">{num(p.orders)}</td><td className="border-b px-3 py-1.5 text-right">{rate(p.orders, p.visits)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
