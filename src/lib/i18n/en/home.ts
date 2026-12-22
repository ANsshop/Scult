import type { Rule } from "./index";
import { enWhen } from "./common";

/**
 * Dictionnaire anglais — partie « home » : l'accueil (hero, slider, offre, photos, dose), la FAQ, la liste
 * d'attente, l'intro rose, la 404, la légende de la page de confirmation, la signature du pied de page.
 * Clé : le texte français exact du code. Voir lib/i18n/core.ts.
 *
 * Mêmes règles que le français : des noms et des quantités, aucune promesse d'effet (scripts/gate.sh).
 * Le vocabulaire est fixé : pot → tub, dose → serving, pack de 2 → 2-pack, bouffon → jester, salle → gym.
 * Un lien vers une page restée en français reçoit « (FR) » du composant, pas du dictionnaire (comme le pied de page).
 * Ce qui sert partout est dans common.ts et n'est pas répété ici : « Livraison offerte », « Accueil », « Boutique »,
 * « Panier », « La formule », « Confidentialité », les règles « Sortie · … » et « Être prévenu · … ».
 */

/** Les nombres à l'anglaise — le `enNumbers` de core.ts, recopié ici : core importe ce dossier, pas l'inverse. */
const num = (s: string) => s.replace(/(\d)\s(\d{3})(?!\d)/g, "$1,$2").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2").replace(/(\d)\s%/g, "$1%");

/**
 * Une phrase à trous : « {} » marque une valeur calculée (une dose, un poids, une date), le reste est pris au
 * pied de la lettre. La forme anglaise reçoit les valeurs dans l'ordre des trous.
 */
const rule = (fr: string, en: (...v: string[]) => string): Rule => [
  new RegExp(`^${fr.split("{}").map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("(.+?)")}$`),
  (_m, ...v) => en(...v),
];

/**
 * Les ingrédients, tels que cri-formule.json les nomme. Ils servent deux fois : affichés un par un (le complexe
 * Focus de l'accueil) et cités dans la réponse « Qu'est-ce qu'il y a dans FOOLS ? ».
 */
const NAMES: Record<string, string> = {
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
  "DMAE bitartrate": "DMAE bitartrate",
  "Hericium erinaceus (lion's mane)": "Hericium erinaceus (lion's mane)",
  "Extrait de genévrier 10:1": "Juniper extract 10:1",
  "Mucuna pruriens (L-DOPA 99 %)": "Mucuna pruriens (99% L-DOPA)",
  "Huperzia serrata (huperzine A 1 %)": "Huperzia serrata (1% huperzine A)",
};
const BY_LOWER = Object.fromEntries(Object.entries(NAMES).map(([fr, en]) => [fr.toLowerCase(), en]));
/** Un nom d'ingrédient ; dans une phrase, le français l'écrit en minuscules (« bêta-alanine ») et l'anglais suit. */
const ingredient = (fr: string) => {
  const en = BY_LOWER[fr.toLowerCase()];
  if (!en) return fr;
  return /^[a-zà-ÿ]/.test(fr) ? en.charAt(0).toLowerCase() + en.slice(1) : en;
};
/** « bêta-alanine 3,2 g, DMAE bitartrate 1 200 mg » → la même liste en anglais : un nom, sa quantité. */
const list = (fr: string) => fr.split(", ").map((item) => {
  const m = item.match(/^(.+?) (\d{1,3}(?:\s\d{3})*(?:,\d+)? m?g)$/);
  return m ? `${ingredient(m[1])} ${num(m[2])}` : item;
}).join(", ");

