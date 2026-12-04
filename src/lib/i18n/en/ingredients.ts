import "server-only";
import type { Qa, Section } from "@/lib/content/guides";
import { CAFFEINE, FORMULE, NONE, NONE_M, PRECAUTIONS, SERVING, dose, focus, label } from "./doses";

/**
 * Les fiches d'ingrédients en anglais : la même structure que `INGREDIENTS` dans lib/content/guides.ts, clé = le slug
 * français. guides.ts (ici) les apparie au français, texte par texte, pour en faire un dictionnaire.
 *
 * Mêmes règles que le français, non négociables : des faits et leur source, aucune promesse d'effet — on dit ce que
 * la molécule est et sa dose, jamais ce qu'elle « fait » (scripts/gate.sh lit ce fichier). Les doses viennent de
 * cri-formule.json (./doses). Lexique : pot → tub, dose → serving, orthographe britannique.
 * Une fiche qui change en français (un paragraphe en plus, un fait en moins) doit changer ici de la même façon :
 * sinon l'appariement refuse le bloc, le français s'affiche et `npm run test:i18n` le signale.
 */
export type IngredientEn = {
  name: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  facts: [string, string][];
  sections: Section[];
  questions: Qa[];
};

const CLAIM: [string, string] = ["Authorised EU health claim", "None"];
const RULES_HEADING = "What the rules allow anyone to say about it";
const NOT_PROTEIN = "Amino acid, not used to build proteins";

