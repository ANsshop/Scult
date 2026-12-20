import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket à gratter — ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Le Mat » pour la fenêtre du ticket à gratter, sur un fond neutre. */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#1c1c1c] px-3 py-8 sm:px-8 sm:py-12">
      <header className="mx-auto mb-8 max-w-3xl text-white">
        <p className="label text-rose">Ticket à gratter · piste</p>
        <h1 className="display mt-2 text-[2rem]">{META.nom}</h1>
        <p className="mt-2 text-[0.92rem] leading-relaxed text-white/70">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
