import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket · ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Le fanzine » pour la fenêtre du ticket à gratter, en trois états. */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#1a1a1a] px-3 py-10 text-[#f2f0ea]">
      <header className="mx-auto mb-10 max-w-2xl text-center">
        <p className="label text-[#9a978f]">Ticket à gratter · piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#d2cfc7]">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