export const INGREDIENTS_EN: Record<string, IngredientEn> = {
  "citrulline": {
    name: "Citrulline",
    title: "Citrulline: what it is, how to read the amount",
    seoTitle: "Citrulline: definition, L-citrulline vs citrulline malate, dosage",
    description: `Citrulline explained without promises: what it is, the difference between L-citrulline and citrulline malate, how to compare two labels. In FOOLS: ${dose("L-citrulline")} per serving.`,
    intro: "Citrulline is an amino acid. It takes its name from the watermelon (Citrullus lanatus), from which it was first isolated; the human body makes it too. It is the highest-dosed ingredient in most pre-workouts, and the one whose label is hardest to read.",
    facts: [
      ["What it is", NOT_PROTEIN],
      ["Where it's found", "Mostly watermelon; the body makes it"],
      ["Forms sold", "L-citrulline (pure) or citrulline malate (bound to malic acid)"],
      ["In FOOLS", `${dose("L-citrulline")} of L-citrulline per serving`],
      CLAIM,
    ],
    sections: [
      {
        heading: "L-citrulline or citrulline malate: the same thing?",
        paragraphs: [
          "No, and this is where two labels stop being comparable. L-citrulline is the molecule on its own. Citrulline malate is a mix of L-citrulline and malic acid, in a ratio the manufacturer has to state: most often 2:1, sometimes 1:1.",
          "In a 2:1 citrulline malate, two thirds of the weight is L-citrulline. Six grams of 2:1 citrulline malate therefore provide four grams of L-citrulline. At 1:1, only half: six grams provide three. When a label says “citrulline 6 g” without stating the form or the ratio, you can't tell what is in the serving.",
          `FOOLS contains L-citrulline, not citrulline malate: the ${dose("L-citrulline")} written on the tub is ${dose("L-citrulline")} of L-citrulline.`,
        ],
      },
      { heading: RULES_HEADING, paragraphs: [NONE("citrulline")] },
    ],
    questions: [
      { question: "How much citrulline is in FOOLS?", answer: `${dose("L-citrulline")} of L-citrulline per ${SERVING} serving, which is one level scoop.` },
      { question: "How do you compare the citrulline in two pre-workouts?", answer: "Look at the form. With L-citrulline, the figure reads as it stands. With citrulline malate, multiply by two thirds if the ratio is 2:1, by a half if it is 1:1: that is the amount of L-citrulline actually provided." },
    ],
  },
  "beta-alanine": {
    name: "Beta-alanine",
    title: "Beta-alanine: what it is, why it tingles",
    seoTitle: "Beta-alanine: definition, dosage, tingling",
    description: `Beta-alanine explained without promises: what it is, where the tingling comes from, what the rules allow anyone to say about it. In FOOLS: ${dose("Bêta-alanine")} per serving.`,
    intro: "Beta-alanine is an amino acid the body makes itself. Together with another amino acid, histidine, it forms carnosine, a molecule found in muscle. It is mostly recognised by one sign: it tingles.",
    facts: [
      ["What it is", NOT_PROTEIN],
      ["Where it's found", "Meat and fish, via carnosine; the body makes it"],
      ["Telltale sign", "A passing tingling on the skin"],
      ["In FOOLS", `${dose("Bêta-alanine")} per serving`],
      CLAIM,
    ],
    sections: [
      {
        heading: "Why it tingles",
        paragraphs: [
          "In the quarter of an hour after taking it, beta-alanine can cause tingling on the skin, often on the face, neck and hands. The phenomenon has a name: paraesthesia. It is temporary and depends on the amount taken in one go.",
          "That is why the FOOLS label advises half a serving the first few times: you see how you react before taking a full serving. The same statement appears in the precautions for use on the tub.",
        ],
      },
      { heading: RULES_HEADING, paragraphs: [NONE("beta-alanine")] },
    ],
    questions: [
      { question: "How much beta-alanine is in FOOLS?", answer: `${dose("Bêta-alanine")} per ${SERVING} serving.` },
      { question: "Is the tingling from beta-alanine normal?", answer: "Yes: it is a known, temporary effect of beta-alanine. Start with half a serving. If it bothers you or comes with anything else, stop and ask a healthcare professional." },
    ],
  },
  "cafeine": {
    name: "Caffeine",
    title: "Caffeine: how much there is, and the reference levels to know",
    seoTitle: "Caffeine in pre-workout: amount, EFSA reference levels, precautions",
    description: `The caffeine in a pre-workout, in figures: EFSA's reference levels (200 mg in a single intake, 400 mg a day), the mandatory label statement, and the amount in FOOLS: about ${CAFFEINE} per serving.`,
    intro: `Caffeine is an alkaloid found in coffee, tea, guarana and cocoa. It is the one pre-workout ingredient for which official reference figures exist, and the first thing to look at on a label. FOOLS has about ${CAFFEINE} per serving: that is a very high amount, above EFSA's reference levels.`,
    facts: [
      ["What it is", "Alkaloid found in coffee, tea, guarana and cocoa"],
      ["One espresso", "About 80 mg of caffeine"],
      ["EFSA reference level, single intake", "Up to 200 mg for a healthy adult"],
      ["EFSA reference level, per day", "Up to 400 mg from all sources; 200 mg during pregnancy"],
      ["In FOOLS", `About ${CAFFEINE} per serving: anhydrous caffeine and guarana`],
      CLAIM,
    ],
    sections: [
      {
        heading: "EFSA's reference levels",
        paragraphs: [
          "In 2015, the European Food Safety Authority (EFSA) published an opinion on the safety of caffeine. For a healthy adult, it considers that a single intake of up to 200 mg raises no safety concern, and that habitual consumption of up to 400 mg a day, from all sources, raises none either. For pregnant or breastfeeding women, the reference level is 200 mg a day.",
          `One serving of FOOLS provides about ${CAFFEINE} of caffeine: more than two and a half times the reference level for a single intake, and more than the reference level for the whole day. Half a serving provides about 260 mg. It is written on the tub, and it is the reason for the instructions that come with it: half a serving the first few times, one serving a day at most, no other source of caffeine or stimulants the same day.`,
        ],
      },
      {
        heading: "Where the caffeine in FOOLS comes from",
        paragraphs: [
          `FOOLS contains ${dose("Caféine anhydre")} of anhydrous caffeine, meaning caffeine without water, and ${dose("Extrait de guarana (22 % de caféine)")} of guarana extract standardised to 22% caffeine, which therefore provides about 220 mg. The two together make the ${CAFFEINE} stated. The green tea extract (${dose("Extrait de thé vert")}) may provide some too: its caffeine content is not specified in the formula, and it is not counted in this total.`,
          "On a label, it is always the total caffeine that counts, not the weight of each form. European rules in fact require it to be written: any food to which caffeine has been added, other than a beverage, must carry the statement “Contains caffeine. Not recommended for children or pregnant women”, followed by the caffeine content.",
        ],
      },
      { heading: "Who it's not recommended for", paragraphs: [PRECAUTIONS, "Do not take FOOLS within six hours of bedtime."] },
      { heading: RULES_HEADING, paragraphs: [NONE("caffeine")] },
    ],
    questions: [
      { question: "How much caffeine is in a serving of FOOLS?", answer: `About ${CAFFEINE}, the equivalent of six to seven espressos: ${label(FORMULE.cafeineDetail)}.` },
      { question: "How much caffeine a day does EFSA consider safe?", answer: "For a healthy adult: up to 200 mg in a single intake and up to 400 mg a day, from all sources. For pregnant or breastfeeding women: 200 mg a day (2015 opinion)." },
    ],
  },
  "l-theanine": {
    name: "L-theanine",
    title: "L-theanine: the amino acid in tea",
    seoTitle: "L-theanine: definition, origin, dosage",
    description: `L-theanine explained without promises: what it is, where it comes from, what the rules allow anyone to say about it. In FOOLS: ${dose("L-théanine")} per serving.`,
    intro: "L-theanine is an amino acid found almost exclusively in one plant: the tea plant (Camellia sinensis). It is one of the compounds that give green tea its taste. In a pre-workout, it often sits alongside caffeine.",
    facts: [
      ["What it is", NOT_PROTEIN],
      ["Where it's found", "Tea leaves, almost exclusively"],
      ["In FOOLS", `${dose("L-théanine")} per serving`],
      CLAIM,
    ],
    sections: [
      {
        heading: RULES_HEADING,
        paragraphs: [NONE("L-theanine"), "Yet many brands credit it with virtues on their product pages. Those phrases are on no authorised list; it is one of the reasons FOOLS prefers to give an amount instead of a promise."],
      },
    ],
    questions: [{ question: "How much L-theanine is in FOOLS?", answer: `${dose("L-théanine")} per ${SERVING} serving.` }],
  },
  "tyrosine": {
    name: "L-tyrosine",
    title: "L-tyrosine: what it is, where it comes from, how much",
    seoTitle: "Tyrosine (L-tyrosine): definition, food sources, dosage",
    description: `L-tyrosine explained without promises: what it is, where it's found, how it differs from N-acetyl-tyrosine, what the rules allow anyone to say about it. In FOOLS: ${dose("L-tyrosine")} per serving.`,
    intro: "L-tyrosine is an amino acid. It takes its name from cheese (tyros, in Greek): it was first isolated from the casein in cheese, in the 19th century. The body makes it too, from another amino acid, phenylalanine.",
    facts: [
      ["What it is", "Amino acid, which the body makes from phenylalanine"],
      ["Where it's found", "Cheese, meat, fish, eggs, pulses"],
      ["Forms sold", "L-tyrosine, or N-acetyl-L-tyrosine (bound to an acetyl group)"],
      ["In FOOLS", `${dose("L-tyrosine")} of L-tyrosine per serving`],
      CLAIM,
    ],
    sections: [
      {
        heading: "L-tyrosine or N-acetyl-tyrosine: reading the label",
        paragraphs: [
          "Two forms are sold as supplements. L-tyrosine is the amino acid on its own. N-acetyl-L-tyrosine, often shortened to NALT, is the same molecule with an acetyl group attached: weight for weight, it therefore contains less tyrosine.",
          `On a label, the two figures can't be compared line for line: look at the exact name. FOOLS contains L-tyrosine, ${dose("L-tyrosine")} per ${SERVING} serving.`,
        ],
      },
      { heading: RULES_HEADING, paragraphs: [NONE("tyrosine")] },
      {
        heading: "Precautions",
        paragraphs: ["The precautions are those of the whole product, written on the tub. Among them: if you are on medical treatment — in particular an antidepressant of the MAOI family — ask a healthcare professional before taking it.", PRECAUTIONS],
      },
    ],
    questions: [
      { question: "How much tyrosine is in FOOLS?", answer: `${dose("L-tyrosine")} of L-tyrosine per ${SERVING} serving.` },
      { question: "Which foods contain tyrosine?", answer: "Protein-rich foods: cheese, meat, fish, eggs, pulses. The body also makes it from phenylalanine." },
      { question: "Are L-tyrosine and N-acetyl-tyrosine the same thing?", answer: "No. N-acetyl-L-tyrosine is tyrosine bound to an acetyl group: weight for weight, it contains less. Read the exact name on the label before comparing two amounts." },
    ],
  },
  "guarana": {
    name: "Guarana",
    title: "Guarana: the seed that brings caffeine",
    seoTitle: "Guarana: what it is, how much caffeine, precautions",
    description: `Guarana explained without promises: what it is, how much caffeine it provides, how to read a standardised extract, who it's not recommended for. In FOOLS: ${dose("Extrait de guarana (22 % de caféine)")} of extract at 22% caffeine.`,
    intro: "Guarana (Paullinia cupana) is a climbing plant from the Amazon. Its seeds are naturally rich in caffeine, which is why it turns up in drinks and supplements. On a label, the question to ask is always the same: how much caffeine does it provide?",
    facts: [
      ["What it is", "Seed of an Amazonian climbing plant, Paullinia cupana"],
      ["What it contains", "Caffeine, the same molecule as in coffee"],
      ["Standardised extract", "The percentage states the share of caffeine in the extract"],
      ["In FOOLS", `${dose("Extrait de guarana (22 % de caféine)")} of extract standardised to 22%, about 220 mg of caffeine`],
      CLAIM,
    ],
    sections: [
      {
        heading: "How much caffeine is in guarana?",
        paragraphs: [
          "It depends on the extract. A “standardised” extract states the share of caffeine it contains: an extract at 22% provides 220 mg of caffeine per gram, an extract at 10% provides 100 mg. Without that percentage, there is no way to know.",
          `FOOLS contains ${dose("Extrait de guarana (22 % de caféine)")} of guarana extract standardised to 22%, about 220 mg of caffeine. It adds to the ${dose("Caféine anhydre")} of anhydrous caffeine in the formula: about ${CAFFEINE} in total per serving.`,
        ],
      },
      {
        heading: "Guarana caffeine counts like any other",
        paragraphs: [
          "The caffeine in guarana is the same molecule as in coffee or tea. For safety, it is the day's total that counts, from all sources. The European Food Safety Authority (EFSA) sets, for a healthy adult, up to 200 mg in a single intake and up to 400 mg a day; 200 mg a day for pregnant or breastfeeding women.",
          "One serving of FOOLS exceeds both reference levels. Hence the instructions written on the tub: half a serving the first few times, one serving a day at most, and no other source of caffeine that day.",
        ],
      },
      { heading: "Who it's not recommended for", paragraphs: [PRECAUTIONS] },
      { heading: RULES_HEADING, paragraphs: [NONE_M("guarana")] },
    ],
    questions: [
      { question: "Does guarana contain caffeine?", answer: "Yes. Guarana seeds are naturally rich in caffeine, the same molecule as in coffee. An extract standardised to 22% provides 220 mg per gram." },
      { question: "How much caffeine does the guarana in FOOLS provide?", answer: `About 220 mg: ${dose("Extrait de guarana (22 % de caféine)")} of extract standardised to 22%. With the anhydrous caffeine, one serving provides about ${CAFFEINE} of caffeine.` },
      { question: "Is guarana dangerous?", answer: "Its precautions are those of caffeine. EFSA's reference levels for a healthy adult: 200 mg in a single intake, 400 mg a day, from all sources. It is not recommended for children, teenagers, or pregnant or breastfeeding women, and calls for medical advice if you have high blood pressure, a heart condition or are on medical treatment." },
    ],
  },
  "lions-mane": {
    name: "Lion's mane",
    title: "Lion's mane (hericium): the mushroom behind the name",
    seoTitle: "Lion's mane, hericium, bearded tooth: what is it?",
    description: `Lion's mane (Hericium erinaceus, also called bearded tooth) explained without promises: what it is, where it grows, what the rules allow anyone to say about it. In FOOLS: ${focus("Hericium")} per serving.`,
    intro: "Lion's mane is a mushroom: Hericium erinaceus by its scientific name, also known as bearded tooth or monkey head mushroom. It grows on the wood of broadleaf trees and is recognised by its long white spines that hang down. It is cultivated, and cooked, particularly in Asia.",
    facts: [
      ["What it is", "Edible mushroom, Hericium erinaceus"],
      ["Its names", "Lion's mane, bearded tooth, monkey head mushroom, hericium"],
      ["Where it grows", "On the wood of broadleaf trees; it is also cultivated"],
      ["In FOOLS", `${focus("Hericium")} per serving, in the Focus complex`],
      CLAIM,
    ],
    sections: [
      {
        heading: "Lion's mane, hericium, bearded tooth: three names, one mushroom",
        paragraphs: [
          "They are three names for the same mushroom. “Lion's mane” is its common name, “bearded tooth” another one, Hericium erinaceus its scientific name. As a food supplement, it comes as a powder or as an extract.",
          `On a label, look at the amount per serving and the form: a mushroom powder and a concentrated extract can't be compared gram for gram. FOOLS contains ${focus("Hericium")} per serving, in its Focus complex.`,
        ],
      },
      {
        heading: RULES_HEADING,
        paragraphs: [NONE_M("lion's mane"), "Many product pages credit it with effects. Those phrases are on no authorised list: here, we give an amount and a name, nothing more."],
      },
    ],
    questions: [
      { question: "Are lion's mane and hericium the same thing?", answer: "Yes. Lion's mane, bearded tooth and monkey head mushroom are common names for the mushroom Hericium erinaceus." },
      { question: "How much lion's mane is in FOOLS?", answer: `${focus("Hericium")} per ${SERVING} serving, in the Focus complex.` },
    ],
  },
  "capsaicine": {
    name: "Capsaicin",
    title: "Capsaicin: the molecule that makes chillies hot",
    seoTitle: "Capsaicin: what it is, where it comes from, how much",
    description: `Capsaicin explained without promises: what it is, where it comes from, why it feels hot, what the rules allow anyone to say about it. In FOOLS: ${dose("Capsaïcine")} per serving.`,
    intro: "Capsaicin is the molecule that gives chillies their heat. It is concentrated in the white membranes of the fruit, where the seeds are attached. It is what the Scoville scale measures, ranking chillies from the mildest to the hottest.",
    facts: [
      ["What it is", "Molecule from chilli peppers (genus Capsicum), in the capsaicinoid family"],
      ["Where it's found", "Cayenne, bird's eye chilli, habanero; not in sweet peppers"],
      ["Scoville scale", "Pure capsaicin is rated at 16 million units"],
      ["In FOOLS", `${dose("Capsaïcine")} of capsaicin per serving`],
      CLAIM,
    ],
    sections: [
      {
        heading: "Why it feels hot",
        paragraphs: [
          "Capsaicin binds to a receptor on the nerves of the mouth and skin, called TRPV1: the same one that signals a high temperature. Hence the impression of heat, when nothing is hot.",
          `It is also what gives FOOLS its flavour name, spicy strawberry: the formula contains ${dose("Capsaïcine")} per ${SERVING} serving. The first few times, start with half a serving.`,
        ],
      },
      {
        heading: "Capsaicin, capsicum, chilli extract: reading the label",
        paragraphs: ["A label may state a “chilli extract” or a “capsicum” extract without saying how much capsaicin it contains. The useful figure is that of capsaicin itself, in milligrams. FOOLS gives it as it is."],
      },
      { heading: RULES_HEADING, paragraphs: [NONE("capsaicin")] },
    ],
    questions: [
      { question: "What is capsaicin?", answer: "The molecule that gives chillies their heat. It binds to the TRPV1 receptor, the one that signals heat: hence the burning sensation." },
      { question: "How much capsaicin is in FOOLS?", answer: `${dose("Capsaïcine")} per ${SERVING} serving.` },
      { question: "Why is FOOLS spicy?", answer: `Its flavour is a spicy strawberry: the formula contains ${dose("Capsaïcine")} of capsaicin, the molecule in chillies, and black pepper extract.` },
    ],
  },
  "mucuna-pruriens": {
    name: "Mucuna pruriens",
    title: "Mucuna pruriens: the velvet bean and its L-DOPA",
    seoTitle: "Mucuna pruriens: what it is, L-DOPA, precautions",
    description: `Mucuna pruriens explained without promises: what it is, what L-DOPA is, how to read a standardised extract, the precautions. In FOOLS: ${focus("Mucuna")} of extract per serving.`,
    intro: "Mucuna pruriens is a climbing legume from tropical regions, also called velvet bean or cowhage. Its pods are covered in hairs that itch: that is the meaning of pruriens, in Latin. Its seeds naturally contain L-DOPA.",
    facts: [
      ["What it is", "Tropical legume, Mucuna pruriens (velvet bean)"],
      ["What the seed contains", "L-DOPA (levodopa), an amino acid"],
      ["Standardised extract", "The percentage states the share of L-DOPA in the extract"],
      ["In FOOLS", `${focus("Mucuna")} of extract standardised to 99% L-DOPA, in the Focus complex`],
      CLAIM,
    ],
    sections: [
      {
        heading: "Reading a mucuna extract",
        paragraphs: [
          "As with guarana and its caffeine, the figure that counts is that of the molecule, not that of the plant. An extract standardised to 15% L-DOPA provides 150 mg per gram; an extract at 99% is almost pure L-DOPA.",
          `FOOLS contains ${focus("Mucuna")} of extract standardised to 99% per ${SERVING} serving, in its Focus complex.`,
        ],
      },
      {
        heading: "Precautions",
        paragraphs: ["L-DOPA, or levodopa, is also the active substance of prescription medicines. If you are on any medical treatment at all, ask a doctor or pharmacist before taking it.", PRECAUTIONS],
      },
      { heading: RULES_HEADING, paragraphs: [NONE_M("mucuna pruriens")] },
    ],
    questions: [
      { question: "What is mucuna pruriens?", answer: "A tropical legume, also called velvet bean. Its seeds naturally contain L-DOPA, an amino acid." },
      { question: "How much mucuna is in FOOLS?", answer: `${focus("Mucuna")} of extract standardised to 99% L-DOPA per ${SERVING} serving, in the Focus complex.` },
      { question: "Are mucuna pruriens and L-DOPA the same thing?", answer: "No. Mucuna is the plant; L-DOPA is a molecule contained in its seeds. A “standardised” extract states the share of L-DOPA it contains." },
    ],
  },
  "dmae": {
    name: "DMAE",
    title: "DMAE: what it is, and why it isn't DMAA",
    seoTitle: "DMAE (dimethylaminoethanol): what it is, bitartrate, dosage",
    description: `DMAE explained without promises: what it is, what “bitartrate” means, how it differs from DMAA, what the rules allow anyone to say about it. In FOOLS: ${focus("DMAE")} of DMAE bitartrate per serving.`,
    intro: "DMAE is short for dimethylaminoethanol, a small organic molecule also called deanol. As a food supplement, it is almost always found as a salt: DMAE bitartrate.",
    facts: [
      ["What it is", "Dimethylaminoethanol, also called deanol"],
      ["Form sold", "DMAE bitartrate: DMAE bound to tartaric acid"],
      ["Share of DMAE", "About 37% of the weight of the bitartrate"],
      ["In FOOLS", `${focus("DMAE")} of DMAE bitartrate per serving, in the Focus complex`],
      CLAIM,
    ],
    sections: [
      {
        heading: "DMAE or DMAE bitartrate: reading the label",
        paragraphs: [
          "Bitartrate is a salt: the DMAE molecule is bound to tartaric acid, the acid found in grapes. DMAE accounts for only about 37% of the weight. One gram of DMAE bitartrate therefore provides about 370 mg of DMAE.",
          `Two labels can only be compared if they are talking about the same form. FOOLS states the weight of the salt: ${focus("DMAE")} of DMAE bitartrate per ${SERVING} serving.`,
        ],
      },
      {
        heading: "DMAE and DMAA: two unrelated molecules",
        paragraphs: ["The two abbreviations look alike; the molecules do not. DMAA (1,3-dimethylamylamine) is a stimulant banned in food supplements. DMAE (dimethylaminoethanol) is a different substance. FOOLS contains DMAE bitartrate, and contains no DMAA."],
      },
      { heading: RULES_HEADING, paragraphs: [NONE_M("DMAE")] },
    ],
    questions: [
      { question: "What is DMAE?", answer: "Dimethylaminoethanol, also called deanol. As a food supplement, it is sold as a salt, DMAE bitartrate." },
      { question: "Are DMAE and DMAA the same thing?", answer: "No. DMAA (1,3-dimethylamylamine) is a stimulant banned in food supplements. DMAE (dimethylaminoethanol) is a different molecule." },
      { question: "How much DMAE is in FOOLS?", answer: `${focus("DMAE")} of DMAE bitartrate per ${SERVING} serving, in the Focus complex. DMAE accounts for about 37% of the weight of the bitartrate.` },
    ],
  },
  "huperzine-a": {
    name: "Huperzine A",
    title: "Huperzine A: the alkaloid from Huperzia serrata",
    seoTitle: "Huperzine A (Huperzia serrata): what it is, dosage, precautions",
    description: `Huperzine A explained without promises: what it is, where it comes from, how to read a standardised extract, the precautions. In FOOLS: ${focus("Huperzia")} of Huperzia serrata extract per serving.`,
    intro: "Huperzine A is an alkaloid, a molecule produced by a plant. It comes from Huperzia serrata, a clubmoss from Asia: a small flowerless plant, close to the mosses. It is counted in micrograms, not milligrams.",
    facts: [
      ["What it is", "Alkaloid extracted from a clubmoss, Huperzia serrata"],
      ["Unit", "The microgram (µg), a thousand times smaller than the milligram"],
      ["Standardised extract", "The percentage states the share of huperzine A in the extract"],
      ["In FOOLS", `${focus("Huperzia")} of extract standardised to 1%, about 200 µg of huperzine A, in the Focus complex`],
      CLAIM,
    ],
    sections: [
      {
        heading: "Reading the amount: the extract, or the molecule",
        paragraphs: [
          "A label may give the weight of the plant extract or that of huperzine A itself. The gap is wide: an extract standardised to 1% contains a hundredth of its weight in huperzine A.",
          `FOOLS contains ${focus("Huperzia")} of Huperzia serrata extract standardised to 1% per ${SERVING} serving: about 200 micrograms of huperzine A.`,
        ],
      },
      {
        heading: "Precautions",
        paragraphs: ["If you are on medical treatment, ask a doctor or pharmacist before taking it.", PRECAUTIONS],
      },
      { heading: RULES_HEADING, paragraphs: [NONE("huperzine A")] },
    ],
    questions: [
      { question: "What is huperzine A?", answer: "An alkaloid extracted from Huperzia serrata, a clubmoss from Asia. It is measured in micrograms." },
      { question: "How much huperzine A is in FOOLS?", answer: `About 200 micrograms per ${SERVING} serving: ${focus("Huperzia")} of Huperzia serrata extract standardised to 1%, in the Focus complex.` },
    ],
  },
};
