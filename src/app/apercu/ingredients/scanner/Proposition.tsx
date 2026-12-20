"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "@/components/site/Mouvement";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { useI18n } from "@/lib/i18n/client";
import s from "./scanner.module.css";

export const META = {
  nom: "Le scanner",
  idee: "Le vrai pot sur noir : au défilement, une ligne rose le scanne de haut en bas et chaque dose sort à côté, comme un relevé ; puis 520 mg en géant.",
};

/*
 * Tout vient de cri-formule.json et de site.ts (KEY_FACTS, FOCUS) : des noms et des quantités, aucune promesse d'effet.
 * « use client » : le scan suit le défilement (requestAnimationFrame qui écrit --p, aucun re-rendu React).
 */
const amount = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");
const COUNT = FORMULE.complexe.ingredients.length;

/** Les relevés autour du pot : y = hauteur sur le pot (0 en haut, 1 en bas), x = le point sur le pot, côté de la boîte.
 *  Sur téléphone, les boîtes recouvrent les flèches imprimées sur l'étiquette (citrulline, bêta-alanine, caféine). */
const RELEVES = [
  { nom: "L-tyrosine", dose: amount("L-tyrosine"), cote: "d", y: 0.31, x: 0.66 },
  { nom: FORMULE.complexe.nom, dose: FORMULE.complexe.quantite, puce: `${COUNT} ingrédients`, cote: "g", y: 0.28, x: 0.34 },
  { nom: "L-citrulline", dose: amount("L-citrulline"), cote: "g", y: 0.5, x: 0.3 },
  { nom: "Bêta-alanine", dose: amount("Bêta-alanine"), cote: "d", y: 0.52, x: 0.7 },
  { nom: "Caféine (anhydre et guarana)", dose: FORMULE.cafeineTotale, cote: "d", y: 0.71, x: 0.62, rose: true },
  { nom: `par pot de ${FORMULE.poids}`, dose: `${FORMULE.doses} doses`, cote: "g", y: 0.88, x: 0.3 },
] as const;

/** « 300 mg de caféine anhydre et 220 mg apportés par l'extrait de guarana » → les deux apports, dans l'ordre. */
const APPORTS = (FORMULE.cafeineDetail.match(/\d+ mg/g) ?? []).slice(0, 2);
const SOURCES = ["Caféine anhydre", "Extrait de guarana (22 % de caféine)"];

/** « Mucuna pruriens (L-DOPA 99 %) » → le nom, et sa précision entre parenthèses. */
function split(nom: string): { name: string; detail: string | null } {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}
const mg = (q: string) => Number(q.replace(/[^\d]/g, ""));
const FOCUS_MAX = Math.max(...FORMULE.complexe.ingredients.map((i) => mg(i.quantite)));

/** Le titre en deux couleurs : la première moitié des mots en blanc, la suite en rose. */
function deuxTons(texte: string) {
  const mots = texte.split(" ");
  const n = Math.ceil(mots.length / 2);
  return [mots.slice(0, n).join(" "), mots.slice(n).join(" ")];
}

