import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { GYM_DRAW, gymDrawEnd } from "@/lib/content/tirage";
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
      {/* Le chiffre, en filigrane derrière le texte */}
      <span aria-hidden className="display pointer-events-none absolute -right-[4vw] -top-[0.16em] select-none text-[clamp(11rem,34vw,30rem)] leading-none text-noir/[0.09]">365</span>
      <Container className="relative grid items-end gap-10 py-14 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-16 md:py-20">
        <div>
          <p className="label inline-block rounded-full bg-noir px-3 py-1.5 font-bold text-rose">{GYM_DRAW.eyebrow}</p>
          <h2 id="tirage-titre" className="display mt-5 text-[clamp(2.8rem,9vw,6.4rem)] !leading-[0.86]">
            {GYM_DRAW.heading[0]}<br /><span className="tirage-offert">{GYM_DRAW.heading[1]}</span>
          </h2>
          <p className="mt-5 text-[clamp(1.15rem,2.4vw,1.5rem)] font-semibold leading-snug">{GYM_DRAW.sub}</p>
          <Link href={cta.href} className="btn-shine label mt-8 inline-flex h-14 w-full items-center justify-center rounded-btn bg-noir px-10 !text-[0.8rem] font-bold text-white transition-[scale] duration-200 hover:scale-[1.04] active:scale-[0.97] sm:w-auto">{cta.label}</Link>
        </div>
        <div>
          <ol className="grid gap-2.5">
            {steps.map((s, i) => (
              <li key={s.title} className="flex items-baseline gap-4 rounded-card bg-noir px-5 py-4 text-white">
                <span aria-hidden className="display shrink-0 text-[1.6rem] leading-none text-rose tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <p className="text-[1.02rem] leading-snug"><strong className="font-semibold">{s.title}</strong> <span className="text-white/75">{s.text}</span></p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[0.85rem] leading-relaxed text-noir/80">
            Un gagnant, tiré au sort parmi les pots achetés. L&apos;abonnement d&apos;un an est pris en charge jusqu&apos;à {formatPrice(GYM_DRAW.capCents)}.{" "}
            <Link href={GYM_DRAW.rulesPath} className="font-semibold underline underline-offset-4">{GYM_DRAW.rules}</Link>
          </p>
        </div>
      </Container>
    </section>
  );
}
