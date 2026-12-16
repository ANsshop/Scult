/**
 * Les plateformes d'un partenaire (influenceur, salle, média) : la même liste dans l'admin (fiche d'un partenaire)
 * et sur le formulaire public de la page /affiliation. Sans dépendance : lisible côté navigateur.
 */
export const PLATFORMS = [["tiktok", "TikTok"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["snapchat", "Snapchat"], ["twitch", "Twitch"], ["salle", "Salle de sport"], ["autre", "Autre"]] as const;
export const platformLabel = (id: string) => PLATFORMS.find(([k]) => k === id)?.[1] ?? id;

/**
 * Les textes des pages /b2b et /affiliation (2026-12-16, « rajoute une page B2B et programme d'affiliation »).
 * Rien n'y est chiffré : ni tarif professionnel, ni minimum de commande, ni taux de commission — il ne les a pas
 * donnés, ils sont donc envoyés en réponse à la demande, et la page le dit. Aucune allégation : des faits (le pot,
 * ses doses, d'où il vient) et le fonctionnement réel du suivi (un lien `?ref=`, un code promo : store/partners.ts).
 */
export const B2B = {
  path: "/b2b",
  // 2026-12-16, sa précision : « quand je dis B2B, les revendeurs sur internet » — le produit ne se vend ni en magasin
  // ni en salle. La page ne s'adresse donc qu'à qui revend en ligne.
  eyebrow: "Revendeurs en ligne",
  title: { main: "FOOLS,", accent: "sur votre site." },
  seo: { title: "Revendeurs en ligne : vendre FOOLS Pre-Workout sur votre site (B2B)", description: "Vous vendez de la nutrition sportive sur internet ? Proposez FOOLS Pre-Workout sur votre site. Envoyez votre demande, nos conditions pour les revendeurs vous sont envoyées par e-mail." },
  intro: "Vous vendez de la nutrition sportive sur internet et vous voulez proposer FOOLS Pre-Workout sur votre site ? Envoyez-nous votre demande, nous vous répondons par e-mail.",
  who: [
    ["Boutiques en ligne", "Vous vendez sur votre propre site."],
    ["En ligne uniquement", "FOOLS ne se vend ni en magasin ni en salle : la revente se fait sur internet."],
  ],
  steps: [
    ["Votre demande", "Dites-nous qui vous êtes et sur quel site vous vendez, avec le formulaire ci-dessous."],
    ["Nos conditions", "Nous vous envoyons par e-mail nos conditions pour les revendeurs : tarifs, quantités, livraison. Elles ne sont pas publiées sur le site."],
    ["Votre commande", "Si elles vous conviennent, nous organisons la première commande avec vous."],
  ],
  form: { title: "Votre demande", note: "Vos coordonnées servent à vous répondre, et à rien d'autre." },
};

export const AFFILIATION = {
  path: "/affiliation",
  eyebrow: "Programme d'affiliation",
  title: { main: "Ton lien.", accent: "Ton code." },
  seo: { title: "Programme d'affiliation FOOLS : ton lien, ton code promo", description: "Tu parles de FOOLS Pre-Workout à ta communauté ? Demande ton lien et ton code promo personnels : les commandes passées avec eux te sont attribuées." },
  intro: "Tu parles de FOOLS à ta communauté ? Demande ton lien et ton code promo personnels : chaque commande passée avec eux t'est attribuée.",
  steps: [
    ["Ta demande", "Dis-nous qui tu es et où tu publies, avec le formulaire ci-dessous."],
    ["Ton lien et ton code", "Si ta demande est acceptée, tu reçois un lien personnel vers le site et un code promo à ton nom."],
    ["Tes commandes", "Une commande passée avec ton code t'est attribuée. Une commande passée depuis ton lien aussi. Le plus sûr reste le code : il suit l'acheteur même s'il revient un autre jour."],
    ["Ta commission", "Son montant et son versement te sont précisés par e-mail quand ta demande est acceptée."],
  ],
  rules: {
    title: "Deux règles",
    items: [
      "Pas de promesse de santé ou de performance dans tes contenus. FOOLS donne des doses, pas des promesses : fais pareil.",
      "Tes publications doivent indiquer qu'il s'agit d'une collaboration commerciale.",
    ],
  },
  form: { title: "Ta demande", note: "Tes coordonnées servent à te répondre, et à rien d'autre." },
};
