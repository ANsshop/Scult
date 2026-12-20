import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { imageSize, imageSrcSet, imageUrl } from "@/lib/content/images";
import { TIRAGE_SECTION } from "@/lib/content/site";
import { GYM_DRAW, gymDrawEnd } from "@/lib/content/tirage";
import { getGymDrawStats } from "@/lib/store/tirage";
import type { Launch } from "@/lib/launch";
import { Countdown } from "./Countdown";
import { PhoneMockup } from "./PhoneMockup";
import { TirageLoop } from "./TirageLoop";
import { lp, money, t, tr } from "@/lib/i18n/server";

const DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/**
 * « 1 an de salle » : le tirage au sort, dans la colonne d'achat de la fiche produit (demandé le 2026-12-04).
 * La structure vient de l'encart « tirage au sort » des fiches d'Arntreal : un surtitre, la règle en une phrase, le
 * lot dans une case, le lien du règlement. Le lot n'est pas une photo : « 1 AN » en très grand, en rose sur noir,
 * traversé par un reflet. Les essais d'avant, pour mémoire : une bande rose pleine largeur (« trop flat »), la même
 * avec des illustrations (« trop cheap »), une carte de membre en image (« trop IA »), puis en photo (« fade »).
 * D'où cet encart : sobre dans sa forme, mais noir et rose vif, le seul bloc sombre de la colonne.
 * Avant la sortie, il annonce le jeu ; boutique ouverte, il donne la date de fin ; le jeu fini, il disparaît.
 * Chiffres et textes : lib/content/tirage.ts.
 * Version anglaise : les phrases se composent en français (date, nombre de participants) puis passent par `t()` ;
 * leurs règles sont dans lib/i18n/en/product.ts.
 */
export async function GymDraw({ launch, className = "" }: { launch: Launch; className?: string }) {
  const end = gymDrawEnd(launch.openedAt);
  if (launch.open && end && end.getTime() < Date.now()) return null;
  // Le chrono ne tourne que boutique ouverte, vers la vraie date de fin ; avant, il attend sur 30 jours.
  const running = launch.open && end ? end.toISOString() : null;
  const stats = await getGymDrawStats(launch.open ? launch.openedAt : null);
  const people = stats.participants === 0
    ? t(launch.open ? GYM_DRAW.nobody : GYM_DRAW.notYet)
    : t(`${stats.participants.toLocaleString("fr-FR")} participant${stats.participants > 1 ? "s" : ""} · ${stats.chances.toLocaleString("fr-FR")} chance${stats.chances > 1 ? "s" : ""} en jeu`);
  const when = t(launch.open && end ? `Jusqu'au ${DATE.format(end)}.` : `Pendant les ${GYM_DRAW.days} jours qui suivent la sortie${launch.open ? "" : ` (${launch.when})`}.`);
  return (
    <section id={GYM_DRAW.id} aria-labelledby="tirage-titre" data-reveal style={{ "--i": 3 } as React.CSSProperties} className={`tirage-encart sombre relative scroll-mt-(--entete) overflow-hidden rounded-card p-4 text-center text-white md:p-5 ${className}`}>
      <p className="label inline-block rounded-full bg-rose px-3 py-1 !text-[0.66rem] font-bold text-noir">{t(GYM_DRAW.eyebrow)}</p>
      <h2 id="tirage-titre" className="mt-3.5 text-[1.12rem] leading-snug">
        <strong className="font-bold">{t(GYM_DRAW.rule)}</strong><br />
        <span className="text-white/70">{t(GYM_DRAW.prize)}</span>
      </h2>
      {/* Le lot : pas d'image, le chiffre. */}
      <div className="tirage-lot relative mt-4 overflow-hidden rounded-xl px-3 pb-5 pt-6">
        <p aria-hidden className="tirage-chiffre display text-[clamp(4.6rem,22vw,7rem)] !leading-[0.8] lg:text-[clamp(5rem,8.6vw,7.4rem)]">{t(GYM_DRAW.big)}</p>
        <p className="display mt-3 text-[clamp(1.05rem,4.6vw,1.45rem)] !leading-none tracking-wide"><span className="sr-only">{t(GYM_DRAW.big)} </span>{t(GYM_DRAW.name)}</p>
        <p className="mt-2.5 text-[0.92rem] text-white/75">{t(GYM_DRAW.detail)} · {t("jusqu'à")} {money(GYM_DRAW.capCents)}</p>
      </div>
      {/* Le compte à rebours (vraie date de fin) et le nombre de participants (vraies commandes) : demandés le 2026-12-04 */}
      <div className="mt-3 rounded-xl border border-white/[0.14] bg-black px-3 pb-3 pt-3">
        <p className="label !text-[0.6rem] text-white/60">{t(running ? GYM_DRAW.timerRunning : GYM_DRAW.timerIdle)}</p>
        <Countdown until={running} idleDays={GYM_DRAW.days} className="mt-2" />
        <p className="mt-3 flex items-center justify-center gap-2 text-[0.9rem] font-semibold">
          <span aria-hidden className={`h-2 w-2 rounded-full ${stats.participants > 0 ? "bg-rose" : "bg-white/35"}`} />
          {people}
        </p>
      </div>
      <p className="mt-3.5 text-[0.8rem] text-white/65">
        {when} <Link href={lp(GYM_DRAW.rulesPath)} className="text-white underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">{t(GYM_DRAW.rules)}</Link>
      </p>
    </section>
  );
}

