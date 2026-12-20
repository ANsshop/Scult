import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Mouvement } from "@/components/site/Mouvement";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { FOCUS, KEY_FACTS } from "@/lib/content/site";
import { lp, t, tr } from "@/lib/i18n/server";
import s from "./etiquette.module.css";

export const META = {
  nom: "L'étiquette",
  idee: "Le vrai pot en grand sur fond noir, ses flèches d'étiquette agrandies en schéma d'éclaté : au défilement, chaque trait rose se tire du pot jusqu'à son chiffre, puis 520 MG en rose géant, et le complexe Focus démonté en escalier, dose par dose.",
};

/*
 * Tout le contenu vient de cri-formule.json et de site.ts : des noms et des quantités, aucune promesse.
 * Le mouvement passe par Mouvement (data-reveal, data-compte) : sans JS ou en mouvement réduit, tout est visible.
 * Les variantes d'apparition propres à cette section sont dans etiquette.module.css.
 */

const style = (v: Record<string, string | number>) => v as React.CSSProperties;

/** « Ce qu'il y a dans une dose. » → deux lignes, coupées avant `coupe` (sinon au milieu, pour l'anglais). */
function deux(texte: string, coupe: string): [string, string] {
  const i = texte.indexOf(coupe);
  if (i > 0) return [texte.slice(0, i), texte.slice(i + 1)];
  const mots = texte.split(" ");
  const m = Math.ceil(mots.length / 2);
  return [mots.slice(0, m).join(" "), mots.slice(m).join(" ")];
}

/** « Mucuna pruriens (L-DOPA 99 %) » → le nom, et sa précision entre parenthèses. */
function split(nom: string): { name: string; detail: string | null } {
  const m = nom.match(/^(.*?)\s*\((.+)\)$/);
  return m ? { name: m[1], detail: m[2] } : { name: nom, detail: null };
}

const mg = (q: string) => Number(q.replace(/[^\d]/g, ""));

/* ——— Le schéma d'éclaté ———
 * Repère : la largeur de la scène vaut 100 (unités cqw), sur téléphone comme sur ordinateur ; tout s'y place,
 * les textes aussi, si bien que la scène garde ses proportions à toutes les largeurs.
 * Le pot détouré (800 × 1381) : un point du pot se donne en fraction de l'image (fx, fy). */
const RATIO_POT = 1381 / 800;
type Scene = { h: number; pot: { x: number; y: number; w: number }; boite: { w: number; h: number } };
const TEL: Scene = { h: 217.4, pot: { x: 16, y: 50, w: 68 }, boite: { w: 46.5, h: 21 } };
const ORDI: Scene = { h: 64, pot: { x: 33, y: 3.5, w: 34 }, boite: { w: 22, h: 8.8 } };
const surPot = (sc: Scene, [fx, fy]: [number, number]): [number, number] => [sc.pot.x + sc.pot.w * fx, sc.pot.y + sc.pot.w * RATIO_POT * fy];

/** D'où la boîte se découvre : du côté où le trait arrive. */
const DEVOILE = { haut: "inset(0 0 100% 0)", bas: "inset(100% 0 0 0)", gauche: "inset(0 100% 0 0)", droite: "inset(0 0 0 100%)" };
type Cote = keyof typeof DEVOILE;

type Pose = {
  /** Le point du pot où le trait s'accroche (fraction de l'image du pot). */
  ancre: [number, number];
  /** La boîte : coin haut-gauche et largeur (pleine largeur pour les bandes du téléphone). */
  boite: { x: number; y: number; w?: number };
  /** Le point de la boîte où le trait arrive. */
  bout: [number, number];
  /** Le côté de la boîte par lequel le trait arrive. */
  cote: Cote;
};
type Fleche = { haut?: string; valeur: string; bas?: string; rose?: boolean; bande?: boolean; tel: Pose; ordi: Pose };

/** La ligne de face de l'étiquette (« CITRULLINE 8 G · … · CAFÉINE 520 MG ») : le nom et la dose, tels qu'imprimés. */
const FACE = Object.fromEntries(
  FORMULE.ligneFace.split(" · ").map((morceau) => {
    const m = morceau.match(/^(.*?)\s+([\d,]+\s*\S+)$/);
    return [m ? m[1] : morceau, m ? m[2] : ""];
  }),
) as Record<string, string>;
const [CITRULLINE, BETA, TYROSINE, CAFEINE] = Object.keys(FACE);
const COUNT = FORMULE.complexe.ingredients.length;

