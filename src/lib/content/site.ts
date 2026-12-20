/**
 * Tous les textes de la DA « bouffon » : l'intro rose, le hero dark, la
 * navigation, le bandeau de la fiche produit, le slider de l'accueil, la 404,
 * la page de confirmation. Un seul fichier : on change un texte ici,
 * sans ouvrir un composant.
 *
 * ⚠ Tout est provisoire (voir ASSUMPTIONS.md). Les textes passent par
 * scripts/gate.sh comme le reste du site : aucune promesse d'effet.
 * `TODO` = texte à fournir ; il s'afficherait tel quel sur le site, exprès.
 */
import FORMULE from "./cri-formule.json";
import { shortAmount } from "./formula";

/** La dose d'un actif telle qu'elle s'écrit sur le site : « 8 000 mg » → « 8 g ». */
const dose = (nom: string) => shortAmount(FORMULE.actifs.find((a) => a.nom === nom)?.quantite ?? "TODO");

/**
 * La ligne de dosages du hero. Une seule source de vérité : cri-formule.json,
 * la même que la fiche produit, la FAQ et l'avertissement caféine. Quand la
 * formule change là-bas, cette ligne suit.
 */
const DOSAGES = `Citrulline ${dose("L-citrulline")}. Bêta-alanine ${dose("Bêta-alanine")}. Caféine ${FORMULE.cafeineTotale}. ${FORMULE.complexe.nom} ${FORMULE.complexe.quantite}.`;

/** Phase rose : le faux site. Décor pur — jamais lu par un lecteur d'écran, jamais indexé. */
export const INTRO = {
  nav: ["Fools", "Boutique", "Nos saveurs", "Notre histoire", "Panier"],
  badge: "Nouveau · saveur fraise bonbon",
  // TODO titre à valider : le brief disait « Ton boost tout doux », que scripts/gate.sh refuse (« boost »).
  title: "Ton pré-workout tout doux",
  text: "Le pré-workout tout mignon qui te met de bonne humeur avant ta séance.",
  button: "Je craque",
  line: "100 % douceur · 0 % prise de tête",
};

/**
 * La bande qui défile au-dessus de la navigation, sur toutes les pages.
 * ⚠ Le chiffre n'est pas calculé : il correspond au prix actuel du pack de 2
 * (83,30 € au lieu de 98 €, soit 14,70 € de moins sur un deuxième pot à 49 €).
 * Si le prix du pack change dans le catalogue, changer ce texte.
 */
export const ANNONCE = { text: "−30 % sur le deuxième pot", href: "/produits/pre-workout" };

/** Navigation du vrai site. Le panier est le bouton du tiroir, à droite. */
export const NAV = [
  { label: "Pre-workout", href: "/produits/pre-workout" },
  { label: "Pochons", href: "/produits/pochons" },
  { label: "La formule", href: "/produits/pre-workout#formule" },
  { label: "Le bouffon", href: "/#bouffon" },
];

/** Hero dark de l'accueil. */
export const HERO = {
  eyebrow: "N°001 — PRE-WORKOUT",
  /** La pastille rose du hero : le total de caféine, mis en évidence (demandé le 2026-12-04). */
  badge: `${FORMULE.cafeineTotale} de caféine par dose`,
  /** Le H1 : `accent` est la partie en rose. */
  title: { main: "T'as cru", accent: "quoi ?" },
  text: `${DOSAGES} Zéro paillettes.`,
  cta: { label: "Prends ta dose", href: "/produits/pre-workout" },
  secondary: { label: "Voir la formule", href: "/produits/pre-workout#formule" },
  legal: "Complément alimentaire · Réservé aux adultes · Contient de la caféine",
  /** L'image de cette affiche depuis le 2026-12-20 : « La déchirure » (voir Hero). */
  alt: "Le bouffon au masque blanc fissuré de rose traverse d'un coup de poing un mur de papier rose ; un pot FOOLS noir et rose est posé devant lui",
};

/**
 * Le titre de la PREMIÈRE affiche du hero (2026-12-20 : « dans le hero, la phrase "520 mg de caféine par scoop" doit
 * être LA phrase mise en avant en tout premier »). Une dose = une mesure rase (cri-formule.json, « usage »), donc la
 * caféine d'une dose est celle d'un scoop. `HERO.title` reste le slogan « T'as cru quoi ? » : il passe sur la deuxième
 * affiche et sert aussi aux e-mails et à la fiche produit.
 */
