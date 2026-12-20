import type { Metadata } from "next";
import { META, Proposition } from "./Proposition";

export const metadata: Metadata = { title: `Section ingrédients : ${META.nom}`, robots: { index: false, follow: false } };

/** Page de travail, hors du site : la piste « Le scanner » pour la section « Ce qu'il y a dans une dose » de l'accueil. */
export default function Page() {
  return (
    <main>
      <div className="flex min-h-[70svh] flex-col justify-end px-5 pb-10 md:px-10">
        <p className="label text-discret">Piste · {META.nom}</p>
        <p className="mt-2 max-w-xl text-doux">{META.idee}</p>
      </div>
      <Proposition />
      <div className="h-[80svh]" />
    </main>
  );
}