/**
 * Le tirage au sort sur l'accueil (demandé le 2026-12-04) : d'un côté un téléphone où joue la vidéo du tirage
 * (PhoneMockup, TirageLoop ; au repos, l'image de la scène du tirage) (le pot et les
 * clés de la salle sur un banc, le bouffon assis derrière, dans une pièce blanche), l'encart du jeu de l'autre.
 * La section est blanche comme l'image (« toute la section doit être blanche ») ; l'encart du jeu, lui, reste noir.
 * Disparaît avec le jeu.
 */
export async function GymDrawSection({ launch }: { launch: Launch }) {
  const end = gymDrawEnd(launch.openedAt);
  if (launch.open && end && end.getTime() < Date.now()) return null;
  const c = tr(TIRAGE_SECTION);
  return (
    <section aria-labelledby="tirage-accueil" className="grid border-b bg-fond text-texte md:grid-cols-2">
      {/* L'image va d'un bord à l'autre de sa moitié, sans marge ni arrondi (demandé le 2026-12-04). C'est la scène
          3D du tirage, photographiée et finie en photo, dans une pièce blanche (`tirage-scene-blanc`, voir
          scripts/bouffon-images.mjs ; la version sombre, `tirage-scene`, est sur /apercu/bouffon-3d). */}
      {/* La vidéo du tirage joue dans une maquette de téléphone (2026-12-08 : plein cadre, « elle est très mal adaptée,
          mets-la sur un mockup iPhone »). Écran au repos : l'image du banc, qui est aussi la première image du film. */}
      {/* Sur téléphone, 1 rem passe du haut au bas (même hauteur totale) : le téléphone qui descend de 15 px avec la
          profondeur ne vient pas buter contre le bas du cadre. */}
      <div className="relative flex items-center justify-center overflow-hidden px-6 pb-8 pt-10 md:py-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgb(255_46_147/0.2),transparent_58%)]" />
        {/* La profondeur : le téléphone glisse un peu moins vite que la page (N positif, Mouvement.tsx) ; il entre par
            un léger zoom */}
        <div data-profondeur="30" className="relative">
          <div data-reveal="zoom">
            <PhoneMockup className="w-[min(68vw,18rem)] md:w-[clamp(14.5rem,22vw,20rem)]">
              <picture className="absolute inset-0 block">
                <source type="image/avif" srcSet={imageSrcSet("tirage-scene-blanc", "avif")} sizes="(min-width: 768px) 24vw, 70vw" />
              <img src={imageUrl("tirage-scene-blanc", 1200)} srcSet={imageSrcSet("tirage-scene-blanc", "webp")} sizes="(min-width: 768px) 24vw, 70vw" width={imageSize("tirage-scene-blanc").width} height={imageSize("tirage-scene-blanc").height} loading="lazy" alt={c.alt} className="block h-full w-full object-cover object-[44%_50%]" />
              </picture>
              <TirageLoop src="/tirage/fools-tirage-telephone.mp4" />
            </PhoneMockup>
          </div>
        </div>
      </div>
      <div className="px-5 py-14 md:px-12 md:py-20 lg:px-16">
        <div className="max-w-[36rem]">
          <p data-reveal className="label text-rose">{c.eyebrow}</p>
          <h2 id="tirage-accueil" data-reveal="titre" style={{ "--i": 1 } as React.CSSProperties} className="display mt-3 text-[clamp(2.2rem,5.4vw,4.4rem)] !leading-[0.9]">{c.heading}</h2>
          <p data-reveal style={{ "--i": 2 } as React.CSSProperties} className="mt-5 text-[1.05rem] leading-relaxed text-doux">{c.text}</p>
          <GymDraw launch={launch} className="mt-7" />
          <ButtonLink href={c.cta.href} className="mt-6 w-full sm:w-auto md:h-14 md:px-10">{c.cta.label}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
