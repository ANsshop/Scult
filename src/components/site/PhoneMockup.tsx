import type { ReactNode } from "react";

/**
 * Une maquette de téléphone, dessinée en CSS (aucune image) : un boîtier noir aux coins ronds, ses boutons sur les
 * tranches, la pastille de la caméra, et l'écran — où l'on pose ce qu'on veut montrer (2026-12-08 : la vidéo du
 * tirage, « mets-la sur un mockup iPhone, ça passerait mieux »). L'écran est au format 9:19,5 ; son contenu doit le
 * remplir (`absolute inset-0`, `object-cover`). La largeur se donne par `className` ; tout le reste suit, en
 * proportions du boîtier. Décor : la maquette ne dit rien aux lecteurs d'écran, son contenu, si.
 */
export function PhoneMockup({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[9/19.5] ${className}`}>
      {/* Les boutons : volume et action à gauche, marche à droite */}
      <span aria-hidden className="absolute -left-[1.1%] top-[17%] h-[4%] w-[1.6%] rounded-l-[2px] bg-[#1c1c1e]" />
      <span aria-hidden className="absolute -left-[1.1%] top-[24.5%] h-[7.2%] w-[1.6%] rounded-l-[2px] bg-[#1c1c1e]" />
      <span aria-hidden className="absolute -left-[1.1%] top-[33.5%] h-[7.2%] w-[1.6%] rounded-l-[2px] bg-[#1c1c1e]" />
      <span aria-hidden className="absolute -right-[1.1%] top-[28%] h-[11%] w-[1.6%] rounded-r-[2px] bg-[#1c1c1e]" />
      {/* Le boîtier : un liseré de métal sombre, puis le bord noir de l'écran */}
      <div className="absolute inset-0 rounded-[14%/6.46%] bg-[linear-gradient(145deg,#3a3a3e,#111113_38%,#2a2a2d_100%)] p-[1.1%] shadow-[0_2.2rem_3.8rem_-1.2rem_rgb(0_0_0/0.55),0_0.6rem_1.4rem_rgb(0_0_0/0.25)]">
        <div className="h-full w-full rounded-[13.2%/6%] bg-black p-[2.5%]">
          <div className="relative h-full w-full overflow-hidden rounded-[11%/4.9%] bg-black">
            {children}
            {/* La pastille de la caméra, par-dessus l'image */}
            <span aria-hidden className="absolute left-1/2 top-[1.7%] z-10 h-[3.1%] w-[29%] -translate-x-1/2 rounded-full bg-black" />
          </div>
        </div>
      </div>
    </div>
  );
}
