import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "@/components/site/Mouvement";
import { Wordmark } from "@/components/site/Wordmark";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { lp, t, tr } from "@/lib/i18n/server";
import s from "./cartes.module.css";

export const META = {
  nom: "Les cartes noires",
  idee: "Chaque ingrédient clé est une carte en métal noir chromé (la caféine et le complexe Focus en rose) : la dose en très grand au recto, et au toucher la carte se retourne sur ce qu'est l'ingrédient et la part qu'il prend dans la dose.",
};

/*
 * Piste « Les cartes noires » pour la section « Ce qu'il y a dans une dose » de l'accueil (2026-12-20).
 * Composant serveur, sans JS à lui : le retournement est une case à cocher (CSS seul), les apparitions et les
 * compteurs viennent de <Mouvement /> (comme DoseSection), le reste du mouvement est en animations liées au
 * défilement (CSS, là où le navigateur les connaît). Tout le texte vient de cri-formule.json et de site.ts.
 */

const actif = (nom: string) => FORMULE.actifs.find((a) => a.nom === nom);
const mg = (q: string) => Number(q.replace(/[^\d,]/g, "").replace(",", "."));
/** « 8 000 mg » → { nombre: "8", unite: "g" } */
function decoupe(q: string) {
  const [nombre, ...u] = shortAmount(q).split(" ");
  return { nombre, unite: u.join(" ") };
}
/** La liste des ingrédients de l'étiquette, coupée aux virgules hors parenthèses. */
const LISTE = FORMULE.ingredients.split(/,(?![^(]*\))/).map((x) => x.trim().toLowerCase());
const rang = (nom: string) => LISTE.findIndex((x) => x.startsWith(nom.toLowerCase())) + 1;
/** Les flèches de l'étiquette du pot : « CITRULLINE 8 G », … */
const SUR_LE_POT = FORMULE.ligneFace.split(" · ");
const surLePot = (debut: string) => SUR_LE_POT.find((x) => x.startsWith(debut)) ?? null;
/** « Mucuna pruriens (L-DOPA 99 %) » → le nom, et sa précision entre parenthèses. */
function split(nom: string) {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}
const DOSE_MG = mg(FORMULE.dose) * 1000;
const FOCUS_MG = mg(FORMULE.complexe.quantite);
/** Les deux sources de la caféine, lues dans la phrase du contenu (« 300 mg … et 220 mg … »). */
const SOURCES_CAFEINE = Array.from(FORMULE.cafeineDetail.matchAll(/(\d+) mg/g), (m) => Number(m[1]));

/** Le titre en deux couleurs, coupé avant « dans » (ou au milieu, dans une autre langue). */
function deuxLignes(titre: string): [string, string] {
  const i = titre.indexOf(" dans ");
  if (i > 0) return [titre.slice(0, i), titre.slice(i + 1)];
  const mots = titre.split(" ");
  const m = Math.ceil(mots.length / 2);
  return [mots.slice(0, m).join(" "), mots.slice(m).join(" ")];
}

/** Une barre : la part d'un tout (transform seul). */
function Part({ part, rose }: { part: number; rose?: boolean }) {
  return (
    <span aria-hidden className={`${s.barre} ${rose ? s.barreSurRose : ""}`}>
      <span className={s.plein} style={{ "--p": part.toFixed(4) } as CSSProperties} />
    </span>
  );
}

type CarteProps = {
  numero: string;
  nombre: string;
  unite: string;
  nom: string;
  detail?: string | null;
  rose?: boolean;
  petite?: boolean;
  pied?: ReactNode;
  verso: ReactNode;
  i: number;
  /** La carte qui fait signe une fois qu'on peut la retourner */
  signe?: boolean;
};

