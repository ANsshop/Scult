import type { ReactNode } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { imageSize, imageSrcSet, imageUrl, type ImageName } from "@/lib/content/images";
import { HERO, HERO_LEVITATION_ALT, HERO_TIRAGE, HERO_TITRE_PREMIER } from "@/lib/content/site";
import { gymDrawEnd } from "@/lib/content/tirage";
import { lp, t, tr } from "@/lib/i18n/server";
import { getLaunch } from "@/lib/launch";
import { HeroSlider } from "./HeroSlider";
import { KeysEgg } from "./KeysEgg";

/** Les mêmes `sizes` pour le préchargement et pour l'image, sinon le navigateur télécharge deux fichiers. */
const SIZES_MOBILE = "100vw";
// Plein cadre en `object-cover` : sur un écran plus haut que le 16:9, l'image déborde en largeur.
const SIZES_DESKTOP = "(min-aspect-ratio: 16/9) 100vw, 178vh";
const MOBILE = "(max-width: 1023px)";
const DESKTOP = "(min-width: 1024px)";

/**
 * La colonne de texte, calée sur la grille du site (1360 px). `box-content` :
 * la largeur donnée ailleurs est celle du texte, la marge de gauche s'y ajoute
 * (sinon, sur un très grand écran, la marge mange la colonne et le titre se coupe).
 */
const COLONNE = "lg:box-content lg:pl-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))]";

const LIEN = "label underline decoration-rose decoration-2 underline-offset-[6px] hover:text-rose";

type Affiche = {
  /** Les deux formats du visuel : paysage (ordinateur) et portrait (mobile, tablette debout). */
  images: { desktop: ImageName; mobile: ImageName };
  alt: string;
  /** Sur-titre discret (ordinateur seulement) ou pastille rose (ordinateur : au-dessus du titre ; mobile : au-dessus du bouton). */
  eyebrow?: string;
  badge?: string;
  /** `accent` est la partie en rose. */
  title: { main: string; accent: string };
  text: string;
  cta: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Visuel clair (la pièce blanche) : le texte passe en noir, les voiles noirs en blanc. */
  clair?: boolean;
  /**
   * L'image téléphone est déjà une affiche au format d'un écran (scripts/ads/affiche-telephone.mjs : le pot au-dessus
   * du titre, rien de coupé sur les côtés) : elle se pose telle quelle, sans le décalage vers le haut calculé pour
   * l'ancienne affiche (`.hero-affiche.cadree`, globals.css).
   */
  cadree?: boolean;
  /** La couleur du bouton principal : blanc sur les deux affiches sombres (2026-12-20), rose sinon. */
  bouton?: "rose" | "blanc";
  /** Un élément posé sur l'image, cliquable (les clés de l'affiche du tirage : KeysEgg). */
  extra?: ReactNode;
};

/**
 * Le hero de l'accueil, un slider (HeroSlider) — le vrai contenu de la page (le h1, les dosages, le bouton), que
 * l'intro rose recouvre puis révèle. Les textes sont dans lib/content/site.ts.
 *
 * Depuis le 2026-12-20 (« il faut rendre le site plus dynamique » ; il a retenu les propositions 2 et 3 de
 * /apercu/hero, « en bannière donc en slider ») : « La lévitation » (il fait léviter le pot) avec le h1 « 520 mg de
 * caféine par scoop », puis « La déchirure » (le bouffon traverse d'un coup de poing le papier rose du faux site de
 * l'intro) avec le slogan « T'as cru quoi ? », puis le tirage au sort tant que le jeu dure. Les images ont échangé leur
 * place le 2026-12-20 (« passe la deuxième image du hero slider en première image ») ; les titres, eux, gardent la leur :
 * « 520 mg de caféine par scoop » reste la phrase mise en avant en tout premier. Décors GPT Image 2.6, le vrai pot 3D posé par-dessus le pot dessiné par l'IA, noir et blanc +
 * rose ; méthode dans les commentaires de scripts/bouffon-images.mjs. L'affiche d'avant (le bouffon qui tend le pot,
 * `hero-dark-*`) sert encore ailleurs (mosaïque de la fiche produit, image de partage, e-mails).
 */
