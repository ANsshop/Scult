# La nouvelle tête du bouffon (2026-12-08)

Demande : « il faut qu'on revoie la tête du fou », d'après l'image de référence `docs/ads/cctv/refs/reference-plan7.png`
(le visage craquelé, une fissure remplie de liquide rose). Réponses de l'utilisateur en cours de route :
« la tête fait trop IA, change de modèle » (les essais GPT Image), puis « c'est catastrophique » sur les images où tout le
corps avait été refait (corps en céramique, vêtements retirés). Décision retenue : **seule la tête change**.

Méthode (aucune autre partie de l'image n'est touchée) :

1. `1-decoupe.mjs` découpe un carré autour de la tête dans chaque image du site (`zones.json`) et l'agrandit à 2048 px.
2. `2-masque.mjs` fait le masque d'édition : une ellipse sur le visage, moins le pot s'il passe devant.
3. Édition par masque sur Higgsfield, modèle **Nano Banana 3** (2k), avec l'image de référence : `tetes/`.
4. `3-repose.mjs` remet la tête dans l'image d'origine, fondue sur les bords du masque : `finales/`.

`node scripts/fou-tete-apercu.mjs docs/3d/mascotte/tete/finales docs/3d/mascotte/tete/zones.json` fabrique les images
de la page de travail `/apercu/fou` (avant / après, fiche de la tête).

**Validée le 2026-12-08 (« parfait ») et mise en place** : `finales/*.jpg` copiées dans `docs/refonte-bouffon/sources/`,
puis `npm run images:bouffon` (images du site, image de partage), `node scripts/emails-images.mjs <images du pot>`
(bannières des e-mails) et `node scripts/tirage-boucle.mjs <pot> <casiers>` (vidéo de la section du tirage).

Gardent encore l'ancienne tête : le dessin de l'étiquette du pot (modèle 3D), `bouffon-face` (page 404),
`bouffon-applaudit` (confirmation de commande), les créas de `/apercu/ads` et les vidéos TikTok de `public/ads/`.
