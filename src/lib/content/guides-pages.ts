/**
 * Le titre et la description de deux pages de fond qui n'ont pas de fiche dans guides.ts : le sommaire des
 * ingrédients et la page de la formule. Ils sont ici, et non dans les pages, parce que deux adresses les lisent :
 * la page française et sa version anglaise (app/en), qui les traduit (lib/i18n/en/guides.ts).
 * Les doses viennent de cri-formule.json : la phrase suit la recette.
 */
import FORMULE from "./cri-formule.json";
import { shortAmount } from "./formula";

const dose = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");

export const INGREDIENTS_INDEX = {
  path: "/ingredients",
  title: "Les ingrédients d'un pre workout, un par un",
  description: `Citrulline, bêta-alanine, caféine, guarana, tyrosine, L-théanine, lion's mane, capsaïcine, mucuna, DMAE, huperzine A : ce que chaque ingrédient est, et sa dose dans une dose de ${FORMULE.dose} de FOOLS.`,
  intro: `Une fiche par ingrédient : ce que c'est, comment lire sa dose sur une étiquette, ce que la réglementation permet d'en dire. Aucune promesse d'effet. Les doses indiquées sont celles d'une dose de ${FORMULE.dose} de FOOLS.`,
};

/** Les doses mises en avant sur la page de la formule. */
const RESUME = `${dose("L-citrulline")} de citrulline, ${dose("Bêta-alanine")} de bêta-alanine, ${dose("L-tyrosine")} de tyrosine, ${FORMULE.cafeineTotale} de caféine`;

export const FORMULA_PAGE = {
  path: "/methode",
  title: "La formule de FOOLS, ligne par ligne",
  description: `${RESUME.charAt(0).toUpperCase()}${RESUME.slice(1)} : la formule de FOOLS, ligne par ligne, avec chaque dose.`,
  eyebrow: `La formule · par dose de ${FORMULE.dose}`,
  intro: `${RESUME}. La formule de FOOLS, ligne par ligne, avec chaque dose. Aucun de ces ingrédients ne porte d'allégation de santé autorisée dans l'Union européenne : on donne des doses, pas des promesses.`,
  composition: `${FORMULE.actifs.length} actifs dans le tableau, chacun avec sa quantité par dose, et un complexe Focus de ${FORMULE.complexe.ingredients.length} ingrédients, chacun avec la sienne.`,
};
