import { enWhen } from "./common";
import type { Rule } from "./index";

/**
 * Dictionnaire anglais — la fiche produit. Clé : le texte français exact, tel qu'il arrive à `t()`. Voir lib/i18n/core.ts.
 *
 * Mêmes règles que le français : des noms et des quantités, aucune promesse d'effet (scripts/gate.sh lit ce fichier).
 * L'avertissement caféine, les précautions et la liste d'ingrédients sont des mentions d'étiquette : traduites en
 * entier, sans rien retirer. Lexique tenu : pot → tub, dose → serving, pack de 2 → 2-pack, salle → gym.
 * Des crochets dans une phrase (« la [liste d'attente] ») entourent un lien ou du gras : ils restent dans la traduction.
 * Un lien vers une page restée en français reçoit « (FR) » du composant, pas du dictionnaire.
 * Les réponses de la FAQ reprises en bas de fiche (livraison, retours, fabrication) sont dans home.ts.
 */
export const PRODUCT: Record<string, string> = {
  // le produit, tel que le catalogue le nomme et le décrit
  "FOOLS Pre-Workout": "FOOLS Pre-Workout",
  "FOOLS Pre-Workout — pack de 2": "FOOLS Pre-Workout — 2-pack",
  "Pré-workout en poudre, goût fraise piquante. Par dose de 20 g : L-citrulline 8 g, bêta-alanine 3,2 g, L-tyrosine 1 g, L-théanine 400 mg, environ 520 mg de caféine (caféine anhydre et guarana), théacrine 100 mg et un complexe Focus de 3 g. Pot de 400 g, soit 20 doses. Avec édulcorant. Réservé à l'adulte.": "Pre-workout powder, spicy strawberry flavour. Per 20 g serving: L-citrulline 8 g, beta-alanine 3.2 g, L-tyrosine 1 g, L-theanine 400 mg, about 520 mg of caffeine (anhydrous caffeine and guarana), theacrine 100 mg and a 3 g Focus complex. 400 g tub, 20 servings. With sweetener. For adults only.",
  "Pack": "Pack",
  "Poudre": "Powder",
  // les goûts (flavours.ts, cri-formule.json) — les deux lignes du nom se traduisent ensemble
  "Fraise piquante": "Spicy strawberry",
  "fraise piquante": "spicy strawberry",
  "Fraise\npiquante": "Spicy\nstrawberry",
  "2 × Fraise piquante": "2 × Spicy strawberry",
  "Goût": "Flavour",
  "Goût du 2ᵉ pot": "Flavour of the 2nd tub",
  "rupture": "sold out",
  // la galerie
  "Pot FOOLS Pre-Workout vu de face : pot noir, nom FOOLS en rose métallisé, le bouffon masqué en noir et blanc, cartouche rose « caféine 520 mg »": "FOOLS Pre-Workout tub seen from the front: black tub, the FOOLS name in metallic pink, the masked jester in black and white, pink badge reading “caffeine 520 mg”",
  "Le dos du pot FOOLS Pre-Workout : composition par dose de 20 g, ingrédients, conseils d'utilisation et précautions d'emploi": "The back of the FOOLS Pre-Workout tub: composition per 20 g serving, ingredients, directions for use and precautions",
  "Le pot FOOLS Pre-Workout tourné vers la droite : le cœur N°001 et le nom FOOLS": "The FOOLS Pre-Workout tub turned to the right: the N°001 heart and the FOOLS name",
  "Le pot FOOLS Pre-Workout tourné vers la gauche : les dosages de bêta-alanine et de caféine": "The FOOLS Pre-Workout tub turned to the left: the beta-alanine and caffeine amounts",
  "Gros plan sur l'étiquette : le nom FOOLS en film rose métallisé au-dessus du bouffon masqué": "Close-up of the label: the FOOLS name in metallic pink foil above the masked jester",
  "Le couvercle du pot FOOLS vu de dessus : un sourire rose métallisé": "The lid of the FOOLS tub seen from above: a metallic pink smile",
  "Le pot en 3D": "The tub in 3D",
  "Faites tourner le pot": "Spin the tub",
  "Image": "Image",
  // le bloc d'achat
  "Soit": "That's",
  "le kilo": "per kilo",
  "la dose": "per serving",
  "Paiement sécurisé": "Secure payment",
  "Chaque dosage est écrit sur le pot.": "Every amount is written on the tub.",
  "Voir ce qu'il y a dans une dose": "See what's in one serving",
  "Expédié depuis l'Union européenne": "Shipped from the European Union",
  "Lots numérotés": "Numbered batches",
  "Économise": "Save",
  "Zéro paillettes.": "Zero glitter.",
  "Le dos de l'étiquette, à plat : le tableau de composition par dose de 20 g.": "The back of the label, laid flat: the composition table per 20 g serving.",
  "Le dos de l'étiquette, à plat : les ingrédients, les conseils d'utilisation et les précautions d'emploi.": "The back of the label, laid flat: the ingredients, the directions for use and the warnings.",
  "doses": "servings",
  "1 pot": "1 tub",
  "Quantité": "Quantity",
  "Livraison offerte": "Free shipping",
  "Rupture": "Sold out",
  "Précommander": "Pre-order",
  "Ajouter": "Add",
  "Ajouté ✓": "Added ✓",
  "Pas encore en vente. Les inscriptions pour être prévenu ouvrent bientôt.": "Not on sale yet. Sign-ups to get notified open soon.",
  "Pas encore en vente": "Not on sale yet",
  // les garanties et les moyens de paiement
  "Garanties": "Guarantees",
  "Livraison Europe": "Shipping across Europe",
  "Pot scellé": "Sealed tub",
  "Opercule intact = jamais ouvert. Retour 14 jours tant qu'il l'est.": "Seal intact = never opened. 14-day returns as long as it stays that way.",
  "Paiement": "Payment",
  "Stripe — CB, Apple Pay, Google Pay. Aucune donnée bancaire chez nous.": "Stripe — card, Apple Pay, Google Pay. No bank details stored with us.",
  "Moyens de paiement acceptés": "Accepted payment methods",
  // le tirage au sort « 1 an de salle » (tirage.ts) et son compte à rebours
  "Tirage au sort": "Prize draw",
  "Chaque pot acheté = 1 participation": "Every tub you buy = 1 entry",
  "pour gagner 1 an de salle de sport.": "to win 1 year of gym membership.",
  "1 AN": "1 YEAR",
  "de salle offert": "of gym, on us",
  "La salle de ton choix": "The gym of your choice",
  "jusqu'à": "up to",
  "Le chrono démarre à la sortie": "The clock starts at launch",
  "Fin du jeu dans": "Draw closes in",
  "Participations ouvertes à la sortie": "Entries open at launch",
  "Personne encore : sois le premier": "Nobody yet: be the first",
  "Voir le règlement du jeu.": "See the draw rules.",
  "jours": "days",
  "heures": "hours",
  "minutes": "minutes",
  "min": "min",
  "sec": "sec",
  // les volets sous le bloc d'achat (ProductFaq)
  "Description": "Description",
  "Dans le pot": "In the tub",
  "Poudre à diluer, avec édulcorant": "Powder to mix with water, with sweetener",
  "Dans une dose": "In one serving",
  "FOOLS, c'est fiable ?": "Is FOOLS legit?",
  "Oui. Le pot est fabriqué aux États-Unis. Chaque lot est numéroté sur le pot, et le tableau nutritionnel est imprimé au dos.": "Yes. The tub is made in the USA. Every batch is numbered on the tub, and the nutrition table is printed on the back.",
  "Tu paies par Stripe (carte bancaire, Apple Pay, Google Pay) : tes données bancaires ne transitent jamais par nos serveurs.": "You pay through Stripe (card, Apple Pay, Google Pay): your bank details never pass through our servers.",
  "Tu reçois un e-mail de confirmation à la commande, puis un e-mail avec le suivi de ton colis. Et tu as 14 jours pour retourner un pot scellé.": "You get a confirmation email when you order, then an email with your parcel's tracking. And you have 14 days to return a sealed tub.",
  "C'est une dose très forte : l'équivalent de six à sept expressos": "That's a very high amount: the equivalent of six to seven espressos",
  "C'est au-dessus des repères de l'Autorité européenne de sécurité des aliments pour un adulte en bonne santé : 200 mg en une prise, 400 mg par jour.": "That's above the European Food Safety Authority's reference levels for a healthy adult: 200 mg in a single intake, 400 mg per day.",
  "Les premières prises, commence par une demi-dose. Une dose par jour maximum, et pas dans les 6 heures avant le coucher. Ne l'associe pas à d'autres sources de caféine ou de stimulants.": "The first few times, start with half a serving. One serving a day at most, and not within 6 hours of bedtime. Don't combine it with other sources of caffeine or stimulants.",
  "Réservé à l'adulte. Déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. En cas d'hypertension, de trouble cardiaque ou de traitement médical, demande d'abord l'avis d'un professionnel de santé.": "For adults only. Not recommended for children, teenagers, or pregnant or breastfeeding women. If you have high blood pressure, a heart condition or are on medical treatment, ask a healthcare professional first.",
  "Ça picote, c'est normal ?": "It tingles. Is that normal?",
  "Oui. La bêta-alanine peut provoquer des picotements passagers sur la peau, et la capsaïcine une sensation de chaleur.": "Yes. Beta-alanine can cause a passing tingling on the skin, and capsaicin a feeling of warmth.",
  "Les premières prises, commence par une demi-dose.": "The first few times, start with half a serving.",
  "Pourquoi pas juste un pré-workout à 20 € ?": "Why not just a €20 pre-workout?",
  "Il arrive quand ?": "When does it arrive?",
  "Ta commande part sous 24 h ouvrées.": "Your order ships within 24 working hours.",
  "Tu reçois le numéro de suivi par e-mail dès l'expédition.": "You get the tracking number by email as soon as it ships.",
  "Inscris-toi à la [liste d'attente] : on t'écrit le jour de la sortie.": "Join the [waitlist]: we'll email you on launch day.",
  "Je peux le retourner ?": "Can I return it?",
  "Oui. Tu as 14 jours après réception, tant que le pot est scellé (opercule intact). Pour des raisons d'hygiène, un pot ouvert ne peut pas être repris.": "Yes. You have 14 days after delivery, as long as the tub is sealed (seal intact). For hygiene reasons, an opened tub can't be taken back.",
  "Écris-nous avec ta référence de commande. Le détail est sur la page [Livraison & retours].": "Email us with your order reference. The details are on the [Shipping & returns] page.",
  // les sections de la fiche (FICHE, FOCUS dans site.ts)
  "Sections de la fiche": "Product page sections",
  "Le produit en bref": "The product at a glance",
  "Formule": "Formula",
  "Ce qu'il y a dans une dose.": "What's in a serving.",
  "Utilisation": "How to use",
  "Le mode d'emploi": "Directions",
  "Comment le prendre.": "How to take it.",
  "Mélange": "Mix",
  "Commence par une demi-dose": "Start with half a serving",
  "Une dose par jour": "One serving a day",
  "Précautions d'emploi": "Precautions for use",
  "Ingrédients": "Ingredients",
  "Vidéos": "Videos",
  "Livraison": "Shipping",
  "Le service": "The service",
  "Livraison, retours, fabrication.": "Shipping, returns, manufacturing.",
  "Retours": "Returns",
  "Fabrication": "Manufacturing",
  "Aussi chez FOOLS": "Also from FOOLS",
  "Voir les pochons": "See the pouches",
  "Que contient le complexe Focus ?": "What's in the Focus complex?",
  "Chaque ingrédient est donné avec sa dose.": "Each ingredient is listed with its amount.",
  "Diméthylaminoéthanol, sous forme de bitartrate.": "Dimethylaminoethanol, in bitartrate form.",
  "Un champignon, la « crinière de lion ».": "A mushroom, known as lion's mane.",
  "Baies de genévrier, extrait concentré dix fois.": "Juniper berries, a tenfold concentrated extract.",
  "Le pois mascate, extrait titré en L-DOPA.": "Velvet bean, an extract standardised for L-DOPA.",
  "Un lycopode, extrait titré en huperzine A.": "A clubmoss, an extract standardised for huperzine A.",
  // le tableau d'une dose
  "% VNR*": "% NRV*",
  "*VNR : valeurs nutritionnelles de référence. — : pas de valeur de référence établie.": "*NRV: nutrient reference values. —: no reference value established.",
  "Performance": "Performance",
  "Source : [Règlement (UE) n° 432/2012, annexe.]": "Source: [Regulation (EU) No 432/2012, Annex.]",
  "Chaque ingrédient a sa fiche : [citrulline], [bêta-alanine], [caféine], [L-théanine], [tyrosine], [guarana], [lion's mane], [capsaïcine], [mucuna pruriens], [DMAE], [huperzine A]. Le [guide du pré-workout] explique comment lire l'étiquette, et celui sur les [dangers et effets secondaires] dit à qui il est déconseillé.": "Every ingredient has its own page: [citrulline], [beta-alanine], [caffeine], [L-theanine], [tyrosine], [guarana], [lion's mane], [capsaicin], [mucuna pruriens], [DMAE], [huperzine A]. The [pre-workout guide] explains how to read the label, and the one on [risks and side effects] says who it's not recommended for.",
  // la formule (cri-formule.json) : dénomination, actifs, complexe
  "Complément alimentaire à base d'acides aminés, de caféine et d'extraits de plantes. Avec édulcorant.": "Food supplement with amino acids, caffeine and plant extracts. With sweetener.",
  "L-citrulline": "L-citrulline",
  "Bêta-alanine": "Beta-alanine",
  "L-tyrosine": "L-tyrosine",
  "Extrait de guarana (22 % de caféine)": "Guarana extract (22% caffeine)",
  "L-théanine": "L-theanine",
  "Caféine anhydre": "Caffeine anhydrous",
  "Sodium (sel rose de l'Himalaya)": "Sodium (Himalayan pink salt)",
  "Extrait de thé vert": "Green tea extract",
  "Théacrine": "Theacrine",
  "Extrait de poivre noir": "Black pepper extract",
  "Capsaïcine": "Capsaicin",
  "Complexe Focus": "Focus complex",
  "DMAE bitartrate": "DMAE bitartrate",
  "Hericium erinaceus (lion's mane)": "Hericium erinaceus (lion's mane)",
  "Extrait de genévrier 10:1": "Juniper extract 10:1",
  "Mucuna pruriens (L-DOPA 99 %)": "Mucuna pruriens (99% L-DOPA)",
  "Huperzia serrata (huperzine A 1 %)": "Huperzia serrata (1% huperzine A)",
  "300 mg de caféine anhydre et 220 mg apportés par l'extrait de guarana": "300 mg of anhydrous caffeine and 220 mg from the guarana extract",
  // mode d'emploi, avertissement caféine, précautions, liste d'ingrédients — mentions de l'étiquette, traduites en entier
  "Mélanger 1 dose (20 g, une mesure rase) dans 400 ml d'eau fraîche. Boire 20 à 30 minutes avant l'entraînement.": "Mix 1 serving (20 g, one level scoop) in 400 ml of cold water. Drink 20 to 30 minutes before training.",
  "Les premières prises, commencer par une demi-dose.": "The first few times, start with half a serving.",
  "Une dose par jour maximum. Ne pas prendre dans les 6 heures avant le coucher.": "One serving a day maximum. Do not take within 6 hours of bedtime.",
  "Contient de la caféine (environ 520 mg par dose). Déconseillé aux enfants et aux femmes enceintes.": "Contains caffeine (about 520 mg per serving). Not recommended for children or pregnant women.",
  "Réservé à l'adulte. Déconseillé aux adolescents et aux femmes allaitantes. Ne pas dépasser une dose par jour. Ne pas associer à d'autres sources de caféine ou de stimulants. En cas d'hypertension, de trouble cardiaque ou de traitement médical (notamment antidépresseurs IMAO), demander l'avis d'un professionnel de santé avant utilisation. Sportifs soumis aux contrôles antidopage : vérifier le règlement de sa fédération avant utilisation. La bêta-alanine et la capsaïcine peuvent provoquer des picotements ou une sensation de chaleur passagers. Les compléments alimentaires ne doivent pas être utilisés comme substituts d'un régime alimentaire varié et équilibré et d'un mode de vie sain. Tenir hors de portée des enfants.": "For adults only. Not recommended for teenagers or breastfeeding women. Do not exceed one serving per day. Do not combine with other sources of caffeine or stimulants. If you have high blood pressure, a heart condition or are on medical treatment (in particular MAOI antidepressants), consult a healthcare professional before use. Athletes subject to anti-doping controls: check your federation's rules before use. Beta-alanine and capsaicin may cause a passing tingling or feeling of warmth. Food supplements should not be used as a substitute for a varied and balanced diet and a healthy lifestyle. Keep out of reach of children.",
  "L-citrulline, bêta-alanine, complexe Focus (bitartrate de DMAE, extrait d'Hericium erinaceus, extrait de baies de genévrier, extrait de Mucuna pruriens, extrait d'Huperzia serrata), L-tyrosine, extrait de guarana, acidifiant : acide citrique, sel rose de l'Himalaya, arôme naturel, L-théanine, caféine naturelle anhydre, édulcorant : glycosides de stéviol, extrait de thé vert, anti-agglomérant : dioxyde de silicium, théacrine, colorant : rouge de betterave, extrait de poivre noir, capsaïcine.": "L-citrulline, beta-alanine, Focus complex (DMAE bitartrate, Hericium erinaceus extract, juniper berry extract, Mucuna pruriens extract, Huperzia serrata extract), L-tyrosine, guarana extract, acid: citric acid, Himalayan pink salt, natural flavouring, L-theanine, natural anhydrous caffeine, sweetener: steviol glycosides, green tea extract, anti-caking agent: silicon dioxide, theacrine, colour: beetroot red, black pepper extract, capsaicin.",
  // l'autre produit : les pochons (leur fiche reste en français)
  "La boîte de pochons de caféine FOOLS, vue de face": "The tin of FOOLS caffeine pouches, seen from the front",
  "Nouveau · bientôt": "New · coming soon",
  "Pochons [de caféine]": "[Caffeine] pouches",
  "30 pochons de caféine, à glisser contre la gencive. 200 mg par pochon, goût fraise piquante. Sans nicotine, sans tabac.": "30 caffeine pouches to tuck against your gum. 200 mg per pouch, spicy strawberry flavour. No nicotine, no tobacco.",
};

