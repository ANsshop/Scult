import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ticket · ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Le faux ticket rose » pour la fenêtre du ticket à gratter. */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#070707] text-[#f2f0ea]">
      <header className="mx-auto max-w-2xl px-4 py-8 text-center">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-2 text-[clamp(1.8rem,5vw,2.8rem)] !leading-[0.92]">{META.nom}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#d2cfc7]">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
