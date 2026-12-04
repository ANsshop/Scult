import "server-only";
import type { Qa, Section } from "@/lib/content/guides";
import { CAFFEINE, COMPLEX, FORMULE, PRECAUTIONS, SERVING, TUB, dose, label } from "./doses";

/**
 * Les guides en anglais : la même structure que `GUIDE` et `GUIDES` dans lib/content/guides.ts (clé = le slug
 * français). guides.ts (ici) les apparie au français, texte par texte.
 *
 * Mêmes règles que le français : des faits et leur source, aucune promesse d'effet (scripts/gate.sh lit ce fichier).
 * Deux citations sont des textes officiels, repris dans leur version anglaise publiée et non retraduits :
 *  - la définition du complément alimentaire (directive 2002/46/CE, article 2) ;
 *  - l'allégation autorisée de la créatine (règlement (UE) n° 432/2012, annexe) — citée pour dire que FOOLS n'en
 *    contient pas et n'écrit donc aucune allégation, exactement comme le français ;
 *  - la mention caféine obligatoire (règlement (UE) n° 1169/2011, annexe III), dans ingredients.ts.
 * Une seule adaptation : le guide français explique que « pre-workout » est un mot anglais ; en anglais, la phrase
 * dit simplement ce que le mot veut dire.
 */
export type ArticleEn = {
  name?: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string;
  summary: string[];
  sections: Section[];
  questions: Qa[];
};

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const NOT_FOR = "Who it's not recommended for";
const ADULTS_ONLY = "A caffeinated pre-workout is for adults only. It is not recommended for children, teenagers, or pregnant or breastfeeding women. If you have high blood pressure, a heart condition or are on medical treatment, ask a healthcare professional before taking it.";