/** Les nombres à l'anglaise dans un passage repris tel quel : « 3,2 g » → « 3.2 g », « 3 000 mg » → « 3,000 mg ». */
const num = (s: string) => s.replace(/(\d)\s(\d{3})(?!\d)/g, "$1,$2").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2").replace(/(\d)\s%/g, "$1%");
/** Un prix écrit à la française dans un texte : « 83,30 € » → « €83.30 ». */
const eur = (s: string) => `€${s.replace(/[\s€]/g, "").replace(",", ".")}`;
/** Un entier relu dans un texte français (« 1 204 ») et récrit à l'anglaise (« 1,204 »). */
const count = (s: string) => Number(s.replace(/\D/g, ""));
const int = (n: number) => n.toLocaleString("en-IE");
/** Le nom d'un goût, en minuscules dans une phrase. */
const flavour = (name: string) => PRODUCT[name] ?? name;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Les délais par zone (lib/shipping) : « France, 2 à 4 jours ouvrés ; Europe proche, 3 à 6 ; reste de l'Europe, 4 à 8 ». */
const delays = (s: string) => s.replace(/ ; /g, "; ").replace(/(\d+) à (\d+)/g, "$1 to $2").replace(/ jours ouvrés/g, " working days").replace(/Europe proche/g, "nearby Europe").replace(/[Rr]este de l'Europe/g, "rest of Europe");

/** Les textes qui portent une valeur calculée (dose, prix, date, nombre) : la forme française, et sa forme anglaise. */
export const PRODUCT_RULES: Rule[] = [
  // sous le nom du produit, et dans la barre d'achat
  [/^(.+?) de caféine par dose · poudre goût fraise piquante$/, (_m, mg) => `${num(mg)} of caffeine per serving · spicy strawberry flavour powder`],
  [/^pot de (\d+) g, (\d+) doses$/, "$1 g tub, $2 servings"],
  [/^Pack de (\d+) · (\d+) doses$/, "$1-pack · $2 servings"],
  [/^1 pot · (\d+) doses$/, "1 tub · $1 servings"],
  [/^Pack de (\d+)$/, "$1-pack"],
  // les trois faits sous la phrase
  [/^Pot de (\d+) g$/, "$1 g tub"],
  [/^(\d+) doses$/, "$1 servings"],
  [/^Goût (.+)$/, (_m, name) => `${cap(flavour(name))} flavour`],
  // le tableau d'une dose
  [/^Par dose journalière \(1 dose = (.+)\)$/, (_m, dose) => `Per daily serving (1 serving = ${num(dose)})`],
  // les volets sous le bloc d'achat
  [/^(.+?) de caféine, c'est pas trop \?$/, (_m, mg) => `${num(mg)} of caffeine: isn't that a lot?`],
  [/^Compare les étiquettes, dose par dose\. Dans une dose de (.+?) : (.+?) de citrulline, (.+?) de bêta-alanine, (.+?) de tyrosine, (.+?) de caféine et un complexe Focus de (.+?), détaillé ingrédient par ingrédient\.$/,
    (_m, dose, citrulline, alanine, tyrosine, cafeine, complexe) => `Compare the labels, serving by serving. In one ${num(dose)} serving: ${num(citrulline)} of citrulline, ${num(alanine)} of beta-alanine, ${num(tyrosine)} of tyrosine, ${num(cafeine)} of caffeine and a ${num(complexe)} Focus complex, listed ingredient by ingredient.`],
  [/^Le pot fait (\d+) doses : \[(.+?) la dose\](?:, (.+?) avec le pack de (\d+))?\.$/, (_m, doses, price, packPrice, units) => `A tub holds ${doses} servings: [${price} per serving]${packPrice ? `, ${packPrice} with the ${units}-pack` : ""}.`],
  [/^Le pot fait (.+?), soit (\d+) doses\.$/, (_m, weight, doses) => `A tub holds ${num(weight)}, which makes ${doses} servings.`],
  [/^(.+?), soit (\d+) doses de (.+)$/, (_m, weight, doses, dose) => `${num(weight)}, which makes ${doses} servings of ${num(dose)}`],
  [/^(.+?) de L-citrulline, (.+?) de bêta-alanine$/, (_m, a, b) => `${num(a)} of L-citrulline, ${num(b)} of beta-alanine`],
  [/^(.+?) de L-tyrosine, (.+?) de L-théanine$/, (_m, a, b) => `${num(a)} of L-tyrosine, ${num(b)} of L-theanine`],
  [/^Environ (.+?) de caféine$/, (_m, mg) => `About ${num(mg)} of caffeine`],
  [/^Complexe Focus : (.+?), (\d+) ingrédients$/, (_m, mg, n) => `Focus complex: ${num(mg)}, ${n} ingredients`],
  [/^Livraison : (.+)\. Offerte dès (.+)\.$/, (_m, zones, price) => `Shipping: ${delays(zones)}. Free from ${price}.`],
  [/^Ensuite, la livraison : (.+)\. Offerte dès (.+)\.$/, (_m, zones, price) => `After that, shipping: ${delays(zones)}. Free from ${price}.`],
  [/^Il sort en \[(.+)\]\. Il n'est pas encore en vente\.$/, (_m, when) => `It launches in [${enWhen(when)}]. It's not on sale yet.`],
  // les garanties : le prix y est écrit à la française (la fiche des pochons relit la même liste)
  [/^(\d+)–(\d+) jours ouvrés\. Offerte dès (.+)\.$/, (_m, min, max, price) => `${min}–${max} working days. Free from ${eur(price)}.`],
  // le tirage au sort : le nombre réel de participants, la date de fin
  [/^([\d\s]+) participants? · ([\d\s]+) chances? en jeu$/, (_m, people, chances) => `${int(count(people))} ${count(people) > 1 ? "participants" : "participant"} · ${int(count(chances))} ${count(chances) > 1 ? "entries" : "entry"} in the draw`],
  [/^Jusqu'au (\d+)(?:er)? (\S+) (\d{4})\.$/, (_m, day, month, year) => `Until ${day} ${enWhen(month)} ${year}.`],
  [/^Pendant les (\d+) jours qui suivent la sortie(?: \((.+)\))?\.$/, (_m, days, when) => `For the ${days} days after launch${when ? ` (${enWhen(when)})` : ""}.`],
  // le pack, tel que le catalogue le décrit
  [/^Deux pots de FOOLS Pre-Workout, goût fraise piquante : 2 × 400 g, soit 40 doses\. (.+?) au lieu de (.+?)\. Livraison offerte\.$/, (_m, price, full) => `Two tubs of FOOLS Pre-Workout, spicy strawberry flavour: 2 × 400 g, 40 servings. ${eur(price)} instead of ${eur(full)}. Free shipping.`],
  // une date de sortie ou de précommande donnée seule : « janvier 2027 »
  [/^(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?: \d{4})?$/i, (when) => enWhen(when)],
];