export const HERO_TITRE_PREMIER = { main: `${FORMULE.cafeineTotale} de caféine`, accent: "par scoop." };

/** L'image de la deuxième affiche du hero, « La lévitation » (2026-12-20, propositions retenues sur /apercu/hero). */
export const HERO_LEVITATION_ALT = "Le bouffon au masque blanc fissuré de rose lève les mains comme un sorcier et fait léviter un pot FOOLS noir et rose au-dessus du sol fendu d'une salle en sous-sol";

/**
 * La deuxième affiche du hero : le tirage au sort « 1 an de salle » (demandée le 2026-12-04). Le bouffon y tend les
 * clés de la salle. Elle disparaît quand le jeu est fini (voir Hero). Les chiffres du jeu sont dans tirage.ts.
 */
export const HERO_TIRAGE = {
  badge: "Tirage au sort",
  title: { main: "1 an de salle", accent: "offert." },
  text: "Chaque pot acheté = 1 participation. Un an d'abonnement dans la salle de ton choix.",
  cta: { label: "Je participe", href: "/produits/pre-workout#tirage" },
  secondary: { label: "Voir le règlement", href: "/jeu#salle" },
  alt: "Le bouffon tend le pot FOOLS Pre-Workout vers l'objectif et tient dans l'autre main un trousseau de clés à l'étiquette rose, dans une pièce blanche et vide",
  /** L'œuf de Pâques : un clic sur les clés ouvre le film du casier (KeysEgg), puis ce texte. */
  egg: {
    label: "Les clés de la salle : ouvrir le casier",
    title: { main: "1 an de salle", accent: "à gagner." },
    close: "Fermer",
    alt: "Un casier de vestiaire s'ouvre avec la clé à l'étiquette rose ; derrière la porte, une salle de sport : le pot FOOLS Pre-Workout et les clés sur un banc, le bouffon debout sous un néon rose",
  },
};

/** La section du tirage au sort sur l'accueil : l'image de la scène du tirage (le pot, les clés, le bouffon), à côté de l'encart du jeu. */
export const TIRAGE_SECTION = {
  eyebrow: "Tirage au sort",
  /** Le titre de la section : « 1 an de salle offert » (demandé le 2026-12-20 ; avant : « Les clés de la salle. »). */
  heading: "1 an de salle offert.",
  text: "Un an d'abonnement dans la salle de ton choix, pour un gagnant tiré au sort. Chaque pot acheté pendant le jeu compte pour une participation ; le pack de 2 en compte deux.",
  cta: { label: "Voir le produit", href: "/produits/pre-workout" },
  alt: "Sur un banc de musculation, le pot FOOLS Pre-Workout et un trousseau de clés à l'étiquette rose ; le bouffon assis au bout du banc, dans une pièce blanche et vide",
};

/**
 * La section « Complexe Focus », en bas de la fiche produit. Le nom du
 * complexe, son poids et ses ingrédients viennent de cri-formule.json ; ici,
 * seulement les textes autour.
 * `glosses` : ce qu'est chaque ingrédient, en clair — son identité, jamais un
 * effet (règlement 1924/2006, scripts/gate.sh). La clé est le nom exact de
 * l'étiquette ; un ingrédient sans entrée n'affiche que son nom.
 * ⚠ Provisoire, à faire relire avec l'étiquetage.
 */
export const FOCUS = {
  /** Le titre du volet (fiche) et de la carte (accueil), façon « Que contient… ? ». */
  question: "Que contient le complexe Focus ?",
  /** Depuis la recette du 2026-12-03, chaque ingrédient du complexe a sa dose. */
  note: "Chaque ingrédient est donné avec sa dose.",
  glosses: {
    "DMAE bitartrate": "Diméthylaminoéthanol, sous forme de bitartrate.",
    "Hericium erinaceus (lion's mane)": "Un champignon, la « crinière de lion ».",
    "Extrait de genévrier 10:1": "Baies de genévrier, extrait concentré dix fois.",
    "Mucuna pruriens (L-DOPA 99 %)": "Le pois mascate, extrait titré en L-DOPA.",
    "Huperzia serrata (huperzine A 1 %)": "Un lycopode, extrait titré en huperzine A.",
  },
};

