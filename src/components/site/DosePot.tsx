"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { AddToCart } from "@/components/cart/AddToCart";
import { useCart } from "@/components/cart/CartProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import type { CartLine } from "@/lib/types";
import { useLaunch } from "./LaunchContext";
import { Picture } from "./Picture";
import { Pot3D } from "./Pot3D";
import { TurnHint } from "./TurnHint";
import { WaitlistForm } from "./WaitlistForm";
import d from "./dose-pot.module.css";

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Un chiffre d'une dose : « 520 mg », « de caféine par dose ». */
export type Dose = { value: string; label: string };

/** Ce qu'on défile pour passer d'un chiffre au suivant, en svh. */
const STEP_SVH = 38;
/** Ce qu'on défile encore sur le dernier chiffre avant que la section reparte, en nombre de crans. */
const HOLD = 0.6;
/** Le pot tourne avec la page : un tour pour 1 200 px de défilement. */
const TURN_PER_PX = (2 * Math.PI) / 1200;
/** Le tour d'arrivée : un tour complet, qui ralentit. */
const KICK_MS = 1500;

type Turntable = HTMLElement & { turntableRotation: number; resetTurntableRotation: (theta?: number) => void };

/**
 * La section sous le hero de l'accueil (ancre #bouffon) : on découvre la dose en faisant tourner le pot.
 * Refaite de zéro le 2026-12-22 sur fond blanc, sans affiche (elle remplace le slider « T'as cru quoi ? ») : le
 * pot 3D, seul, les chiffres d'une dose, et les boutons sous le chiffre.
 *
 * La section est plus haute que l'écran et son cadre reste collé sous l'en-tête : le pot garde sa place et sa
 * taille du début à la fin. Il tourne avec le défilement, et chaque cran fait passer un chiffre, seul et en
 * très grand — 520 mg de caféine, 8 g de citrulline… jusqu'aux doses du pot. Téléphone : le chiffre sous le
 * pot, et une barre de crans. Ordinateur : le chiffre à gauche du pot, le sommaire de la dose à droite. Crans
 * et sommaire se touchent : on va au chiffre voulu.
 *
 * Le pot reste celui du slider : il tourne seul, fait un tour complet en arrivant à l'écran, se tourne à la
 * souris ou au doigt, et porte l'invitation « 360° » tant qu'on ne l'a pas touché.
 * Mise en page et entrée des chiffres : dose-pot.module.css. Mouvement réduit : rien n'est collé ni animé.
 *
 * `doses` : les chiffres, déjà dans la langue de la page (doseScenes, KeyFacts.tsx).
 * `buy` : le pot que les boutons mettent au panier. Boutique ouverte : « Acheter » (le pot entre au panier s'il
 * n'y est pas déjà, et on va droit à la commande) et « Ajouter au panier » (le pot s'envole, le tiroir s'ouvre).
 * Avant la sortie : le formulaire de la liste d'attente, en une ligne (2026-12-22 : « comme le produit n'est pas
 * encore disponible, au lieu d'un seul bouton "Voir le produit", un formulaire d'e-mail pour avertir quand il sera
 * dispo ») — la même liste que sur la fiche (WaitlistForm, `compact`) — ET le bouton « Voir le produit », en noir,
 * dessous (2026-12-23 : « mais t'as enlevé le bouton Voir le produit » ; il voulait le formulaire en plus du bouton,
 * pas à sa place. Disposition choisie par lui : pleine largeur sous le formulaire, quitte à rétrécir le pot).
 * Sans liste d'attente (base injoignable), ou boutique ouverte sans `buy` (catalogue injoignable) : un seul bouton,
 * « Voir le produit », en rose.
 */