/** Une carte : un <label> qui coche une case cachée ; la case cochée la retourne (cartes.module.css). */
function Carte({ numero, nombre, unite, nom, detail, rose, petite, pied, verso, i, signe }: CarteProps) {
  const taille = nombre.replace(/\s/g, "").length;
  return (
    <li data-reveal="carte" className={`${s.place} ${petite ? s.placePetite : ""}`} style={{ "--i": i } as CSSProperties}>
      <label className={`${s.carte} ${rose ? s.rose : s.chrome} ${petite ? s.petite : ""} ${signe ? s.signe : ""}`}>
        <input type="checkbox" className={s.bascule} aria-label={`${t("Retourner la carte")} : ${nom}`} />
        <span className={s.incline}>
          <span className={s.faces}>
            {/* Recto : le métal, la dose en très grand */}
            <span className={`${s.face} ${s.recto}`}>
              <span aria-hidden className={s.refletV}><span className={s.refletH} /></span>
              <span className={s.haut}>
                <span className="label !text-[max(0.6rem,3.4cqw)] font-bold">{numero}</span>
                <Wordmark className={s.marque} />
              </span>
              <span className={s.milieu}>
                <span className={s.dose} style={{ "--k": taille <= 1 ? 1 : taille <= 3 ? 0.78 : 0.6 } as CSSProperties}>
                  <strong data-compte className="font-[inherit]">{nombre}</strong>
                  <span className={s.unite}>{unite}</span>
                </span>
                <span className={`display ${s.nom}`}>{nom}</span>
                {detail && <span className={`label ${s.detail}`}>{detail}</span>}
              </span>
              <span className={s.pied}>
                <span className="label min-w-0 truncate">{pied}</span>
                <span aria-hidden className={`label ${s.tourne}`}>{t("Retourner")} ↻</span>
              </span>
            </span>
            {/* Verso : ce qu'est l'ingrédient, rien d'autre que le contenu */}
            <span className={`${s.face} ${s.verso}`}>
              <span className={s.versoCorps}>{verso}</span>
              <span aria-hidden className={`label ${s.tourne} ${s.retour}`}>↺ {t("Revenir")}</span>
            </span>
          </span>
        </span>
      </label>
    </li>
  );
}

/** Des cases, une par gramme (ou par dose) : `plein` cases remplies, la dernière en partie. */
function Cases({ total, plein }: { total: number; plein: number }) {
  return (
    <span aria-hidden className={s.cases}>
      {Array.from({ length: total }, (_, k) => (
        <span key={k} className={s.case}>
          <span className={s.remplie} style={{ "--p": Math.max(0, Math.min(1, plein - k)).toFixed(3), "--j": k } as CSSProperties} />
        </span>
      ))}
    </span>
  );
}

/** Le verso d'un actif : son nom, sa dose exacte, sa part des 20 g (une case par gramme), son rang sur l'étiquette. */
function VersoActif({ nom, quantite }: { nom: string; quantite: string }) {
  const n = rang(nom);
  return (
    <>
      <span className="label text-rose">{t(nom)}</span>
      <span className={`affiche ${s.grand}`}>{t(quantite)}</span>
      <span className={s.ligne}>{t("par dose")}</span>
      <span className={s.bloc}>
        <Cases total={DOSE_MG / 1000} plein={mg(quantite) / 1000} />
        <span className={s.legende}>
          {shortAmount(quantite)} {t(`sur les ${FORMULE.dose} d'une dose`)} · {t("une case = 1 g")}
        </span>
        {n > 0 && <span className={`label ${s.rang}`}>{t(`N° ${n} de la liste des ingrédients`)}</span>}
      </span>
    </>
  );
}

