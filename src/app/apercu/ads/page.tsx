import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { HERO, HERO_TIRAGE } from "@/lib/content/site";

export const metadata: Metadata = { title: "Créas Meta et TikTok", robots: { index: false, follow: false } };

/**
 * Page de travail, hors du site (aucun lien n'y mène, hors index) : les créas fixes pour Meta Ads et pour le compte
 * TikTok (2026-12-05), à regarder et à télécharger. Les fichiers sont fabriqués par scripts/ads/creas.mjs à partir des
 * visuels du site ; les textes sont ceux du site (lib/content/site.ts), sans allégation ni avis.
 */
const SORTIE = "Sortie en janvier 2027";
const SITE = "foolslabs.com";
const FORMATS = [
  { id: "9x16", label: "9:16 · TikTok, Stories, Reels", ratio: "9 / 16" },
  { id: "4x5", label: "4:5 · fil Instagram et Facebook", ratio: "4 / 5" },
  { id: "1x1", label: "1:1 · fil, carrousel", ratio: "1 / 1" },
];
const CREAS = [
  {
    id: "cru",
    name: `« ${HERO.title.main} ${HERO.title.accent} »`,
    idea: "Le pot poussé vers l'objectif, dans le sous-sol. La créa d'annonce.",
    alt: "Le bouffon pousse le pot FOOLS Pre-Workout vers l'objectif à deux mains",
    primary: `FOOLS Pre-Workout. ${HERO.badge}. Zéro paillettes. ${SORTIE}.`,
    headline: `${HERO.title.main} ${HERO.title.accent}`,
  },
  {
    id: "salle",
    name: `« ${HERO_TIRAGE.title.main} ${HERO_TIRAGE.title.accent} »`,
    idea: "Le pot et les clés de la salle, dans la pièce blanche. La créa du tirage au sort.",
    alt: "Le bouffon tend le pot FOOLS Pre-Workout et tient un trousseau de clés à l'étiquette rose",
    primary: `${HERO_TIRAGE.text} Règlement sur ${SITE}.`,
    headline: `${HERO_TIRAGE.title.main} ${HERO_TIRAGE.title.accent}`,
  },
  {
    id: "dose",
    name: `« ${HERO.badge} »`,
    idea: "Le pot en contre-plongée sous la lampe. La créa du dosage.",
    alt: "Le bouffon tend le pot FOOLS Pre-Workout sous la lampe du sous-sol",
    primary: `${HERO.text} ${SORTIE}.`,
    headline: `${HERO.badge}.`,
  },
];
const PROFILS = [
  { id: "noir", label: "Fond noir : le masque en gros plan" },
  { id: "blanc", label: "Fond blanc : le bouffon de la pièce blanche" },
];

function Texte({ label, children }: { label: string; children: string }) {
  return (
    <div className="rounded-chip border px-4 py-3">
      <p className="label text-discret">{label}</p>
      <p className="mt-1.5 select-all text-[0.95rem] leading-relaxed">{children}</p>
    </div>
  );
}

export default function Page() {
  return (
    <main className="sombre min-h-screen bg-fond text-texte">
      <Container className="py-10 md:py-14">
        <p className="label text-rose">Page de travail · hors site</p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] !leading-[0.92]">Créas Meta et TikTok.</h1>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-doux">Une vidéo et trois idées d'images, chacune en trois formats. Le pot est le vrai modèle 3D, les textes sont ceux du site. Clique sur « Télécharger » sous une image pour récupérer le fichier.</p>

        {/* La vidéo : un rendu direct du pot 3D (scripts/3d/pot_video.py), titrée et assemblée par scripts/ads/pot-video.mjs */}
        <section className="mt-14">
          <h2 className="display text-[clamp(1.5rem,3.4vw,2.4rem)] !leading-[0.95]">Vidéo · le pot se dévoile.</h2>
          <p className="mt-2 max-w-2xl text-doux">8 secondes, format vertical. Le pot est le modèle 3D de la fiche produit, filmé tel quel : gros plan sur le nom, sur la caféine, puis le pot entier qui se retourne. Sans son : il se choisit dans TikTok au moment de publier.</p>
          <div className="mt-6 grid items-start gap-6 sm:grid-cols-3">
            <figure>
              <video src="/ads/fools-pot-devoile.mp4" poster="/ads/fools-pot-devoile.jpg" controls muted loop playsInline preload="metadata" style={{ aspectRatio: "9 / 16" }} className="block w-full rounded-card border bg-black" />
              <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="label text-doux">9:16 · TikTok, Reels, Stories</span>
                <a href="/ads/fools-pot-devoile.mp4" download className="label underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Télécharger</a>
              </figcaption>
            </figure>
            <div className="sm:col-span-2">
              <Texte label="Légende (TikTok, Reels)">{`FOOLS Pre-Workout. ${HERO.badge}. ${SORTIE}.`}</Texte>
            </div>
          </div>
        </section>

        {CREAS.map((c) => (
          <section key={c.id} className="mt-14">
            <h2 className="display text-[clamp(1.5rem,3.4vw,2.4rem)] !leading-[0.95]">{c.name}</h2>
            <p className="mt-2 max-w-2xl text-doux">{c.idea}</p>
            <div className="mt-6 grid items-start gap-6 sm:grid-cols-3">
              {FORMATS.map((f) => {
                const src = `/ads/fools-${c.id}-${f.id}.jpg`;
                return (
                  <figure key={f.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- fichier de pub, à voir tel qu'il sera envoyé */}
                    <img src={src} alt={c.alt} loading="lazy" style={{ aspectRatio: f.ratio }} className="block w-full rounded-card border" />
                    <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="label text-doux">{f.label}</span>
                      <a href={src} download className="label underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Télécharger</a>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              <Texte label="Texte principal (Meta) · légende (TikTok)">{c.primary}</Texte>
              <Texte label="Titre (Meta)">{c.headline}</Texte>
            </div>
          </section>
        ))}

        <section className="mt-16 border-t pt-12">
          <h2 className="display text-[clamp(1.5rem,3.4vw,2.4rem)] !leading-[0.95]">Le compte TikTok.</h2>
          <p className="mt-2 max-w-2xl text-doux">Deux photos de profil au choix (TikTok les affiche en rond) et une bio. Les trois visuels 9:16 ci-dessus font les premières publications.</p>
          <div className="mt-6 grid max-w-xl grid-cols-2 gap-6">
            {PROFILS.map((p) => {
              const src = `/ads/fools-profil-${p.id}.jpg`;
              return (
                <figure key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
                  <img src={src} alt={`Photo de profil : ${p.label}`} loading="lazy" className="block aspect-square w-full rounded-full border" />
                  <figcaption className="mt-2.5 text-center">
                    <span className="label block text-doux">{p.label}</span>
                    <a href={src} download className="label mt-1.5 inline-block underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">Télécharger</a>
                  </figcaption>
                </figure>
              );
            })}
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <Texte label="Bio">{`FOOLS Pre-Workout · ${HERO.badge} · ${SORTIE}`}</Texte>
            <Texte label="Lien du profil">{`https://${SITE}/produits/pre-workout#liste`}</Texte>
          </div>
          <p className="mt-6 max-w-2xl text-[0.9rem] leading-relaxed text-doux">Mention à garder dans les pubs : {HERO.legal}.</p>
        </section>
      </Container>
    </main>
  );
}
