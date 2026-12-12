/**
 * Le guide du pré-workout (/guide/pre-workout) et les fiches d'ingrédients
 * (/ingredients/…). Le contenu que les gens cherchent — « pré-workout c'est
 * quoi », « citrulline », « bêta-alanine »… — écrit pour être lu, cité et
 * vérifié.
 *
 * Trois règles d'écriture, non négociables :
 *  1. Des faits, avec leur source. Aucune promesse d'effet : depuis la recette du
 *     2026-12-03 (plus de créatine), FOOLS ne contient aucun ingrédient à allégation
 *     autorisée, et le site n'en écrit aucune. scripts/gate.sh passe sur ce fichier.
 *  2. Les doses de FOOLS viennent de cri-formule.json, jamais recopiées à la main.
 *  3. Pas de faux expert : l'auteur est la marque. Une relecture par un
 *     professionnel (diététicien, pharmacien) reste à faire — ASSUMPTIONS.md.
 *
 * `UPDATED` : la date de la dernière vraie modification du contenu. Elle
 * s'affiche sur les pages et part dans le sitemap : ne la changer que si le
 * texte change.
 */
import FORMULE from "./cri-formule.json";
import { shortAmount } from "./formula";

export const PUBLISHED = "2026-11-26";
export const UPDATED = "2026-12-04";

const dose = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");

export type Source = { label: string; url: string };
export type Section = { heading: string; paragraphs: string[] };
export type Qa = { question: string; answer: string };

const S = {
  reg432: { label: "Règlement (UE) n° 432/2012 : la liste des allégations de santé autorisées", url: "https://eur-lex.europa.eu/eli/reg/2012/432/oj" },
  reg1924: { label: "Règlement (CE) n° 1924/2006 sur les allégations nutritionnelles et de santé", url: "https://eur-lex.europa.eu/eli/reg/2006/1924/oj" },
  registre: { label: "Registre de l'Union européenne des allégations de santé (Commission européenne)", url: "https://ec.europa.eu/food/food-feed-portal/screen/health-claims/eu-register" },
  efsaCafeine: { label: "EFSA, avis scientifique sur la sécurité de la caféine, EFSA Journal 2015;13(5):4102", url: "https://www.efsa.europa.eu/en/efsajournal/pub/4102" },
  reg1169: { label: "Règlement (UE) n° 1169/2011 sur l'information des consommateurs (annexe III : mention caféine)", url: "https://eur-lex.europa.eu/eli/reg/2011/1169/oj" },
  dir2002: { label: "Directive 2002/46/CE relative aux compléments alimentaires", url: "https://eur-lex.europa.eu/eli/dir/2002/46/oj" },
  ama: { label: "Agence mondiale antidopage : la Liste des interdictions", url: "https://www.wada-ama.org/fr/liste-des-interdictions" },
  fdaDmaa: { label: "FDA (États-Unis) : DMAA in Products Marketed as Dietary Supplements", url: "https://www.fda.gov/food/information-select-dietary-supplement-ingredients-and-other-substances/dmaa-products-marketed-dietary-supplements" },
  signalement: { label: "Portail de signalement des événements sanitaires indésirables (ministère de la Santé)", url: "https://signalement.social-sante.gouv.fr/" },
} satisfies Record<string, Source>;

const AUCUNE = (nom: string) =>
  `Aucune allégation de santé n'est autorisée pour ${nom} dans l'Union européenne : elle ne figure pas dans la liste du règlement (UE) n° 432/2012. Un fabricant n'a donc pas le droit d'écrire ce qu'elle « fait ». FOOLS ne l'écrit pas : on donne la dose, et ce que la molécule est.`;

/** La même phrase pour un nom masculin (« le guarana », « le lion's mane »). */
const AUCUNE_M = (nom: string) =>
  `Aucune allégation de santé n'est autorisée pour ${nom} dans l'Union européenne : il ne figure pas dans la liste du règlement (UE) n° 432/2012. Un fabricant n'a donc pas le droit d'écrire ce qu'il « fait ». FOOLS ne l'écrit pas : on donne la dose, et ce que c'est.`;
const focus = (nom: string) => FORMULE.complexe.ingredients.find((i) => i.nom.startsWith(nom))?.quantite ?? "TODO";

// — Les fiches d'ingrédients —

export type Ingredient = {
  slug: string;
  name: string;
  /** Le titre de la page (h1) et son titre pour les moteurs. */
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  /** « En bref » : les faits en deux colonnes. */
  facts: [string, string][];
  sections: Section[];
  questions: Qa[];
  sources: Source[];
};

