"use client";

import { useLayoutEffect } from "react";

/**
 * Le mouvement au défilement de l'accueil, sous le hero (2026-12-20 : « même au défilement, j'aimerais qu'il y ait
 * du dynamisme »). Un seul composant, posé une fois dans la page, qui ne rend rien et n'écrit que dans le DOM :
 *  - `data-reveal` : l'élément apparaît en entrant à l'écran (variantes dans app/mouvement.css). Ceux qui sont
 *    encore sous l'écran au montage reçoivent `data-attente`, retiré à leur entrée. Le masquage n'existe que sous
 *    la classe `mv` de <html>, posée ici, et seulement sur `data-attente` : sans JS, tout est visible.
 *  - `data-compte` : le chiffre (« 520 mg », « 3,2 g ») compte de 0 jusqu'à lui en apparaissant. Le serveur
 *    écrit la valeur finale ; on ne fait que la rejouer, puis on remet le texte d'origine tel quel.
 *  - `data-profondeur="N"` : l'élément glisse de ±N px avec le défilement (profondeur), en requestAnimationFrame,
 *    sur la propriété `translate` (les apparitions, elles, utilisent `transform` : les deux s'additionnent).
 *    `data-profondeur-ecran="md"` : seulement sur ordinateur (sur téléphone, le rail des vidéos glisse au doigt).
 * Mouvement réduit : rien de tout ça, la page reste immobile et entière.
 * Hors de l'accueil, les mêmes composants portent ces attributs sans ce composant : ils restent simplement visibles.
 */
const CLASSE = "mv";
const DUREE_COMPTE = 1100;