/** Les six flèches : quatre de l'étiquette, le complexe Focus, les doses du pot. Placées à la main sur l'image du pot. */
const FLECHES: Fleche[] = [
  {
    haut: FORMULE.complexe.nom, valeur: shortAmount(FORMULE.complexe.quantite), bas: `${COUNT} ingrédients`, bande: true,
    tel: { ancre: [0.5, 0.035], boite: { x: 0, y: 0, w: 100 }, bout: [50, 17], cote: "bas" },
    ordi: { ancre: [0.24, 0.05], boite: { x: 0, y: 4 }, bout: [22, 8.4], cote: "droite" },
  },
  {
    haut: CITRULLINE, valeur: FACE[CITRULLINE],
    tel: { ancre: [0.02, 0.497], boite: { x: 0, y: 23 }, bout: [11, 44], cote: "bas" },
    ordi: { ancre: [0.02, 0.497], boite: { x: 0, y: 22 }, bout: [22, 26.4], cote: "droite" },
  },
  {
    haut: BETA, valeur: FACE[BETA],
    tel: { ancre: [0.985, 0.497], boite: { x: 53.5, y: 23 }, bout: [89, 44], cote: "bas" },
    ordi: { ancre: [0.985, 0.497], boite: { x: 78, y: 16 }, bout: [78, 20.4], cote: "gauche" },
  },
  {
    haut: TYROSINE, valeur: FACE[TYROSINE],
    tel: { ancre: [0.24, 0.8], boite: { x: 0, y: 173.4 }, bout: [11, 173.4], cote: "haut" },
    ordi: { ancre: [0.24, 0.8], boite: { x: 0, y: 42 }, bout: [22, 46.4], cote: "droite" },
  },
  {
    haut: CAFEINE, valeur: FACE[CAFEINE], rose: true,
    tel: { ancre: [0.945, 0.705], boite: { x: 53.5, y: 173.4 }, bout: [89, 173.4], cote: "haut" },
    ordi: { ancre: [0.945, 0.705], boite: { x: 78, y: 33 }, bout: [78, 37.4], cote: "gauche" },
  },
  {
    valeur: `${FORMULE.doses} doses`, bas: `par pot de ${FORMULE.poids}`, bande: true,
    tel: { ancre: [0.55, 0.935], boite: { x: 0, y: 200.4, w: 100 }, bout: [50, 200.4], cote: "haut" },
    ordi: { ancre: [0.645, 0.935], boite: { x: 78, y: 52 }, bout: [78, 56.4], cote: "gauche" },
  },
];

