"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CartCount } from "@/components/cart/CartCount";
import { useCart } from "@/components/cart/CartProvider";
import { ANNONCE, NAV } from "@/lib/content/site";
import { TICKET } from "@/lib/content/ticket";
import { LANGS, LANG_LABEL, alternatePath } from "@/lib/i18n/core";
import { useI18n } from "@/lib/i18n/client";
import { ouvrirTicket, useTicketAttend } from "@/lib/ticket/rappel";
import { useLaunch } from "./LaunchContext";
import { Wordmark } from "./Wordmark";

/**
 * L'en-tête : la bande d'annonce qui défile, puis la navigation
 * (FOOLS · Pre-workout · Pochons · La formule · Le bouffon · Panier). Hauteur totale :
 * `--entete` (globals.css).
 * Sur ordinateur, les liens sont en ligne. Sur mobile, il reste le logo, le
 * panier et un bouton « Menu » qui déplie les liens sous la barre.
 *
 * Téléphone, avant la sortie (2026-12-23, « j'aime bien l'idée du bouton à côté du panier ») : tant qu'on ne peut
 * rien acheter, le panier vide laisse sa place à la pilule du ticket à gratter — le sourire chromé et un « 1 », le
 * ticket qui attend. Elle remplace la languette du bord gauche, qui gênait sur téléphone. Dès que la boutique ouvre,
 * ou s'il reste un article au panier, le panier revient.
 *
 * `overlay` : posée par-dessus un hero plein écran (l'accueil).
 * Elle est alors fixe et transparente en haut de page, et prend son fond dès
 * qu'on défile. Sinon elle est collante, sur le fond de la page.
 */
export function Header({ overlay = false }: { overlay?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const launch = useLaunch();
  const { count } = useCart();
  const ticket = useTicketAttend();
  const { t, tr, lp, lang } = useI18n();
  const pathname = usePathname() ?? "/";
  const nav = tr(NAV);
  // La pilule du ticket prend la place du panier (téléphone) : un ticket attend, rien à acheter, panier vide
  const pilule = ticket && !launch.open && count === 0;
  // Avant la sortie, la bande annonce la date et mène à la liste d'attente ; ensuite, l'offre.
  // « Inscris-toi » seulement si la liste d'attente peut vraiment inscrire (il lui faut la base).
  const annonce = launch.open ? tr(ANNONCE) : { text: t(launch.waitlist ? `Sortie en ${launch.when} · Inscris-toi` : `Sortie en ${launch.when}`), href: lp("/produits/pre-workout#liste") };
  // Le sélecteur de langue (2026-12-04) : la même page dans l'autre langue ; français par défaut.
  const langs = (
    <span className="flex h-10 items-center rounded-full border border-texte/30 p-[3px]" role="group" aria-label={t("Langue")}>
      {LANGS.map((l) => (
        l === lang
          ? <span key={l} aria-current="true" className="label grid h-full min-w-[2.1rem] place-items-center rounded-full bg-rose px-2 !text-[0.7rem] font-bold text-noir">{LANG_LABEL[l]}</span>
          : <Link key={l} href={alternatePath(pathname, l)} hrefLang={l} lang={l} aria-label={l === "en" ? "English" : "Français"} onClick={() => setOpen(false)} className="label grid h-full min-w-[2.1rem] place-items-center rounded-full px-2 !text-[0.7rem] text-texte/75 transition-colors hover:text-rose">{LANG_LABEL[l]}</Link>
      ))}
    </span>
  );


  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = scrolled || open || !overlay;
  return (
    <header className={`${overlay ? "fixed inset-x-0 top-0" : "sticky top-0"} entete sombre z-40 text-texte transition-colors duration-300 ${solid ? "bg-fond/90 shadow-[0_1px_0_rgb(242_240_234/0.16)] backdrop-blur" : "bg-transparent"}`}>
      {/* La bande d'annonce : le même texte répété, qui glisse en continu (à l'arrêt en mouvement réduit) */}
      <Link href={annonce.href} aria-label={annonce.text} className="block h-8 overflow-hidden bg-rose text-noir">
        <span aria-hidden className="annonce-piste flex h-full w-max items-center whitespace-nowrap">
          {Array.from({ length: 16 }, (_, i) => (
            <span key={i} className="label flex items-center font-bold">
              {annonce.text}<span className="mx-5 inline-block h-1.5 w-1.5 rounded-full bg-noir" />
            </span>
          ))}
        </span>
      </Link>
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-5 md:px-10">
        <Link href={lp("/")} aria-label={t("FOOLS — accueil")} className="flex items-center" onClick={() => setOpen(false)}><Wordmark className="h-[1.5rem] w-auto md:h-[1.65rem]" /></Link>
        <nav aria-label={t("Navigation principale")} className="hidden items-center gap-8 md:flex">
          {nav.map((n) => <Link key={n.href} href={n.href} className="label hover:text-rose">{n.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          {/* Le sélecteur de langue, toujours visible dans la barre : sur téléphone comme sur ordinateur */}
          {langs}
          {pilule && (
            // Le menu se referme d'abord : la fenêtre du ticket s'ouvre par-dessus une barre repliée
            <button type="button" onClick={() => { setOpen(false); ouvrirTicket(); }} aria-haspopup="dialog" aria-label={`${t(TICKET.tab)} — ${t(TICKET.eyebrow)}`} className="ticket-pilule-zone">
              <span className="ticket-pilule ticket-onglet-bouton btn-shine">
                {/* eslint-disable-next-line @next/next/no-img-element -- un fichier fixe, rien à optimiser */}
                <img src="/brand/sourire-chrome-480.webp" alt="" width={480} height={193} className="ticket-pilule-sourire" />
                <span aria-hidden className="ticket-pilule-un label">1</span>
              </span>
            </button>
          )}
          <CartCount className={pilule ? "max-md:hidden" : ""} />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            className="label flex h-10 items-center gap-2 rounded-full border border-texte/30 px-3 md:hidden"
          >
            <span aria-hidden className="flex w-4 flex-col gap-[3px]">
              <span className={`h-px bg-current transition-transform ${open ? "translate-y-[4px] rotate-45" : ""}`} />
              <span className={`h-px bg-current ${open ? "opacity-0" : ""}`} />
              <span className={`h-px bg-current transition-transform ${open ? "-translate-y-[4px] -rotate-45" : ""}`} />
            </span>
            <span className="max-[400px]:sr-only">{open ? t("Fermer") : t("Menu")}</span>
          </button>
        </div>
      </div>
      <nav id="menu-mobile" aria-label="Menu" hidden={!open} className="border-t bg-fond px-5 pb-6 pt-2 md:hidden">
        <ul className="divide-y">
          {nav.map((n) => (
            <li key={n.href}>
              <Link href={n.href} onClick={() => setOpen(false)} className="display flex items-center justify-between py-4 text-[1.75rem] hover:text-rose">
                {n.label}<span aria-hidden className="text-rose">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