/** Les phrases de cri-formule.json reprises dans la FAQ : écrites une fois, pour la règle seule et pour la réponse entière. */
const DETAIL = "{} de caféine anhydre et {} apportés par l'extrait de guarana";
const detail = (anhydre: string, guarana: string) => `${anhydre} of anhydrous caffeine and ${guarana} from the guarana extract`;
const USAGE = "Mélanger {} dose ({}, une mesure rase) dans {} d'eau fraîche. Boire {} à {} minutes avant l'entraînement.";
const usage = (n: string, g: string, ml: string, a: string, b: string) => `Mix ${n} serving (${g}, one level scoop) in ${ml} of cold water. Drink ${a} to ${b} minutes before training.`;
const USAGE_FORT = "Les premières prises, commencer par une demi-dose.";
const USAGE_FORT_EN = "The first few times, start with half a serving.";
const USAGE_FIN = "Une dose par jour maximum. Ne pas prendre dans les {} heures avant le coucher.";
const usageFin = (h: string) => `One serving a day maximum. Do not take within ${h} hours of bedtime.`;

export const HOME: Record<string, string> = {
  // la deuxième affiche du hero et la section de l'accueil : le tirage au sort « 1 an de salle »
  "le tirage au sort": "the prize draw",
  "1 an de salle": "1 year of gym",
  "offert.": "on us.",
  // l'œuf de Pâques des clés (KeysEgg) : le film du casier
  "à gagner.": "to win.",
  "Les clés de la salle : ouvrir le casier": "The gym keys: open the locker",
  "Un casier de vestiaire s'ouvre avec la clé à l'étiquette rose ; derrière la porte, une salle de sport : le pot FOOLS Pre-Workout et les clés sur un banc, le bouffon debout sous un néon rose": "A changing-room locker opens with the pink-tagged key; behind the door, a gym: the FOOLS Pre-Workout tub and the keys on a bench, the jester standing under a pink neon light",
  "Chaque pot acheté = 1 participation. Un an d'abonnement dans la salle de ton choix.": "Every tub you buy = 1 entry. A one-year membership at the gym of your choice.",
  "Je participe": "Enter the draw",
  "Voir le règlement": "See the rules",
  "Le bouffon tend le pot FOOLS Pre-Workout vers l'objectif et tient dans l'autre main un trousseau de clés à l'étiquette rose, dans une pièce blanche et vide": "The jester holds the FOOLS Pre-Workout tub out towards the camera and a keyring with a pink tag in his other hand, in an empty white room",
  "Les clés de la salle.": "The keys to the gym.",
  "1 an de salle offert.": "1 year of gym on us.",
  "Un an d'abonnement dans la salle de ton choix, pour un gagnant tiré au sort. Chaque pot acheté pendant le jeu compte pour une participation ; le pack de 2 en compte deux.": "A one-year membership at the gym of your choice, for one winner drawn at random. Every tub bought during the game counts as one entry; the 2-pack counts as two.",
  "Sur un banc de musculation, le pot FOOLS Pre-Workout et un trousseau de clés à l'étiquette rose ; le bouffon assis au bout du banc, dans une pièce blanche et vide": "On a weight bench, the FOOLS Pre-Workout tub and a keyring with a pink tag; the jester sitting at the far end of the bench, in a bare white room",
  "Scène 3D · fais-la tourner": "3D scene · drag to turn it",
  // hero
  "N°001 — PRE-WORKOUT": "N°001 — PRE-WORKOUT",
  "T'as cru": "What did you",
  "quoi ?": "expect?",
  "T'as cru quoi ?": "What did you expect?",
  "Prends ta dose": "Get your dose",
  "Voir la formule": "See the formula",
  "Complément alimentaire · Réservé aux adultes · Contient de la caféine": "Food supplement · Adults only · Contains caffeine",
  "Un bouffon musclé au masque blanc fendu d'un sourire tend un pot FOOLS noir et rose vers l'objectif, dans une salle de sport en sous-sol": "A muscular jester in a white mask split by a grin holds a black and pink FOOLS tub out towards the camera, in a basement gym",
  "le pré-workout": "the pre-workout",
  "la caféine": "the caffeine",
  "de caféine.": "of caffeine.",
  "par scoop.": "per scoop.",
  "Le bouffon au masque blanc fissuré de rose traverse d'un coup de poing un mur de papier rose ; un pot FOOLS noir et rose est posé devant lui": "The jester in a white mask cracked with pink punches through a wall of pink paper; a black and pink FOOLS tub stands in front of him",
  "Le bouffon au masque blanc fissuré de rose lève les mains comme un sorcier et fait léviter un pot FOOLS noir et rose au-dessus du sol fendu d'une salle en sous-sol": "The jester in a white mask cracked with pink raises his hands like a sorcerer and makes a black and pink FOOLS tub levitate above the cracked floor of a basement gym",
  "FOOLS Pre-Workout, le pre workout fortement dosé. ": "FOOLS Pre-Workout, the high-dose pre-workout. ",

  // carrousels (hero, slider)
  "carrousel": "carousel",
  "slide": "slide",
  "À la une": "Featured",
  "Slide précédente": "Previous slide",
  "Slide suivante": "Next slide",
  "Arrêter le défilement automatique": "Stop auto-play",
  "Relancer le défilement automatique": "Restart auto-play",
  // Le titre est peint en français dans le visuel : la légende le cite, puis le traduit.
  "« T'as cru quoi ? » peint au pinceau, en noir et rose, à côté de pots FOOLS qui volent devant des éclaboussures d'encre": "“T'as cru quoi ?” — French for “What did you expect?” — brush-painted in black and pink, next to FOOLS tubs flying in front of ink splashes",
  "Voir le produit": "See the product",
  "Acheter": "Buy now",
  "Ajouter au panier": "Add to cart",
  "Préviens-moi": "Notify me",
  "Faites tourner le pot": "Spin the tub",

  // l'offre
  "L'offre": "The offer",
  "Comment ça marche.": "How it works.",
  "Choisis ton pot": "Pick your tub",
  "Ajoute le deuxième": "Add the second one",
  "On te livre": "We deliver",
  "Choisir mes pots": "Choose my tubs",
  "1 pot": "1 tub",
  "Le pack de 2": "The 2-pack",
  "au lieu de": "instead of",
  "jours ouvrés": "working days",
  "Le deuxième pot peut être d'un autre goût.": "The second tub can be a different flavour.",
  "Livraison offerte dès": "Free shipping from",

  // les photos
  "En photo": "In photos",
  "Le pot, partout.": "The tub, everywhere.",
  "Dans le miroir": "In the mirror",
  "Au vestiaire": "In the locker room",
  "La dose": "The serving",
  "Avant la séance": "Before the session",
  "Un homme en débardeur gris se prend en photo dans le miroir d'une salle de sport, le pot FOOLS à la main.": "A man in a grey tank top takes a photo of himself in a gym mirror, the FOOLS tub in his hand.",
  "Un homme très musclé assis sur le banc d'un vestiaire ; le pot FOOLS et un shaker rouge sont posés à côté de lui.": "A very muscular man sitting on a locker room bench; the FOOLS tub and a red shaker sit next to him.",
  "Une main verse une dose de poudre rouge du pot FOOLS dans un shaker, sur un banc de musculation.": "A hand tips a serving of red powder from the FOOLS tub into a shaker, on a weight bench.",
  "Une femme en tenue de sport se prend en photo dans une salle de musculation, le pot FOOLS à la main.": "A woman in sportswear takes a photo of herself in a gym, the FOOLS tub in her hand.",

  // la dose (carte « L'essentiel », total de caféine, complexe Focus)
  "L'essentiel, par dose": "The essentials, per serving",
  "Ce qu'il y a dans une dose.": "What's in a serving.",
  "Que contient le complexe Focus ?": "What's in the Focus complex?",
  "de caféine par dose": "of caffeine per serving",
  "Le chiffre à connaître": "The number to know",
  "de L-citrulline": "of L-citrulline",
  "de bêta-alanine": "of beta-alanine",
  "de L-tyrosine": "of L-tyrosine",
  "de caféine (caféine anhydre et guarana)": "of caffeine (anhydrous caffeine and guarana)",
  "de complexe Focus": "of Focus complex",
  "Les repères pour la caféine": "Caffeine reference levels",
  [USAGE_FORT]: USAGE_FORT_EN,
  ...NAMES,

  // la FAQ : titres
  "Questions": "Questions",
  "Ce qu'on nous demande.": "What people ask us.",
  "Toutes les questions": "All the questions",
  "FAQ": "FAQ",
  "Questions fréquentes.": "Frequently asked questions.",

  // la FAQ : questions et réponses sans valeur calculée (les autres sont dans HOME_RULES)
  "Un pre workout, c'est quoi ?": "What is a pre-workout?",
  "Un complément alimentaire, le plus souvent une poudre à diluer, que l'on prend avant une séance de sport. On y trouve surtout des acides aminés (citrulline, bêta-alanine) et de la caféine. Le guide du pré-workout explique ce qu'il contient et comment lire son étiquette.":
    "A food supplement, most often a powder you mix with water, taken before a workout. It mostly contains amino acids (citrulline, beta-alanine) and caffeine. The pre-workout guide explains what's in one and how to read its label.",
  "Qu'est-ce qu'il y a dans FOOLS ?": "What's in FOOLS?",
  "FOOLS est-il compatible avec la compétition ?": "Is FOOLS OK for competition?",
  "On ne vous le garantit pas. La formule contient des stimulants (caféine, théacrine) et des extraits de plantes. Si vous êtes soumis aux contrôles antidopage, vérifiez chaque ingrédient sur la Liste des interdictions de l'Agence mondiale antidopage et le règlement de votre fédération avant d'en prendre.":
    "We can't guarantee it. The formula contains stimulants (caffeine, theacrine) and plant extracts. If you're subject to anti-doping controls, check every ingredient against the World Anti-Doping Agency's Prohibited List and your federation's rules before taking it.",
  "Quels goûts existent pour FOOLS ?": "What flavours does FOOLS come in?",
  "Un seul goût pour l'instant : fraise piquante. Le pack de 2 réunit deux pots de ce goût.":
    "Just one flavour for now: spicy strawberry. The 2-pack is two tubs of that flavour.",
  "Combien de caféine dans FOOLS, et pour qui est-ce déconseillé ?": "How much caffeine is in FOOLS, and who shouldn't take it?",
  "Quand prendre FOOLS, et combien de temps avant l'entraînement ?": "When should you take FOOLS, and how long before training?",
  "Peut-on prendre FOOLS tous les jours ?": "Can you take FOOLS every day?",
  "FOOLS contient-il de la créatine ?": "Does FOOLS contain creatine?",
  "Non. FOOLS est un pre workout sans créatine : la formule apporte de la citrulline, de la bêta-alanine, de la tyrosine, de la théanine et de la caféine. La créatine, si vous en prenez, se prend à part.":
    "No. FOOLS is a creatine-free pre-workout: the formula provides citrulline, beta-alanine, tyrosine, theanine and caffeine. Creatine, if you take it, is taken separately.",
  "FOOLS contient-il du DMAA ?": "Does FOOLS contain DMAA?",
  "Non. La formule ne contient ni DMAA (1,3-diméthylamylamine) ni DMHA. Ses stimulants sont la caféine (caféine anhydre et guarana) et la théacrine ; la liste complète, avec chaque dose, est sur la fiche du produit.":
    "No. The formula contains neither DMAA (1,3-dimethylamylamine) nor DMHA. Its stimulants are caffeine (anhydrous caffeine and guarana) and theacrine; the full list, with every amount, is on the product page.",
  "Un pre workout est-il dangereux ?": "Is a pre-workout dangerous?",
  "Peut-on prendre FOOLS à sec (dry scoop) ?": "Can you dry scoop FOOLS?",
  "Non. Le mode d'emploi est écrit sur le pot : une dose de 20 g mélangée dans 400 ml d'eau fraîche. Avaler la poudre à sec n'est pas la façon de prendre ce produit.":
    "No. The directions are printed on the tub: one 20 g serving mixed in 400 ml of cold water. Swallowing the powder dry is not how this product is taken.",
  "Pourquoi ça picote après avoir pris FOOLS ?": "Why does it tingle after taking FOOLS?",
  "La bêta-alanine peut provoquer des picotements passagers sur la peau, et la capsaïcine une sensation de chaleur. Les premières prises, commencez par une demi-dose.":
    "Beta-alanine can cause a passing tingling on the skin, and capsaicin a feeling of warmth. The first few times, start with half a serving.",
  "Qu'est-ce que FOOLS apporte à l'entraînement ?": "What does FOOLS bring to training?",
  "Quels sont les délais et tarifs de livraison ?": "What are the delivery times and shipping rates?",
  "France : 5,90 € (2–4 jours ouvrés). Belgique, Luxembourg, Allemagne, Pays-Bas, Italie, Espagne, Autriche : 8,90 € (3–6 jours ouvrés). Reste de l'Europe : 12,90 € (4–8 jours ouvrés). La livraison est offerte dès 60 € d'achat.":
    "France: €5.90 (2–4 working days). Belgium, Luxembourg, Germany, Netherlands, Italy, Spain, Austria: €8.90 (3–6 working days). Rest of Europe: €12.90 (4–8 working days). Free shipping on orders from €60.",
  "Puis-je retourner un pot ?": "Can I return a tub?",
  "Oui, sous 14 jours après réception, tant que le pot est scellé (opercule intact). Pour des raisons d'hygiène, un pot ouvert ne peut pas être repris. Écrivez-nous avec votre référence de commande.":
    "Yes, within 14 days of delivery, as long as the tub is sealed (seal intact). For hygiene reasons, an opened tub can't be taken back. Write to us with your order reference.",
  "Quels moyens de paiement acceptez-vous ?": "Which payment methods do you accept?",
  "Carte bancaire, Apple Pay et Google Pay, via Stripe. Vos données bancaires ne transitent jamais par nos serveurs.":
    "Card, Apple Pay and Google Pay, via Stripe. Your card details never pass through our servers.",
  "Où sont fabriqués les produits ?": "Where are the products made?",
  "Aux États-Unis. Les colis, eux, partent d'entrepôts situés dans l'Union européenne. Chaque lot est numéroté sur le pot (LOT 001 pour la première série) et le tableau nutritionnel est imprimé au dos.":
    "In the USA. Parcels ship from warehouses in the European Union. Every batch is numbered on the tub (LOT 001 for the first run) and the nutrition table is printed on the back.",

  // la liste d'attente (formulaire, barre du bas, réponses de lib/waitlist/actions.ts)
  "Tu es sur la liste.": "You're on the list.",
  "Ton e-mail, pour être prévenu à la sortie": "Your email, to get notified at launch",
  "toi@exemple.fr": "you@example.com",
  "Un instant…": "One sec…",
  "C'est noté. Un e-mail, le jour de la sortie.": "Got it. One email, on launch day.",
  "Un seul e-mail, le jour de la sortie.": "One email only, on launch day.", // la mention du formulaire d'une ligne (section du pot de l'accueil)
  "Cette adresse e-mail n'est pas valide.": "That email address isn't valid.",
  "Les inscriptions ne sont pas encore ouvertes.": "Sign-ups aren't open yet.",
  "L'inscription n'a pas pu être enregistrée. Réessaie dans un instant.": "We couldn't save your sign-up. Try again in a moment.",

  // l'intro rose : le faux site tout mignon (une blague, pas une promesse)
  "Fools": "Fools",
  "Nos saveurs": "Our flavours",
  "Notre histoire": "Our story",
  "Nouveau · saveur fraise bonbon": "New · strawberry candy flavour",
  "Ton pré-workout tout doux": "Your soft and sweet pre-workout",
  "Le pré-workout tout mignon qui te met de bonne humeur avant ta séance.": "The cute little pre-workout that puts you in a good mood before your session.",
  "Je craque": "I can't resist",
  "100 % douceur · 0 % prise de tête": "100% sweetness · 0% fuss",

  // 404, confirmation de commande, pied de page (les deux textes que shop.ts traduit aussi le sont ici mot pour mot)
  "Cette page n'existe pas.": "This page doesn't exist.",
  "Retour à l'accueil": "Back to home",
  "Le bouffon de face : bonnet à grelots, masque blanc craquelé au large sourire, débardeur noir, poings serrés": "The jester, facing the camera: jingle-bell cap, cracked white mask with a wide grin, black tank top, fists clenched",
  "Le bouffon applaudit, de la magnésie plein les mains, dans le sous-sol": "The jester claps, hands covered in chalk, down in the basement",
  "Rejouer la blague": "Replay the joke",
};

