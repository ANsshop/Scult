import { Container } from "@/components/ui/Container";
import { UGC } from "@/lib/content/ugc";
import { tr } from "@/lib/i18n/server";
import { SectionHead } from "./Offre";
import { UgcClips } from "./UgcClips";

/**
 * « Le pot, en vidéo » : quatre vidéos verticales façon téléphone, sur l'accueil et sur la fiche produit
 * (demandé le 2026-11-29). Ce que sont ces vidéos, et ce qu'elles ne sont pas : voir `lib/content/ugc.ts`.
 * Sans vidéo dans la liste, la section n'existe pas.
 */
export function UgcSection({ className = "" }: { className?: string }) {
  if (UGC.clips.length === 0) return null;
  // Titres, légendes et textes alternatifs dans la langue de la page ; les noms de fichiers ne changent pas.
  const ugc = tr(UGC);
  return (
    <section id="videos" aria-labelledby="videos-titre" className={`scroll-mt-(--entete) border-b bg-fond ${className}`}>
      <Container className="py-16 md:py-24">
        <SectionHead eyebrow={ugc.eyebrow} heading={ugc.heading} id="videos-titre" />
        <div className="mt-8 md:mt-10">
          <UgcClips clips={ugc.clips} />
        </div>
      </Container>
    </section>
  );
}
