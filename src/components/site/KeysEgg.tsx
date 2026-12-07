"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

/**
 * L'œuf de Pâques des clés, sur la deuxième affiche du hero (2026-12-06 : « les clés, je veux qu'il y ait un easter
 * egg qui ouvre un casier, avec une animation 3D, une salle en 3D et un texte qui s'affiche : un an à gagner »).
 *
 * Les clés que tient le bouffon sont un bouton, sans cadre : seul un éclat rose passe dessus de temps en temps.
 * Un clic ouvre le film du casier en plein écran (« la scène doit être en plein écran ») : la clé tourne, la porte
 * du casier 001 s'ouvre sur un flot de lumière rose, puis on est dans la salle blanche — le néon FOOLS, le bouffon
 * qui bouge, le pot et les clés sur le banc (scripts/3d/casier-film.mjs). Deux films, un large pour un écran couché,
 * un haut pour un écran debout ; le texte du tirage se pose dessus une fois dans la salle — à gauche sur le premier
 * (en noir, sur le mur blanc), en bas sur le second (en clair, sur le banc noir).
 *
 * Le bouton suit les clés : l'affiche est recadrée par le navigateur (`object-fit: cover`) selon la taille de
 * l'écran, on refait donc le même calcul que lui pour retrouver où elles tombent. `boxes` donne leur place dans
 * chaque image, en fractions de sa largeur et de sa hauteur.
 */
type Box = [number, number, number, number]; // gauche, haut, droite, bas (0 à 1)
export type KeysEggTexts = { label: string; badge: string; title: { main: string; accent: string }; text: string; cta: { label: string; href: string }; rules: { label: string; href: string }; close: string; alt: string };

const film = (portrait: boolean) => `/casier/fools-casier-${portrait ? "portrait" : "paysage"}.mp4`;
const poster = (portrait: boolean) => `/casier/fools-casier-${portrait ? "portrait" : "paysage"}.jpg`;
/** Le texte apparaît une fois dans la salle (le film dure 7 s, la salle arrive à 2,8 s). */
const REVEAL = 4.3;