/** « 3 200 mg », « 3,2 g », « 30 doses » : le premier nombre du texte, et de quoi le réécrire au même format. */
const NOMBRE = /\d{1,3}(?:[\s  ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/;

function preparerCompte(noeud: Text) {
  const texte = noeud.nodeValue ?? "";
  const m = texte.match(NOMBRE);
  if (!m || m.index === undefined) return null;
  const brut = m[0];
  const groupe = brut.match(/[\s  ]/)?.[0] ?? "";
  const sep = brut.match(/[.,](\d+)$/);
  const decimales = sep ? sep[1].length : 0;
  const virgule = sep ? brut.charAt(brut.length - decimales - 1) : ",";
  const valeur = Number(brut.replace(/[\s  ]/g, "").replace(",", "."));
  const avant = texte.slice(0, m.index);
  const apres = texte.slice(m.index + brut.length);
  const ecrire = (n: number) => {
    const [ent, dec] = n.toFixed(decimales).split(".");
    const entier = groupe ? ent.replace(/\B(?=(\d{3})+(?!\d))/g, groupe) : ent;
    return avant + entier + (dec ? virgule + dec : "") + apres;
  };
  return { texte, valeur, ecrire };
}

function compter(el: HTMLElement) {
  // On réécrit le nœud texte que React a posé, sans le remplacer : React le retrouve intact.
  const noeud = el.firstChild;
  if (el.childNodes.length !== 1 || !(noeud instanceof Text)) return;
  const c = preparerCompte(noeud);
  if (!c || c.valeur === 0) return;
  // La largeur finale est réservée : « 0 mg » ne doit pas faire bouger ce qui suit.
  const largeur = el.getBoundingClientRect().width;
  el.style.display = getComputedStyle(el).display === "inline" ? "inline-block" : el.style.display;
  el.style.minWidth = `${largeur}px`;
  const debut = performance.now();
  const pas = (now: number) => {
    const t = Math.min(1, (now - debut) / DUREE_COMPTE);
    const e = 1 - (1 - t) ** 3;
    if (t < 1) {
      noeud.nodeValue = c.ecrire(c.valeur * e);
      requestAnimationFrame(pas);
    } else {
      noeud.nodeValue = c.texte;
      el.style.minWidth = "";
      el.style.display = "";
    }
  };
  noeud.nodeValue = c.ecrire(0);
  requestAnimationFrame(pas);
}

export function Mouvement() {
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const haut = window.innerHeight;
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal], [data-compte]"));

    // Seuls les éléments encore à venir reçoivent `data-attente`, et le CSS ne cache que ceux-là : ce qui est déjà
    // à l'écran (ou au-dessus, après un retour en arrière) ne disparaît jamais, et un élément que ce composant
    // n'a pas vu au montage (section ajoutée plus tard) reste simplement visible.
    const restants: HTMLElement[] = [];
    for (const el of elements) {
      if (el.getBoundingClientRect().top >= haut * 0.92) {
        el.dataset.attente = "";
        restants.push(el);
      }
    }
    html.classList.add(CLASSE);

    const montrer = (el: HTMLElement) => {
      delete el.dataset.attente;
      if (el.hasAttribute("data-compte")) compter(el);
      io.unobserve(el);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) montrer(entry.target as HTMLElement);
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    restants.forEach((el) => io.observe(el));

    // Le clavier : un élément qui prend le focus se montre tout de suite, même arrêté dans les 8 % du bas, avec
    // tous ses parents encore cachés (le tirage est une section qui apparaît, et ses textes aussi).
    const surFocus = (e: FocusEvent) => {
      let el = (e.target as Element | null)?.closest<HTMLElement>("[data-attente]");
      while (el) {
        montrer(el);
        el = el.parentElement?.closest<HTMLElement>("[data-attente]");
      }
    };
    document.addEventListener("focusin", surFocus);

    // La profondeur : un seul calcul par image, seulement quand la page a bougé.
    const profonds = Array.from(document.querySelectorAll<HTMLElement>("[data-profondeur]"));
    const ordi = window.matchMedia("(min-width: 768px)");
    // Le décalage posé à l'image précédente, retiré de la mesure : sinon l'élément mesure sa propre position
    // déjà déplacée et l'effet oscille.
    const decal = new Map<HTMLElement, number>();
    let frame = 0;
    const placer = () => {
      frame = 0;
      const h = window.innerHeight;
      const facteur = ordi.matches ? 1 : 0.5;
      // Deux passes (tout lire, puis tout écrire) : le navigateur ne recalcule les styles qu'une fois par image.
      const ecritures: [HTMLElement, number][] = [];
      for (const el of profonds) {
        if (el.dataset.profondeurEcran === "md" && !ordi.matches) {
          ecritures.push([el, 0]);
          continue;
        }
        const r = el.getBoundingClientRect();
        const top = r.top - (decal.get(el) ?? 0);
        if (top + r.height < -200 || top > h + 200) continue;
        // -1 quand le centre de l'élément est en bas de l'écran, 1 en haut ; 0 au milieu, là où il est à sa place.
        // N positif : l'élément descend quand la page monte, il va donc moins vite qu'elle.
        const p = Math.max(-1, Math.min(1, (h / 2 - (top + r.height / 2)) / h));
        ecritures.push([el, p * Number(el.dataset.profondeur) * facteur]);
      }
      for (const [el, y] of ecritures) {
        decal.set(el, y);
        el.style.translate = y ? `0 ${y.toFixed(1)}px` : "";
      }
    };
    const demander = () => {
      if (!frame) frame = requestAnimationFrame(placer);
    };
    if (profonds.length) {
      placer();
      window.addEventListener("scroll", demander, { passive: true });
      window.addEventListener("resize", demander);
    }

    return () => {
      io.disconnect();
      document.removeEventListener("focusin", surFocus);
      restants.forEach((el) => delete el.dataset.attente);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", demander);
      profonds.forEach((el) => (el.style.translate = ""));
      decal.clear();
      // Enlevée dans la même mise à jour que le départ de la page : la page suivante n'a jamais rien de caché.
      html.classList.remove(CLASSE);
    };
  }, []);
  return null;
}