export function Proposition() {
  const facts = tr(KEY_FACTS);
  const [ligneA, ligneB] = deuxLignes(facts.heading);
  const detail = t(FORMULE.cafeineDetail);
  const anhydre = actif("Caféine anhydre");
  const guarana = actif("Extrait de guarana (22 % de caféine)");
  const totalCafeine = SOURCES_CAFEINE.reduce((a, b) => a + b, 0) || 1;
  const { ingredients, quantite: qFocus } = FORMULE.complexe;
  const COUNT = ingredients.length;
  const cafeine = decoupe(FORMULE.cafeineTotale);
  const focus = { nombre: qFocus.replace(/\s*mg$/, ""), unite: "mg" };

  const principaux: CarteProps[] = [
    {
      numero: "01",
      ...cafeine,
      nom: facts.cafeine.label,
      rose: true,
      signe: true,
      pied: facts.cafeine.eyebrow,
      i: 0,
      verso: (
        <>
          <span className="label">{t("Caféine")} · {t(FORMULE.cafeineTotale)}</span>
          <span className={`affiche ${s.grand}`}>{SOURCES_CAFEINE.join(" + ")} mg</span>
          <span className={s.ligne}>{detail.charAt(0).toUpperCase() + detail.slice(1)}.</span>
          <span className={s.bloc}>
            <span aria-hidden className={`${s.barre} ${s.barreSurRose} ${s.duo}`}>
              {SOURCES_CAFEINE.map((v, k) => (
                <span key={k} className={k ? s.segClair : s.segFonce} style={{ flexGrow: v / totalCafeine }} />
              ))}
            </span>
            {anhydre && guarana && (
              <span className={s.legende}>
                {t(anhydre.nom)} {t(anhydre.quantite)} · {t(guarana.nom)} {t(guarana.quantite)}
              </span>
            )}
          </span>
        </>
      ),
    },
    ...(["L-citrulline", "Bêta-alanine", "L-tyrosine"] as const).map((nom, k) => {
      const a = actif(nom);
      const q = a?.quantite ?? "TODO";
      return {
        numero: String(k + 2).padStart(2, "0"),
        ...decoupe(q),
        nom: t(nom),
        pied: surLePot(nom.replace(/^L-/, "").toUpperCase()) && `${t("Sur le pot")} : ${surLePot(nom.replace(/^L-/, "").toUpperCase())}`,
        i: k + 1,
        verso: <VersoActif nom={nom} quantite={q} />,
      };
    }),
    {
      numero: "05",
      ...focus,
      nom: t(FORMULE.complexe.nom),
      detail: t(`${COUNT} ingrédients`),
      rose: true,
      pied: t(FOCUS.question),
      i: 4,
      verso: (
        <>
          <span className="label">{t(FORMULE.complexe.nom)}</span>
          <span className={s.ligne}>
            <strong className="tabular-nums">{t(qFocus)}</strong> {t(`par dose, en ${COUNT} ingrédients.`)}
          </span>
          <span aria-hidden className={`${s.barre} ${s.barreSurRose} ${s.cinq}`}>
            {ingredients.map((ing) => (
              <span key={ing.nom} style={{ flexGrow: mg(ing.quantite) / FOCUS_MG }} />
            ))}
          </span>
          <span className={s.liste}>
            {ingredients.map((ing) => (
              <span key={ing.nom} className={s.ligneListe}>
                <span className="min-w-0 truncate">{split(t(ing.nom)).name}</span>
                <span className="shrink-0 tabular-nums">{t(ing.quantite)}</span>
              </span>
            ))}
          </span>
        </>
      ),
    },
    {
      numero: "06",
      nombre: String(FORMULE.doses),
      unite: t("doses"),
      nom: t(`par pot de ${FORMULE.poids}`),
      pied: `${t("Une dose")} : ${t(FORMULE.dose)}`,
      i: 5,
      verso: (
        <>
          <span className="label text-rose">{t(`${FORMULE.doses} doses`)} · {t(FORMULE.poids)}</span>
          <span className={`affiche ${s.grand}`}>{t(FORMULE.dose)}</span>
          <span className={s.ligne}>{t("Une dose")}</span>
          <span className={s.bloc}>
            <Cases total={FORMULE.doses} plein={1} />
            <span className={s.legende}>{t(FORMULE.usage)}</span>
          </span>
        </>
      ),
    },
  ];

  return (
    <section id="dose" aria-labelledby="dose-titre" className={`sombre ${s.section} scroll-mt-(--entete) bg-fond`}>
      {/* Le mouvement au défilement de toute la page (apparitions, compteurs, profondeur) : posé ici, comme DoseSection */}
      <Mouvement />
      <Container className="relative py-16 md:py-28">
        {/* Le titre, en affiche deux couleurs : les deux lignes arrivent de part et d'autre au défilement */}
        <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p data-reveal className="label font-bold text-rose">{facts.eyebrow}</p>
            <h2 id="dose-titre" data-reveal="glisse" className={`affiche mt-3 ${s.titre}`}>
              <span className={`${s.ligneA} block`}>{ligneA}</span>
              <span className={`${s.ligneB} block text-rose`}>{ligneB}</span>
            </h2>
          </div>
          <p data-reveal style={{ "--i": 2 } as CSSProperties} className={`label text-discret ${s.indice}`}>
            <span className="md:hidden">{t("Fais glisser, touche une carte : elle se retourne.")}</span>
            <span className="hidden md:inline">{t("Touche une carte : elle se retourne.")}</span>
          </p>
        </div>

        {/* Les six cartes : une rangée qui défile au doigt sur téléphone, une grille sur ordinateur */}
        <ul className={`${s.rangee} mt-8 md:mt-12`}>
          {principaux.map((c) => (
            <Carte key={c.numero} {...c} />
          ))}
        </ul>

        {/* La caféine, toujours lisible, hors des cartes : d'où elle vient, l'avertissement du pot, la fiche */}
        <div data-reveal className={`${s.avert} mt-8 md:mt-12`}>
          <p className="label font-bold text-rose">{facts.cafeine.eyebrow} · {t(FORMULE.cafeineTotale)}</p>
          <div className="text-[0.98rem] leading-relaxed text-doux">
            <p className="text-texte">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
            <p className="mt-2">{t(FORMULE.avertissementCafeine)} {t(FORMULE.usageFort)}</p>
            <Link href={lp("/ingredients/cafeine")} className="mt-3 inline-block font-medium text-texte underline decoration-rose decoration-2 underline-offset-[5px] hover:text-rose">{t("Les repères pour la caféine")}</Link>
          </div>
        </div>

        {/* Le complexe Focus, ouvert : ses cinq ingrédients, une carte chacun */}
        <div className="mt-16 md:mt-24">
          <p data-reveal className="label font-bold text-rose">{t(FORMULE.complexe.nom)} · {t(qFocus)}</p>
          <h3 data-reveal="titre" style={{ "--i": 1 } as CSSProperties} className="affiche mt-3 text-[clamp(2.4rem,7vw,4.6rem)]">{t(FOCUS.question)}</h3>
          <p data-reveal style={{ "--i": 2 } as CSSProperties} className="mt-3 max-w-2xl text-[0.98rem] leading-relaxed text-doux">
            <strong className="font-semibold text-texte tabular-nums">{t(qFocus)}</strong> {t(`par dose, en ${COUNT} ingrédients.`)} {t(FOCUS.note)}
          </p>
          <ul className={`${s.rangee} ${s.rangeeFocus} mt-8`}>
            {ingredients.map((ing, k) => {
              const { name, detail: precision } = split(t(ing.nom));
              const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
              return (
                <Carte
                  key={ing.nom}
                  petite
                  i={k}
                  numero={`F${k + 1}`}
                  nombre={ing.quantite.replace(/\s*mg$/, "")}
                  unite="mg"
                  nom={name}
                  detail={precision}
                  verso={
                    <>
                      <span className="label text-rose">{name}</span>
                      {gloss && <span className={`${s.ligne} ${s.glose}`}>{t(gloss)}</span>}
                      <span className={s.bloc}>
                        <Part part={mg(ing.quantite) / FOCUS_MG} />
                        <span className={s.legende}>
                          {t(ing.quantite)} {t(`sur les ${qFocus} du complexe Focus`)}
                        </span>
                      </span>
                    </>
                  }
                />
              );
            })}
          </ul>
        </div>

        {/* Le bouton, à côté du vrai pot */}
        <div className="mt-14 flex items-center gap-6 md:mt-20">
          <ButtonLink href={facts.cta.href} className="md:h-14 md:px-10">{facts.cta.label}</ButtonLink>
          {/* eslint-disable-next-line @next/next/no-img-element -- le pot détouré, fichier fixe aux bonnes tailles */}
          <img
            data-profondeur="24"
            src="/bouffon/pre-workout-fools-detoure-200.webp"
            srcSet="/bouffon/pre-workout-fools-detoure-200.webp 200w, /bouffon/pre-workout-fools-detoure-400.webp 400w"
            sizes="(min-width: 768px) 96px, 72px"
            width={200}
            height={345}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-auto w-[72px] rotate-[8deg] md:w-[96px]"
          />
        </div>
      </Container>
    </section>
  );
}
