import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { imageUrl } from "@/lib/content/images";
import { GYM_DRAW, gymDrawEnd } from "@/lib/content/tirage";
import { SITE_NAME } from "@/lib/seo";
import type { Launch } from "@/lib/launch";
import { formatPrice } from "@/lib/utils";

const DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

/**
 * « 1 an de salle offert » : le tirage au sort de la fiche produit (demandé le 2026-12-04). Une bande rose, la seule
 * de la fiche : le lot en très grand, comment on participe (en achetant), jusqu'à quand, et le règlement.
 * Avant la sortie, elle annonce le jeu ; boutique ouverte, elle donne la date de fin ; le jeu fini, elle disparaît.
 * Chiffres et textes : lib/content/tirage.ts.
 */
export function GymDraw({ launch }: { launch: Launch }) {
  const end = gymDrawEnd(launch.openedAt);
  if (launch.open && end && end.getTime() < Date.now()) return null;
  const until = launch.open && end ? `pour jouer : jusqu'au ${DATE.format(end)}.` : `pour jouer, à partir de la sortie${launch.open ? "" : ` (${launch.when})`}.`;
  const cta = launch.open ? { href: "#commander", label: "Je tente ma chance" } : { href: "#liste", label: launch.waitlist ? `Être prévenu · ${launch.when}` : `Sortie · ${launch.when}` };
  const steps = [...GYM_DRAW.steps, { title: `${GYM_DRAW.days} jours`, text: until }];
  return (
    <section id={GYM_DRAW.id} aria-labelledby="tirage-titre" className="tirage-bande relative scroll-mt-(--entete) overflow-hidden text-noir">
      <Container className="relative py-14 md:py-20">
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-10">
          <div className="relative z-[1]">
            <p className="label inline-block rounded-full bg-noir px-3 py-1.5 font-bold text-rose">{GYM_DRAW.eyebrow}</p>
            <h2 id="tirage-titre" className="display mt-5 text-[clamp(2.8rem,9vw,6.4rem)] !leading-[0.86]">
              {GYM_DRAW.heading[0]}<br /><span className="tirage-offert">{GYM_DRAW.heading[1]}</span>
            </h2>
            <p className="mt-5 text-[clamp(1.15rem,2.4vw,1.5rem)] font-semibold leading-snug">{GYM_DRAW.sub}</p>
            <Link href={cta.href} className="btn-shine label mt-8 inline-flex h-14 w-full items-center justify-center rounded-btn bg-noir px-10 !text-[0.8rem] font-bold text-white transition-[scale] duration-200 hover:scale-[1.04] active:scale-[0.97] sm:w-auto">{cta.label}</Link>
          </div>

          {/* La créa (demandé le 2026-12-04 : « c'est trop flat ») : le bouffon qui applaudit, teinté dans le rose de la
              bande ; devant lui la carte de membre d'un an, le pot qui donne la chance, et deux tickets. Décor pur. */}
          <div aria-hidden className="relative mx-auto h-[20rem] w-full max-w-[26rem] md:h-[27rem] md:max-w-none">
            {/* eslint-disable-next-line @next/next/no-img-element -- décor, fichier fixe */}
            <img src={imageUrl("bouffon-applaudit", 800)} alt="" loading="lazy" className="tirage-bouffon absolute bottom-[-3.5rem] left-1/2 h-[118%] w-auto max-w-none -translate-x-[42%] md:bottom-[-5rem] md:h-[128%]" />
            <div className="tirage-carte absolute bottom-[1.4rem] left-0 w-[15.5rem] rounded-2xl p-[2px] md:bottom-[2.4rem] md:left-[-1.5rem] md:w-[19rem]">
              <div className="tirage-carte-fond relative overflow-hidden rounded-[0.9rem] px-4 pb-3.5 pt-3.5 text-white md:px-5 md:pb-4 md:pt-4">
                <div className="flex items-center justify-between">
                  <span className="display text-[0.95rem] tracking-wide md:text-[1.1rem]">{SITE_NAME}</span>
                  <span className="label !text-[0.56rem] text-[#ffe066] md:!text-[0.62rem]">Pass salle</span>
                </div>
                <p className="ticket-or display mt-3 text-[2.9rem] !leading-[0.85] md:mt-4 md:text-[3.6rem]">1 AN</p>
                <p className="label mt-2 !text-[0.56rem] text-white/80 md:!text-[0.64rem]">La salle de ton choix · 365 jours</p>
                <div className="mt-3 flex items-end justify-between">
                  <span className="tirage-code h-6 w-28 md:h-7 md:w-32" />
                  <span className="label !text-[0.52rem] text-white/60 md:!text-[0.58rem]">N°001</span>
                </div>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element -- fichier fixe, déjà détouré */}
            <img src={imageUrl("pre-workout-fools-detoure", 400)} alt="" loading="lazy" className="tirage-pot absolute bottom-[-0.6rem] right-[0.2rem] h-[11.5rem] w-auto drop-shadow-[0_14px_20px_rgb(0_0_0/0.5)] md:right-[1rem] md:h-[15rem]" />
            <span className="tirage-ticket label absolute left-[0.4rem] top-[5.2rem] -rotate-12 rounded-md px-2.5 py-1.5 !text-[0.62rem] font-bold text-noir md:left-auto md:right-[9rem] md:top-[8.5rem] md:!text-[0.72rem]">1 pot = 1 chance</span>
            <span className="tirage-ticket label absolute right-0 top-[9.6rem] rotate-6 rounded-md px-2.5 py-1.5 !text-[0.62rem] font-bold text-noir md:right-[1.5rem] md:top-[12.6rem] md:!text-[0.72rem]">Le pack = 2</span>
          </div>
        </div>

        <ol className="relative z-[1] mt-8 grid gap-2.5 md:mt-10 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex items-baseline gap-4 rounded-card bg-noir px-5 py-4 text-white shadow-[0_10px_24px_rgb(0_0_0/0.25)]">
              <span aria-hidden className="display shrink-0 text-[1.6rem] leading-none text-rose tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <p className="text-[1.02rem] leading-snug"><strong className="font-semibold">{s.title}</strong> <span className="text-white/75">{s.text}</span></p>
            </li>
          ))}
        </ol>
        <p className="relative z-[1] mt-4 text-[0.85rem] leading-relaxed text-noir/80">
          Un gagnant, tiré au sort parmi les pots achetés. L&apos;abonnement d&apos;un an est pris en charge jusqu&apos;à {formatPrice(GYM_DRAW.capCents)}.{" "}
          <Link href={GYM_DRAW.rulesPath} className="font-semibold underline underline-offset-4">{GYM_DRAW.rules}</Link>
        </p>
      </Container>
    </section>
  );
}