/** Le chiffre d'un relevé compte de 0 jusqu'à lui (même format : « 3,2 g », « 3 000 mg »), puis le texte d'origine revient. */
const NOMBRE = /\d{1,3}(?:[\s  ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/;
function compter(el: HTMLElement) {
  const texte = el.dataset.texte ?? el.textContent ?? "";
  const m = texte.match(NOMBRE);
  if (!m || m.index === undefined) return;
  const brut = m[0];
  const groupe = brut.match(/[\s  ]/)?.[0] ?? "";
  const dec = brut.match(/[.,](\d+)$/)?.[1].length ?? 0;
  const valeur = Number(brut.replace(/[\s  ]/g, "").replace(",", "."));
  const ecrire = (n: number) => {
    const [ent, d] = n.toFixed(dec).split(".");
    return texte.slice(0, m.index) + (groupe ? ent.replace(/\B(?=(\d{3})+(?!\d))/g, groupe) : ent) + (d ? "," + d : "") + texte.slice(m.index! + brut.length);
  };
  const debut = performance.now();
  const pas = (now: number) => {
    const t = Math.min(1, (now - debut) / 650);
    el.textContent = t < 1 ? ecrire(valeur * (1 - (1 - t) ** 3)) : texte;
    if (t < 1) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

export function Proposition() {
  const { t, lp } = useI18n();
  const facts = KEY_FACTS;
  const section = useRef<HTMLElement>(null);
  const [titreA, titreB] = deuxTons(t(facts.heading));
  const [focusA, focusB] = deuxTons(t(FOCUS.question));

  // Le scan : la position dans la piste donne --p (0 → 1) ; les relevés passés par la ligne reçoivent data-on.
  useEffect(() => {
    const sec = section.current;
    if (!sec || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const piste = sec.querySelector<HTMLElement>("[data-piste]")!;
    const scene = sec.querySelector<HTMLElement>("[data-scene]")!;
    const pct = sec.querySelector<HTMLElement>("[data-pct]")!;
    const releves = Array.from(sec.querySelectorAll<HTMLElement>("[data-releve]")).map((el) => ({
      el,
      y: Number(el.dataset.y),
      chiffre: el.querySelector<HTMLElement>("[data-chiffre]"),
      on: true,
    }));
    sec.dataset.scan = "on";

    // Mesures faites une fois (et au redimensionnement) : au défilement, on ne lit que scrollY.
    let haut = 0;
    let course = 1;
    let entete = 0;
    let frame = 0;
    let dernier = -1;
    let dernierPct = -1;
    const placer = () => {
      frame = 0;
      const q = Math.min(1, Math.max(0, (window.scrollY + entete - haut) / course));
      // Le scan occupe 5 % → 80 % de la piste ; avant, on arrive ; après, on regarde le pot lu en entier.
      const p = Math.min(1, Math.max(0, (q - 0.05) / 0.75));
      // Un pas minuscule est ignoré, sauf pour atteindre 0 ou 1 (le scan doit pouvoir finir).
      if (p === dernier || (Math.abs(p - dernier) < 0.0005 && p > 0 && p < 1)) return;
      dernier = p;
      scene.style.setProperty("--p", p.toFixed(4));
      const n = Math.round(p * 100);
      if (n !== dernierPct) {
        dernierPct = n;
        pct.textContent = String(n).padStart(3, "0");
      }
      if (p >= 1) scene.dataset.fini = "";
      else delete scene.dataset.fini;
      for (const r of releves) {
        const on = p >= r.y;
        if (on === r.on) continue;
        r.on = on;
        if (on) {
          r.el.dataset.on = "";
          if (r.chiffre) compter(r.chiffre);
        } else delete r.el.dataset.on;
      }
    };
    const toutMesurer = () => {
      entete = parseFloat(getComputedStyle(scene).top) || 0;
      haut = piste.getBoundingClientRect().top + window.scrollY;
      course = Math.max(1, piste.offsetHeight - scene.offsetHeight);
      dernier = -1;
      placer();
    };
    const demander = () => {
      if (!frame) frame = requestAnimationFrame(placer);
    };
    toutMesurer();
    const ro = new ResizeObserver(toutMesurer);
    ro.observe(document.body);
    window.addEventListener("scroll", demander, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", demander);
      delete sec.dataset.scan;
      scene.style.removeProperty("--p");
      releves.forEach((r) => (r.el.dataset.on = ""));
    };
  }, []);

  const total = t(FORMULE.cafeineTotale);
  const detail = t(FORMULE.cafeineDetail);

  return (
    <section ref={section} id="dose" aria-labelledby="dose-titre" className={`sombre bg-fond text-texte ${s.section}`}>
      {/* Le mouvement au défilement de toute la page (apparitions, compteurs) : posé ici, sur l'accueil seulement */}
      <Mouvement />

      {/* La piste : collante sur 270svh quand le scan est actif ; sinon une simple scène, tout affiché */}
      <div data-piste className={s.piste}>
        <div data-scene className={s.scene}>
          {/* Le titre reste en haut de la scène pendant tout le scan */}
          <Container className="pt-5 md:pt-8">
            <p data-reveal className="label text-discret">{t(facts.eyebrow)}</p>
            <h2 id="dose-titre" data-reveal="titre" style={{ "--i": 1 } as React.CSSProperties} className="affiche mt-2 text-[clamp(3.1rem,13.5vw,8.5rem)] md:text-[clamp(3.4rem,5.4vw,5.8rem)]">
              <span className="block md:inline">{titreA}</span> <span className="block text-rose md:inline">{titreB}</span>
            </h2>
          </Container>
          <div className={s.centre}>
          <div className={s.cadre}>
            <span className={`label text-doux ${s.legende}`}>{t(`1 dose · ${FORMULE.dose}`)}</span>
            {(["hg", "hd", "bg", "bd"] as const).map((c) => <span key={c} aria-hidden data-c={c} className={s.coin} />)}

            <picture className={s.eteint} aria-hidden>
              <source type="image/avif" srcSet="/bouffon/pre-workout-fools-detoure-400.avif 400w, /bouffon/pre-workout-fools-detoure-800.avif 800w" sizes="(min-width: 768px) 30vw, 64vw" />
              <img src="/bouffon/pre-workout-fools-detoure-800.webp" srcSet="/bouffon/pre-workout-fools-detoure-400.webp 400w, /bouffon/pre-workout-fools-detoure-800.webp 800w" sizes="(min-width: 768px) 30vw, 64vw" alt="" width={942} height={1626} loading="lazy" decoding="async" />
            </picture>
            <div className={s.lu}>
              <div>
                <picture>
                  <source type="image/avif" srcSet="/bouffon/pre-workout-fools-detoure-400.avif 400w, /bouffon/pre-workout-fools-detoure-800.avif 800w" sizes="(min-width: 768px) 30vw, 64vw" />
                  <img src="/bouffon/pre-workout-fools-detoure-800.webp" srcSet="/bouffon/pre-workout-fools-detoure-400.webp 400w, /bouffon/pre-workout-fools-detoure-800.webp 800w" sizes="(min-width: 768px) 30vw, 64vw" alt={t("Le pot FOOLS Pre-Workout, 400 g")} width={942} height={1626} loading="lazy" decoding="async" />
                </picture>
              </div>
            </div>

            {/* La ligne de scan, son pourcentage, la trame au-dessus */}
            <div aria-hidden className={s.balayage}>
              <span className={s.trame} />
              <span className={s.ligne} />
              <span className={`label font-bold ${s.etiquette}`}>Scan <span data-pct>100</span> %</span>
            </div>

            {/* Les relevés : une liste pour les lecteurs d'écran, placée autour du pot pour les yeux */}
            <ul aria-label={t(KEY_FACTS.title)}>
              {RELEVES.map((r) => {
                const { name, detail } = split(t(r.nom));
                return (
                  <li key={r.nom} data-releve data-on data-y={r.y} data-cote={r.cote} className={s.releve} style={{ "--y": r.y, "--x": r.x } as React.CSSProperties}>
                    <span className={s.boite} {...("rose" in r && r.rose ? { "data-rose": "" } : {})}>
                      <span className={`label ${s.nom}`}>{name}{detail && <span className="block opacity-70">{detail}</span>}</span>
                      <strong data-chiffre data-texte={t(r.dose)} className={`affiche ${s.dose}`}>{t(r.dose)}</strong>
                      {"puce" in r && <span className={`label ${s.puce}`}>{t(r.puce)}</span>}
                    </span>
                    <span aria-hidden className={s.fil} />
                    <span aria-hidden className={s.point} />
                  </li>
                );
              })}
            </ul>
          </div>
          </div>
        </div>
      </div>

      {/* Le total, en géant, d'où il vient, et l'avertissement du pot */}
      <Container className="pt-14 md:pt-20">
        <p data-reveal className="label text-discret">{t(facts.cafeine.eyebrow)}</p>
        <p data-reveal="titre" data-texte={total} className={`affiche mt-2 text-rose ${s.geant}`}>
          <strong data-compte className="font-extrabold">{total}</strong>
        </p>
        <p data-reveal style={{ "--i": 1 } as React.CSSProperties} className="affiche mt-1 text-[clamp(2.1rem,9.6vw,5.6rem)]">{t(facts.cafeine.label)}</p>

        <div className="mt-10 grid gap-6 md:mt-14 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10">
          {/* D'où vient le total : les deux apports, en relevé */}
          <div data-reveal>
            <p className="text-[1.02rem] leading-relaxed text-doux">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
            {APPORTS.length === 2 && (
              <dl aria-hidden className="mt-5 border-t font-mono">
                {APPORTS.map((a, i) => (
                  <div key={a} className="flex items-baseline justify-between gap-4 border-b py-3">
                    <dt className="label min-w-0 text-doux">{i ? "+ " : ""}{split(t(SOURCES[i])).name}{split(t(SOURCES[i])).detail && <span className="block text-discret">{split(t(SOURCES[i])).detail}</span>}</dt>
                    <dd className="affiche shrink-0 whitespace-nowrap text-[2rem] tabular-nums">{t(a)}</dd>
                  </div>
                ))}
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="label text-rose">= {t("Caféine")}</dt>
                  <dd className="affiche shrink-0 whitespace-nowrap text-[2rem] text-rose tabular-nums">{total}</dd>
                </div>
              </dl>
            )}
          </div>
          {/* L'avertissement, sur un aplat rose : on ne peut pas le rater */}
          <div data-reveal style={{ "--i": 1 } as React.CSSProperties} className="self-start rounded-card bg-rose p-6 text-noir md:p-8">
            <p className="text-[1.08rem] font-semibold leading-snug">{t(FORMULE.avertissementCafeine)}</p>
            <p className="mt-3 text-[1.08rem] font-semibold leading-snug">{t(FORMULE.usageFort)}</p>
            <Link href={lp("/ingredients/cafeine")} className="focus-noir mt-5 inline-block font-semibold underline decoration-2 underline-offset-[5px] hover:opacity-70">{t("Les repères pour la caféine")}</Link>
          </div>
        </div>
      </Container>

      {/* Le complexe Focus : ses cinq ingrédients, chacun avec sa dose et une barre à sa mesure */}
      <Container className="pb-16 pt-16 md:pb-24 md:pt-24">
        <div className="grid gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-14">
          <div>
            <h3 data-reveal="titre" className="affiche text-[clamp(2.4rem,10.5vw,5rem)]">
              <span className="block">{focusA}</span>
              <span className="block text-rose">{focusB}</span>
            </h3>
            <p data-reveal style={{ "--i": 1 } as React.CSSProperties} className="mt-4 max-w-md text-[1.02rem] leading-relaxed text-doux">
              <strong className="font-semibold text-texte tabular-nums">{t(FORMULE.complexe.quantite)}</strong> {t(`par dose, en ${COUNT} ingrédients.`)} {t(FOCUS.note)}
            </p>
          </div>
          <ol className="border-t">
            {FORMULE.complexe.ingredients.map((ing, i) => {
              const { name, detail } = split(t(ing.nom));
              const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
              return (
                <li key={ing.nom} data-reveal style={{ "--i": i } as React.CSSProperties} className="border-b py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="min-w-0">
                      <span className="label mr-2 text-rose">{String(i + 1).padStart(2, "0")}</span>
                      <span className="font-semibold">{name}</span>
                      {/* La précision passe à la ligne sur téléphone, sinon elle se coupe mal (« lion's / mane ») */}
                      {detail && <span className="block pl-7 text-[0.9rem] text-discret md:inline md:pl-0 md:text-base"><span className="hidden md:inline"> · </span>{detail}</span>}
                    </p>
                    <p className="affiche shrink-0 text-[1.9rem] tabular-nums md:text-[2.3rem]">{t(ing.quantite)}</p>
                  </div>
                  <span aria-hidden className="mt-2 block bg-white/10">
                    <span className={s.barre} style={{ "--part": mg(ing.quantite) / FOCUS_MAX } as React.CSSProperties} />
                  </span>
                  {gloss && <p className="mt-2 text-[0.9rem] text-doux">{t(gloss)}</p>}
                </li>
              );
            })}
          </ol>
        </div>
        <div data-reveal className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-16">
          <ButtonLink href={lp(facts.cta.href)} className="md:h-14 md:px-10">{t(facts.cta.label)}</ButtonLink>
          <p className="label text-discret">{t(`${FORMULE.doses} doses`)} · {t(`pot de ${FORMULE.poids}`)}</p>
        </div>
      </Container>
    </section>
  );
}