export async function Hero() {
  // Les textes dans la langue de la page (lib/i18n) : en français, HERO tel quel.
  const hero = tr(HERO);
  // Première affiche : la lévitation, avec « 520 mg de caféine par scoop » en titre (h1), sans la pastille qui le répétait.
  const pre: Affiche = { ...hero, title: tr(HERO_TITRE_PREMIER), badge: undefined, alt: t(HERO_LEVITATION_ALT), images: { desktop: "hero-levitation-desktop", mobile: "hero-levitation-mobile" }, cadree: true, bouton: "blanc" };
  // Deuxième affiche : la déchirure (son texte de remplacement est celui de HERO), avec le slogan « T'as cru quoi ? ».
  const slogan: Affiche = { ...hero, badge: undefined, images: { desktop: "hero-dechirure-desktop", mobile: "hero-dechirure-mobile" }, cadree: true, bouton: "blanc" };
  // La deuxième affiche : le tirage au sort « 1 an de salle », tant que le jeu n'est pas fini.
  // Depuis le 2026-12-05 dans la pièce blanche, comme la section du tirage plus bas : slide claire.
  const launch = await getLaunch();
  const end = gymDrawEnd(launch.openedAt);
  const jeu = tr(HERO_TIRAGE);
  // Les clés de l'affiche sont un bouton caché : il ouvre le film du casier. Leur place dans chaque image, en fractions.
  // L'œuf de Pâques des clés est débranché (2026-12-08) : son film n'est pas validé (la version animée « n'est plus
  // de la 3D », la salle 3D a été refusée) et le sujet est mis de côté. Le code reste ; `EGG_ON` le rebranche.
  // Si on le rebranche : KeysEgg place le bouton d'après la boîte de l'image, sans voir ses transformations (zoom
  // lent, parallaxe, sortie au défilement : jusqu'à ~4 % d'écart) ; le poser dans `.hero-image` ou couper le zoom ici.
  const EGG_ON = false;
  const egg = (
    <KeysEgg
      boxes={{ desktop: [0.842, 0.415, 0.955, 0.65], mobile: [0.7, 0.272, 0.895, 0.405] }}
      texts={{ label: jeu.egg.label, badge: jeu.badge, title: jeu.egg.title, text: jeu.text, cta: { label: jeu.cta.label, href: lp(jeu.cta.href) }, rules: { label: jeu.secondary.label, href: lp(jeu.secondary.href) }, close: jeu.egg.close, alt: jeu.egg.alt }}
    />
  );
  const tirage: Affiche | null = launch.open && end && end.getTime() < Date.now() ? null : { ...jeu, images: { desktop: "hero-tirage-blanc-desktop", mobile: "hero-tirage-blanc-mobile" }, clair: true, extra: EGG_ON ? egg : undefined };
  return (
    <HeroSlider
      legal={hero.legal}
      slides={[
        { id: "cafeine", label: t("la caféine"), node: <SlideAffiche first {...pre} /> },
        { id: "pre-workout", label: t("le pré-workout"), node: <SlideAffiche {...slogan} /> },
        ...(tirage ? [{ id: "tirage", label: t("le tirage au sort"), clair: tirage.clair, node: <SlideAffiche {...tirage} /> }] : []),
      ]}
    />
  );
}

/**
 * Une affiche du bouffon, plein cadre, et son texte.
 *
 * Ordinateur (à partir de 1024 px ; une tablette tenue debout prend la mise en
 * page mobile, sinon le texte tombe sur le produit) : le bouffon à droite ; un
 * voile noir de gauche à droite garde le texte lisible ; le bloc de texte est
 * calé à gauche, un peu au-dessus du milieu.
 * Mobile : tout tient dans un écran. L'affiche 9:16 remplit l'écran bord à
 * bord, remontée pour que le bonnet arrive juste sous l'en-tête
 * (`.hero-affiche`, globals.css) ; le titre est posé en bas, sur les jambes du
 * bouffon, au-dessus du bouton. Rien d'autre : la phrase des dosages et le lien
 * « Voir la formule », qui suivaient sous le bouton, ont été retirés le 2026-11-26
 * (ils restent sur ordinateur, à côté du bouton).
 *
 * Le titre est en Barlow Condensed italique (`.affiche`) ; les autres titres
 * du site restent en Archivo Black (`.display`).
 *
 * `first` : la slide d'arrivée. Son titre est le h1 de la page, son image —
 * le plus grand élément de la page (LCP) — est préchargée en priorité haute.
 * Les autres slides ne sont pas visibles à l'arrivée : image en basse priorité.
 */
