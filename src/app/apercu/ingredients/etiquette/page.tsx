import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ingrédients · ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « L'étiquette » pour la section des ingrédients de l'accueil. */
export default function Page() {
  return (
    <main>
      <header className="flex min-h-[110vh] flex-col justify-center bg-white px-5 text-center">
        <p className="label text-[#76736d]">Section ingrédients · piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mx-auto mt-3 max-w-xl text-[0.95rem] leading-relaxed text-[#3b3a37]">{META.idee}</p>
        <p className="label mt-8 text-[#76736d]">Défile ↓</p>
      </header>
      <Proposition />
      <div className="h-screen bg-white" />
    </main>
  );
}
