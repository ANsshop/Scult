import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket — ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « L'affiche brutale » pour la fenêtre du ticket à gratter (2026-12-20). */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#d8d7d3] px-3 py-8 text-[#070707]">
      <header className="mx-auto mb-8 max-w-[27rem] lg:max-w-none lg:text-center">
        <p className="label !text-[0.66rem] font-bold">Ticket à gratter — piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-2 text-[0.92rem] leading-snug text-[#070707]/75">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