export function KeysEgg({ boxes, texts }: { boxes: { desktop: Box; mobile: Box }; texts: KeysEggTexts }) {
  const button = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [calm, setCalm] = useState(false);
  const [portrait, setPortrait] = useState(false);

  // Où sont les clés à l'écran : le calcul de `object-fit: cover`, refait à chaque changement de taille.
  useLayoutEffect(() => {
    const root = button.current?.parentElement;
    const img = root?.querySelector<HTMLImageElement>("img.hero-affiche");
    if (!root || !img) return;
    const measure = () => {
      if (!img.naturalWidth) return;
      const frame = root.getBoundingClientRect(), r = img.getBoundingClientRect();
      const box = img.currentSrc.includes("-mobile-") ? boxes.mobile : boxes.desktop;
      const scale = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      const x0 = r.left - frame.left + (r.width - w) * (Number.isFinite(px) ? px : 0.5), y0 = r.top - frame.top + (r.height - h) * (Number.isFinite(py) ? py : 0.5);
      setPlace({ left: x0 + box[0] * w, top: y0 + box[1] * h, width: (box[2] - box[0]) * w, height: (box[3] - box[1]) * h });
    };
    measure();
    img.addEventListener("load", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(img);
    ro.observe(root);
    return () => { img.removeEventListener("load", measure); ro.disconnect(); };
  }, [boxes]);

  const close = useCallback(() => { setOpen(false); setRevealed(false); button.current?.focus(); }, []);
  useEffect(() => {
    if (!open) return;
    // Le slider ne doit pas changer d'affiche derrière la fenêtre ; la page ne défile pas dessous.
    window.dispatchEvent(new Event("fools:hero-pause"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCalm(reduce);
    if (reduce) setRevealed(true);
    // Le film qui va avec l'écran : debout ou couché. Si on tourne le téléphone, l'autre film repart du début.
    const debout = window.matchMedia("(orientation: portrait)");
    const turn = () => { setPortrait(debout.matches); if (!reduce) setRevealed(false); };
    setPortrait(debout.matches);
    debout.addEventListener("change", turn);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closer.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => { document.documentElement.style.overflow = overflow; window.removeEventListener("keydown", onKey); debout.removeEventListener("change", turn); };
  }, [open, close]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={texts.label}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        style={place ? { left: place.left, top: place.top, width: place.width, height: place.height } : { display: "none" }}
        className="cles-oeuf absolute z-[5] cursor-pointer rounded-[40%] outline-offset-4"
      >
        <span aria-hidden className="cles-eclat" />
      </button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label={`${texts.title.main} ${texts.title.accent}`} className={`${portrait ? "sombre " : ""}fixed inset-0 z-[200] overflow-hidden bg-black text-texte`}>
          {calm ? (
            // Mouvement réduit : la dernière image du film, sans le film.
            // eslint-disable-next-line @next/next/no-img-element -- image fixe du film, déjà à la bonne taille
            <img src={poster(portrait)} alt={texts.alt} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <video
              key={portrait ? "portrait" : "paysage"}
              src={film(portrait)}
              poster={poster(portrait)}
              autoPlay
              muted
              playsInline
              preload="auto"
              aria-label={texts.alt}
              onTimeUpdate={(e) => { if (e.currentTarget.currentTime >= REVEAL) setRevealed(true); }}
              onEnded={() => setRevealed(true)}
              onError={() => setRevealed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {/* Le voile sous le texte : à gauche sur le film large, en bas sur le film haut. Il arrive avec lui. */}
          <div aria-hidden className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${revealed ? "opacity-100" : "opacity-0"} ${portrait ? "bg-[linear-gradient(0deg,rgb(0_0_0/0.94)_0%,rgb(0_0_0/0.8)_18%,transparent_34%)]" : "bg-[linear-gradient(90deg,rgb(255_255_255/0.93)_0%,rgb(255_255_255/0.8)_30%,transparent_54%)]"}`} />
          <button ref={closer} type="button" onClick={close} aria-label={texts.close} className="label absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/60 text-[1.1rem] text-white hover:border-rose hover:bg-rose hover:text-noir">×</button>
          <div className={`absolute ${portrait ? "inset-x-0 bottom-0 px-5 pb-[max(1.4rem,env(safe-area-inset-bottom))] text-center" : "left-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))] top-1/2 w-[min(34rem,42vw)] -translate-y-1/2 text-left"}`}>
          <div className={`transition-[opacity,transform] duration-700 ${revealed ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
            <p className="label inline-block rounded-full bg-rose px-4 py-1.5 !text-[0.8rem] font-bold text-noir">{texts.badge}</p>
            {/* Écran debout : le pot occupe le milieu du film, le texte n'a que le bas — le titre tient sur une ligne, sans la phrase. */}
            {portrait
              ? <h2 className="affiche mt-3 whitespace-nowrap text-[min(9.4vw,3rem)]">{texts.title.main} <span className="text-rose">{texts.title.accent}</span></h2>
              : <h2 className="affiche mt-4 text-[clamp(3.4rem,7.4vw,7.2rem)]">{texts.title.main}<br /><span className="text-rose">{texts.title.accent}</span></h2>}
            {!portrait && <p className="mt-4 text-balance text-[1.05rem] leading-relaxed text-doux">{texts.text}</p>}
            <div className={`flex items-center ${portrait ? "mt-4 flex-col gap-3" : "mt-7 flex-row gap-7"}`}>
              <Link href={texts.cta.href} onClick={close} className={`label inline-flex items-center justify-center rounded-full bg-rose px-10 !text-[0.85rem] font-bold text-noir transition-transform hover:scale-[1.03] ${portrait ? "h-[3.25rem] w-full" : "h-14"}`}>{texts.cta.label}</Link>
              <Link href={texts.rules.href} onClick={close} className="label underline decoration-rose decoration-2 underline-offset-[6px] hover:text-rose">{texts.rules.label}</Link>
            </div>
          </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