export const INGREDIENTS: Ingredient[] = [
  {
    slug: "citrulline",
    name: "Citrulline",
    title: "Citrulline : ce que c'est, comment lire la dose",
    seoTitle: "Citrulline : définition, L-citrulline ou citrulline malate, dosage",
    description: `La citrulline expliquée sans promesse : ce que c'est, la différence entre L-citrulline et citrulline malate, comment comparer deux étiquettes. Dans FOOLS : ${dose("L-citrulline")} par dose.`,
    intro: "La citrulline est un acide aminé. Elle doit son nom à la pastèque (Citrullus lanatus), où elle a été isolée ; le corps humain en fabrique aussi. C'est l'ingrédient le plus dosé de la plupart des pré-workouts, et celui dont l'étiquette se lit le plus mal.",
    facts: [
      ["Nature", "Acide aminé, non utilisé pour construire les protéines"],
      ["Où on en trouve", "La pastèque, surtout ; le corps en produit"],
      ["Formes vendues", "L-citrulline (pure) ou citrulline malate (liée à l'acide malique)"],
      ["Dans FOOLS", `${dose("L-citrulline")} de L-citrulline par dose`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "L-citrulline ou citrulline malate : la même chose ?",
        paragraphs: [
          "Non, et c'est là que deux étiquettes cessent d'être comparables. La L-citrulline est la molécule seule. La citrulline malate est un mélange de L-citrulline et d'acide malique, dans une proportion que le fabricant doit indiquer : le plus souvent 2:1, parfois 1:1.",
          "Dans une citrulline malate 2:1, deux tiers du poids sont de la L-citrulline. Six grammes de citrulline malate 2:1 apportent donc quatre grammes de L-citrulline. En 1:1, la moitié seulement : six grammes en apportent trois. Quand une étiquette écrit « citrulline 6 g » sans préciser la forme ni la proportion, on ne sait pas ce qu'il y a dans la dose.",
          `FOOLS contient de la L-citrulline, pas de la citrulline malate : les ${dose("L-citrulline")} écrits sur le pot sont ${dose("L-citrulline")} de L-citrulline.`,
        ],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("la citrulline")],
      },
    ],
    questions: [
      { question: "Quelle est la dose de citrulline dans FOOLS ?", answer: `${dose("L-citrulline")} de L-citrulline par dose de ${FORMULE.dose}, soit une mesure rase.` },
      { question: "Comment comparer la citrulline de deux pré-workouts ?", answer: "Regardez la forme. En L-citrulline, le chiffre se lit tel quel. En citrulline malate, multipliez par deux tiers si la proportion est 2:1, par un demi si elle est 1:1 : c'est la quantité de L-citrulline réellement apportée." },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "beta-alanine",
    name: "Bêta-alanine",
    title: "Bêta-alanine : ce que c'est, pourquoi ça picote",
    seoTitle: "Bêta-alanine : définition, dosage, picotements",
    description: `La bêta-alanine expliquée sans promesse : ce que c'est, d'où viennent les picotements, ce que la réglementation permet d'en dire. Dans FOOLS : ${dose("Bêta-alanine")} par dose.`,
    intro: "La bêta-alanine est un acide aminé que le corps fabrique lui-même. Avec un autre acide aminé, l'histidine, elle compose la carnosine, une molécule présente dans les muscles. On la reconnaît surtout à un signe : elle picote.",
    facts: [
      ["Nature", "Acide aminé, non utilisé pour construire les protéines"],
      ["Où on en trouve", "La viande et le poisson, par la carnosine ; le corps en produit"],
      ["Signe distinctif", "Des picotements passagers sur la peau"],
      ["Dans FOOLS", `${dose("Bêta-alanine")} par dose`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Pourquoi ça picote",
        paragraphs: [
          "Dans le quart d'heure qui suit la prise, la bêta-alanine peut provoquer des picotements sur la peau, souvent au visage, au cou et aux mains. Ce phénomène porte un nom, la paresthésie. Il est passager et dépend de la dose prise d'un coup.",
          "C'est pour cela que l'étiquette de FOOLS conseille une demi-dose les premières prises : on voit comment on réagit avant de prendre la dose entière. La mention figure aussi dans les précautions d'emploi du pot.",
        ],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("la bêta-alanine")],
      },
    ],
    questions: [
      { question: "Combien de bêta-alanine dans FOOLS ?", answer: `${dose("Bêta-alanine")} par dose de ${FORMULE.dose}.` },
      { question: "Les picotements de la bêta-alanine sont-ils normaux ?", answer: "Oui : c'est un effet connu de la bêta-alanine, passager. Commencez par une demi-dose. S'ils vous gênent ou s'accompagnent d'autre chose, arrêtez et demandez l'avis d'un professionnel de santé." },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "cafeine",
    name: "Caféine",
    title: "Caféine : combien il y en a, et les repères à connaître",
    seoTitle: "Caféine dans un pré-workout : dose, repères de l'EFSA, précautions",
    description: `La caféine d'un pré-workout expliquée en chiffres : les repères de l'EFSA (200 mg en une prise, 400 mg par jour), la mention obligatoire, et la dose de FOOLS : environ ${FORMULE.cafeineTotale} par dose.`,
    intro: `La caféine est un alcaloïde présent dans le café, le thé, le guarana et le cacao. C'est l'ingrédient d'un pré-workout pour lequel il existe des repères chiffrés officiels, et celui qu'il faut regarder en premier sur une étiquette. Dans FOOLS, il y en a environ ${FORMULE.cafeineTotale} par dose : c'est une dose très forte, au-dessus des repères de l'EFSA.`,
    facts: [
      ["Nature", "Alcaloïde présent dans le café, le thé, le guarana, le cacao"],
      ["Un expresso", "Environ 80 mg de caféine"],
      ["Repère EFSA, une prise", "Jusqu'à 200 mg pour un adulte en bonne santé"],
      ["Repère EFSA, par jour", "Jusqu'à 400 mg toutes sources confondues ; 200 mg pendant la grossesse"],
      ["Dans FOOLS", `Environ ${FORMULE.cafeineTotale} par dose : caféine anhydre et guarana`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Les repères de l'EFSA",
        paragraphs: [
          "En 2015, l'Autorité européenne de sécurité des aliments (EFSA) a publié un avis sur la sécurité de la caféine. Pour un adulte en bonne santé, elle estime qu'une prise unique allant jusqu'à 200 mg ne pose pas de problème de sécurité, et qu'une consommation habituelle allant jusqu'à 400 mg par jour, toutes sources confondues, n'en pose pas non plus. Pour une femme enceinte ou allaitante, le repère est de 200 mg par jour.",
          `Une dose de FOOLS apporte environ ${FORMULE.cafeineTotale} de caféine : plus de deux fois et demie le repère pour une prise unique, et plus que le repère de la journée. Une demi-dose en apporte environ 260 mg. C'est écrit sur le pot, et c'est la raison des consignes qui l'accompagnent : une demi-dose les premières prises, une dose par jour au plus, aucune autre source de caféine ou de stimulant le même jour.`,
        ],
      },
      {
        heading: "D'où vient la caféine de FOOLS",
        paragraphs: [
          `FOOLS contient ${dose("Caféine anhydre")} de caféine anhydre, c'est-à-dire de la caféine sans eau, et ${dose("Extrait de guarana (22 % de caféine)")} d'extrait de guarana titré à 22 % de caféine, qui en apporte donc environ 220 mg. Les deux réunis font les ${FORMULE.cafeineTotale} annoncés. L'extrait de thé vert (${dose("Extrait de thé vert")}) peut en apporter aussi : sa teneur en caféine n'est pas précisée dans la formule, et elle n'est pas comptée dans ce total.`,
          "Sur une étiquette, c'est toujours le total de caféine qui compte, pas le poids de chaque forme. La réglementation européenne impose d'ailleurs de l'écrire : tout aliment auquel de la caféine a été ajoutée qui n'est pas une boisson doit porter la mention « Contient de la caféine. Déconseillé aux enfants et aux femmes enceintes », suivie de la teneur.",
        ],
      },
      {
        heading: "Pour qui c'est déconseillé",
        paragraphs: [FORMULE.precautions.split(" Les compléments alimentaires")[0], "Ne prenez pas FOOLS dans les six heures qui précèdent le coucher."],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("la caféine")],
      },
    ],
    questions: [
      { question: "Combien de caféine dans une dose de FOOLS ?", answer: `Environ ${FORMULE.cafeineTotale}, l'équivalent de six à sept expressos : ${FORMULE.cafeineDetail}.` },
      { question: "Quelle quantité de caféine par jour l'EFSA juge-t-elle sans risque ?", answer: "Pour un adulte en bonne santé : jusqu'à 200 mg en une prise et jusqu'à 400 mg par jour, toutes sources confondues. Pour une femme enceinte ou allaitante : 200 mg par jour (avis de 2015)." },
    ],
    sources: [S.efsaCafeine, S.reg1169, S.registre],
  },
  {
    slug: "l-theanine",
    name: "L-théanine",
    title: "L-théanine : l'acide aminé du thé",
    seoTitle: "L-théanine : définition, origine, dosage",
    description: `La L-théanine expliquée sans promesse : ce que c'est, d'où elle vient, ce que la réglementation permet d'en dire. Dans FOOLS : ${dose("L-théanine")} par dose.`,
    intro: "La L-théanine est un acide aminé que l'on ne trouve presque que dans une plante : le théier (Camellia sinensis). C'est l'un des composés qui donnent au thé vert son goût. Dans un pré-workout, on la rencontre souvent à côté de la caféine.",
    facts: [
      ["Nature", "Acide aminé, non utilisé pour construire les protéines"],
      ["Où on en trouve", "Les feuilles de thé, presque exclusivement"],
      ["Dans FOOLS", `${dose("L-théanine")} par dose`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("la L-théanine"), "Beaucoup de marques lui prêtent pourtant des vertus dans leurs fiches produit. Ces phrases ne figurent dans aucune liste autorisée ; c'est une des raisons pour lesquelles FOOLS préfère donner une dose plutôt qu'une promesse."],
      },
    ],
    questions: [{ question: "Combien de L-théanine dans FOOLS ?", answer: `${dose("L-théanine")} par dose de ${FORMULE.dose}.` }],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "tyrosine",
    name: "L-tyrosine",
    title: "L-tyrosine : ce que c'est, d'où elle vient, quelle dose",
    seoTitle: "Tyrosine (L-tyrosine) : définition, aliments, dosage",
    description: `La L-tyrosine expliquée sans promesse : ce que c'est, où on en trouve, la différence avec la N-acétyl-tyrosine, ce que la réglementation permet d'en dire. Dans FOOLS : ${dose("L-tyrosine")} par dose.`,
    intro: "La L-tyrosine est un acide aminé. Elle doit son nom au fromage (tyros, en grec) : c'est dans la caséine du fromage qu'elle a été isolée, au XIXᵉ siècle. Le corps en fabrique aussi, à partir d'un autre acide aminé, la phénylalanine.",
    facts: [
      ["Nature", "Acide aminé, que le corps fabrique à partir de la phénylalanine"],
      ["Où on en trouve", "Les fromages, la viande, le poisson, les œufs, les légumineuses"],
      ["Formes vendues", "L-tyrosine, ou N-acétyl-L-tyrosine (liée à un groupe acétyle)"],
      ["Dans FOOLS", `${dose("L-tyrosine")} de L-tyrosine par dose`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "L-tyrosine ou N-acétyl-tyrosine : lire l'étiquette",
        paragraphs: [
          "Deux formes se vendent en complément. La L-tyrosine est l'acide aminé seul. La N-acétyl-L-tyrosine, souvent abrégée NALT, est la même molécule à laquelle on a attaché un groupe acétyle : à poids égal, elle contient donc moins de tyrosine.",
          `Sur une étiquette, les deux chiffres ne se comparent pas ligne à ligne : regardez le nom exact. FOOLS contient de la L-tyrosine, ${dose("L-tyrosine")} par dose de ${FORMULE.dose}.`,
        ],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("la tyrosine")],
      },
      {
        heading: "Précautions",
        paragraphs: ["Les précautions sont celles du produit entier, écrites sur le pot. Entre autres : en cas de traitement médical — notamment un antidépresseur de la famille des IMAO —, demandez l'avis d'un professionnel de santé avant d'en prendre.", FORMULE.precautions.split(" Les compléments alimentaires")[0]],
      },
    ],
    questions: [
      { question: "Combien de tyrosine dans FOOLS ?", answer: `${dose("L-tyrosine")} de L-tyrosine par dose de ${FORMULE.dose}.` },
      { question: "Où trouve-t-on de la tyrosine dans l'alimentation ?", answer: "Dans les aliments riches en protéines : fromages, viande, poisson, œufs, légumineuses. Le corps en fabrique aussi à partir de la phénylalanine." },
      { question: "L-tyrosine et N-acétyl-tyrosine, est-ce la même chose ?", answer: "Non. La N-acétyl-L-tyrosine est de la tyrosine liée à un groupe acétyle : à poids égal, elle en contient moins. Lisez le nom exact sur l'étiquette avant de comparer deux doses." },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "guarana",
    name: "Guarana",
    title: "Guarana : la graine qui apporte de la caféine",
    seoTitle: "Guarana : c'est quoi, combien de caféine, précautions",
    description: `Le guarana expliqué sans promesse : ce que c'est, combien de caféine il apporte, comment lire un extrait titré, pour qui c'est déconseillé. Dans FOOLS : ${dose("Extrait de guarana (22 % de caféine)")} d'extrait à 22 % de caféine.`,
    intro: "Le guarana (Paullinia cupana) est une liane d'Amazonie. Ses graines sont naturellement riches en caféine : c'est pour cela qu'on le retrouve dans les boissons et les compléments. Sur une étiquette, la question à se poser est toujours la même : combien de caféine apporte-t-il ?",
    facts: [
      ["Nature", "Graine d'une liane d'Amazonie, Paullinia cupana"],
      ["Ce qu'elle contient", "De la caféine, la même molécule que celle du café"],
      ["Extrait titré", "Le pourcentage indique la part de caféine dans l'extrait"],
      ["Dans FOOLS", `${dose("Extrait de guarana (22 % de caféine)")} d'extrait titré à 22 %, soit environ 220 mg de caféine`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Combien de caféine dans le guarana ?",
        paragraphs: [
          "Cela dépend de l'extrait. Un extrait « titré » annonce la part de caféine qu'il contient : un extrait à 22 % apporte 220 mg de caféine par gramme, un extrait à 10 % en apporte 100 mg. Sans ce pourcentage, on ne peut pas savoir.",
          `FOOLS contient ${dose("Extrait de guarana (22 % de caféine)")} d'extrait de guarana titré à 22 %, soit environ 220 mg de caféine. Ils s'ajoutent aux ${dose("Caféine anhydre")} de caféine anhydre de la formule : environ ${FORMULE.cafeineTotale} au total par dose.`,
        ],
      },
      {
        heading: "La caféine du guarana compte comme les autres",
        paragraphs: [
          "La caféine du guarana est la même molécule que celle du café ou du thé. Pour la sécurité, c'est le total de la journée qui compte, toutes sources confondues. L'Autorité européenne de sécurité des aliments (EFSA) retient pour un adulte en bonne santé jusqu'à 200 mg en une prise et jusqu'à 400 mg par jour ; 200 mg par jour pour une femme enceinte ou allaitante.",
          `Une dose de FOOLS dépasse ces deux repères. D'où les consignes écrites sur le pot : une demi-dose les premières prises, une dose par jour au plus, et aucune autre source de caféine ce jour-là.`,
        ],
      },
      {
        heading: "Pour qui c'est déconseillé",
        paragraphs: [FORMULE.precautions.split(" Les compléments alimentaires")[0]],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE_M("le guarana")],
      },
    ],
    questions: [
      { question: "Le guarana contient-il de la caféine ?", answer: "Oui. Les graines de guarana sont naturellement riches en caféine, la même molécule que celle du café. Un extrait titré à 22 % en apporte 220 mg par gramme." },
      { question: "Combien de caféine apporte le guarana de FOOLS ?", answer: `Environ 220 mg : ${dose("Extrait de guarana (22 % de caféine)")} d'extrait titré à 22 %. Avec la caféine anhydre, une dose apporte environ ${FORMULE.cafeineTotale} de caféine.` },
      { question: "Le guarana est-il dangereux ?", answer: "Ses précautions sont celles de la caféine. Repères de l'EFSA pour un adulte en bonne santé : 200 mg en une prise, 400 mg par jour, toutes sources confondues. Il est déconseillé aux enfants, aux adolescents, aux femmes enceintes ou allaitantes, et demande un avis médical en cas d'hypertension, de trouble cardiaque ou de traitement." },
    ],
    sources: [S.efsaCafeine, S.reg1169, S.registre],
  },
  {
    slug: "lions-mane",
    name: "Lion's mane",
    title: "Lion's mane (hericium) : le champignon « crinière de lion »",
    seoTitle: "Lion's mane, hericium, crinière de lion : c'est quoi ?",
    description: `Le lion's mane (Hericium erinaceus, ou crinière de lion) expliqué sans promesse : ce que c'est, où il pousse, ce que la réglementation permet d'en dire. Dans FOOLS : ${focus("Hericium")} par dose.`,
    intro: "Le lion's mane est un champignon : Hericium erinaceus de son nom scientifique, hydne hérisson ou « crinière de lion » en français. Il pousse sur le bois des feuillus et se reconnaît à ses longues épines blanches qui retombent. On le cultive, et on le cuisine, notamment en Asie.",
    facts: [
      ["Nature", "Champignon comestible, Hericium erinaceus"],
      ["Ses noms", "Lion's mane, crinière de lion, hydne hérisson, hericium"],
      ["Où il pousse", "Sur le bois des feuillus ; il est aussi cultivé"],
      ["Dans FOOLS", `${focus("Hericium")} par dose, dans le complexe Focus`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Lion's mane, hericium, crinière de lion : trois noms, un champignon",
        paragraphs: [
          "Ce sont les trois noms du même champignon. « Lion's mane » est son nom anglais, « crinière de lion » sa traduction, Hericium erinaceus son nom scientifique. En complément alimentaire, on le trouve en poudre ou en extrait.",
          `Sur une étiquette, regardez la quantité par dose et la forme : une poudre de champignon et un extrait concentré ne se comparent pas gramme pour gramme. FOOLS en contient ${focus("Hericium")} par dose, dans son complexe Focus.`,
        ],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE_M("le lion's mane"), "Beaucoup de fiches produit lui prêtent des effets. Ces phrases ne figurent dans aucune liste autorisée : ici, on donne une dose et un nom, rien de plus."],
      },
    ],
    questions: [
      { question: "Lion's mane et hericium, est-ce la même chose ?", answer: "Oui. Lion's mane, crinière de lion et hydne hérisson sont les noms courants du champignon Hericium erinaceus." },
      { question: "Combien de lion's mane dans FOOLS ?", answer: `${focus("Hericium")} par dose de ${FORMULE.dose}, dans le complexe Focus.` },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "capsaicine",
    name: "Capsaïcine",
    title: "Capsaïcine : la molécule qui fait piquer le piment",
    seoTitle: "Capsaïcine : c'est quoi, d'où elle vient, quelle dose",
    description: `La capsaïcine expliquée sans promesse : ce que c'est, d'où elle vient, pourquoi elle chauffe, ce que la réglementation permet d'en dire. Dans FOOLS : ${dose("Capsaïcine")} par dose.`,
    intro: "La capsaïcine est la molécule qui donne son piquant au piment. Elle se concentre dans les cloisons blanches du fruit, là où s'accrochent les graines. C'est elle que mesure l'échelle de Scoville, qui classe les piments du plus doux au plus fort.",
    facts: [
      ["Nature", "Molécule des piments (genre Capsicum), de la famille des capsaïcinoïdes"],
      ["Où on en trouve", "Le piment de Cayenne, le piment oiseau, le habanero ; pas dans le poivron"],
      ["Échelle de Scoville", "La capsaïcine pure y est notée 16 millions d'unités"],
      ["Dans FOOLS", `${dose("Capsaïcine")} de capsaïcine par dose`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Pourquoi ça chauffe",
        paragraphs: [
          "La capsaïcine se fixe sur un récepteur des nerfs de la bouche et de la peau, appelé TRPV1 : le même qui signale une température élevée. D'où l'impression de chaleur, alors que rien n'est chaud.",
          `C'est aussi ce qui donne son nom au goût de FOOLS, fraise piquante : la formule en contient ${dose("Capsaïcine")} par dose de ${FORMULE.dose}. Les premières prises, commencez par une demi-dose.`,
        ],
      },
      {
        heading: "Capsaïcine, capsicum, extrait de piment : lire l'étiquette",
        paragraphs: ["Une étiquette peut annoncer un « extrait de piment » ou de « capsicum » sans dire combien de capsaïcine il contient. Le chiffre utile est celui de la capsaïcine elle-même, en milligrammes. FOOLS le donne tel quel."],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("la capsaïcine")],
      },
    ],
    questions: [
      { question: "La capsaïcine, c'est quoi ?", answer: "La molécule qui donne son piquant au piment. Elle se fixe sur le récepteur TRPV1, celui qui signale la chaleur : d'où la sensation de brûlure." },
      { question: "Combien de capsaïcine dans FOOLS ?", answer: `${dose("Capsaïcine")} par dose de ${FORMULE.dose}.` },
      { question: "Pourquoi FOOLS pique-t-il ?", answer: `Son goût est une fraise piquante : la formule contient ${dose("Capsaïcine")} de capsaïcine, la molécule du piment, et de l'extrait de poivre noir.` },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "mucuna-pruriens",
    name: "Mucuna pruriens",
    title: "Mucuna pruriens : le pois mascate et sa L-DOPA",
    seoTitle: "Mucuna pruriens : c'est quoi, L-DOPA, précautions",
    description: `Le mucuna pruriens expliqué sans promesse : ce que c'est, ce qu'est la L-DOPA, comment lire un extrait titré, les précautions. Dans FOOLS : ${focus("Mucuna")} d'extrait par dose.`,
    intro: "Le mucuna pruriens est une légumineuse grimpante des régions tropicales, appelée aussi pois mascate ou pois velu. Ses gousses sont couvertes de poils qui démangent : c'est le sens de pruriens, en latin. Ses graines contiennent naturellement de la L-DOPA.",
    facts: [
      ["Nature", "Légumineuse tropicale, Mucuna pruriens (pois mascate)"],
      ["Ce que contient la graine", "De la L-DOPA (lévodopa), un acide aminé"],
      ["Extrait titré", "Le pourcentage indique la part de L-DOPA dans l'extrait"],
      ["Dans FOOLS", `${focus("Mucuna")} d'extrait titré à 99 % de L-DOPA, dans le complexe Focus`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Lire un extrait de mucuna",
        paragraphs: [
          "Comme pour le guarana et sa caféine, le chiffre qui compte est celui de la molécule, pas celui de la plante. Un extrait titré à 15 % de L-DOPA en apporte 150 mg par gramme ; un extrait à 99 % est presque de la L-DOPA pure.",
          `FOOLS contient ${focus("Mucuna")} d'extrait titré à 99 % par dose de ${FORMULE.dose}, dans son complexe Focus.`,
        ],
      },
      {
        heading: "Précautions",
        paragraphs: [
          "La L-DOPA, ou lévodopa, est aussi la substance active de médicaments délivrés sur ordonnance. En cas de traitement médical, quel qu'il soit, demandez l'avis d'un médecin ou d'un pharmacien avant d'en prendre.",
          FORMULE.precautions.split(" Les compléments alimentaires")[0],
        ],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE_M("le mucuna pruriens")],
      },
    ],
    questions: [
      { question: "Le mucuna pruriens, c'est quoi ?", answer: "Une légumineuse tropicale, appelée aussi pois mascate. Ses graines contiennent naturellement de la L-DOPA, un acide aminé." },
      { question: "Combien de mucuna dans FOOLS ?", answer: `${focus("Mucuna")} d'extrait titré à 99 % de L-DOPA par dose de ${FORMULE.dose}, dans le complexe Focus.` },
      { question: "Mucuna pruriens et L-DOPA, est-ce la même chose ?", answer: "Non. Le mucuna est la plante ; la L-DOPA est une molécule contenue dans ses graines. Un extrait « titré » annonce la part de L-DOPA qu'il contient." },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
  {
    slug: "dmae",
    name: "DMAE",
    title: "DMAE : ce que c'est, et pourquoi ce n'est pas du DMAA",
    seoTitle: "DMAE (diméthylaminoéthanol) : c'est quoi, bitartrate, dosage",
    description: `Le DMAE expliqué sans promesse : ce que c'est, ce que veut dire « bitartrate », la différence avec le DMAA, ce que la réglementation permet d'en dire. Dans FOOLS : ${focus("DMAE")} de DMAE bitartrate par dose.`,
    intro: "DMAE est l'abréviation de diméthylaminoéthanol, une petite molécule organique appelée aussi déanol. En complément alimentaire, on la trouve presque toujours sous forme de sel : le DMAE bitartrate.",
    facts: [
      ["Nature", "Diméthylaminoéthanol, appelé aussi déanol"],
      ["Forme vendue", "DMAE bitartrate : le DMAE lié à de l'acide tartrique"],
      ["Part de DMAE", "Environ 37 % du poids du bitartrate"],
      ["Dans FOOLS", `${focus("DMAE")} de DMAE bitartrate par dose, dans le complexe Focus`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "DMAE ou DMAE bitartrate : lire l'étiquette",
        paragraphs: [
          "Le bitartrate est un sel : la molécule de DMAE y est liée à de l'acide tartrique, l'acide du raisin. Le DMAE ne compte que pour environ 37 % du poids. Un gramme de DMAE bitartrate apporte donc environ 370 mg de DMAE.",
          `Deux étiquettes ne se comparent que si elles parlent de la même forme. FOOLS annonce le poids du sel : ${focus("DMAE")} de DMAE bitartrate par dose de ${FORMULE.dose}.`,
        ],
      },
      {
        heading: "DMAE et DMAA : deux molécules sans rapport",
        paragraphs: ["Les deux sigles se ressemblent, les molécules non. Le DMAA (1,3-diméthylamylamine) est un stimulant interdit dans les compléments alimentaires. Le DMAE (diméthylaminoéthanol) est une autre substance. FOOLS contient du DMAE bitartrate, et ne contient pas de DMAA."],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE_M("le DMAE")],
      },
    ],
    questions: [
      { question: "Le DMAE, c'est quoi ?", answer: "Le diméthylaminoéthanol, appelé aussi déanol. En complément alimentaire, il est vendu sous forme de sel, le DMAE bitartrate." },
      { question: "DMAE et DMAA, est-ce la même chose ?", answer: "Non. Le DMAA (1,3-diméthylamylamine) est un stimulant interdit dans les compléments alimentaires. Le DMAE (diméthylaminoéthanol) est une autre molécule." },
      { question: "Combien de DMAE dans FOOLS ?", answer: `${focus("DMAE")} de DMAE bitartrate par dose de ${FORMULE.dose}, dans le complexe Focus. Le DMAE compte pour environ 37 % du poids du bitartrate.` },
    ],
    sources: [S.registre, S.reg432, S.reg1924, S.fdaDmaa],
  },
  {
    slug: "huperzine-a",
    name: "Huperzine A",
    title: "Huperzine A : l'alcaloïde de l'Huperzia serrata",
    seoTitle: "Huperzine A (Huperzia serrata) : c'est quoi, dosage, précautions",
    description: `L'huperzine A expliquée sans promesse : ce que c'est, d'où elle vient, comment lire un extrait titré, les précautions. Dans FOOLS : ${focus("Huperzia")} d'extrait d'Huperzia serrata par dose.`,
    intro: "L'huperzine A est un alcaloïde, une molécule produite par une plante. Elle vient de l'Huperzia serrata, un lycopode d'Asie : une petite plante sans fleurs, proche des mousses. Elle se compte en microgrammes, pas en milligrammes.",
    facts: [
      ["Nature", "Alcaloïde extrait d'un lycopode, Huperzia serrata"],
      ["Unité", "Le microgramme (µg), mille fois plus petit que le milligramme"],
      ["Extrait titré", "Le pourcentage indique la part d'huperzine A dans l'extrait"],
      ["Dans FOOLS", `${focus("Huperzia")} d'extrait titré à 1 %, soit environ 200 µg d'huperzine A, dans le complexe Focus`],
      ["Allégation autorisée dans l'UE", "Aucune"],
    ],
    sections: [
      {
        heading: "Lire la dose : l'extrait, ou la molécule",
        paragraphs: [
          "Une étiquette peut donner le poids de l'extrait de plante ou celui de l'huperzine A elle-même. L'écart est grand : un extrait titré à 1 % contient un centième de son poids en huperzine A.",
          `FOOLS contient ${focus("Huperzia")} d'extrait d'Huperzia serrata titré à 1 % par dose de ${FORMULE.dose} : environ 200 microgrammes d'huperzine A.`,
        ],
      },
      {
        heading: "Précautions",
        paragraphs: ["En cas de traitement médical, demandez l'avis d'un médecin ou d'un pharmacien avant d'en prendre.", FORMULE.precautions.split(" Les compléments alimentaires")[0]],
      },
      {
        heading: "Ce que la réglementation permet d'en dire",
        paragraphs: [AUCUNE("l'huperzine A")],
      },
    ],
    questions: [
      { question: "L'huperzine A, c'est quoi ?", answer: "Un alcaloïde extrait de l'Huperzia serrata, un lycopode d'Asie. Elle se dose en microgrammes." },
      { question: "Combien d'huperzine A dans FOOLS ?", answer: `Environ 200 microgrammes par dose de ${FORMULE.dose} : ${focus("Huperzia")} d'extrait d'Huperzia serrata titré à 1 %, dans le complexe Focus.` },
    ],
    sources: [S.registre, S.reg432, S.reg1924],
  },
];