export function DosePot({ doses, buy = null }: { doses: Dose[]; buy?: { item: CartLine; inStock: boolean; preorderEta: string | null } | null }) {
  const { t, lp, money } = useI18n();
  const launch = useLaunch();
  const { items, add } = useCart();
  const router = useRouter();
  const selling = launch.open && buy !== null;
  /** Avant la sortie, quand on peut inscrire quelqu'un : le formulaire passe au-dessus du bouton « Voir le produit ». */
  const waiting = !launch.open && launch.waitlist;
  const buyNow = () => {
    if (!buy) return;
    if (!items.some((line) => line.sku === buy.item.sku)) add(buy.item, 1, { open: false });
    router.push(lp("/checkout"));
  };
  const n = doses.length;
  const piste = useRef<HTMLDivElement>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const numbers = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);

  /** Où en est le défilement dans la section : ce que le cadre a déjà parcouru, et la longueur d'un cran. */
  const measure = useCallback(() => {
    const track = piste.current;
    const frame = cadre.current;
    if (!track || !frame) return null;
    const a = track.getBoundingClientRect();
    const b = frame.getBoundingClientRect();
    const total = a.height - b.height;
    return total > 1 ? { done: b.top - a.top, step: total / (n - 1 + HOLD), top: a.top, stuck: parseFloat(getComputedStyle(frame).top) || 0 } : null;
  }, [n]);

  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const m = measure();
      if (m) setActive(clamp(Math.round(m.done / m.step), 0, n - 1));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [n, measure]);

  // Le chiffre se compte de 0 à sa valeur en entrant en scène, et finit toujours juste.
  useEffect(() => {
    const el = numbers.current[active];
    const text = doses[active]?.value;
    if (!el || !text || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const m = text.match(/\d+(?:[.,]\d+)?/);
    if (!m || m.index === undefined) return;
    const sep = m[0].match(/[.,]/)?.[0];
    const goal = Number(m[0].replace(",", "."));
    const decimals = sep ? m[0].length - m[0].indexOf(sep) - 1 : 0;
    const before = text.slice(0, m.index);
    const after = text.slice(m.index + m[0].length);
    const start = performance.now();
    let frame = 0;
    const run = (now: number) => {
      const k = Math.min(1, (now - start) / 480);
      el.textContent = k === 1 ? text : before + (goal * (1 - (1 - k) ** 3)).toFixed(decimals).replace(".", sep ?? ",") + after;
      if (k < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [active, doses]);

  /** Les crans et le sommaire : aller à un chiffre, c'est défiler jusqu'à lui. */
  const goTo = (i: number) => {
    const m = measure();
    if (m) window.scrollTo({ top: window.scrollY + m.top - m.stuck + i * m.step + 2, behavior: "smooth" });
  };

  return (
    <section id="bouffon" aria-label={t("La formule")} className={`relative scroll-mt-(--entete) border-b bg-fond text-texte ${d.section}`}>
      <div ref={piste} className={d.piste}>
        <div ref={cadre} className={d.cadre}>
          <div className={d.scene} data-liste={waiting || undefined}>
            <div className={d.plateau}>
              {/* Le bouffon : il sort du bord droit de l'écran, derrière le pot, la main tendue pour le prendre.
                  Il avance d'un rien à chaque chiffre (`--pas` : de 0 au premier à 1 au dernier). Décor seulement. */}
              <div aria-hidden className={d.bouffon} style={{ "--pas": n > 1 ? active / (n - 1) : 1 } as CSSProperties}>
                <Picture name="bouffon-main" alt="" sizes="(min-width: 768px) 46vw, 40vw" />
              </div>
              {/* Le pot : même place, même taille, du premier chiffre au dernier */}
              <TurningPot label={t("Faites tourner le pot")} />
            </div>

            <div className={d.colonne}>
              {/* Le chiffre du cran en cours */}
              <div className={d.texte} aria-hidden>
                {doses.map((f, i) => (
                  <p key={f.label} data-actif={i === active || undefined} className={d.chiffre} style={{ "--car": Math.max(3, f.value.length) } as CSSProperties}>
                    <span ref={(el) => { numbers.current[i] = el; }} data-texte={f.value} className={`affiche ${d.nombre}`}>{f.value}</span>
                    <span className={`affiche ${d.nom}`}>{f.label}</span>
                  </p>
                ))}
              </div>
              {/* Sous le chiffre : l'achat quand la boutique vend ; avant la sortie, l'e-mail pour être prévenu, puis la
                  fiche (le formulaire est l'action principale, en rose : le bouton de la fiche passe en noir, comme
                  « Ajouter au panier ») ; sinon la fiche seule */}
              {waiting && <WaitlistForm compact when={launch.when} className={d.liste} />}
              <div className={d.boutons}>
                {selling && buy ? (
                  <>
                    <Button onClick={buyNow} disabled={!buy.inStock} className={d.bouton}>{t("Acheter")} · {money(buy.item.priceCents)}</Button>
                    <AddToCart key={buy.item.sku} item={buy.item} inStock={buy.inStock} preorderEta={buy.preorderEta} text={t("Ajouter au panier")} className={`bg-texte text-fond ${d.bouton}`} />
                  </>
                ) : (
                  <ButtonLink href={lp("/produits/pre-workout")} className={waiting ? `bg-texte text-fond ${d.bouton}` : d.bouton}>{t("Voir le produit")}</ButtonLink>
                )}
              </div>
            </div>

          </div>

          {/* Ordinateur : le sommaire de la dose, en bande sous la scène (la droite du pot est au bouffon). On clique
              un chiffre pour y aller. */}
          <nav aria-label={t("La formule")} className={d.sommaire}>
            <ol>
              {doses.map((f, i) => (
                <li key={f.label}>
                  <button type="button" onClick={() => goTo(i)} aria-current={i === active ? "step" : undefined} data-fait={i < active || undefined} className={`label ${d.rang}`}>
                    <i aria-hidden />
                    <span className="tabular-nums">{pad(i + 1)}</span>
                    <b>{f.value}</b>
                    <span>{f.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          {/* Téléphone : les crans. Un par chiffre ; on touche un cran pour y aller. */}
          <div className={d.crans}>
            {doses.map((f, i) => (
              <button key={f.label} type="button" onClick={() => goTo(i)} aria-label={`${f.value} ${f.label}`} aria-current={i === active ? "step" : undefined} data-fait={i < active || undefined} className={d.cran}>
                <span />
              </button>
            ))}
          </div>
        </div>
        {/* Ce qu'on défile pendant que le cadre reste collé : un cran par chiffre */}
        <div aria-hidden className={d.course} style={{ height: `${((n - 1 + HOLD) * STEP_SVH).toFixed(1)}svh` }} />
      </div>
      {/* Pour les lecteurs d'écran : la dose entière, d'un trait */}
      <ul className="sr-only">
        {doses.map((f) => <li key={f.label}>{f.value} {f.label}</li>)}
      </ul>
    </section>
  );
}

/**
 * Le pot 3D, et ce qui dit qu'on peut le tourner (repris du slider — sans indice, les visiteurs ne le
 * touchaient pas) : il tourne seul, lentement ; il fait un tour complet en arrivant à l'écran ; il tourne avec
 * le défilement de la page ; la pastille « 360° » reste posée au-dessus de lui (sur son couvercle au téléphone, où
 * la hauteur est comptée) tant qu'on ne l'a pas tourné soi-même.
 * En mouvement réduit : le pot est immobile, la pastille reste.
 */
function TurningPot({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<Turntable | null>(null);
  const [touched, setTouched] = useState(false);
  const onReady = useCallback((el: HTMLElement) => setViewer(el as Turntable), []);
  const onTouch = useCallback(() => setTouched(true), []);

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
        const k = Math.min(1, (now - start) / KICK_MS);
        const eased = 1 - (1 - k) ** 3;
        turn((eased - done) * 2 * Math.PI);
        done = eased;
        if (k < 1) frame = requestAnimationFrame(step);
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
    <div ref={box} className={d.pot}>
      <Pot3D alt="" sizes="(min-width: 768px) 36vw, 76vw" still="/models/pre-workout-fools-3d-poster.webp" orbit="0deg 78deg 108%" spin onReady={onReady} onTouch={onTouch} />
      <TurnHint label={label} gone={touched} className={d.invite} />
    </div>
  );
}
