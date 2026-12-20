import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket — ${META.nom}`, robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site : la piste « La carte noire » pour la fenêtre du ticket à gratter (2026-12-20).
 * Derrière, le hero du site sous le voile du vrai ticket (noir à 85 %).
 */
export default function Page() {
  return (
    <main className="sombre relative isolate min-h-screen px-3 py-8 text-[#f2f0ea]">
      {/* eslint-disable-next-line @next/next/no-img-element -- fond de travail, fichier fixe */}
      <img src="/bouffon/hero-rose-mobile-780.webp" alt="" className="fixed inset-0 -z-10 h-full w-full object-cover" />
      <div aria-hidden className="fixed inset-0 -z-10 bg-black/85" />
      <header className="mx-auto mb-8 max-w-[27rem] lg:max-w-none lg:text-center">
        <p className="label !text-[0.66rem] font-bold text-rose">Ticket à gratter — piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-2 text-[0.92rem] leading-snug text-white/70">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
