import FORMULE from "@/lib/content/cri-formule.json";
import { money, t } from "@/lib/i18n/server";
import { KEY_FIGURES } from "./KeyFacts";
import { Picture } from "./Picture";

/**
 * La mosaïque de la fiche produit (2026-12-17, « inspire-toi de getkosmetik pour améliorer la page produit ») : sous
 * la galerie, une colonne de tuiles — des photos, et des chiffres en grand — qui tient la gauche de l'écran pendant
 * qu'on lit le bloc d'achat à droite, comme sur la fiche du sérum de Kosmetik. Sur téléphone, elle vient après le
 * bloc d'achat.
 *
 * Ce qu'on n'a PAS repris de Kosmetik, parce qu'on ne l'a pas ou qu'on n'a pas le droit de l'écrire : résultats
 * d'études, pourcentages de satisfaction, avis de clients, avant / après. Ici les chiffres sont des doses, un poids
 * et un prix — ceux de cri-formule.json et du catalogue — et les photos sont celles du site. Décor : les photos
 * redisent la galerie, elles n'ont pas de texte de remplacement ; les chiffres, eux, sont du vrai texte.
 */
const TILE = "relative overflow-hidden rounded-card";
const PHOTO = "absolute inset-0 h-full w-full object-cover";
const SIZES = "(min-width: 768px) 27vw, 48vw";
const DOS_SIZES = "(min-width: 768px) 27vw, (min-width: 640px) 48vw, 96vw";

function Figure({ value, label, note, className = "" }: { value: string; label: string; note?: string; className?: string }) {
  return (
    <div className={`${TILE} sombre mosaique-halo flex flex-col justify-end bg-fond p-5 text-texte md:p-6 ${className}`}>
      <p className="display text-[clamp(2rem,5.2vw,4rem)] !leading-[0.85] text-rose tabular-nums">{value}</p>
      <p className="mt-2.5 text-[0.9rem] font-semibold leading-snug md:mt-3 md:text-[1.05rem]">{label}</p>
      {/* Le détail : à partir de la tablette seulement (sur téléphone la tuile est trop étroite pour trois blocs) */}
      {note && <p className="mt-1.5 hidden text-[0.8rem] leading-snug text-doux sm:block">{note}</p>}
    </div>
  );
}

export function ProductMosaic({ unitPriceCents, className = "" }: { unitPriceCents: number; className?: string }) {
  const [citrulline, beta, , , focus, doses] = KEY_FIGURES;
  const band = [citrulline, beta, focus];
  return (
    <div className={`grid grid-cols-2 gap-3 ${className}`}>
      <div aria-hidden className={`${TILE} aspect-[4/5] bg-noir`}><Picture name="hero-dark-mobile" alt="" sizes={SIZES} className={`${PHOTO} object-[50%_32%]`} /></div>
      <Figure value={t(FORMULE.cafeineTotale)} label={t("de caféine par dose")} note={t(FORMULE.cafeineDetail)} className="aspect-[4/5]" />

      {/* La bande « Dans une dose » : trois chiffres côte à côte, sous un bandeau noir */}
      <div className={`${TILE} col-span-2 border bg-white`}>
        <p className="sombre label bg-fond px-5 py-3 text-texte md:px-6">{t("Dans une dose")}</p>
        <dl className="grid grid-cols-3 divide-x">
          {band.map((f) => (
            <div key={f.label} className="px-3 py-5 text-center md:px-4 md:py-7">
              <dd className="display text-[clamp(1.35rem,3.4vw,2.4rem)] !leading-none tabular-nums">{t(f.value)}</dd>
              <dt className="mt-2 text-[0.78rem] leading-snug text-doux md:text-[0.85rem]">{t(f.label)}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div aria-hidden className={`${TILE} aspect-square bg-white`}><Picture name="pre-workout-fools-detail-nom" alt="" sizes={SIZES} className={PHOTO} /></div>
      <div aria-hidden className={`${TILE} aspect-square bg-noir`}><Picture name="pot-avant-serre-net" alt="" sizes={SIZES} className={`${PHOTO} object-[60%_38%]`} /></div>

      {/* Sur le rose : la fin de la phrase du hero (HERO.text, lib/content/site.ts) */}
      <p className={`${TILE} display col-span-2 bg-rose px-6 py-8 text-center text-[clamp(1.7rem,4.4vw,3rem)] !leading-[0.95] text-noir md:py-11`}>{t("Zéro paillettes.")}</p>

      {/* Le dos de l'étiquette, À PLAT et en entier (2026-12-17 : sur le pot, qui est rond, le début des lignes fuyait et
          se lisait mal). Deux colonnes, comme sur l'étiquette ; sur téléphone, l'une sous l'autre, chacune à la largeur
          de l'écran, pour que le texte reste lisible. Le même texte est en clair plus bas, dans « La formule ». */}
      <div className={`${TILE} col-span-2 grid items-start bg-[#141414] sm:grid-cols-2`}>
        <Picture name="pre-workout-fools-dos-composition" alt={t("Le dos de l'étiquette, à plat : le tableau de composition par dose de 20 g.")} sizes={DOS_SIZES} className="block h-auto w-full" />
        <Picture name="pre-workout-fools-dos-mentions" alt={t("Le dos de l'étiquette, à plat : les ingrédients, les conseils d'utilisation et les précautions d'emploi.")} sizes={DOS_SIZES} className="block h-auto w-full" />
      </div>

      <div aria-hidden className={`${TILE} aspect-square bg-white`}><Picture name="pre-workout-fools-couvercle" alt="" sizes={SIZES} className={PHOTO} /></div>
      <Figure value={t(doses.value)} label={t(doses.label)} note={`${money(Math.round(unitPriceCents / FORMULE.doses))} ${t("la dose")}`} className="aspect-square" />

      {/* D'où vient le pot : trois faits, ceux des mentions légales et de la FAQ */}
      <ul className={`${TILE} col-span-2 grid gap-px border bg-[#e1e0d9] sm:grid-cols-3`}>
        {["Fabriqué aux États-Unis", "Expédié depuis l'Union européenne", "Lots numérotés"].map((fact) => (
          <li key={fact} className="flex items-center gap-3 bg-white px-5 py-4 text-[0.9rem] font-medium leading-snug">
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose" />{t(fact)}
          </li>
        ))}
      </ul>
    </div>
  );
}
