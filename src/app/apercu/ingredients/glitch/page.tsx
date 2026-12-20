import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Ingrédients · ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Le glitch » pour la section « Ce qu'il y a dans une dose » de l'accueil. */
export default function Page() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex min-h-[110svh] max-w-2xl flex-col justify-center px-4 py-16 text-center">
        <p className="label text-discret">Section ingrédients · piste</p>
        <h1 className="display mt-2 text-[2.2rem]">{META.nom}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-doux">{META.idee}</p>
        <p className="label mt-8 text-discret">Descends ↓</p>
      </header>
      <Proposition />
      <div className="h-[100svh]" />
    </main>
  );
}
