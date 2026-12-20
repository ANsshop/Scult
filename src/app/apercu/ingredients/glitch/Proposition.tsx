"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "@/components/site/Mouvement";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, INTRO, KEY_FACTS } from "@/lib/content/site";
import { useI18n } from "@/lib/i18n/client";
import s from "./glitch.module.css";

export const META = {
  nom: "Le glitch",
  idee: "La blague du site appliquée à la formule : la section arrive déguisée en faux site rose tout mignon, puis glitche en bandes comme l'intro et révèle la vraie, noire et brutale, avec des chiffres géants.",
};

/* ————— Le contenu : tout vient de cri-formule.json et de site.ts ————— */

const amount = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");
const COUNT = FORMULE.complexe.ingredients.length;
/** Les chiffres d'une dose (les mêmes que KEY_FIGURES de KeyFacts.tsx, qui ne peut pas venir dans le navigateur). */
const FIGURES: { value: string; label: string; focus?: boolean }[] = [
  { value: amount("L-citrulline"), label: "de L-citrulline" },
  { value: amount("Bêta-alanine"), label: "de bêta-alanine" },
  { value: amount("L-tyrosine"), label: "de L-tyrosine" },
  { value: FORMULE.cafeineTotale, label: "de caféine (caféine anhydre et guarana)" },
  { value: FORMULE.complexe.quantite, label: `de ${FORMULE.complexe.nom.replace(/^C/, "c")}`, focus: true },
  { value: `${FORMULE.doses} doses`, label: `par pot de ${FORMULE.poids}` },
];

/** « 3 000 mg » → [« 3 000 », « mg »] ; « 20 doses » → [« 20 », « doses »]. */
function nombre(v: string): [string, string] {
  const m = v.match(/^([\d\s  ,.]*\d)\s*(.*)$/);
  return m ? [m[1], m[2]] : [v, ""];
}
/** « Mucuna pruriens (L-DOPA 99 %) » → le nom, et sa précision entre parenthèses. */
function split(nom: string): { name: string; detail: string | null } {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}
const mg = (q: string) => Number(q.replace(/[^\d]/g, ""));

/** D'où viennent les 520 mg : les deux nombres de cafeineDetail (300 et 220), et les deux actifs qui les apportent. */
const SOURCES = (() => {
  const n = [...FORMULE.cafeineDetail.matchAll(/(\d[\d\s ]*)\s?mg/g)].map((m) => m[1].trim());
  const guarana = FORMULE.actifs.find((a) => a.nom.startsWith("Extrait de guarana"))?.nom ?? "";
  if (n.length < 2 || !guarana) return null;
  return [
    { mg: n[0], nom: "Caféine anhydre" },
    { mg: n[1], nom: guarana },
  ];
})();

/** Le titre en deux lignes : la première moitié en blanc, la seconde en rose. */
function deuxLignes(titre: string): [string, string] {
  const mots = titre.split(" ");
  const coupe = Math.ceil(mots.length / 2);
  return [mots.slice(0, coupe).join(" "), mots.slice(coupe).join(" ")];
}

const POT = "/bouffon/pre-workout-fools-detoure";

/* ————— Le glitch ————— */

/** Le faux site reste à l'écran ce temps-là, une fois la section bien montée, avant de glitcher. */
const ROSE_MS = 650;
const GLITCH_MS = 700;
/** Les bandes (hauteur en % de l'écran, nombre de passes où elles restent roses), comme l'intro ; huit, pas douze : moins à peindre. */
const BANDES: [number, number][] = [[9, 2], [3, 4], [16, 0], [11, 3], [4, 4], [19, 1], [14, 2], [24, 3]];
/** Les barres roses pleines : [position en %, épaisseur en px, départ en ms, sens]. */
const BARRES: [number, number, number, 1 | -1][] = [[21, 6, 40, 1], [46, 4, 190, -1], [69, 10, 330, 1], [88, 5, 440, -1]];
const DECALAGE = [0.03, 0.05, 0.08, 0.11, 0.15, 0.2, 0.26, 0.34];

/**
 * Le déroulé, sans aucun rendu React : on n'écrit que dans le DOM (data-etat, bandes clonées, texte du compteur).
 * rose → glitch → vrai. Sans JS, en mouvement réduit, ou si la section est déjà à l'écran au montage : la vraie
 * section, tout de suite.
 */
