import Link from "next/link";
import { GYM_DRAW, gymDrawEnd } from "@/lib/content/tirage";
import { getGymDrawStats } from "@/lib/store/tirage";
import type { Launch } from "@/lib/launch";
import { Countdown } from "./Countdown";
import { formatPrice } from "@/lib/utils";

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
 */
export async function GymDraw({ launch, className = "" }: { launch: Launch; className?: string }) {
  const end = gymDrawEnd(launch.openedAt);
  if (launch.open && end && end.getTime() < Date.now()) return null;
  // Le chrono ne tourne que boutique ouverte, vers la vraie date de fin ; avant, il attend sur 30 jours.
  const running = launch.open && end ? end.toISOString() : null;
  const stats = await getGymDrawStats(launch.open ? launch.openedAt : null);
  const people = stats.participants === 0
    ? (launch.open ? GYM_DRAW.nobody : GYM_DRAW.notYet)
    : `${stats.participants.toLocaleString("fr-FR")} participant${stats.participants > 1 ? "s" : ""} · ${stats.chances.toLocaleString("fr-FR")} chance${stats.chances > 1 ? "s" : ""} en jeu`;
  const when = launch.open && end ? `Jusqu'au ${DATE.format(end)}.` : `Pendant les ${GYM_DRAW.days} jours qui suivent la sortie${launch.open ? "" : ` (${launch.when})`}.`;
  return (
    <section id={GYM_DRAW.id} aria-labelledby="tirage-titre" className={`tirage-encart sombre relative scroll-mt-(--entete) overflow-hidden rounded-card p-4 text-center text-white md:p-5 ${className}`}>
      <p className="label inline-block rounded-full bg-rose px-3 py-1 !text-[0.66rem] font-bold text-noir">{GYM_DRAW.eyebrow}</p>
      <h2 id="tirage-titre" className="mt-3.5 text-[1.12rem] leading-snug">
        <strong className="font-bold">{GYM_DRAW.rule}</strong><br />
        <span className="text-white/70">{GYM_DRAW.prize}</span>
      </h2>
      {/* Le lot : pas d'image, le chiffre. */}
      <div className="tirage-lot relative mt-4 overflow-hidden rounded-xl px-3 pb-5 pt-6">
        <p aria-hidden className="tirage-chiffre display text-[clamp(4.6rem,22vw,7rem)] !leading-[0.8] lg:text-[clamp(5rem,8.6vw,7.4rem)]">{GYM_DRAW.big}</p>
        <p className="display mt-3 text-[clamp(1.05rem,4.6vw,1.45rem)] !leading-none tracking-wide"><span className="sr-only">{GYM_DRAW.big} </span>{GYM_DRAW.name}</p>
        <p className="mt-2.5 text-[0.92rem] text-white/75">{GYM_DRAW.detail} · jusqu&apos;à {formatPrice(GYM_DRAW.capCents)}</p>
      </div>
      {/* Le compte à rebours (vraie date de fin) et le nombre de participants (vraies commandes) : demandés le 2026-12-04 */}
      <div className="mt-3 rounded-xl border border-white/[0.14] bg-black px-3 pb-3 pt-3">
        <p className="label !text-[0.6rem] text-white/60">{running ? GYM_DRAW.timerRunning : GYM_DRAW.timerIdle}</p>
        <Countdown until={running} idleDays={GYM_DRAW.days} className="mt-2" />
        <p className="mt-3 flex items-center justify-center gap-2 text-[0.9rem] font-semibold">
          <span aria-hidden className={`h-2 w-2 rounded-full ${stats.participants > 0 ? "bg-rose" : "bg-white/35"}`} />
          {people}
        </p>
      </div>
      <p className="mt-3.5 text-[0.8rem] text-white/65">
        {when} <Link href={GYM_DRAW.rulesPath} className="text-white underline decoration-rose decoration-2 underline-offset-4 hover:text-rose">{GYM_DRAW.rules}</Link>
      </p>
    </section>
  );
}
