"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { AddToCart } from "@/components/cart/AddToCart";
import type { CartLine } from "@/lib/types";
import { imageSize } from "@/lib/content/images";
import { SLIDES } from "@/lib/content/site";
import { useI18n } from "@/lib/i18n/client";
import { Picture } from "./Picture";
import { useLaunch } from "./LaunchContext";
import { Pot3D } from "./Pot3D";
import { TurnHint } from "./TurnHint";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Le slider de l'accueil (ancre #bouffon), sous le hero : des
 * visuels plein cadre, bord à bord. Les slides sont dans lib/content/site.ts.
 *
 * Chaque slide a une « scène » aux proportions exactes de son visuel : tout ce
 * qu'on pose dessus se place en pourcentages de l'image et tombe donc au même
 * endroit à toutes les tailles. Ordinateur : la scène occupe toute la largeur.
 * Mobile : le cadre est en 4:5 et la scène, plus large que lui, est centrée
 * sur son pot.
 *
 * `buy` : le pot à mettre au panier depuis la slide, à côté du bouton vers la
 * fiche ; sans lui (catalogue injoignable), il ne reste que le lien.
 *
 * Le pot 3D (`pot`) recouvre le pot central peint dans le visuel ; on le fait
 * tourner à la souris ou au doigt, et il le montre (SlidePot) : il tourne seul,
 * suit le défilement et porte une invitation. Sans 3D, il n'y a rien à
 * recouvrir : le pot peint reste. Les slides se changent aux flèches (pas au
 * glissement du doigt, réservé au pot), et les commandes n'apparaissent qu'à
 * partir de deux slides.
 */