function useGlitch(section: React.RefObject<HTMLElement | null>, rose: React.RefObject<HTMLDivElement | null>, bandes: React.RefObject<HTMLDivElement | null>, compteur: React.RefObject<HTMLSpanElement | null>) {
  useEffect(() => {
    const el = section.current, faux = rose.current, boite = bandes.current;
    if (!el || !faux || !boite) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const H0 = window.innerHeight;
    if (el.getBoundingClientRect().top < H0 * 0.6) return; // déjà là (retour, ancre) : pas de blague
    try { void document.fonts.load("1em Pacifico"); } catch { /* sans l'API des polices */ }
    el.dataset.etat = "rose";

    let timer = 0, fin = 0, parti = false;
    let seed = 7;
    const alea = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };

    // Le compteur du 520 : sa largeur finale est lue AVANT toute écriture (pas de mise en page forcée).
    const compter = (largeur: number) => {
      const span = compteur.current, noeud = span?.firstChild;
      if (!span || !(noeud instanceof Text)) return;
      const final = noeud.nodeValue ?? "";
      const cible = Number(final.replace(/[^\d]/g, ""));
      if (!cible) return;
      span.style.minWidth = `${largeur}px`;
      // Il part quand les bandes s'éteignent : pas de texte géant à repeindre pendant le glitch.
      const debut = performance.now() + 520;
      const pas = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - debut) / 650));
        noeud.nodeValue = t < 1 ? String(Math.round(cible * (1 - (1 - t) ** 3))) : final;
        if (t < 1) requestAnimationFrame(pas);
        else span.style.minWidth = "";
      };
      noeud.nodeValue = "0";
      requestAnimationFrame(pas);
    };

    // Les bandes sont préparées à l'avance, quand la section est encore sous l'écran : les copies du faux site sont
    // mises en page à ce moment-là, cachées. Au glitch, il ne reste qu'à les placer (transform) et à les montrer.
    let pret = false;
    let copies: HTMLElement[] = [], hauts: number[] = [];
    const preparer = () => {
      if (pret) return;
      pret = true;
      const H = Math.round(window.innerHeight * 1.2), W = el.clientWidth, hSection = el.offsetHeight; // 1,2 : la barre d'adresse peut bouger
      boite.style.height = `${H}px`;
      let y = 0;
      const frag = document.createDocumentFragment();
      BANDES.forEach((b, i) => {
        const bh = i === BANDES.length - 1 ? H - y : Math.round((H * b[0]) / 100);
        const t = document.createElement("div");
        let css = `top:${y}px;height:${bh}px;`;
        DECALAGE.forEach((d, k) => (css += `--x${k + 1}:${Math.round(alea() * 2 * d * W)}px;`));
        for (let p = 2; p <= 4; p++) css += `--o${p}:${b[1] >= p ? 1 : 0};`;
        if (b[1] < 1) css += "--o1:0;";
        t.className = s.tranche;
        t.style.cssText = css;
        const copie = faux.cloneNode(true) as HTMLElement;
        copie.style.cssText = `inset:auto;left:0;top:0;width:100%;height:${hSection}px`;
        t.appendChild(copie);
        frag.appendChild(t);
        copies.push(copie);
        hauts.push(y);
        y += bh;
      });
      BARRES.forEach(([pos, ep, depart, sens]) => {
        const b = document.createElement("div");
        b.className = s.barreRose;
        b.style.cssText = `top:${pos}%;height:${ep}px;animation-delay:${depart}ms;${sens < 0 ? "animation-direction:reverse;" : ""}`;
        frag.appendChild(b);
      });
      boite.replaceChildren(frag);
    };
    // Safari n'a pas toujours requestIdleCallback : un délai court à la place.
    const ric = typeof window.requestIdleCallback === "function";
    const attente = ric ? window.requestIdleCallback(preparer, { timeout: 800 }) : window.setTimeout(preparer, 200);

    const glitch = () => {
      if (parti) return;
      parti = true;
      clearTimeout(timer);
      io.disconnect();
      el.removeEventListener("focusin", glitch);
      preparer();
      // Lectures d'abord (une seule mise en page), écritures ensuite : rien que des transform.
      const y0 = Math.round(-el.getBoundingClientRect().top);
      const largeur = compteur.current?.getBoundingClientRect().width ?? 0;
      boite.style.transform = `translate3d(0,${y0}px,0)`;
      copies.forEach((c, i) => (c.style.transform = `translate3d(0,${-(y0 + hauts[i])}px,0)`));
      el.dataset.etat = "glitch";
      compter(largeur);
      fin = window.setTimeout(() => {
        el.dataset.etat = "vrai";
        // Les copies partent quand le navigateur a le temps
        window.setTimeout(() => { boite.replaceChildren(); copies = []; hauts = []; }, 400);
      }, GLITCH_MS);
    };

    // Le faux site glitche quand le haut de la section passe au-dessus de 40 % de l'écran (il a eu le temps d'être
    // vu en montant), après un court moment ; tout de suite si la section a déjà presque défilé.
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || parti) return;
        if (e.boundingClientRect.top < -window.innerHeight * 0.3) glitch();
        else if (!timer) timer = window.setTimeout(glitch, ROSE_MS);
      },
      { rootMargin: "0px 0px -60% 0px" },
    );
    io.observe(el);
    // Le clavier n'attend pas : un lien qui prend le focus dans la section la révèle.
    el.addEventListener("focusin", glitch);

    return () => {
      io.disconnect();
      clearTimeout(timer);
      clearTimeout(fin);
      if (ric) window.cancelIdleCallback(attente);
      else clearTimeout(attente);
      el.removeEventListener("focusin", glitch);
      boite.replaceChildren();
      delete el.dataset.etat;
    };
  }, [section, rose, bandes, compteur]);
}

