"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";

export type HeroSlide = {
  id: string;
  /** Ce que montre la slide, pour les lecteurs d'écran (« Slide 2 : l'offre »). */
  label: string;
  /** Visuel clair : l'en-tête garde son fond noir, les commandes passent en noir sur blanc. */
  clair?: boolean;
  node: ReactNode;
  /** Mobile : le texte de la slide, affiché sous la scène. */
  pied?: ReactNode;
};

/** Temps d'affichage d'une slide avant de passer seule à la suivante. */
const DELAY = 6500;
/** Durée du glitch entre deux slides (le CSS `hero-glitch`, globals.css, dure 600 ms). */
const GLITCH = 650;
/** Le fondu simple, quand le glitch ne joue pas. */
const FONDU = 700;
const pad = (n: number) => String(n).padStart(2, "0");
/** La progression du défilement, écrite sur les commandes (variable CSS : pas de re-rendu). `null` : trait plein. */
function ecrire(els: (HTMLElement | null)[], p: number | null) {
  for (const el of els) {
    if (!el) continue;
    if (p === null) el.style.removeProperty("--hero-progres");
    else el.style.setProperty("--hero-progres", p.toFixed(3));
  }
}
const reduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Les barres roses du glitch : [position en %, épaisseur en px, départ en ms, sens]. Trois, pas plus. */
const BARRES: [number, number, number, 1 | -1][] = [[23, 5, 40, 1], [57, 3, 220, -1], [81, 8, 400, 1]];

/**
 * Le slider du hero de l'accueil. Les slides sont rendues par le serveur
 * (Hero.tsx) : ce composant ne fait que les empiler, en montrer une, et poser
 * les commandes. Sans JavaScript, la première slide — le hero dark, avec le
 * h1 — reste affichée.
 *
 * Mobile : la scène fait un écran (plus sur un téléphone très court : il faut
 * la place du pot de l'affiche, 130 % de la largeur, et du bouton) ; on change de slide en glissant le doigt ou
 * aux deux traits du bas. Sous la scène, le texte de la slide (`pied`) puis
 * la mention légale. Ordinateur : flèches et compteur en bas à droite, la mention
 * en bas à gauche.
 *
 * Défilement automatique : toutes les 6,5 s, jamais pendant l'intro rose, ni
 * au survol, ni quand un élément du hero a le focus, ni une fois la page
 * défilée (le compte se met en pause et reprend). Il s'arrête pour de bon au premier geste (flèche, trait,
 * glissement, bouton pause) et n'existe pas en mouvement réduit. Le trait de la slide (mobile) et la barre
 * sous le compteur (ordinateur) montrent où il en est.
 *
 * Le hero dynamique (2026-12-20, « carte blanche ») — styles en fin de globals.css, tout coupé en mouvement réduit :
 *  - le changement de slide est un glitch, comme l'intro : la slide qui arrive se recompose en bandes décalées,
 *    trois barres roses la traversent (au plus un glitch par seconde : jamais plus de 3 éclairs par seconde) ;
 *  - le texte de la slide entre en cascade (`data-anim`). Pas à l'arrivée sur la page, où le h1 est déjà
 *    affiché par le serveur ; sauf si l'intro rose le recouvre : il entre alors quand elle se déchire ;
 *  - l'image zoome lentement (CSS seul, dès le premier affichage) ;
 *  - ordinateur : parallaxe à la souris ; partout : l'image zoome et s'assombrit quand on quitte le hero en
 *    défilant. Ces deux-là passent par des variables CSS posées sur la section, sans re-rendu React.
 */
