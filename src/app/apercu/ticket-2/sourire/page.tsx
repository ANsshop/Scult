import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket · ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Le sourire » pour la fenêtre du ticket à gratter. */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#070707] text-[#f2f0ea]">
      <Proposition />
      <header className="mx-auto max-w-2xl px-4 py-8 text-center">
        <p className="label text-[#8d8a83]">Ticket à gratter · piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#d2cfc7]">{META.idee}</p>
      </header>
    </main>
  );
}