export function Slider({ buy = null }: { buy?: { item: CartLine; inStock: boolean; preorderEta: string | null } | null }) {
  const { t, tr, lp } = useI18n();
  // Les slides dans la langue de la page : textes traduits, liens à l'adresse de la langue.
  const slides = tr(SLIDES);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const go = (i: number) => setIndex(((i % count) + count) % count);
  const launch = useLaunch();

  return (
    <section id="bouffon" aria-roledescription={t("carrousel")} aria-label={t("À la une")} className="relative scroll-mt-(--entete) overflow-hidden border-b bg-surface">
      <div className="relative grid">
        {slides.map((s, i) => {
          const active = i === index;
          const { width, height } = imageSize(s.image);
          // La scène : aux proportions du visuel ; sur mobile, glissée pour centrer le pot dans le cadre.
          const stage = { aspectRatio: `${width} / ${height}`, "--centre": `-${s.pot?.x ?? 50}%` } as CSSProperties;
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription={t("slide")}
              aria-label={t(`${i + 1} sur ${count}`)}
              aria-hidden={!active}
              inert={!active}
              className={`relative col-start-1 row-start-1 aspect-[4/5] overflow-hidden transition-opacity duration-700 ease-(--ease-scult) md:aspect-auto ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <div style={stage} className="absolute left-1/2 top-0 h-full translate-x-(--centre) md:relative md:left-0 md:h-auto md:w-full md:translate-x-0">
                <Picture name={s.image} alt={s.alt} sizes="(min-width: 768px) 100vw, 222vw" className="absolute inset-0 h-full w-full object-cover" />
                {s.pot && <SlidePot pot={s.pot} />}
              </div>
              {/* Les boutons sont dans un bloc en absolu : la classe du reflet leur impose `position: relative`.
                  Deux autocollants collés de travers sur l'affiche (`btn-sticker`, globals.css) : l'achat en rose,
                  la fiche en noir à ombre rose — lisibles sur le pot noir comme sur le fond clair. */}
              <div className="absolute inset-x-5 bottom-6 flex gap-4 md:inset-x-auto md:bottom-11 md:left-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))] md:gap-6">
                {/* Avant la sortie : pas d'achat, un lien vers la liste d'attente */}
                {launch.open
                  ? buy && <AddToCart key={buy.item.sku} item={buy.item} inStock={buy.inStock} preorderEta={buy.preorderEta} className="btn-sticker flex-1 md:flex-none" />
                  : launch.waitlist && <ButtonLink href={lp("/produits/pre-workout#liste")} className="btn-sticker flex-1 md:flex-none">{t("Préviens-moi")}</ButtonLink>}
                <ButtonLink href={s.cta.href} className="btn-sticker btn-sticker--noir flex-1 md:flex-none">{s.cta.label}<span aria-hidden className="btn-sticker-fleche">→</span></ButtonLink>
              </div>
            </div>
          );
        })}

        {count > 1 && (
          <div className="absolute bottom-5 right-5 z-10 flex items-center gap-2 md:bottom-10 md:right-10">
            <span className="label rounded-full bg-fond/80 px-3 py-2 tabular-nums" aria-live="polite">{pad(index + 1)} / {pad(count)}</span>
            <button type="button" onClick={() => go(index - 1)} aria-label={t("Slide précédente")} className="label flex h-10 w-10 items-center justify-center rounded-full bg-fond/80 hover:bg-rose hover:text-noir">←</button>
            <button type="button" onClick={() => go(index + 1)} aria-label={t("Slide suivante")} className="label flex h-10 w-10 items-center justify-center rounded-full bg-fond/80 hover:bg-rose hover:text-noir">→</button>
          </div>
        )}
      </div>
    </section>
  );
}

type Turntable = HTMLElement & { turntableRotation: number; resetTurntableRotation: (theta?: number) => void };

/** Le pot tourne avec la page : un tour pour 1 200 px de défilement. */
const TURN_PER_PX = (2 * Math.PI) / 1200;
/** Le tour d'arrivée : un tour complet, qui ralentit. */
const KICK_MS = 1500;

/**
 * Le pot 3D d'une slide, et ce qui dit qu'on peut le tourner — sans indice,
 * les visiteurs ne le touchaient pas :
 *  - il tourne seul, lentement, dès qu'il est chargé ;
 *  - il fait un tour complet quand la slide arrive à l'écran ;
 *  - il tourne avec le défilement de la page ;
 *  - une pastille « 360° · Faites tourner le pot » reste posée au-dessus de lui tant
 *    qu'on ne l'a pas tourné soi-même.
 * En mouvement réduit : le pot est immobile, la pastille reste.
 */
function SlidePot({ pot }: { pot: { x: number; y: number; width: number; tilt: number; orbit: string } }) {
  const box = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<Turntable | null>(null);
  const [touched, setTouched] = useState(false);
  const onReady = useCallback((el: HTMLElement) => setViewer(el as Turntable), []);
  const onTouch = useCallback(() => setTouched(true), []);
  const { t } = useI18n();

  useEffect(() => {
    const host = box.current;
    if (!viewer || !host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const turn = (rad: number) => viewer.resetTurntableRotation(viewer.turntableRotation + rad);
    let near = false;
    let kicked = false;
    let frame = 0;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (near) turn((y - last) * TURN_PER_PX);
      last = y;
    };
    const kick = () => {
      const start = performance.now();
      let done = 0;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / KICK_MS);
        const eased = 1 - (1 - t) ** 3;
        turn((eased - done) * 2 * Math.PI);
        done = eased;
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (!kicked && entry.intersectionRatio >= 0.45) {
          kicked = true;
          kick();
        }
      },
      { threshold: [0, 0.45] },
    );
    io.observe(host);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [viewer]);

  return (
    <>
      <div
        ref={box}
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${pot.x}%`, top: `${pot.y}%`, width: `${pot.width}%`, rotate: `${pot.tilt}deg` }}
      >
        <Pot3D alt="" orbit={pot.orbit} spin onReady={onReady} onTouch={onTouch} />
      </div>
      {/* L'invitation : au-dessus du couvercle, à l'horizontale (hors du bloc incliné) */}
      <TurnHint label={t("Faites tourner le pot")} gone={touched} className="absolute top-[2.5%] -translate-x-1/2" style={{ left: `${pot.x}%` }} />
    </>
  );
}
