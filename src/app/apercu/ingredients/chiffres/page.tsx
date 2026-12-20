import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ingrédients · ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Les chiffres géants » pour la section des ingrédients de l'accueil. */
export default function Page() {
  return (
    <main className="min-h-screen bg-white text-[#070707]">
      <header className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center px-4 py-16 text-center">
        <p className="label text-[#76736d]">Section ingrédients · piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#3b3a37]">{META.idee}</p>
        <p className="label mt-8 text-[#76736d]">Fais défiler ↓</p>
      </header>
      <Proposition />
      <div className="h-[80vh]" />
    </main>
  );
}