/**
 * Le slider de l'accueil (ancre #bouffon), sous le hero. Une
 * slide = un visuel plein cadre, dont le titre est peint dans l'image (d'où
 * l'`alt`), et un bouton vers la fiche (le bouton d'ajout au panier est posé à côté par Slider). `pot` place le pot 3D par-dessus le pot central du
 * visuel : centre et largeur en % de l'image, inclinaison, angle de vue.
 * Pour ajouter une slide : un visuel dans scripts/bouffon-images.mjs, une entrée ici.
 */
export const SLIDES = [
  {
    id: "pots",
    image: "slide-pots" as const,
    alt: "« T'as cru quoi ? » peint au pinceau, en noir et rose, à côté de pots FOOLS qui volent devant des éclaboussures d'encre",
    cta: { label: "Voir le produit", href: "/produits/pre-workout" },
    pot: { x: 66, y: 51.9, width: 45.5, tilt: -8, orbit: "8deg 72deg 135%" },
  },
];

/** La carte « L'essentiel » (fiche produit, accueil) : les chiffres clés d'une dose, en liste. */
export const KEY_FACTS = {
  title: "L'essentiel, par dose",
  eyebrow: "La formule",
  heading: "Ce qu'il y a dans une dose.",
  link: "Que contient le complexe Focus ?",
  cta: { label: "Voir le produit", href: "/produits/pre-workout" },
  /** Le total de caféine, en très grand, en tête de la section (accueil). */
  cafeine: { label: "de caféine par dose", eyebrow: "Le chiffre à connaître" },
};

/**
 * L'architecture « page de vente », reprise d'Arntreal (arntreal.com) le 2026-12-03 : l'offre expliquée en
 * trois étapes numérotées, une fiche produit déroulée en sections sous le bloc d'achat (plus de volets à
 * ouvrir), et l'offre rappelée en bas de page, avec un bouton qui ramène au bloc d'achat.
 * Ce qu'on n'a PAS repris, parce qu'on ne l'a pas : avis de clients, nombre de ventes, stock qui fond,
 * compte à rebours, tableau de comparaison avec d'autres marques. Ici, des faits : prix, poids, doses.
 * Les prix et le seuil de livraison ne sont pas écrits ici : ils viennent du catalogue et de lib/shipping.
 */
export const OFFRE = {
  eyebrow: "L'offre",
  cta: "Choisir mes pots",
  recap: { eyebrow: "L'offre", single: "1 pot", pack: "Le pack de 2" },
};

/** Les sections de la fiche produit, dans l'ordre de la page ; `tab` est le libellé dans la barre d'onglets. */
export const FICHE = {
  pitch: { tags: ["Pot de {poids}", "{doses} doses", "Goût {gout}"] },
  formule: { id: "formule", tab: "Formule", eyebrow: "La formule", heading: "Ce qu'il y a dans une dose." },
  usage: {
    id: "utilisation", tab: "Utilisation", eyebrow: "Le mode d'emploi", heading: "Comment le prendre.",
    steps: ["Mélange", "Commence par une demi-dose", "Une dose par jour"],
    precautions: "Précautions d'emploi",
    ingredients: "Ingrédients",
  },
  videos: { id: "videos", tab: "Vidéos" },
  service: {
    id: "livraison", tab: "Livraison", eyebrow: "Le service", heading: "Livraison, retours, fabrication.",
    cards: [
      { title: "Livraison", question: "Quels sont les délais et tarifs de livraison ?" },
      { title: "Retours", question: "Puis-je retourner un pot ?" },
      { title: "Fabrication", question: "Où sont fabriqués les produits ?" },
    ],
  },
  autre: { eyebrow: "Aussi chez FOOLS", cta: "Voir les pochons" },
};

/** La mascotte de face (page 404). */
export const BOUFFON = {
  alt: "Le bouffon de face : bonnet à grelots, masque blanc craquelé au large sourire, débardeur noir, poings serrés",
};

/** Page 404. */
export const NOT_FOUND = {
  title: "T'as cru quoi ?",
  text: "Cette page n'existe pas.",
  link: "Retour à l'accueil",
  alt: BOUFFON.alt,
};

/** Page de confirmation de commande : la légende de l'image. */
export const MERCI = {
  alt: "Le bouffon applaudit, de la magnésie plein les mains, dans le sous-sol",
};

/** Pied de page. */
export const FOOTER = {
  signature: "T'as cru quoi ?",
  replay: "Rejouer la blague",
};
