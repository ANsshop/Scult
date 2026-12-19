import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Créas Soul · le pot mis en scène", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les créas « le pot mis en scène » (2026-12-18,
 * « j'aurais besoin d'autres créas visuelles pour FOOLS, utilise le modèle Soul » ; au questionnaire : le pot mis en
 * scène, 6 créas, noir et blanc + rose). Le décor est une photo Soul sans pot ; le pot est le vrai modèle 3D, rendu à sa
 * vraie taille dans la perspective du décor (scripts/3d/pot_incruste.py, scripts/ads/pot-incruste.mjs) ; le passage en
 * noir et blanc + rose et la mise en page : scripts/ads/noir-rose.mjs, scripts/ads/creas-soul.mjs (textes du site
 * seulement). Essais en 9:16 ; le 4:5 et le 1:1 se font pour celles qu'il garde.
 */
const CREAS = [
  { id: "banc", nom: "Le banc", titre: "T'as cru quoi ?", alt: "Le pot FOOLS Pre-Workout posé sur un banc de musculation en vinyle noir, à côté d'une trace de main en magnésie, dans une salle en sous-sol ; titre « T'as cru quoi ? »" },
  { id: "casier", nom: "Le casier", titre: "1 an de salle offert.", alt: "Le pot FOOLS Pre-Workout au fond d'un casier de vestiaire ouvert, des clés à étiquette rose suspendues à côté ; titre « 1 an de salle offert. »" },
  { id: "poudre", nom: "La poudre", titre: "Zéro paillettes.", alt: "Le pot FOOLS Pre-Workout sur un sol de salle en caoutchouc, devant un tas de poudre rose et une dosette ; titre « Zéro paillettes. »" },
  { id: "sac", nom: "Le sac", titre: "Sortie en janvier 2027", alt: "Le pot FOOLS Pre-Workout sur un banc de vestiaire en bois, devant un sac de sport ouvert et un shaker rose ; titre « Sortie en janvier 2027 »" },
  { id: "barre", nom: "Sous la barre", titre: "520 mg de caféine par dose", alt: "Le pot FOOLS Pre-Workout au sol, vu d'en bas, sous une barre chargée posée sur un rack et un néon rose ; titre « 520 mg de caféine par dose »" },
  { id: "lampe", nom: "Sous la lampe", titre: "Prends ta dose", alt: "Le pot FOOLS Pre-Workout sur une caisse en bois, dans le cône de lumière d'une baladeuse, salle noire ; titre « Prends ta dose »" },
];

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Le pot mis en scène.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">
          Les créas faites avec Soul : le décor est une photo Soul, le pot est le vrai modèle 3D posé à sa vraie taille, la photo passée en noir et blanc avec le rose pour seule couleur. Essais en 9:16 ; les formats 4:5 et 1:1 se font pour celles que tu gardes.
        </p>
        <div className="mt-10 grid items-start gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {CREAS.map((c) => (
            <figure key={c.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- fichier de pub, à voir tel qu'il sera envoyé */}
              <img src={`/apercu/creas-soul/${c.id}-9x16.jpg`} alt={c.alt} loading="lazy" style={{ aspectRatio: "9 / 16" }} className="block w-full rounded-card border" />
              <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="label text-doux">{c.nom} · « {c.titre} »</span>
                <a href={`/apercu/creas-soul/${c.id}-9x16.jpg`} download className="label underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Télécharger</a>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </main>
  );
}