export const GUIDE_EN: ArticleEn = {
  title: "Pre-workout: what it is, what's in it, how to read the label",
  seoTitle: "What is pre-workout? What's in it, how to read the label, when to take it",
  description: "The no-promises pre-workout guide: what it is, what it contains, how to read a label, how much caffeine, when to take it, who it's not recommended for. With sources.",
  intro: "A pre-workout is a food supplement, most often a powder to mix with water, taken before a training session. This guide says what is in it, how to read the label and what a manufacturer is allowed to say about it. It promises nothing: we give you the figures and their sources.",
  summary: [
    "A pre-workout is a powdered food supplement, taken before training.",
    "It mostly contains amino acids (citrulline, beta-alanine), caffeine, and sometimes creatine.",
    "Labels are compared serving by serving, looking at the form of each ingredient and the total caffeine.",
    `EFSA's reference levels for caffeine: 200 mg in a single intake, 400 mg a day. FOOLS provides about ${CAFFEINE} per serving, more than both.`,
    "Of these ingredients, only creatine carries a health claim authorised in the European Union, for 3 g a day. FOOLS contains none.",
  ],
  sections: [
    {
      heading: "What is a pre-workout?",
      paragraphs: [
        "In law, it is a food supplement: a foodstuff “the purpose of which is to supplement the normal diet”, marketed in dose form (Directive 2002/46/EC). It is neither a medicine nor an everyday food. It almost always comes as a flavoured powder, to be mixed into water.",
        "The name says what it is: “pre-workout”, before the workout. Behind that one name, formulas vary a great deal: that is why you should read the label, not the front of the tub.",
      ],
    },
    {
      heading: "What's in it",
      paragraphs: [
        "Four families of ingredients come up in almost every formula. Amino acids, first: citrulline and beta-alanine, often the two highest-dosed. Creatine, sometimes. Caffeine, almost always, and sometimes other stimulants. Then plant extracts, salt, flavourings and a sweetener.",
        `In FOOLS, per ${SERVING} serving: ${dose("L-citrulline")} of L-citrulline, ${dose("Bêta-alanine")} of beta-alanine, ${dose("L-tyrosine")} of L-tyrosine, ${dose("L-théanine")} of L-theanine and about ${CAFFEINE} of caffeine, plus a complex of ${FORMULE.complexe.ingredients.length} ingredients (${COMPLEX}), each with its amount given on the product page. Every ingredient has its own page, linked below.`,
      ],
    },
    {
      heading: "Reading a label in four points",
      paragraphs: [
        "The serving, first. Every figure on a label is “per serving”: a 10 g serving and a 20 g serving can't be compared line for line. Look at the number of servings per tub too: that is what gives the real price, the price of one serving.",
        "The form of each ingredient, next. Six grams of 2:1 citrulline malate provide only four grams of L-citrulline. One gram of guarana extract standardised to 22% provides 220 mg of caffeine, not a gram.",
        "The total caffeine. When it comes from several ingredients, it is the sum that counts, and it must be written.",
        "Blends, finally. A “complex” or a “matrix” given only by its total weight doesn't say how much of each ingredient there is. FOOLS gives the amount of its active ingredients one by one, and that of each ingredient in its Focus complex.",
      ],
    },
    {
      heading: "How much caffeine?",
      paragraphs: [
        "It is the first figure to look at. The European Food Safety Authority (EFSA) sets two reference levels for a healthy adult: up to 200 mg in a single intake, and up to 400 mg a day from all sources, coffee and tea included. For pregnant or breastfeeding women: 200 mg a day.",
        `An espresso provides about 80 mg. One serving of FOOLS provides about ${CAFFEINE}: that is a very high amount, above both reference levels. Hence the instructions written on the tub: half a serving to start with, one serving a day at most, and nothing else caffeinated that day.`,
      ],
    },
    {
      heading: "When and how to take it",
      paragraphs: [`Follow the label of the product you have in hand: instructions change from one formula to another. For FOOLS: ${lower(label(FORMULE.usage))} ${label(FORMULE.usageFort)} ${label(FORMULE.usageFin)}`],
    },
    {
      heading: NOT_FOR,
      paragraphs: [
        ADULTS_ONLY,
        "If you are subject to anti-doping controls, check every ingredient against the World Anti-Doping Agency's Prohibited List. FOOLS contains stimulants (caffeine, theacrine) and plant extracts: check them one by one before taking it.",
        "A food supplement is not a substitute for a varied, balanced diet and a healthy lifestyle.",
      ],
    },
    {
      heading: "What a manufacturer is allowed to say",
      paragraphs: [
        "In the European Union, a brand may only write on a food a health claim that appears on an official list (Regulations (EC) No 1924/2006 and (EU) No 432/2012). For citrulline, beta-alanine, tyrosine, L-theanine and caffeine, that list contains nothing.",
        "For creatine, it contains one sentence: “Creatine increases physical performance in successive bursts of short-term, high intensity exercise”, on condition that the product provides 3 g a day. FOOLS contains no creatine: so FOOLS writes no claim, only amounts.",
      ],
    },
  ],
  questions: [
    { question: "What is a pre-workout?", answer: "A food supplement, most often a powder to mix with water, taken before a training session. It generally contains amino acids (citrulline, beta-alanine), sometimes creatine, and caffeine." },
    { question: "How long before training should you take it?", answer: `Follow the product's label. For FOOLS: 20 to 30 minutes before, one ${SERVING} serving in 400 ml of water.` },
    { question: "Is a pre-workout dangerous?", answer: `The point to watch is caffeine. EFSA sets, for a healthy adult, up to 200 mg in a single intake and 400 mg a day. Some formulas exceed these reference levels: FOOLS provides about ${CAFFEINE} per serving, more than both. A caffeinated pre-workout is not recommended for children, teenagers, or pregnant or breastfeeding women, and calls for medical advice if you have high blood pressure, a heart condition or are on medical treatment.` },
    { question: "What does a pre-workout contain?", answer: "Most often: citrulline, beta-alanine, caffeine, sometimes creatine and plant extracts, with flavourings and a sweetener. Amounts vary a great deal from one brand to another: compare them serving by serving." },
    { question: "Can you take a pre-workout every day?", answer: "Follow the label: FOOLS is taken at one serving a day at most, and not within six hours of bedtime. Count the caffeine from the day's coffee and tea as well." },
  ],
};

