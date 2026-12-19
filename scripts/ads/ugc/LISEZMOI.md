# UGC avec le vrai pot (19 déc. 2026)

Ce qui a marché pour mettre le vrai pot FOOLS dans des photos de personnes faites avec Soul :

1. **Photo Soul** avec un pot simple noir mat sans étiquette, tenu ou posé (`docs/visuels/ugc-soul/sources/`).
2. **Masque** du pot (élargi, doigts exclus) : `masque.mjs <photo> <réglages.json> <masque.png> [marge] [haut]`
   (réglages du cylindre ajusté sur le pot simple, comme `docs/visuels/ugc-soul/reglages/`).
3. **Nano Banana 2.1** (Higgsfield, `nano_banana_2_1`, `is_inpaint`, 2k) : la photo, les vues du vrai pot
   (`docs/3d/bouffon/renders/`) et le masque ; il redessine le vrai produit à sa vraie forme, dans l'angle et la
   lumière de la scène. Ses fichiers se retrouvent sur le CDN par leur nom (pas Nano Banana 3).
4. **Petits textes** : l'IA écrit mal « N°001 », « CITRULLINE 8 G », « BÊTA-ALANINE 3,2 G », « CAFÉINE 520 MG ».
   Ajuster le cylindre sur SON pot (`trace-encadres.mjs` pour contrôler), puis `corrige-encadres.mjs` (mode `auto2` :
   recherche de la position et de la taille de chaque encadré sur l'image déroulée, avec une position de départ
   `centre_estime` lue sur la trace). Réglages finaux : `docs/visuels/ugc-soul/reglages-nb/`.
5. **Tons** : si l'édition a assombri toute l'image, `tons.mjs <original> <édité> <masque> <sortie>` recale les tons
   sur l'original (sans couture).
Vue très plongeante (pot ouvert vu de dessus) : les encadrés deviennent de fines bandes illisibles ; on y efface
simplement le faux texte.