export const getIngredient = (slug: string) => INGREDIENTS.find((i) => i.slug === slug) ?? null;

// — Le guide —

export const GUIDE = {
  path: "/guide/pre-workout",
  eyebrow: "Guide",
  title: "Pré-workout : ce que c'est, ce qu'il y a dedans, comment le lire",
  seoTitle: "Pre workout : c'est quoi, à quoi ça sert, quand le prendre",
  description: "Le guide du pré-workout sans promesse : ce que c'est, ce qu'il contient, comment lire une étiquette, combien de caféine, quand le prendre, pour qui c'est déconseillé. Avec les sources.",
  intro: "Un pré-workout est un complément alimentaire, le plus souvent une poudre à diluer, que l'on prend avant une séance de sport. Ce guide dit ce qu'il y a dedans, comment lire l'étiquette et ce qu'un fabricant a le droit d'en dire. Il ne promet rien : on vous donne les chiffres et leurs sources.",
  summary: [
    "Un pré-workout est un complément alimentaire en poudre, pris avant l'entraînement.",
    "On y trouve surtout des acides aminés (citrulline, bêta-alanine), de la caféine, et parfois de la créatine.",
    "L'étiquette se compare dose par dose, en regardant la forme de chaque ingrédient et le total de caféine.",
    `Repères de l'EFSA pour la caféine : 200 mg en une prise, 400 mg par jour. FOOLS en apporte environ ${FORMULE.cafeineTotale} par dose, plus que les deux.`,
    "Parmi ces ingrédients, seule la créatine porte une allégation de santé autorisée dans l'Union européenne, pour 3 g par jour. FOOLS n'en contient pas.",
  ],
  sections: [
    {
      heading: "Un pré-workout, c'est quoi ?",
      paragraphs: [
        "Au sens de la loi, c'est un complément alimentaire : une denrée « dont le but est de compléter le régime alimentaire normal », vendue en doses (directive 2002/46/CE). Ce n'est ni un médicament ni un aliment de tous les jours. Il se présente presque toujours en poudre aromatisée, à mélanger dans de l'eau.",
        "Le mot vient de l'anglais pre-workout, « avant l'entraînement ». En français on dit aussi pré-entraînement. Derrière ces noms, les formules varient beaucoup : c'est pour cela qu'il faut lire l'étiquette plutôt que la face du pot.",
      ],
    },
    {
      heading: "Ce qu'il y a dedans",
      paragraphs: [
        "Quatre familles d'ingrédients reviennent dans presque toutes les formules. Des acides aminés, d'abord : la citrulline et la bêta-alanine, souvent les deux plus dosés. De la créatine, parfois. De la caféine, presque toujours, et parfois d'autres stimulants. Enfin des extraits de plantes, du sel, des arômes et un édulcorant.",
        `Dans FOOLS, par dose de ${FORMULE.dose} : ${dose("L-citrulline")} de L-citrulline, ${dose("Bêta-alanine")} de bêta-alanine, ${dose("L-tyrosine")} de L-tyrosine, ${dose("L-théanine")} de L-théanine et environ ${FORMULE.cafeineTotale} de caféine, plus un complexe de ${FORMULE.complexe.ingredients.length} ingrédients (${shortAmount(FORMULE.complexe.quantite)}), dont chaque dose est donnée sur la fiche. Chaque ingrédient a sa fiche, liée plus bas.`,
      ],
    },
    {
      heading: "Lire une étiquette en quatre points",
      paragraphs: [
        "La dose, d'abord. Tous les chiffres d'une étiquette valent « par dose » : une dose de 10 g et une dose de 20 g ne se comparent pas ligne à ligne. Regardez aussi le nombre de doses par pot : c'est lui qui donne le vrai prix, celui d'une dose.",
        "La forme de chaque ingrédient, ensuite. Six grammes de citrulline malate 2:1 n'apportent que quatre grammes de L-citrulline. Un gramme d'extrait de guarana titré à 22 % apporte 220 mg de caféine, pas un gramme.",
        "Le total de caféine. Quand elle vient de plusieurs ingrédients, c'est la somme qui compte, et elle doit être écrite.",
        "Les mélanges, enfin. Un « complexe » ou une « matrice » donnés par leur seul poids total ne disent pas combien il y a de chaque ingrédient. FOOLS donne la dose de ses actifs un par un, et celle de chaque ingrédient de son complexe Focus.",
      ],
    },
    {
      heading: "Combien de caféine ?",
      paragraphs: [
        "C'est le chiffre à regarder en premier. L'Autorité européenne de sécurité des aliments (EFSA) retient deux repères pour un adulte en bonne santé : jusqu'à 200 mg en une prise, et jusqu'à 400 mg par jour toutes sources confondues, café et thé compris. Pour une femme enceinte ou allaitante : 200 mg par jour.",
        `Un expresso en apporte environ 80 mg. Une dose de FOOLS en apporte environ ${FORMULE.cafeineTotale} : c'est une dose très forte, au-dessus des deux repères. D'où les consignes écrites sur le pot : une demi-dose pour commencer, une dose par jour au plus, et rien d'autre de caféiné ce jour-là.`,
      ],
    },
    {
      heading: "Quand et comment le prendre",
      paragraphs: [`Suivez l'étiquette du produit que vous avez en main : les consignes changent d'une formule à l'autre. Pour FOOLS : ${FORMULE.usage.charAt(0).toLowerCase()}${FORMULE.usage.slice(1)} ${FORMULE.usageFort} ${FORMULE.usageFin}`],
    },
    {
      heading: "Pour qui c'est déconseillé",
      paragraphs: [
        "Un pré-workout caféiné est réservé à l'adulte. Il est déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. En cas d'hypertension, de trouble cardiaque ou de traitement médical, demandez l'avis d'un professionnel de santé avant d'en prendre.",
        "Si vous êtes soumis aux contrôles antidopage, vérifiez chaque ingrédient sur la Liste des interdictions de l'Agence mondiale antidopage. FOOLS contient des stimulants (caféine, théacrine) et des extraits de plantes : vérifiez-les un par un avant d'en prendre.",
        "Un complément alimentaire ne remplace pas une alimentation variée et équilibrée ni un mode de vie sain.",
      ],
    },
    {
      heading: "Ce qu'un fabricant a le droit de dire",
      paragraphs: [
        "Dans l'Union européenne, une marque ne peut écrire sur un aliment qu'une allégation de santé inscrite sur une liste officielle (règlements n° 1924/2006 et n° 432/2012). Pour la citrulline, la bêta-alanine, la tyrosine, la L-théanine et la caféine, cette liste ne contient rien.",
        "Pour la créatine, elle contient une phrase : « La créatine améliore les capacités physiques en cas de séries successives d'exercices très intenses de courte durée », à condition d'en apporter 3 g par jour. FOOLS ne contient pas de créatine : FOOLS n'écrit donc aucune allégation, seulement des doses.",
      ],
    },
  ] satisfies Section[],
  questions: [
    { question: "Un pré-workout, c'est quoi ?", answer: "Un complément alimentaire, le plus souvent en poudre à diluer, pris avant une séance de sport. Il contient en général des acides aminés (citrulline, bêta-alanine), parfois de la créatine, et de la caféine." },
    { question: "Combien de temps avant l'entraînement faut-il le prendre ?", answer: `Suivez l'étiquette du produit. Pour FOOLS : 20 à 30 minutes avant, une dose de ${FORMULE.dose} dans 400 ml d'eau.` },
    { question: "Un pré-workout est-il dangereux ?", answer: `Le point à surveiller est la caféine. L'EFSA retient pour un adulte en bonne santé jusqu'à 200 mg en une prise et 400 mg par jour. Certaines formules dépassent ces repères : FOOLS apporte environ ${FORMULE.cafeineTotale} par dose, plus que les deux. Un pré-workout caféiné est déconseillé aux enfants, aux adolescents, aux femmes enceintes ou allaitantes, et demande un avis médical en cas d'hypertension, de trouble cardiaque ou de traitement.` },
    { question: "Que contient un pré-workout ?", answer: "Le plus souvent : citrulline, bêta-alanine, caféine, parfois créatine et extraits de plantes, avec des arômes et un édulcorant. Les doses varient beaucoup d'une marque à l'autre : comparez-les dose par dose." },
    { question: "Peut-on prendre un pré-workout tous les jours ?", answer: "Suivez l'étiquette : FOOLS se prend à raison d'une dose par jour au maximum, et pas dans les six heures avant le coucher. Comptez aussi la caféine du café et du thé de la journée." },
  ] satisfies Qa[],
  sources: [S.dir2002, S.efsaCafeine, S.reg432, S.reg1924, S.reg1169, S.registre, S.ama] satisfies Source[],
};

