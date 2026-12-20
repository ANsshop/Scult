import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket — ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « L'affiche » pour la fenêtre du ticket à gratter (2026-12-20). */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#070707] text-[#f2f0ea]">
      <header className="mx-auto max-w-[27rem] px-3 py-8 lg:max-w-none lg:text-center">
        <p className="label !text-[0.66rem] font-bold text-[#ff2e93]">Ticket à gratter — piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mx-auto mt-2 max-w-2xl text-[0.92rem] leading-snug text-white/70">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