export const GUIDES_EN_CONTENT: Record<string, ArticleEn> = {
  "pre-workout-danger": {
    name: "Risks and side effects",
    title: "Pre-workout: risks, side effects, precautions",
    seoTitle: "Pre-workout side effects: risks, caffeine, tingling",
    description: "Is pre-workout dangerous? Caffeine and its reference levels, the tingling from beta-alanine, dry scooping, banned substances, who it's not recommended for. With sources.",
    intro: "A pre-workout is not a trivial product: it is a food supplement, often very high in caffeine. This page says what to look at before taking one, what you may feel, and who it is not recommended for. It is no substitute for a doctor's advice.",
    summary: [
      "The first thing to check is caffeine: the total per serving, all sources added together.",
      "EFSA's reference levels for a healthy adult: 200 mg in a single intake, 400 mg a day, coffee and tea included.",
      `FOOLS provides about ${CAFFEINE} of caffeine per serving: more than both reference levels. Half a serving the first few times, one serving a day at most.`,
      "The tingling on the skin comes from beta-alanine; it is temporary.",
      "A caffeinated pre-workout is not recommended for children, teenagers, or pregnant or breastfeeding women.",
    ],
    sections: [
      {
        heading: "Is pre-workout dangerous?",
        paragraphs: [
          "It depends on what it contains, on the amount, and on the person taking it. There is not one pre-workout formula but hundreds: the only way to answer is to read the label, line by line.",
          "Three things to look at: the amount of caffeine per serving, the presence of other stimulants, and blends whose amounts are not given. A product that doesn't say how much of each ingredient it contains gives you no way of knowing what you are swallowing.",
        ],
      },
      {
        heading: "Caffeine: the figure to look at",
        paragraphs: [
          "The European Food Safety Authority (EFSA) sets two reference levels for a healthy adult: up to 200 mg of caffeine in a single intake, and up to 400 mg a day, from all sources. For pregnant or breastfeeding women: 200 mg a day. The same opinion notes that 100 mg taken close to bedtime may delay sleep in some adults.",
          `One serving of FOOLS provides about ${CAFFEINE} of caffeine (${label(FORMULE.cafeineDetail)}). That is above both reference levels, and it is written on the tub. The instructions go with it: half a serving the first few times, one serving a day at most, no other source of caffeine that day, and not within six hours of bedtime.`,
        ],
      },
      {
        heading: "The tingling",
        paragraphs: [
          "Tingling on the face, neck or hands, a few minutes after taking it: that is the beta-alanine. The phenomenon has a name: paraesthesia. It is temporary.",
          `FOOLS contains ${dose("Bêta-alanine")} of beta-alanine per serving, and ${dose("Capsaïcine")} of capsaicin, the molecule in chillies, which gives a feeling of warmth. Half a serving the first few times lets you see how it feels.`,
        ],
      },
      {
        heading: "Dry scooping: the powder swallowed without water",
        paragraphs: [`Swallowing the powder without water is not the directions for use of any pre-workout. A powder is meant to be mixed: for FOOLS, one ${SERVING} serving in 400 ml of cold water. Taken dry, all the caffeine in the serving is swallowed at once, and the powder can be inhaled.`],
      },
      {
        heading: "Banned substances: DMAA, DMHA",
        paragraphs: [
          "Some pre-workouts sold online, often from outside Europe, contain stimulants that are banned in food supplements. The best known is DMAA (1,3-dimethylamylamine), sometimes hidden under the name “geranium extract”. The US Food and Drug Administration (FDA) considers these products illegal and links them to raised blood pressure and cardiovascular events.",
          "FOOLS contains neither DMAA nor DMHA. Its stimulants are caffeine (anhydrous caffeine and guarana) and theacrine, each with its amount.",
        ],
      },
      {
        heading: NOT_FOR,
        paragraphs: [PRECAUTIONS, "If you are subject to anti-doping controls, check every ingredient against the World Anti-Doping Agency's Prohibited List before taking it."],
      },
      {
        heading: "If you have an adverse reaction",
        paragraphs: ["Stop the product and see a doctor or pharmacist, keeping the packaging. In France, an adverse reaction linked to a food supplement can be reported on the Ministry of Health's reporting portal; Anses, the French food safety agency, follows up these reports (its “nutrivigilance” scheme)."],
      },
    ],
    questions: [
      { question: "Is pre-workout dangerous?", answer: `It depends on the formula and on the person. The point to watch is caffeine: EFSA sets, for a healthy adult, up to 200 mg in a single intake and 400 mg a day. FOOLS provides about ${CAFFEINE} per serving, more than both: half a serving the first few times, one serving a day at most.` },
      { question: "What are the side effects of pre-workout?", answer: "The most common come down to two ingredients. Beta-alanine can cause a passing tingling on the skin. Caffeine, in high amounts, can delay sleep: EFSA notes it from 100 mg taken close to bedtime. If you have an adverse reaction, stop the product and see a healthcare professional." },
      { question: "Why does pre-workout make you tingle?", answer: "It is the beta-alanine. It can cause a passing tingling on the face, neck or hands: this is called paraesthesia." },
      { question: "Can you take pre-workout dry?", answer: "No. A pre-workout powder is mixed into water, as its label says. Taken dry, all the caffeine is swallowed at once and the powder can be inhaled." },
      { question: "Who should not take pre-workout?", answer: "A caffeinated pre-workout is for adults only. It is not recommended for children, teenagers, or pregnant or breastfeeding women. If you have high blood pressure, a heart condition or are on medical treatment, ask a healthcare professional." },
    ],
  },
  "dmaa": {
    name: "DMAA",
    title: "DMAA: what it is, why it is banned",
    seoTitle: "DMAA: what it is, why it's banned in pre-workout",
    description: "DMAA (1,3-dimethylamylamine) explained: what it is, its other names on a label, why it is banned in food supplements and in competition. FOOLS contains none.",
    intro: "DMAA is a synthetic stimulant that was found, in the 2000s and 2010s, in pre-workouts and other sports supplements. It is now banned in food supplements. This page says what it is and how to spot it on a label.",
    summary: [
      "DMAA is short for 1,3-dimethylamylamine, also called methylhexanamine.",
      "On a label, it can hide under the name “geranium extract” or geranamine.",
      "For the US FDA, food supplements that contain it are illegal.",
      "It is on the World Anti-Doping Agency's Prohibited List, among the stimulants banned in competition.",
      "FOOLS contains neither DMAA nor DMHA.",
    ],
    sections: [
      {
        heading: "What is DMAA?",
        paragraphs: [
          "DMAA (1,3-dimethylamylamine, or methylhexanamine) is a synthetic stimulant. The FDA, the US Food and Drug Administration, describes it as an amphetamine derivative, sold in products aimed at athletes.",
          "It has sometimes been presented as a natural component of geranium. That is not what is found in the products: the DMAA in supplements is made in a laboratory.",
        ],
      },
      {
        heading: "Its other names on a label",
        paragraphs: ["DMAA is not always called DMAA. The FDA lists these names: 1,3-DMAA, 1,3-dimethylamylamine, dimethylamylamine, methylhexanamine, 4-methyl-2-hexanamine, geranamine, geranium extract. If one of them appears in the ingredient list, the product contains it."],
      },
      {
        heading: "Why it is banned",
        paragraphs: [
          "In the United States, the FDA writes that products containing DMAA marketed as dietary supplements are illegal. It states that DMAA can raise blood pressure and lead to cardiovascular problems, ranging from shortness of breath to heart attack.",
          "In Europe, the authorities of several countries have had it withdrawn from sale, and the EU's Rapid Alert System for Food and Feed (RASFF) reports it as an unauthorised substance.",
          "In sport, methylhexanamine is on the World Anti-Doping Agency's Prohibited List, among the stimulants banned in competition.",
        ],
      },
      {
        heading: "DMAA, DMHA, DMAE: don't mix them up",
        paragraphs: [
          "DMHA (2-aminoisoheptane, or octodrine) is another synthetic stimulant, which appeared in pre-workouts after DMAA was withdrawn. It is not authorised in food supplements either.",
          "DMAE (dimethylaminoethanol) has nothing to do with them, despite a similar abbreviation: it is a different molecule, which has its own page.",
        ],
      },
      {
        heading: "And in FOOLS?",
        paragraphs: [`FOOLS contains neither DMAA nor DMHA. Its stimulants are caffeine — about ${CAFFEINE} per serving, from anhydrous caffeine and guarana — and theacrine (${dose("Théacrine")}). The whole formula is published, with the amount of each ingredient.`],
      },
    ],
    questions: [
      { question: "What is DMAA?", answer: "A synthetic stimulant, 1,3-dimethylamylamine, also called methylhexanamine. It has been found in pre-workouts and other sports supplements; it is now banned in food supplements." },
      { question: "Is DMAA banned?", answer: "Yes. In the United States, the FDA considers food supplements that contain it illegal. In Europe, it is reported as an unauthorised substance. In sport, it is on the World Anti-Doping Agency's Prohibited List, in competition." },
      { question: "How do you spot DMAA on a label?", answer: "By its other names: 1,3-dimethylamylamine, methylhexanamine, 4-methyl-2-hexanamine, geranamine or “geranium extract”." },
      { question: "Does FOOLS contain DMAA?", answer: "No. FOOLS contains neither DMAA nor DMHA. Its stimulants are caffeine (anhydrous caffeine and guarana) and theacrine." },
      { question: "Are DMAA and DMAE the same thing?", answer: "No. DMAA (1,3-dimethylamylamine) is a banned stimulant. DMAE (dimethylaminoethanol) is a different, unrelated molecule." },
    ],
  },
  "choisir-pre-workout": {
    name: "How to choose",
    title: "Best pre-workout: how to choose one",
    seoTitle: "Best pre-workout: how to choose (caffeine, amounts, creatine)",
    description: "What is the best pre-workout? No ranking here: five criteria you can check on the label. Amounts written out, caffeine to the milligram, form of the ingredients, creatine or not, price per serving.",
    intro: "There is no official ranking of pre-workouts, and the ones found online are most often written by sellers. This page ranks no brand. It gives five criteria you can check on a label, in two minutes, before buying.",
    summary: [
      "Every amount must be written, ingredient by ingredient: no blend given by total weight alone.",
      "Caffeine is read to the milligram, adding up all its sources. EFSA's reference levels: 200 mg in a single intake, 400 mg a day.",
      "Amounts are compared like for like: L-citrulline and citrulline malate don't weigh the same.",
      "With or without creatine: its authorised claim applies to 3 g a day, every day.",
      "The real price is the price per serving: the price of the tub divided by the number of servings.",
    ],
    sections: [
      {
        heading: "What is the best pre-workout?",
        paragraphs: [
          "The one whose whole formula you can read, and whose caffeine amount suits you. The rest is a matter of taste and price. “Best” has no definition: a very high-caffeine product doesn't suit someone who trains in the evening, nor someone who already drinks three coffees a day.",
          "Hence the value of criteria you can check yourself, instead of a podium.",
        ],
      },
      {
        heading: "1. Every amount is written",
        paragraphs: [
          "First filter: does the label give the quantity of each ingredient? A “complex”, a “matrix” or a “blend” stated only by its total weight doesn't say what it contains. You can neither compare them nor know how much stimulant you are swallowing.",
          "FOOLS gives the amount of each of its ingredients, including those in its Focus complex.",
        ],
      },
      {
        heading: "2. Caffeine, to the milligram",
        paragraphs: [
          "It is the figure that changes most from one product to another: from zero, for stimulant-free formulas, to several hundred milligrams. Add up all the sources: anhydrous caffeine, guarana, green tea. A serious label writes the total.",
          `The European Food Safety Authority (EFSA) reference levels, for a healthy adult: up to 200 mg in a single intake, up to 400 mg a day, coffee and tea included. FOOLS provides about ${CAFFEINE} per serving: that is above both, written on the tub, with the instruction to start with half a serving.`,
        ],
      },
      {
        heading: "3. The form of each ingredient",
        paragraphs: [
          "Two figures can only be compared if they are talking about the same thing. Six grams of 2:1 citrulline malate provide four grams of L-citrulline. One gram of guarana extract standardised to 22% provides 220 mg of caffeine. Look at the exact name, then the amount.",
          `In FOOLS, per ${SERVING} serving: ${dose("L-citrulline")} of L-citrulline, ${dose("Bêta-alanine")} of beta-alanine, ${dose("L-tyrosine")} of L-tyrosine.`,
        ],
      },
      {
        heading: "4. With or without creatine?",
        paragraphs: [
          "Creatine is the only common pre-workout ingredient to carry a health claim authorised in the European Union. Its condition: 3 g a day. A formula that contains less per serving, or that is only taken on training days, does not meet that condition on its own.",
          "That is why both options exist: pre-workouts with creatine, and pre-workouts without, for those who take it separately. FOOLS is a creatine-free pre-workout.",
        ],
      },
      {
        heading: "5. The price per serving",
        paragraphs: [`The price of a tub says nothing until you know how many servings it contains, and how much a serving weighs. Divide the price by the number of servings, then compare comparable servings. A tub of FOOLS weighs ${TUB} and contains ${FORMULE.doses} servings of ${SERVING}.`],
      },
      {
        heading: "“Powerful”, “strong”, “hardcore”: what those words are worth",
        paragraphs: [
          "Nothing, as long as there is no figure behind them. None of these words has a definition. What can be compared is milligrams: caffeine first, then the amounts of the amino acids.",
          "Be wary of “powerful” products sold from outside Europe with no list of amounts: that is where banned stimulants such as DMAA have been found.",
        ],
      },
    ],
    questions: [
      { question: "What is the best pre-workout?", answer: "There is no official ranking. The right pre-workout is one whose whole formula is written out, amount by amount, and whose caffeine content suits you. Check five points: amounts written, total caffeine, form of the ingredients, creatine or not, price per serving." },
      { question: "What is the strongest pre-workout?", answer: `“Strong” has no definition: compare the milligrams. The first figure is total caffeine per serving. As a reference point, FOOLS provides about ${CAFFEINE}, with ${dose("L-citrulline")} of L-citrulline and ${dose("Bêta-alanine")} of beta-alanine; EFSA sets 200 mg in a single intake and 400 mg a day for a healthy adult.` },
      { question: "Pre-workout with or without creatine?", answer: "Both exist. Creatine's authorised claim applies to 3 g a day: many people therefore take it separately, every day, and choose a creatine-free pre-workout. FOOLS contains none." },
      { question: "How much caffeine is in a pre-workout?", answer: `From zero to several hundred milligrams per serving, depending on the formula: read the total on the label. FOOLS provides about ${CAFFEINE} per serving.` },
      { question: "How do you compare two pre-workouts?", answer: "Serving by serving, and like for like: same serving weight, same form of ingredient (L-citrulline or citrulline malate, for example), total caffeine, then price divided by the number of servings." },
    ],
  },
};
