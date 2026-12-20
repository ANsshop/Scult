import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: "Ticket à gratter — le ticket imprimé", robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « ticket imprimé » pour la fenêtre du ticket à gratter, en trois états. */
export default function Page() {
  return (
    <main className="min-h-screen bg-[#1b1b1b] px-3 pb-20 pt-10 text-white">
      <header className="mx-auto mb-10 max-w-[27rem] text-center">
        <p className="label !text-[0.62rem] text-white/50">Ticket à gratter · piste</p>
        <h1 className="display mt-2 text-[2rem]">{META.nom}</h1>
        <p className="mt-3 text-[0.9rem] leading-relaxed text-white/70">{META.idee}</p>
      </header>
      <Proposition />
    </main>
  );
}