/* ————— La section ————— */

export function Proposition() {
  const { t, lp } = useI18n();
  const section = useRef<HTMLElement>(null);
  const rose = useRef<HTMLDivElement>(null);
  const bandes = useRef<HTMLDivElement>(null);
  const compteur = useRef<HTMLSpanElement>(null);
  useGlitch(section, rose, bandes, compteur);

  const [l1, l2] = deuxLignes(t(KEY_FACTS.heading));
  const [cafNombre, cafUnite] = nombre(t(FORMULE.cafeineTotale));
  const [focusNombre, focusUnite] = nombre(t(FORMULE.complexe.quantite));
  const total = mg(FORMULE.complexe.quantite);
  const detail = t(FORMULE.cafeineDetail);

  return (
    <section ref={section} id="dose" aria-labelledby="dose-titre" className={`sombre ${s.section} scroll-mt-(--entete) bg-fond`}>
      {/* Le mouvement au défilement de toute la page (apparitions, compteurs, profondeur) : sur l'accueil, il vient d'ici */}
      <Mouvement />

      <Container className="relative z-0 py-16 md:py-28">
        {/* — Le titre, en deux couleurs — */}
        <p className="label text-rose">{t(KEY_FACTS.eyebrow)}</p>
        <h2 id="dose-titre" data-saute className={`affiche ${s.titre} mt-4`}>
          <span className="block text-texte">{l1}</span>
          <span className="block text-rose">{l2}</span>
        </h2>

        {/* — Le chiffre à connaître : 520, en géant — */}
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 md:mt-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="label text-discret">{t(KEY_FACTS.cafeine.eyebrow)}</p>
            <p className="mt-3" data-saute>
              <span ref={compteur} className={`affiche ${s.geant} text-rose`}>{cafNombre}</span>
            </p>
            <p className="affiche mt-3 text-[clamp(2rem,8.6vw,3.6rem)] text-texte">
              <span className="text-rose">{cafUnite}</span> {t(KEY_FACTS.cafeine.label)}
            </p>
          </div>

          <div>
            {/* D'où ils viennent : 300 + 220, à l'échelle */}
            {SOURCES ? (
              <div data-reveal="remplit" className={s.remplit}>
                <div className={s.barre} aria-hidden>
                  {SOURCES.map((x, j) => (
                    <span key={x.nom} className={`${s.morceau} ${j === 0 ? "bg-rose" : "bg-white"}`} style={{ flexGrow: Number(x.mg), "--j": j } as React.CSSProperties} />
                  ))}
                </div>
                <ul className="mt-3 grid grid-cols-[minmax(0,300fr)_minmax(0,220fr)] gap-1">
                  {SOURCES.map((x, j) => {
                    const { name, detail: precision } = split(t(x.nom));
                    return (
                      <li key={x.nom} className="pr-2">
                        <span className={`affiche block text-[clamp(2.2rem,10vw,3.4rem)] ${j === 0 ? "text-rose" : "text-texte"}`}>{t(`${x.mg} mg`)}</span>
                        <span className="label mt-1 block break-words leading-snug text-doux">{name}</span>
                        {precision && <span className="label block leading-snug text-discret">{precision}</span>}
                      </li>
                    );
                  })}
                </ul>
                <p className="sr-only">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
              </div>
            ) : (
              <p className="text-[1rem] text-texte">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
            )}

            {/* L'avertissement du pot, en clair */}
            <div data-reveal style={{ "--i": 1 } as React.CSSProperties} className="mt-8 border-l-4 border-rose pl-5">
              <p className="text-[1.02rem] font-semibold leading-snug text-texte">{t(FORMULE.avertissementCafeine)}</p>
              <p className="mt-2 text-[1rem] leading-snug text-rose">{t(FORMULE.usageFort)}</p>
              <Link href={lp("/ingredients/cafeine")} className="mt-4 inline-block font-medium text-texte underline decoration-rose decoration-2 underline-offset-[5px] hover:text-rose">{t("Les repères pour la caféine")}</Link>
            </div>
          </div>
        </div>

        {/* — L'essentiel, par dose : un chiffre par ligne, en très grand ; le pot à côté sur ordinateur — */}
        <div className="mt-20 grid grid-cols-[minmax(0,1fr)] gap-x-12 md:mt-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative hidden lg:block">
            <div className="sticky top-[calc(var(--entete)+2rem)]">
              <picture>
                <source type="image/avif" srcSet={`${POT}-400.avif 400w, ${POT}-800.avif 800w`} sizes="(min-width: 1024px) 36vw, 0px" />
                <img src={`${POT}-800.webp`} srcSet={`${POT}-400.webp 400w, ${POT}-800.webp 800w`} sizes="(min-width: 1024px) 36vw, 0px" width={800} height={1381} alt={t("Le pot de pré-workout FOOLS, 400 g")} loading="lazy" decoding="async" className={`${s.pot} mx-auto w-[min(100%,26rem)]`} />
              </picture>
            </div>
          </div>

          <div>
            <p className="label text-discret">{t(KEY_FACTS.title)}</p>
            <ul className="mt-4 border-t border-white/20">
              {FIGURES.map((f, i) => {
                const [n, u] = nombre(t(f.value));
                return (
                  <li key={f.label} data-reveal="glitch" data-sens={i % 2 ? "droite" : undefined} className={`${s.entre} flex flex-wrap items-end justify-between gap-x-5 gap-y-1 border-b border-white/20 py-4 md:py-5`}>
                    <span className={`affiche ${s.chiffre} ${f.focus ? "text-rose" : "text-texte"}`}>
                      {n}<span className={`${s.chiffreUnite} ${f.focus ? "text-texte" : "text-rose"}`}>{u}</span>
                    </span>
                    <span style={{ "--k": 1 } as React.CSSProperties} className="label max-w-[15rem] pb-2 text-right !text-[0.78rem] leading-snug text-doux">
                      {t(f.label)}
                      {f.focus && <span className="ml-2 inline-block rounded-full bg-rose px-2 py-0.5 text-noir">{t(`${COUNT} ingrédients`)}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Sur téléphone, le pot entre les chiffres et le complexe */}
        <div className={`${s.flotte} mt-14 lg:hidden`} data-profondeur="40">
          <picture>
            <source type="image/avif" srcSet={`${POT}-400.avif 400w, ${POT}-800.avif 800w`} sizes="(min-width: 1024px) 0px, 64vw" />
            <img src={`${POT}-400.webp`} srcSet={`${POT}-400.webp 400w, ${POT}-800.webp 800w`} sizes="(min-width: 1024px) 0px, 64vw" width={800} height={1381} alt="" loading="lazy" decoding="async" className={`${s.pot} mx-auto w-[64%] max-w-[20rem]`} />
          </picture>
        </div>

        {/* — Le complexe Focus : la carte noire chromée — */}
        <div className={`${s.chrome} mt-14 rounded-card p-6 md:mt-24 md:p-12`}>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div>
              <p className="label text-discret">{t(FORMULE.complexe.nom)}</p>
              <h3 className="affiche mt-3 text-[clamp(2.1rem,8.6vw,3.8rem)] text-texte">{t(FOCUS.question)}</h3>
              <p className={`affiche ${s.focusTotal} mt-5 text-rose`}>
                {focusNombre}<span className="ml-[0.08em] text-[0.4em] text-texte">{focusUnite}</span>
              </p>
              <p className="mt-4 text-[1rem] leading-relaxed text-doux">{t(`par dose, en ${COUNT} ingrédients.`)} {t(FOCUS.note)}</p>
            </div>

            <div>
              {/* Les cinq doses, à l'échelle, dans une seule barre */}
              <div data-reveal="remplit" className={`${s.remplit} flex h-4 gap-[3px] overflow-hidden rounded-full`} aria-hidden>
                {FORMULE.complexe.ingredients.map((ing, j) => (
                  <span key={ing.nom} className={`${s.segment} ${j % 2 ? "bg-white" : "bg-rose"}`} style={{ flexGrow: mg(ing.quantite), "--j": j } as React.CSSProperties} />
                ))}
              </div>
              <ol className="mt-5">
                {FORMULE.complexe.ingredients.map((ing, j) => {
                  const { name, detail: precision } = split(t(ing.nom));
                  const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
                  return (
                    <li key={ing.nom} className="grid grid-cols-[2.2rem_minmax(0,1fr)_auto] items-baseline gap-x-2 border-t border-white/15 py-3.5">
                      <span className={`label ${j % 2 ? "text-texte" : "text-rose"}`}>{String(j + 1).padStart(2, "0")}</span>
                      <span>
                        <span className="block text-[1.02rem] font-semibold text-texte">{name}{precision && <span className="font-normal text-discret"> · {precision}</span>}</span>
                        {gloss && <span className="mt-0.5 block text-[0.88rem] leading-snug text-doux">{t(gloss)}</span>}
                      </span>
                      <span className="affiche text-[1.7rem] tabular-nums text-texte md:text-[2rem]">{t(ing.quantite)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>

        <ButtonLink href={lp(KEY_FACTS.cta.href)} className="mt-10 h-14 w-full px-10 sm:w-auto md:mt-14">{t(KEY_FACTS.cta.label)}</ButtonLink>
      </Container>

      {/* ————— Le faux site rose : décor, lu par personne, montré par le script seulement ————— */}
      <div ref={rose} className={s.rose} aria-hidden>
        <div className="mx-auto max-w-[1360px] px-5 py-16 text-center md:px-10 md:py-24">
          <span className={s.rosePastille}>{t(KEY_FACTS.eyebrow)}</span>
          <p className={`${s.roseTitre} mt-5`}>{t(KEY_FACTS.heading)}</p>
          <div className={`${s.roseCarte} mx-auto mt-10 max-w-[34rem] px-6 py-8`}>
            <p className="text-[0.95rem] font-bold">{t(KEY_FACTS.cafeine.eyebrow)}</p>
            <p className={`${s.roseGrand} text-[clamp(3.6rem,17vw,6.5rem)]`}>{t(FORMULE.cafeineTotale)}</p>
            <p className="text-[1.15rem] font-semibold">{t(KEY_FACTS.cafeine.label)}</p>
          </div>
          <p className="mt-10 text-[1.1rem] font-bold">{t(KEY_FACTS.title)}</p>
          <ul className="mx-auto mt-4 flex max-w-[44rem] flex-wrap justify-center gap-2.5">
            {FIGURES.map((f) => (
              <li key={f.label} className={`${s.roseBulle} px-4 py-2.5 text-[0.98rem]`}>
                <span className="font-bold text-[#ff5fa8]">{t(f.value)}</span> {t(f.label)}
              </li>
            ))}
          </ul>
          <div className={`${s.roseCarte} mx-auto mt-10 max-w-[34rem] px-6 py-7`}>
            <p className="text-[1.1rem] font-bold">{t(FOCUS.question)}</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {FORMULE.complexe.ingredients.map((ing) => (
                <li key={ing.nom} className={`${s.roseBulle} px-3.5 py-2 text-[0.88rem]`}>{split(t(ing.nom)).name} · <span className="font-bold text-[#ff5fa8]">{t(ing.quantite)}</span></li>
              ))}
            </ul>
          </div>
          <span className={`${s.roseBouton} mt-10`}>{t(INTRO.button)}</span>
          <p className="mt-4 text-[0.82rem] font-bold tracking-[0.04em]">{t(INTRO.line)}</p>
        </div>
      </div>
      {/* Les bandes du glitch, posées par le script le temps du glitch */}
      <div ref={bandes} className={s.tranches} aria-hidden />
    </section>
  );
}
