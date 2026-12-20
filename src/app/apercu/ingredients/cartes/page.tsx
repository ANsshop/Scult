import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ingrédients — ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Les cartes noires » pour la section des ingrédients de l'accueil (2026-12-20). */
export default function Page() {
  return (
    <main className="sombre bg-fond">
      <header className="mx-auto max-w-[1360px] px-5 pb-[60vh] pt-10 md:px-10">
        <p className="label font-bold text-rose">Section ingrédients — piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-2 max-w-xl text-[0.92rem] leading-snug text-doux">{META.idee}</p>
      </header>
      <Proposition />
      <div className="h-[80vh]" />
    </main>
  );
}