function SlideAffiche({ first = false, clair = false, cadree = false, bouton = "rose", extra, images, alt, eyebrow, badge, title, text, cta, secondary }: Affiche & { first?: boolean }) {
  const desktop = imageSize(images.desktop);
  const mobile = imageSize(images.mobile);
  const Title = first ? "h1" : "h2";
  // Un titre plus long (« La caféine ») est composé plus petit, pour tenir sur deux lignes dans la colonne.
  const size = Math.max(title.main.length, title.accent.length) > 8
    ? "text-[min(14vw,6.6svh,5.25rem)] lg:text-[clamp(3.75rem,8vw,7.75rem)]"
    : "text-[min(18.5vw,8.4svh,6.75rem)] lg:text-[clamp(4.5rem,10.5vw,10.25rem)]";
  return (
    <div className={`${clair ? "" : "sombre "}relative isolate h-full overflow-hidden bg-fond lg:flex lg:flex-col lg:justify-center lg:pb-[6svh] ${first ? "lg:min-h-[max(100svh,40rem)]" : ""}`}>
      {first && (
        <>
          <link rel="preload" as="image" type="image/avif" media={MOBILE} imageSrcSet={imageSrcSet(images.mobile, "avif")} imageSizes={SIZES_MOBILE} fetchPriority="high" />
          <link rel="preload" as="image" type="image/avif" media={DESKTOP} imageSrcSet={imageSrcSet(images.desktop, "avif")} imageSizes={SIZES_DESKTOP} fetchPriority="high" />
        </>
      )}

      {/* La barre rose, du bord gauche, sous la navigation */}
      <span aria-hidden className="absolute left-0 top-(--entete) z-10 h-1.5 w-[min(44vw,36rem)] bg-rose" />

      {/* Sur-titre et titre. Mobile : en bas, sur les jambes du bouffon, juste au-dessus du bouton. */}
      {/* `hero-texte` : la sortie au défilement ; `hero-texte-titre` : la parallaxe à la souris ; `data-entree` : l'entrée en cascade (globals.css, fin) */}
      <div className={`hero-texte hero-texte-titre absolute inset-x-0 ${badge ? "bottom-[9.6rem]" : "bottom-[6.75rem]"} z-10 px-5 text-center lg:static lg:w-[min(46rem,45vw)] lg:pr-0 lg:text-left ${COLONNE}`}>
        {eyebrow && <p data-entree="haut" className="label hidden text-doux lg:block">{eyebrow}</p>}
        {badge && <p data-entree="haut" className="label hidden rounded-full bg-rose px-4 py-1.5 !text-[0.82rem] font-bold text-noir lg:mt-4 lg:inline-block">{badge}</p>}
        {/* `data-texte` : le double rose du titre, qui saute pendant le glitch (intro.css) */}
        <Title {...(first ? { "data-texte": `${title.main}\n${title.accent}` } : {})} className={`${first ? "hero-titre " : ""}affiche lg:mt-5 ${size}`}>
          {first && <span className="sr-only">{t("FOOLS Pre-Workout, le pre workout fortement dosé. ")}</span>}
          {/* Une ligne par masque : elle monte de sous sa ligne de base à l'entrée */}
          <span className="hero-ligne"><span data-entree="ligne">{title.main}</span></span>{" "}
          <span className="hero-ligne"><span data-entree="ligne-rose" className="text-rose [text-shadow:none]">{title.accent}</span></span>
        </Title>
      </div>

      {/* L'image, plein cadre, derrière le texte */}
      {/* `hero-media` zoome à la sortie du hero, `hero-image` suit la souris, l'image zoome lentement (globals.css, fin) */}
      <div className="hero-media absolute inset-0 -z-10">
        <picture className="hero-image">
          <source media={MOBILE} type="image/avif" srcSet={imageSrcSet(images.mobile, "avif")} sizes={SIZES_MOBILE} width={mobile.width} height={mobile.height} />
          <source media={MOBILE} type="image/webp" srcSet={imageSrcSet(images.mobile, "webp")} sizes={SIZES_MOBILE} width={mobile.width} height={mobile.height} />
          <source type="image/avif" srcSet={imageSrcSet(images.desktop, "avif")} sizes={SIZES_DESKTOP} width={desktop.width} height={desktop.height} />
          <source type="image/webp" srcSet={imageSrcSet(images.desktop, "webp")} sizes={SIZES_DESKTOP} width={desktop.width} height={desktop.height} />
          <img
            src={imageUrl(images.desktop, 1440)}
            alt={alt}
            width={desktop.width}
            height={desktop.height}
            fetchPriority={first ? "high" : "low"}
            loading={first ? "eager" : "lazy"}
            decoding={first ? undefined : "async"}
            className={cadree ? "hero-affiche cadree" : "hero-affiche"}
          />
        </picture>
        {/* Voile de lisibilité : noir à gauche, transparent vers 62 % (ordinateur) ; blanc sur un visuel clair, et plus
            court (44 %) : le mur est déjà blanc, et un voile blanc sur le pot noir le délave */}
        <div aria-hidden className={`pointer-events-none absolute inset-0 hidden lg:block ${clair ? "bg-[linear-gradient(90deg,rgb(255_255_255/0.7)_0%,rgb(255_255_255/0.4)_24%,transparent_44%)]" : "bg-[linear-gradient(90deg,rgb(0_0_0/0.72)_0%,rgb(0_0_0/0.5)_30%,transparent_62%)]"}`} />
        {/* Voile du haut, sous la navigation (visuel clair : l'en-tête prend son fond noir, pas de voile) */}
        {!clair && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent lg:h-44" />}
        {/* Mobile : le bas de l'affiche se fond dans le fond (noir, ou blanc sur un visuel clair), derrière le titre et le bouton */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-fond via-fond/80 via-45% to-transparent lg:hidden" />
        {/* L'image se fond dans le fond (noir, ou blanc sur la slide claire) quand on quitte le hero en défilant */}
        <div aria-hidden className="hero-voile pointer-events-none absolute inset-0 bg-fond" />
      </div>

      {extra}

      {/* Texte et boutons. Mobile : le bouton seul, en bas de l'écran. */}
      <div className={`hero-texte absolute inset-x-0 bottom-10 px-5 lg:static lg:w-[min(46rem,45vw)] lg:pr-0 lg:pt-8 ${COLONNE}`}>
        {/* Visuel clair : la phrase s'arrête avant les doigts (un texte noir sur la main grise ne se lit pas) */}
        <p data-entree="texte" className={`hidden text-balance text-[1.05rem] leading-relaxed text-doux lg:block ${clair ? "lg:max-w-[min(30rem,27vw)]" : ""}`}>{text}</p>
        <div data-entree="bouton" className="flex flex-col items-center gap-2.5 lg:mt-9 lg:flex-row lg:gap-8">
          {/* Mobile : la pastille au-dessus du bouton (en haut, elle tomberait sur le bonnet) */}
          {badge && <p className="label rounded-full bg-rose px-3.5 py-1.5 !text-[0.8rem] font-bold text-noir lg:hidden">{badge}</p>}
          <ButtonLink variant={bouton} href={cta.href} className="h-[3.25rem] w-full !text-[0.85rem] lg:h-14 lg:w-auto lg:px-10">{cta.label}</ButtonLink>
          {secondary && <Link href={secondary.href} className={`${LIEN} hidden lg:inline`}>{secondary.label}</Link>}
        </div>
      </div>
    </div>
  );
}