/** Les variables d'un trait : départ (sur le pot), longueur et angle, dans le repère de la scène. */
function trait(sc: Scene, p: Pose, k: "m" | "d") {
  const [x1, y1] = surPot(sc, p.ancre);
  const [x2, y2] = p.bout;
  return {
    [`--${k}x`]: x1.toFixed(2), [`--${k}y`]: y1.toFixed(2),
    [`--${k}l`]: Math.hypot(x2 - x1, y2 - y1).toFixed(2),
    [`--${k}a`]: ((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI).toFixed(2),
  };
}
function boite(sc: Scene, p: Pose, k: "m" | "d") {
  return {
    [`--${k}x`]: p.boite.x, [`--${k}y`]: p.boite.y, [`--${k}w`]: p.boite.w ?? sc.boite.w, [`--${k}h`]: p.boite.w === 100 ? 17 : sc.boite.h,
    [`--${k}c`]: DEVOILE[p.cote],
  };
}

const POT = "/bouffon/pre-workout-fools-detoure";
const POT_TAILLES = "(min-width: 1024px) min(34vw, 440px), min(68vw, 330px)";

function Eclate() {
  return (
    <div className={s.cadre}>
      <ul className={s.scene} style={style({ "--mh": TEL.h, "--dh": ORDI.h })}>
        {/* Le pot : le vrai rendu 3D, détouré */}
        <li aria-hidden data-reveal="pot" className={s.pot} style={style({ "--mx": TEL.pot.x, "--my": TEL.pot.y, "--mw": TEL.pot.w, "--dx": ORDI.pot.x, "--dy": ORDI.pot.y, "--dw": ORDI.pot.w })}>
          <picture>
            <source type="image/avif" srcSet={`${POT}-400.avif 400w, ${POT}-800.avif 800w`} sizes={POT_TAILLES} />
            <img src={`${POT}-800.webp`} srcSet={`${POT}-400.webp 400w, ${POT}-800.webp 800w`} sizes={POT_TAILLES} width={800} height={1381} alt="" loading="lazy" decoding="async" />
          </picture>
        </li>
        {FLECHES.map((f, i) => (
          <li key={f.valeur} className="contents">
            {/* Le point sur le pot, puis le trait qui se tire jusqu'à la boîte */}
            {/* Sur téléphone, une boîte posée au-dessus du pot se lit avant lui : son trait descend de la boîte vers le pot */}
            <span aria-hidden data-reveal="point" data-descend={f.tel.cote === "bas" ? "" : undefined} className={s.point} style={style({ ...trait(TEL, f.tel, "m"), ...trait(ORDI, f.ordi, "d"), "--k": i })} />
            <span aria-hidden data-reveal="trait" data-descend={f.tel.cote === "bas" ? "" : undefined} className={s.trait} style={style({ ...trait(TEL, f.tel, "m"), ...trait(ORDI, f.ordi, "d"), "--k": i })} />
            <p data-reveal="boite" data-descend={f.tel.cote === "bas" ? "" : undefined} data-rose={f.rose ? "" : undefined} data-bande={f.bande ? "" : undefined} className={s.boite} style={style({ ...boite(TEL, f.tel, "m"), ...boite(ORDI, f.ordi, "d"), "--k": i })}>
              {f.haut && <span className={s.nom}>{t(f.haut)}</span>}
              <strong data-compte className={`affiche ${s.valeur}`}>{t(f.valeur)}</strong>
              {f.bas && <span className={s.bas}>{t(f.bas)}</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Le total de caféine : 520 MG en rose géant, d'où il vient (démonté en deux), l'avertissement et le lien. */
function Cafeine({ eyebrow, label }: { eyebrow: string; label: string }) {
  const detail = t(FORMULE.cafeineDetail);
  // « 300 mg de caféine anhydre et 220 mg apportés par l'extrait de guarana » → les deux morceaux de la barre
  const m = FORMULE.cafeineDetail.match(/^(\d+)\s*mg de (.+?) et (\d+)\s*mg apportés par l'(.+)$/);
  const parts = m ? [{ q: `${m[1]} mg`, nom: m[2] }, { q: `${m[3]} mg`, nom: m[4] }] : [];
  const total = mg(FORMULE.cafeineTotale);
  return (
    <div className={s.cafe}>
      <p data-reveal className="label text-rose">{t(eyebrow)}</p>
      <div className="mt-3 lg:flex lg:flex-wrap lg:items-end lg:gap-x-10">
        <p data-reveal="cafe" className={s.cafeChiffre}>
          <strong data-compte className="affiche block text-rose">{t(FORMULE.cafeineTotale)}</strong>
          {/* Le saut de l'intro : trois bandes du chiffre, en blanc, décalées d'un coup sec quand il a fini de compter */}
          {[0, 1, 2].map((b) => (
            <span key={b} aria-hidden className={`affiche ${s.tranche}`} data-b={b}>{t(FORMULE.cafeineTotale)}</span>
          ))}
        </p>
        <p data-reveal style={style({ "--i": 2 })} className="affiche mt-1 text-[clamp(2rem,9vw,4.4rem)] lg:mb-[0.35em] lg:mt-0">{t(label)}</p>
      </div>

      {parts.length === 2 && (
        <div className="mt-8 md:mt-12">
          <div data-reveal="barre" className={s.barre} aria-hidden>
            {parts.map((p, i) => (
              <span key={p.q} className={i === 0 ? s.plein : s.raye} style={{ width: `${(mg(p.q) / total) * 100}%` }} />
            ))}
          </div>
          <div className="mt-0 flex">
            {parts.map((p, i) => (
              <p key={p.q} data-reveal style={style({ "--i": i + 2, width: `${(mg(p.q) / total) * 100}%` })} className={s.repere}>
                <strong className="affiche block text-[clamp(2rem,8vw,3.4rem)] leading-[0.9]">{t(p.q)}</strong>
                <span className="label mt-1 block text-doux">{t(p.nom)}</span>
              </p>
            ))}
          </div>
        </div>
      )}

      <div data-reveal className="mt-8 grid gap-5 border-t border-white/15 pt-6 text-[0.98rem] leading-relaxed md:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
        <p className="text-texte">{detail.charAt(0).toUpperCase() + detail.slice(1)}.</p>
        <div className="text-doux">
          <p>{t(FORMULE.avertissementCafeine)} {t(FORMULE.usageFort)}</p>
          <Link href={lp("/ingredients/cafeine")} className="mt-3 inline-block font-medium text-texte underline decoration-rose decoration-2 underline-offset-[5px] hover:text-rose">{t("Les repères pour la caféine")}</Link>
        </div>
      </div>
    </div>
  );
}

/** Le complexe Focus démonté : la barre de 3 000 mg, puis chaque ingrédient sur sa marche, à sa place dans la barre. */
function Focus() {
  const { quantite, ingredients } = FORMULE.complexe;
  const total = mg(quantite);
  let cumul = 0;
  const marches = ingredients.map((ing) => {
    const debut = (cumul / total) * 100;
    cumul += mg(ing.quantite);
    return { ing, debut, largeur: (mg(ing.quantite) / total) * 100 };
  });
  const [l1, l2] = deux(t(FOCUS.question), " le complexe");
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h3 data-reveal="titre" className="affiche text-[clamp(2.6rem,11vw,5.6rem)]">
          <span className="block">{l1}</span>
          <span className="block text-rose">{l2}</span>
        </h3>
        <p data-reveal className="mt-5 max-w-md text-[0.98rem] leading-relaxed text-doux">
          <strong className="font-semibold text-texte tabular-nums">{t(quantite)}</strong> {t(`par dose, en ${COUNT} ingrédients.`)} {t(FOCUS.note)}
        </p>
        {/* La barre assemblée : les cinq doses bout à bout */}
        <div className="mt-6">
          <p className="flex items-baseline justify-between">
            <span className="label text-discret">{t(FORMULE.complexe.nom)}</span>
            <strong data-compte className="affiche text-[2rem] text-rose tabular-nums">{t(quantite)}</strong>
          </p>
          <div data-reveal="barre" aria-hidden className={`${s.assemble} mt-2`}>
            {marches.map(({ ing, largeur }) => <span key={ing.nom} style={{ width: `${largeur}%` }} />)}
          </div>
        </div>
      </div>

      <ol className={s.marches}>
        {marches.map(({ ing, debut, largeur }, i) => {
          const { name, detail } = split(t(ing.nom));
          const gloss = FOCUS.glosses[ing.nom as keyof typeof FOCUS.glosses];
          return (
            <li key={ing.nom} data-reveal="marche" className={s.marche} style={style({ "--debut": `${debut}%`, "--largeur": `${largeur}%`, "--i": 0, "--k": i })}>
              <p className="flex items-baseline gap-3">
                <span className="label w-6 shrink-0 text-rose">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1.06rem] font-semibold leading-snug text-texte">{name}</span>
                  {detail && <span className="label mt-1 block !tracking-[0.08em] text-discret">{detail}</span>}
                </span>
                <strong className="affiche shrink-0 text-[clamp(1.9rem,7vw,2.6rem)] leading-none tabular-nums">{t(ing.quantite)}</strong>
              </p>
              {gloss && <p className="mt-1.5 pl-9 text-[0.9rem] leading-snug text-doux">{t(gloss)}</p>}
              <span aria-hidden className={s.piste}><span /></span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** La section entière, telle qu'elle remplacerait DoseSection sur l'accueil. */
export function Proposition() {
  const facts = tr(KEY_FACTS);
  const [l1, l2] = deux(facts.heading, " dans");
  return (
    <section id="dose" aria-labelledby="dose-titre" className={`sombre scroll-mt-(--entete) ${s.section}`}>
      {/* Le mouvement au défilement de toute la page (posé ici sur l'accueil, comme DoseSection le faisait) */}
      <Mouvement />
      <Container className="py-16 md:py-24">
        <p data-reveal className="label text-rose">{facts.eyebrow}</p>
        <h2 id="dose-titre" data-reveal="titre" style={style({ "--i": 1 })} className="affiche mt-3 text-[clamp(3.3rem,14vw,9rem)]">
          <span className="block">{l1}</span>
          <span className="block text-rose">{l2}</span>
        </h2>

        <div className="mt-10 md:mt-14">
          <Eclate />
        </div>

        <div className="mt-20 md:mt-28">
          <Cafeine eyebrow={KEY_FACTS.cafeine.eyebrow} label={KEY_FACTS.cafeine.label} />
        </div>

        <div className="mt-20 md:mt-28">
          <Focus />
        </div>

        <div data-reveal className="mt-14 md:mt-20">
          <ButtonLink href={facts.cta.href} className="h-14 px-10">{facts.cta.label}</ButtonLink>
        </div>
      </Container>
    </section>
  );
}
