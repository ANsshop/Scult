import { Container } from "@/components/ui/Container";
import { UGC } from "@/lib/content/ugc";
import { UgcClips } from "./UgcClips";

/**
 * « Le pot, en vidéo » : quatre vidéos verticales façon téléphone, sur l'accueil et sur la fiche produit
 * (demandé le 2026-11-29). Ce que sont ces vidéos, et ce qu'elles ne sont pas : voir `lib/content/ugc.ts`.
 * Sans vidéo dans la liste, la section n'existe pas.
 */
export function UgcSection({ className = "" }: { className?: string }) {
  if (UGC.clips.length === 0) return null;
  return (
    <section id="videos" aria-labelledby="videos-titre" className={`scroll-mt-(--entete) border-b bg-fond ${className}`}>
      <Container className="py-16 md:py-24">
        <h2 id="videos-titre" className="text-[clamp(1.6rem,3.2vw,2.4rem)] font-semibold leading-tight tracking-[-0.02em]">{UGC.heading}</h2>
        <p className="mt-2 text-[0.9rem] text-doux">{UGC.note}</p>
        <div className="mt-8 md:mt-10">
          <UgcClips clips={UGC.clips} aiTag={UGC.aiTag} />
        </div>
      </Container>
    </section>
  );
}