// — Les autres guides (/guide/<slug>) —

export type Guide = {
  slug: string;
  /** Le nom court, pour le fil d'Ariane et les liens. */
  name: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  summary: string[];
  sections: Section[];
  questions: Qa[];
  sources: Source[];
};

const PRECAUTIONS = FORMULE.precautions.split(" Les compléments alimentaires")[0];

export const GUIDES: Guide[] = [
  {
    slug: "pre-workout-danger",
    name: "Dangers et effets secondaires",
    title: "Pré-workout : dangers, effets secondaires, précautions",
    seoTitle: "Pre workout : danger, effets secondaires, picotements",
    description: "Un pre workout est-il dangereux ? La caféine et ses repères, les picotements de la bêta-alanine, la poudre avalée à sec, les substances interdites, pour qui c'est déconseillé. Avec les sources.",
    intro: "Un pré-workout n'est pas un produit anodin : c'est un complément alimentaire, souvent très caféiné. Cette page dit ce qu'il faut regarder avant d'en prendre un, ce qui peut se ressentir, et à qui il est déconseillé. Elle ne remplace pas l'avis d'un médecin.",
    summary: [
      "Le premier point à vérifier est la caféine : le total par dose, toutes sources additionnées.",
      "Repères de l'EFSA pour un adulte en bonne santé : 200 mg en une prise, 400 mg par jour, café et thé compris.",
      `FOOLS apporte environ ${FORMULE.cafeineTotale} de caféine par dose : plus que ces deux repères. Demi-dose les premières prises, une dose par jour au plus.`,
      "Les picotements sur la peau viennent de la bêta-alanine ; ils sont passagers.",
      "Un pré-workout caféiné est déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes.",
    ],
    sections: [
      {
        heading: "Un pre workout est-il dangereux ?",
        paragraphs: [
          "Cela dépend de ce qu'il contient, de la dose, et de la personne qui le prend. Il n'y a pas une formule de pré-workout mais des centaines : la seule façon de répondre est de lire l'étiquette, ligne par ligne.",
          "Trois choses sont à regarder : la quantité de caféine par dose, la présence d'autres stimulants, et les mélanges dont les doses ne sont pas données. Un produit qui ne dit pas combien il contient de chaque ingrédient ne permet pas de savoir ce qu'on avale.",
        ],
      },
      {
        heading: "La caféine : le chiffre à regarder",
        paragraphs: [
          "L'Autorité européenne de sécurité des aliments (EFSA) retient deux repères pour un adulte en bonne santé : jusqu'à 200 mg de caféine en une prise, et jusqu'à 400 mg par jour, toutes sources confondues. Pour une femme enceinte ou allaitante : 200 mg par jour. Le même avis note que 100 mg pris près du coucher peuvent retarder l'endormissement chez certains adultes.",
          `Une dose de FOOLS apporte environ ${FORMULE.cafeineTotale} de caféine (${FORMULE.cafeineDetail}). C'est au-dessus des deux repères, et c'est écrit sur le pot. Les consignes vont avec : une demi-dose les premières prises, une dose par jour au maximum, aucune autre source de caféine ce jour-là, et pas dans les six heures avant le coucher.`,
        ],
      },
      {
        heading: "Les picotements",
        paragraphs: [
          "Des picotements sur le visage, le cou ou les mains, quelques minutes après la prise : c'est le fait de la bêta-alanine. Le phénomène porte un nom, la paresthésie. Il est passager.",
          `FOOLS contient ${dose("Bêta-alanine")} de bêta-alanine par dose, et ${dose("Capsaïcine")} de capsaïcine, la molécule du piment, qui donne une sensation de chaleur. Une demi-dose les premières prises permet de voir comment on le ressent.`,
        ],
      },
      {
        heading: "La poudre avalée à sec (dry scoop)",
        paragraphs: [`Avaler la poudre sans eau n'est le mode d'emploi d'aucun pré-workout. Une poudre se dilue : pour FOOLS, une dose de ${FORMULE.dose} dans 400 ml d'eau fraîche. À sec, toute la caféine de la dose est avalée d'un coup, et la poudre peut être inhalée.`],
      },
      {
        heading: "Les substances interdites : DMAA, DMHA",
        paragraphs: [
          "Certains pré-workouts vendus en ligne, souvent hors d'Europe, contiennent des stimulants interdits dans les compléments alimentaires. Le plus connu est le DMAA (1,3-diméthylamylamine), parfois caché sous le nom d'« extrait de géranium ». L'agence américaine des aliments et des médicaments (FDA) juge ces produits illégaux et les relie à des hausses de tension et à des accidents cardiovasculaires.",
          "FOOLS ne contient ni DMAA ni DMHA. Ses stimulants sont la caféine (caféine anhydre et guarana) et la théacrine, avec leur dose.",
        ],
      },
      {
        heading: "Pour qui c'est déconseillé",
        paragraphs: [PRECAUTIONS, "Si vous êtes soumis aux contrôles antidopage, vérifiez chaque ingrédient sur la Liste des interdictions de l'Agence mondiale antidopage avant d'en prendre."],
      },
      {
        heading: "En cas d'effet indésirable",
        paragraphs: ["Arrêtez le produit et consultez un médecin ou un pharmacien, en gardant l'emballage. En France, un effet indésirable lié à un complément alimentaire peut être déclaré sur le portail de signalement du ministère de la Santé ; l'Anses suit ces déclarations (dispositif de nutrivigilance)."],
      },
    ],
    questions: [
      { question: "Un pre workout est-il dangereux ?", answer: `Cela dépend de la formule et de la personne. Le point à surveiller est la caféine : l'EFSA retient pour un adulte en bonne santé jusqu'à 200 mg en une prise et 400 mg par jour. FOOLS apporte environ ${FORMULE.cafeineTotale} par dose, plus que les deux : demi-dose les premières prises, une dose par jour au plus.` },
      { question: "Quels sont les effets secondaires d'un pre workout ?", answer: "Les plus courants tiennent à deux ingrédients. La bêta-alanine peut donner des picotements passagers sur la peau. La caféine, à forte dose, peut retarder l'endormissement : l'EFSA le note dès 100 mg pris près du coucher. En cas d'effet indésirable, arrêtez le produit et consultez un professionnel de santé." },
      { question: "Pourquoi un pre workout donne-t-il des picotements ?", answer: "C'est la bêta-alanine. Elle peut provoquer des picotements passagers sur le visage, le cou ou les mains : on parle de paresthésie." },
      { question: "Peut-on prendre un pre workout à sec ?", answer: "Non. Une poudre de pré-workout se dilue dans l'eau, comme l'indique son étiquette. À sec, toute la caféine est avalée d'un coup et la poudre peut être inhalée." },
      { question: "Qui ne doit pas prendre de pre workout ?", answer: "Un pré-workout caféiné est réservé à l'adulte. Il est déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. En cas d'hypertension, de trouble cardiaque ou de traitement médical, demandez l'avis d'un professionnel de santé." },
    ],
    sources: [S.efsaCafeine, S.reg1169, S.fdaDmaa, S.ama, S.signalement, S.dir2002],
  },
  {
    slug: "dmaa",
    name: "DMAA",
    title: "DMAA : ce que c'est, pourquoi il est interdit",
    seoTitle: "DMAA : c'est quoi, pourquoi c'est interdit dans un pre workout",
    description: "Le DMAA (1,3-diméthylamylamine) expliqué : ce que c'est, ses autres noms sur une étiquette, pourquoi il est interdit dans les compléments alimentaires et en compétition. FOOLS n'en contient pas.",
    intro: "Le DMAA est un stimulant de synthèse qu'on a trouvé, dans les années 2000 et 2010, dans des pré-workouts et d'autres compléments pour sportifs. Il est aujourd'hui interdit dans les compléments alimentaires. Cette page dit ce que c'est et comment le repérer sur une étiquette.",
    summary: [
      "DMAA est l'abréviation de 1,3-diméthylamylamine, appelée aussi méthylhexanamine.",
      "Sur une étiquette, il peut se cacher sous le nom d'« extrait de géranium » ou de géranamine.",
      "Pour la FDA américaine, les compléments alimentaires qui en contiennent sont illégaux.",
      "Il figure sur la Liste des interdictions de l'Agence mondiale antidopage, parmi les stimulants interdits en compétition.",
      "FOOLS ne contient ni DMAA ni DMHA.",
    ],
    sections: [
      {
        heading: "Le DMAA, c'est quoi ?",
        paragraphs: [
          "Le DMAA (1,3-diméthylamylamine, ou méthylhexanamine) est un stimulant de synthèse. La FDA, l'agence américaine des aliments et des médicaments, le décrit comme un dérivé de l'amphétamine, vendu dans des produits destinés aux sportifs.",
          "Il a parfois été présenté comme un composant naturel du géranium. Ce n'est pas ce qu'on trouve dans les produits : celui des compléments est fabriqué en laboratoire.",
        ],
      },
      {
        heading: "Ses autres noms sur une étiquette",
        paragraphs: ["Le DMAA ne s'appelle pas toujours DMAA. La FDA relève ces noms : 1,3-DMAA, 1,3-diméthylamylamine, diméthylamylamine, méthylhexanamine, 4-méthyl-2-hexanamine, géranamine, extrait de géranium. Si l'un d'eux figure dans la liste d'ingrédients, le produit en contient."],
      },
      {
        heading: "Pourquoi il est interdit",
        paragraphs: [
          "Aux États-Unis, la FDA écrit que les produits contenant du DMAA vendus comme compléments alimentaires sont illégaux. Elle indique que le DMAA peut faire monter la tension et entraîner des problèmes cardiovasculaires, de l'essoufflement à l'infarctus.",
          "En Europe, les autorités de plusieurs pays l'ont fait retirer de la vente, et le système d'alerte européen sur les aliments (RASFF) le signale comme substance non autorisée.",
          "Dans le sport, la méthylhexanamine figure sur la Liste des interdictions de l'Agence mondiale antidopage, parmi les stimulants interdits en compétition.",
        ],
      },
      {
        heading: "DMAA, DMHA, DMAE : ne pas confondre",
        paragraphs: [
          "Le DMHA (2-aminoisoheptane, ou octodrine) est un autre stimulant de synthèse, apparu dans des pré-workouts après le retrait du DMAA. Il n'est pas autorisé non plus dans les compléments alimentaires.",
          "Le DMAE (diméthylaminoéthanol) n'a rien à voir, malgré un sigle proche : c'est une autre molécule, qui a sa propre fiche.",
        ],
      },
      {
        heading: "Et dans FOOLS ?",
        paragraphs: [`FOOLS ne contient ni DMAA ni DMHA. Ses stimulants sont la caféine — environ ${FORMULE.cafeineTotale} par dose, venant de la caféine anhydre et du guarana — et la théacrine (${dose("Théacrine")}). La formule entière est publiée, avec la dose de chaque ingrédient.`],
      },
    ],
    questions: [
      { question: "Le DMAA, c'est quoi ?", answer: "Un stimulant de synthèse, la 1,3-diméthylamylamine, appelée aussi méthylhexanamine. On en a trouvé dans des pré-workouts et d'autres compléments pour sportifs ; il est aujourd'hui interdit dans les compléments alimentaires." },
      { question: "Le DMAA est-il interdit ?", answer: "Oui. Aux États-Unis, la FDA juge illégaux les compléments alimentaires qui en contiennent. En Europe, il est signalé comme substance non autorisée. Dans le sport, il figure sur la Liste des interdictions de l'Agence mondiale antidopage, en compétition." },
      { question: "Comment reconnaître le DMAA sur une étiquette ?", answer: "Par ses autres noms : 1,3-diméthylamylamine, méthylhexanamine, 4-méthyl-2-hexanamine, géranamine ou « extrait de géranium »." },
      { question: "FOOLS contient-il du DMAA ?", answer: "Non. FOOLS ne contient ni DMAA ni DMHA. Ses stimulants sont la caféine (caféine anhydre et guarana) et la théacrine." },
      { question: "DMAA et DMAE, est-ce la même chose ?", answer: "Non. Le DMAA (1,3-diméthylamylamine) est un stimulant interdit. Le DMAE (diméthylaminoéthanol) est une autre molécule, sans rapport." },
    ],
    sources: [S.fdaDmaa, S.ama, S.dir2002],
  },
  {
    slug: "choisir-pre-workout",
    name: "Bien choisir",
    title: "Meilleur pré-workout : comment le choisir",
    seoTitle: "Meilleur pre workout : comment choisir (caféine, dosages, créatine)",
    description: "Quel est le meilleur pre workout ? Pas de classement ici : cinq critères qui se vérifient sur l'étiquette. Doses écrites, caféine au milligramme, forme des ingrédients, créatine ou non, prix à la dose.",
    intro: "Il n'existe aucun classement officiel des pré-workouts, et ceux qu'on trouve en ligne sont le plus souvent écrits par des vendeurs. Cette page ne classe aucune marque. Elle donne cinq critères qui se vérifient sur une étiquette, en deux minutes, avant d'acheter.",
    summary: [
      "Toutes les doses doivent être écrites, ingrédient par ingrédient : pas de mélange au poids total seul.",
      "La caféine se lit au milligramme, en additionnant toutes ses sources. Repères de l'EFSA : 200 mg en une prise, 400 mg par jour.",
      "Les doses se comparent à forme égale : L-citrulline et citrulline malate ne pèsent pas pareil.",
      "Avec ou sans créatine : son allégation autorisée vaut pour 3 g par jour, tous les jours.",
      "Le vrai prix est celui de la dose : le prix du pot divisé par le nombre de doses.",
    ],
    sections: [
      {
        heading: "Quel est le meilleur pre workout ?",
        paragraphs: [
          "Celui dont vous pouvez lire toute la formule, et dont la dose de caféine vous convient. Le reste est affaire de goût et de prix. « Meilleur » n'a pas de définition : un produit très caféiné ne convient pas à quelqu'un qui s'entraîne le soir, ni à quelqu'un qui boit déjà trois cafés par jour.",
          "D'où l'intérêt de critères qu'on peut vérifier soi-même, plutôt que d'un podium.",
        ],
      },
      {
        heading: "1. Toutes les doses sont écrites",
        paragraphs: [
          "Premier tri : l'étiquette donne-t-elle la quantité de chaque ingrédient ? Un « complexe », une « matrice » ou un « blend » annoncés par leur seul poids total ne disent pas ce qu'ils contiennent. On ne peut ni les comparer, ni savoir combien de stimulants on avale.",
          "FOOLS donne la dose de chacun de ses ingrédients, y compris ceux de son complexe Focus.",
        ],
      },
      {
        heading: "2. La caféine, au milligramme",
        paragraphs: [
          "C'est le chiffre qui change le plus d'un produit à l'autre : de zéro, pour les formules sans stimulant, à plusieurs centaines de milligrammes. Additionnez toutes les sources : caféine anhydre, guarana, thé vert. Une étiquette sérieuse écrit le total.",
          `Les repères de l'Autorité européenne de sécurité des aliments (EFSA), pour un adulte en bonne santé : jusqu'à 200 mg en une prise, jusqu'à 400 mg par jour, café et thé compris. FOOLS apporte environ ${FORMULE.cafeineTotale} par dose : c'est au-dessus des deux, écrit sur le pot, avec la consigne de commencer par une demi-dose.`,
        ],
      },
      {
        heading: "3. La forme de chaque ingrédient",
        paragraphs: [
          "Deux chiffres ne se comparent que s'ils parlent de la même chose. Six grammes de citrulline malate 2:1 apportent quatre grammes de L-citrulline. Un gramme d'extrait de guarana titré à 22 % apporte 220 mg de caféine. Regardez le nom exact, puis la dose.",
          `Dans FOOLS, par dose de ${FORMULE.dose} : ${dose("L-citrulline")} de L-citrulline, ${dose("Bêta-alanine")} de bêta-alanine, ${dose("L-tyrosine")} de L-tyrosine.`,
        ],
      },
      {
        heading: "4. Avec ou sans créatine ?",
        paragraphs: [
          "La créatine est le seul ingrédient courant des pré-workouts à porter une allégation de santé autorisée dans l'Union européenne. Sa condition : 3 g par jour. Une formule qui en contient moins par dose, ou qu'on ne prend que les jours de séance, ne remplit pas cette condition à elle seule.",
          "C'est pour cela que les deux choix existent : des pré-workouts avec créatine, et des pré-workouts sans, pour ceux qui la prennent à part. FOOLS est un pré-workout sans créatine.",
        ],
      },
      {
        heading: "5. Le prix à la dose",
        paragraphs: [`Le prix d'un pot ne dit rien tant qu'on ne sait pas combien de doses il contient, ni combien pèse une dose. Divisez le prix par le nombre de doses, puis comparez des doses comparables. Un pot de FOOLS pèse ${FORMULE.poids} et contient ${FORMULE.doses} doses de ${FORMULE.dose}.`],
      },
      {
        heading: "« Puissant », « fort », « hardcore » : ce que ces mots valent",
        paragraphs: [
          "Rien, tant qu'il n'y a pas de chiffre derrière. Aucun de ces mots n'a de définition. Ce qui se compare, ce sont des milligrammes : la caféine d'abord, puis les doses des acides aminés.",
          "Méfiez-vous des produits « puissants » vendus hors d'Europe sans liste de doses : c'est là qu'on a trouvé des stimulants interdits comme le DMAA.",
        ],
      },
    ],
    questions: [
      { question: "Quel est le meilleur pre workout ?", answer: "Il n'existe pas de classement officiel. Le bon pré-workout est celui dont toute la formule est écrite, dose par dose, et dont la quantité de caféine vous convient. Vérifiez cinq points : doses écrites, caféine totale, forme des ingrédients, créatine ou non, prix à la dose." },
      { question: "Quel est le pre workout le plus puissant ?", answer: `« Puissant » n'a pas de définition : comparez les milligrammes. Le premier chiffre est la caféine totale par dose. À titre de repère, FOOLS en apporte environ ${FORMULE.cafeineTotale}, avec ${dose("L-citrulline")} de L-citrulline et ${dose("Bêta-alanine")} de bêta-alanine ; l'EFSA retient 200 mg en une prise et 400 mg par jour pour un adulte en bonne santé.` },
      { question: "Pre workout avec ou sans créatine ?", answer: "Les deux existent. L'allégation autorisée de la créatine vaut pour 3 g par jour : beaucoup la prennent donc à part, tous les jours, et choisissent un pré-workout sans créatine. FOOLS n'en contient pas." },
      { question: "Combien de caféine dans un pre workout ?", answer: `De zéro à plusieurs centaines de milligrammes par dose, selon la formule : lisez le total sur l'étiquette. FOOLS en apporte environ ${FORMULE.cafeineTotale} par dose.` },
      { question: "Comment comparer deux pre workouts ?", answer: "Dose par dose, et à forme égale : même poids de dose, même forme d'ingrédient (L-citrulline ou citrulline malate, par exemple), caféine totale, puis prix divisé par le nombre de doses." },
    ],
    sources: [S.efsaCafeine, S.reg432, S.reg1924, S.registre, S.dir2002, S.fdaDmaa],
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug) ?? null;
