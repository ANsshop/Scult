import "server-only";
import FORMULE from "@/lib/content/cri-formule.json";
import { shortAmount } from "@/lib/content/formula";
import { enNumbers } from "../core";
import { PRODUCT } from "./product";

/**
 * Les chiffres de la recette, écrits à l'anglaise, pour les pages de fond en anglais (ingredients.ts, articles.ts,
 * guides.ts). Même règle que lib/content/guides.ts : une dose vient de cri-formule.json, jamais d'un chiffre recopié.
 * Si la recette change, le français et l'anglais suivent ensemble.
 */
export { FORMULE };

/** La dose d'un actif (« 8 g », « 3.2 g », « 400 mg »). */
export const dose = (nom: string) => enNumbers(shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO"));
/** La dose d'un ingrédient du complexe Focus (« 1,000 mg »). */
export const focus = (nom: string) => enNumbers(FORMULE.complexe.ingredients.find((i) => i.nom.startsWith(nom))?.quantite ?? "TODO");
/** Le total de caféine, la dose de poudre, le poids du pot. */
export const CAFFEINE = enNumbers(FORMULE.cafeineTotale);
export const SERVING = enNumbers(FORMULE.dose);
export const TUB = enNumbers(FORMULE.poids);
export const COMPLEX = enNumbers(shortAmount(FORMULE.complexe.quantite));

/**
 * Une mention de l'étiquette (mode d'emploi, précautions, détail de la caféine) : sa traduction existe déjà dans
 * product.ts, on la reprend au lieu d'en écrire une deuxième. Sans traduction, un « TODO » visible.
 */
export const label = (fr: string) => PRODUCT[fr] ?? `TODO (translation missing): ${fr}`;
/** Les précautions du pot, sans la mention générale des compléments alimentaires (même coupe que guides.ts). */
export const PRECAUTIONS = label(FORMULE.precautions).split(" Food supplements should not")[0];

/** La phrase commune à toutes les fiches : aucune allégation autorisée. Deux formes, comme en français. */
export const NONE = (name: string) =>
  `No health claim is authorised for ${name} in the European Union: it is not on the list in Regulation (EU) No 432/2012. A manufacturer is therefore not allowed to write what it “does”. FOOLS doesn't write it either: we give the amount, and what the molecule is.`;
export const NONE_M = (name: string) =>
  `No health claim is authorised for ${name} in the European Union: it is not on the list in Regulation (EU) No 432/2012. A manufacturer is therefore not allowed to write what it “does”. FOOLS doesn't write it either: we give the amount, and what it is.`;
