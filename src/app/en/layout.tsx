/**
 * Les pages anglaises (2026-12-04). Le gabarit du site déclare la page en français (`<html lang="fr">`) : tout ce
 * qui est sous /en est donc enveloppé ici dans un bloc `lang="en"`, que les lecteurs d'écran et les navigateurs
 * lisent comme tel. `contents` : le bloc n'existe pas pour la mise en page.
 * Chaque page de ce dossier commence par `setLang("en")` puis affiche la page française correspondante, dont les
 * textes passent par le dictionnaire (lib/i18n).
 */
export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <div lang="en" className="contents">{children}</div>;
}