export const HOME_RULES: Rule[] = [
  // hero : la pastille et la ligne de dosages
  [/^(\d[\d\s,]* m?g) de caféine par dose$/, (_m, mg) => `${num(mg)} of caffeine per serving`],
  [/^(\d[\d\s,]* m?g) de caféine$/, (_m, mg) => `${num(mg)} of caffeine`],
  rule("Citrulline {}. Bêta-alanine {}. Caféine {}. Complexe Focus {}. Zéro paillettes.", (a, b, c, d) => `Citrulline ${num(a)}. Beta-alanine ${num(b)}. Caffeine ${num(c)}. Focus complex ${num(d)}. Zero glitter.`),

  // carrousels : « 1 sur 2 : le pré-workout », « Slide 2 : … »
  [/^(\d+) sur (\d+) : (.+)$/, "$1 of $2: $3"],
  [/^(\d+) sur (\d+)$/, "$1 of $2"],
  [/^Slide (\d+) : (.+)$/, "Slide $1: $2"],

  // l'offre
  rule("Un pot de {}, {} doses :", (poids, doses) => `One ${num(poids)} tub, ${doses} servings:`),
  [/^Le pack de (\d+) :$/, "The $1-pack:"],
  [/^En Europe, sous (\d+) à (\d+) jours ouvrés\.$/, "In Europe, within $1 to $2 working days."],
  rule("{} doses · {} la dose", (doses, prix) => `${doses} servings · ${prix} per serving`),

  // la dose
  [/^(\d+) doses$/, "$1 servings"],
  [/^(\d+) ingrédients$/, "$1 ingredients"],
  [/^par dose, en (\d+) ingrédients\.$/, "per serving, in $1 ingredients."],
  rule("par pot de {}", (poids) => `per ${num(poids)} tub`),
  rule(DETAIL, detail),
  rule("Contient de la caféine (environ {} par dose). Déconseillé aux enfants et aux femmes enceintes.", (mg) => `Contains caffeine (about ${num(mg)} per serving). Not recommended for children or pregnant women.`),
  rule(USAGE, usage),
  rule(USAGE_FIN, usageFin),

  // la liste d'attente
  rule("Un seul e-mail, le jour de la sortie ({}). Ton adresse ne sert à rien d'autre.", (when) => `One email only, on launch day (${enWhen(when)}). Your address is used for nothing else.`),

  // la FAQ : les questions et réponses écrites avec les valeurs de cri-formule.json
  rule(
    "Par dose de {} : {}, et un complexe Focus de {} ({}). Avec édulcorant. Le pot fait {}, soit {} doses.",
    (dose, actifs, complexe, focus, poids, doses) => `Per ${num(dose)} serving: ${list(actifs)}, and a ${num(complexe)} Focus complex (${list(focus)}). With sweetener. The tub holds ${num(poids)}, which makes ${doses} servings.`,
  ),
  rule(
    `Environ {} par dose : ${DETAIL}. C'est une dose très forte, l'équivalent de six à sept expressos, au-dessus des repères de l'Autorité européenne de sécurité des aliments pour un adulte en bonne santé (200 mg en une prise, 400 mg par jour). Une dose par jour maximum, et une demi-dose les premières prises. FOOLS est réservé à l'adulte et déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes. Ne l'associez pas à d'autres sources de caféine ou de stimulants, et demandez l'avis d'un professionnel de santé en cas d'hypertension, de trouble cardiaque ou de traitement médical.`,
    (mg, anhydre, guarana) => `About ${num(mg)} per serving: ${detail(anhydre, guarana)}. That's a very high dose, the equivalent of six to seven espressos, above the European Food Safety Authority's reference levels for a healthy adult (200 mg in a single intake, 400 mg per day). One serving a day maximum, and half a serving the first few times. FOOLS is for adults only and not recommended for children, teenagers, or pregnant or breastfeeding women. Don't combine it with other sources of caffeine or stimulants, and ask a healthcare professional for advice if you have high blood pressure, a heart condition or are on medical treatment.`,
  ),
  rule("À quoi correspondent {} de caféine ?", (mg) => `What does ${num(mg)} of caffeine amount to?`),
  rule(
    "À six ou sept expressos : un expresso apporte environ 80 mg de caféine, une dose de FOOLS environ {}. C'est plus que les deux repères de l'Autorité européenne de sécurité des aliments pour un adulte en bonne santé : 200 mg en une prise, 400 mg par jour. Une demi-dose en apporte environ 260 mg.",
    (mg) => `Six or seven espressos: one espresso has about 80 mg of caffeine, one serving of FOOLS about ${num(mg)}. That's more than both of the European Food Safety Authority's reference levels for a healthy adult: 200 mg in a single intake, 400 mg per day. Half a serving has about 260 mg.`,
  ),
  rule(
    `{} à {} minutes avant l'entraînement. ${USAGE} ${USAGE_FORT} ${USAGE_FIN}`,
    (min, max, n, g, ml, a, b, h) => `${min} to ${max} minutes before training. ${usage(n, g, ml, a, b)} ${USAGE_FORT_EN} ${usageFin(h)}`,
  ),
  rule(
    "L'étiquette fixe une dose par jour au maximum, jamais dans les 6 heures avant le coucher. Comptez aussi le café, le thé et les boissons énergisantes de la journée : une dose de FOOLS apporte déjà environ {} de caféine, plus que le repère journalier de l'EFSA (400 mg).",
    (mg) => `The label sets a maximum of one serving a day, never within 6 hours of bedtime. Count the day's coffee, tea and energy drinks too: one serving of FOOLS already has about ${num(mg)} of caffeine, more than EFSA's daily reference level (400 mg).`,
  ),
  rule(
    "Le point à surveiller est la caféine. L'EFSA retient pour un adulte en bonne santé jusqu'à 200 mg en une prise et 400 mg par jour ; FOOLS en apporte environ {} par dose, plus que les deux. Il est réservé à l'adulte, déconseillé aux enfants, aux adolescents et aux femmes enceintes ou allaitantes, et demande l'avis d'un professionnel de santé en cas d'hypertension, de trouble cardiaque ou de traitement médical.",
    (mg) => `The thing to watch is the caffeine. For a healthy adult, EFSA's reference levels are up to 200 mg in a single intake and 400 mg per day; FOOLS has about ${num(mg)} per serving, more than both. It is for adults only, not recommended for children, teenagers, or pregnant or breastfeeding women, and calls for a healthcare professional's advice if you have high blood pressure, a heart condition or are on medical treatment.`,
  ),
  rule(
    "Des ingrédients à dose connue, pas une promesse. Par dose : 8 g de citrulline, 3,2 g de bêta-alanine, 1 g de tyrosine, 400 mg de théanine, {} de caféine et un complexe Focus de {}. Aucun de ces ingrédients ne porte d'allégation de santé autorisée dans l'Union européenne : on n'écrit donc pas ce qu'ils « font ». Le détail, ligne par ligne, est sur la page La formule.",
    (mg, complexe) => `Ingredients at known amounts, not a promise. Per serving: 8 g of citrulline, 3.2 g of beta-alanine, 1 g of tyrosine, 400 mg of theanine, ${num(mg)} of caffeine and a ${num(complexe)} Focus complex. None of these ingredients carries a health claim authorised in the European Union, so we don't write what they “do”. The line-by-line detail is on The formula page.`,
  ),
];