export function HeroSlider({ slides, legal }: { slides: HeroSlide[]; legal: string }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  // La slide qui s'en va, le temps du glitch (ou du fondu) ; `key` relance les barres roses.
  const [trans, setTrans] = useState<{ from: number; glitch: boolean; key: number } | null>(null);
  // Le texte de la slide active entre en cascade : jamais sur le h1 déjà affiché à l'arrivée.
  const [animer, setAnimer] = useState(false);
  const section = useRef<HTMLElement>(null);
  const progres = useRef<(HTMLDivElement | null)[]>([]);
  const indexRef = useRef(0);
  const dernierGlitch = useRef(-Infinity);
  const ecoule = useRef(0);
  const hold = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const clair = Boolean(slides[index].clair);
  const { t } = useI18n();

  /** Passe à la slide `i` : glitch si le mouvement est permis et que le dernier date d'au moins une seconde. */
  const changer = useCallback((i: number) => {
    const from = indexRef.current;
    const next = ((i % count) + count) % count;
    if (next === from) return;
    indexRef.current = next;
    setIndex(next);
    if (reduit()) return setTrans(null);
    const now = performance.now();
    const glitch = now - dernierGlitch.current >= 1000;
    if (glitch) dernierGlitch.current = now;
    setAnimer(true);
    setTrans((p) => ({ from, glitch, key: (p?.key ?? 0) + 1 }));
  }, [count]);

  const go = (i: number) => {
    setAuto(false);
    changer(i);
  };

  // Nouvelle slide : le compte repart de zéro, avant l'affichage (sinon le trait se montre plein une image).
  useLayoutEffect(() => {
    ecoule.current = 0;
    for (const el of progres.current) if (el?.style.getPropertyValue("--hero-progres")) el.style.setProperty("--hero-progres", "0");
  }, [index]);

  // La fin du glitch (ou du fondu) : la slide sortante disparaît sous la nouvelle.
  useEffect(() => {
    if (!trans) return;
    const id = window.setTimeout(() => setTrans(null), trans.glitch ? GLITCH : FONDU);
    return () => window.clearTimeout(id);
  }, [trans]);

  // L'intro rose recouvre la page à l'hydratation : le titre entrera en cascade quand elle se déchire (le CSS le
  // tient en pause tant que <html data-intro> vaut play, et le lâche au passage à glitch, sous les bandes roses).
  useEffect(() => {
    // Une seule fois, à l'hydratation : l'état de l'intro n'est connu que du navigateur.
    if (document.documentElement.dataset.intro === "play" && !reduit()) setAnimer(true);
  }, []);

  // Une fenêtre ouverte depuis une affiche (les clés du tirage : KeysEgg) arrête le défilement pour de bon.
  useEffect(() => {
    const pause = () => setAuto(false);
    window.addEventListener("fools:hero-pause", pause);
    return () => window.removeEventListener("fools:hero-pause", pause);
  }, []);

  // Le défilement automatique, image par image : le temps ne compte que quand rien ne le retient. Retenu
  // (intro, survol, focus, page défilée, onglet caché), il ne regarde plus que toutes les 250 ms : pas de
  // travail à chaque image pendant qu'on lit le reste de la page.
  useEffect(() => {
    if (!auto || count < 2 || reduit()) return;
    let raf = 0;
    let dors = 0;
    let last = performance.now();
    let ecrit = -1;
    const els = progres.current;
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const intro = document.documentElement.dataset.intro;
      const waiting = intro === "play" || intro === "glitch" || intro === "fade" || hold.current || document.hidden || window.scrollY > window.innerHeight * 0.5;
      if (!waiting) ecoule.current += dt;
      if (ecoule.current >= DELAY) {
        ecoule.current = 0;
        changer(indexRef.current + 1);
      }
      const p = Math.round((ecoule.current / DELAY) * 1000) / 1000;
      if (p !== ecrit) {
        ecrit = p;
        ecrire(els, p);
      }
      if (waiting) {
        dors = window.setTimeout(() => {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }, 250);
      } else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(dors);
      ecrire(els, null);
    };
  }, [auto, count, changer]);

  // La sortie du hero au défilement : de 0 à 1 écran défilé, `--hero-sortie` va de 0 à 1 (globals.css).
  // La place du hero est mesurée au montage et au redimensionnement, jamais dans la boucle : lire la mise en
  // page à chaque image forcerait un recalcul (d'autres effets de la page écrivent dans la même image).
  useEffect(() => {
    const el = section.current;
    if (!el || reduit()) return;
    let raf = 0;
    let last = -1;
    let haut = 0;
    let vh = 1;
    const mesure = () => {
      haut = el.getBoundingClientRect().top + window.scrollY;
      vh = window.innerHeight || 1;
    };
    const maj = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, (window.scrollY - haut) / vh));
      const r = Math.round(p * 1000) / 1000;
      if (r === last) return;
      last = r;
      el.style.setProperty("--hero-sortie", String(r));
    };
    const demande = () => { if (!raf) raf = requestAnimationFrame(maj); };
    const redimensionne = () => { mesure(); demande(); };
    mesure();
    maj();
    window.addEventListener("scroll", demande, { passive: true });
    window.addEventListener("resize", redimensionne);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", demande);
      window.removeEventListener("resize", redimensionne);
      el.style.removeProperty("--hero-sortie");
    };
  }, []);

  // Ordinateur (souris, au moins 1024 px) : l'image suit le curseur à l'opposé (±12 px), le titre avec lui
  // (±6 px ; pas le bouton), lissé image par image.
  useEffect(() => {
    const el = section.current;
    const mq = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
    if (!el || reduit()) return;
    let raf = 0;
    let rect: DOMRect | null = null;
    let cx = 0, cy = 0, x = 0, y = 0;
    const poser = () => {
      el.style.setProperty("--hero-px", `${(-x * 12).toFixed(2)}px`);
      el.style.setProperty("--hero-py", `${(-y * 12).toFixed(2)}px`);
      el.style.setProperty("--hero-tx", `${(x * 6).toFixed(2)}px`);
      el.style.setProperty("--hero-ty", `${(y * 6).toFixed(2)}px`);
    };
    const anime = () => {
      x += (cx - x) * 0.08;
      y += (cy - y) * 0.08;
      if (Math.abs(cx - x) < 0.002 && Math.abs(cy - y) < 0.002) {
        x = cx;
        y = cy;
        raf = 0;
      } else raf = requestAnimationFrame(anime);
      poser();
    };
    const lancer = () => { if (!raf) raf = requestAnimationFrame(anime); };
    const bouge = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !mq.matches) return;
      rect ??= el.getBoundingClientRect();
      cx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      cy = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      lancer();
    };
    const quitte = () => { cx = 0; cy = 0; rect = null; lancer(); };
    const oublie = () => { rect = null; };
    el.addEventListener("pointermove", bouge, { passive: true });
    el.addEventListener("pointerleave", quitte);
    window.addEventListener("scroll", oublie, { passive: true });
    window.addEventListener("resize", oublie);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", bouge);
      el.removeEventListener("pointerleave", quitte);
      window.removeEventListener("scroll", oublie);
      window.removeEventListener("resize", oublie);
      for (const v of ["--hero-px", "--hero-py", "--hero-tx", "--hero-ty"]) el.style.removeProperty(v);
    };
  }, []);

  const chip = `label flex h-10 items-center justify-center rounded-full border backdrop-blur transition-colors hover:border-rose hover:bg-rose hover:text-noir ${clair ? "border-noir/20 bg-white/80 text-noir" : "border-white/25 bg-black/50 text-[#f2f0ea]"}`;

  return (
    <section ref={section} data-clair={clair ? "" : undefined} {...(count > 1 ? { "aria-roledescription": t("carrousel"), "aria-label": t("À la une") } : {})} className="hero relative isolate">
      <div
        className="relative grid h-[max(100svh,calc(130vw+6rem))] overflow-hidden bg-noir lg:h-auto"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") hold.current = true; }}
        onPointerLeave={() => { hold.current = false; }}
        onFocusCapture={() => { hold.current = true; }}
        onBlurCapture={() => { hold.current = false; }}
        onTouchStart={(e) => {
          // Un doigt posé sur un produit en 3D le fait tourner : ce n'est pas un changement de slide, et le défilement s'arrête.
          if ((e.target as Element).closest("model-viewer")) {
            touch.current = null;
            setAuto(false);
            return;
          }
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || count < 2) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        {slides.map((s, i) => {
          const active = i === index;
          const sortant = trans?.from === i && !active;
          // Glitch : la nouvelle slide est posée d'un coup, découpée en bandes (CSS), au-dessus de l'ancienne qui
          // reste affichée dessous. Sinon, le fondu d'avant.
          const etat = active
            ? `z-[2] opacity-100 ${trans?.glitch ? "" : "transition-opacity duration-700 ease-(--ease-scult)"}`
            : sortant
              ? `pointer-events-none z-[1] ${trans.glitch ? "opacity-100" : "opacity-0 transition-opacity duration-700 ease-(--ease-scult)"}`
              : "pointer-events-none opacity-0";
          return (
            <div
              key={s.id}
              {...(count > 1 ? { role: "group", "aria-roledescription": t("slide"), "aria-label": t(`${i + 1} sur ${count} : ${s.label}`) } : {})}
              aria-hidden={!active}
              inert={!active}
              data-actif={active ? "" : undefined}
              data-sortant={sortant ? (trans.glitch ? "glitch" : "") : undefined}
              data-glitch={active && trans?.glitch ? "" : undefined}
              data-anim={active && animer ? "" : undefined}
              className={`hero-slide relative col-start-1 row-start-1 min-h-0 ${etat}`}
            >
              {s.node}
            </div>
          );
        })}

        {/* Les barres roses du glitch, qui traversent la scène une fois chacune */}
        {trans?.glitch && (
          <div key={trans.key} aria-hidden className="hero-barres pointer-events-none absolute inset-0 z-[3] overflow-hidden">
            {BARRES.map(([top, h, delay, sens]) => (
              <span key={top} style={{ top: `${top}%`, height: h, animationDelay: `${delay}ms`, animationDirection: sens < 0 ? "reverse" : undefined }} />
            ))}
          </div>
        )}

        {count > 1 && (
          <>
            {/* Mobile : un trait par slide, sous le bouton ; celui de la slide active se remplit pendant le défilement automatique */}
            <div ref={(el) => { progres.current[0] = el; }} className="absolute inset-x-0 bottom-2.5 z-20 flex justify-center gap-2 lg:hidden">
              {slides.map((s, i) => (
                <button key={s.id} type="button" onClick={() => go(i)} aria-label={t(`Slide ${i + 1} : ${s.label}`)} aria-current={i === index} className="flex h-6 w-9 items-center">
                  <span className={`relative h-1 w-full overflow-hidden rounded-full transition-colors ${clair ? "bg-noir/25" : "bg-white/30"}`}>
                    {i === index && <span className="hero-progres absolute inset-0 rounded-full bg-rose" />}
                  </span>
                </button>
              ))}
            </div>
            {/* Ordinateur : compteur (et sa barre de progression), flèches, pause */}
            <div ref={(el) => { progres.current[1] = el; }} className="absolute bottom-7 right-10 z-20 hidden items-center gap-2 lg:flex">
              <span className={`${chip} pointer-events-none relative overflow-hidden px-4 tabular-nums`} aria-live="polite">
                {pad(index + 1)} / {pad(count)}
                <span aria-hidden className={`hero-progres absolute inset-x-4 bottom-1.5 h-0.5 rounded-full bg-rose motion-reduce:hidden ${auto ? "" : "opacity-0"}`} />
              </span>
              <button type="button" onClick={() => go(index - 1)} aria-label={t("Slide précédente")} className={`${chip} w-10`}>←</button>
              <button type="button" onClick={() => go(index + 1)} aria-label={t("Slide suivante")} className={`${chip} w-10`}>→</button>
              <button type="button" onClick={() => setAuto((v) => !v)} aria-label={t(auto ? "Arrêter le défilement automatique" : "Relancer le défilement automatique")} className={`${chip} w-10 motion-reduce:hidden`}>
                <span aria-hidden>{auto ? "❚❚" : "▶"}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Mobile : le texte du hero, sous la scène. Ordinateur : il ne reste que la mention, posée en bas à gauche de la scène. */}
      <div className="sombre bg-fond px-5 pb-7 pt-5 lg:absolute lg:bottom-7 lg:left-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))] lg:z-20 lg:bg-transparent lg:p-0">
        {/* Les textes des slides, empilés : la hauteur du bloc ne change pas d'une slide à l'autre */}
        {slides.some((s) => s.pied) && (
          <div className="mb-7 grid lg:hidden">
            {slides.map((s, i) => (
              <div key={s.id} aria-hidden={i !== index} className={`col-start-1 row-start-1 transition-opacity duration-500 ${i === index ? "opacity-100" : "invisible opacity-0"}`}>{s.pied}</div>
            ))}
          </div>
        )}
        <p className={`label !text-[0.5625rem] leading-relaxed text-discret ${clair ? "lg:text-noir/70" : ""}`}>{legal}</p>
      </div>
    </section>
  );
}
