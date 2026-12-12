import Image from "next/image";
import type { UgcClip } from "@/lib/content/ugc";

/**
 * Les photos verticales façon téléphone, côte à côte : un rail qu'on fait glisser au doigt sur téléphone,
 * quatre colonnes sur ordinateur. Des images fixes depuis le 2026-12-04 (demandé : « juste des images, pas des
 * vidéos ») : rien à charger en plus, rien qui bouge.
 */
export function UgcClips({ clips }: { clips: UgcClip[] }) {
  return (
    <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 no-scrollbar md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
      {clips.map((clip) => (
        <li key={clip.id} className="w-[64vw] max-w-[17.5rem] shrink-0 snap-center md:w-auto md:max-w-none">
          <figure className="relative aspect-[9/16] overflow-hidden rounded-card bg-noir">
            <Image src={`/ugc/v4/${clip.file}.webp`} alt={clip.alt} fill sizes="(min-width: 768px) 25vw, 64vw" className="object-cover" />
            <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-noir/80 to-transparent p-3 pt-10 text-white">
              <span className="text-[0.95rem] font-semibold leading-tight">{clip.label}</span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
