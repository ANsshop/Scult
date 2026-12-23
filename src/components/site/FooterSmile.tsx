"use client";

import { TICKET } from "@/lib/content/ticket";
import { useI18n } from "@/lib/i18n/client";
import { ouvrirTicket, useTicketAttend } from "@/lib/ticket/rappel";
import { CLIP_BAS, CLIP_HAUT, MORSURE } from "./ScratchTicket";
import s from "./footer-sourire.module.css";

/* Repère de l'image du sourire : 921 × 370 (ScratchTicket.tsx). */
const W = 921, H = 370;
/** Ce que les mâchoires s'écartent pour tenir la bande, en unités de l'image. */
const ECART = 70;
/** La bande suit la ligne de morsure, au milieu de l'écart. */
const TRAIT = `M${MORSURE.map(([x, y]) => `${x},${y + ECART / 2}`).join(" L")}`;
const SOURIRE = { src: "/brand/sourire-chrome.webp", srcSet: "/brand/sourire-chrome-480.webp 480w, /brand/sourire-chrome.webp 921w", width: W, height: H, alt: "" };

/**
 * Le grand sourire tout en bas du pied de page (2026-12-20, « dans le footer tout en bas on peut rajouter le sourire
 * en grand ») : une image fixe, sans le reflet animé du petit sourire — agrandi, il ferait ramer un téléphone. Pleine
 * largeur sur téléphone ; sur ordinateur, sa largeur d'origine, pour rester net.
 *
 * Sur téléphone, tant qu'un ticket à gratter attend (2026-12-23, « j'aime bien l'idée du footer ») : la bouche
 * s'ouvre en deux mâchoires et tient la bande blanche « GRATTE ICI » entre ses dents — la scène de la fenêtre du
 * ticket, en fin de page. On la touche, le ticket s'ouvre. C'est, avec la pilule de l'en-tête, ce qui remplace la
 * languette du bord gauche, qui gênait sur téléphone (lib/ticket/rappel.ts). Immobile, aucune animation ; le bloc
 * grandit vers le bas, en toute fin de page : rien ne bouge au-dessus. Sur ordinateur, et sans ticket : le sourire seul.
 */
export function FooterSmile() {
  const attend = useTicketAttend();
  const { tr, lang } = useI18n();
  const ticket = tr(TICKET);
  return (
    <div className="mt-12 md:mt-20">
      <div aria-hidden className={attend ? "max-md:hidden" : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- deux fichiers fixes, rien à optimiser */}
        <img {...SOURIRE} sizes="(min-width: 1024px) 921px, 100vw" loading="lazy" decoding="async" className="mx-auto block h-auto w-full max-w-[921px]" />
      </div>
      {attend && (
        <button type="button" onClick={ouvrirTicket} aria-haspopup="dialog" className={s.pied}>
          <span className="sr-only">{`${ticket.eyebrow}. ${ticket.title[0]} ${ticket.title[1]}`}</span>
          <span aria-hidden className={s.bouche}>
            {/* La bande, sous les dents : un trait épais le long de la morsure, le mot écrit dessus */}
            <svg viewBox={`0 0 ${W} ${H + ECART}`}>
              <path id="pied-ticket-bande" d={TRAIT} fill="none" stroke="#f2f0ea" strokeWidth="118" strokeLinejoin="round" />
              <text className="affiche" style={{ fontSize: 86 }} fill="#070707" dy="28">
                <textPath href="#pied-ticket-bande" startOffset="50%" textAnchor="middle">{ticket.scratch.toLocaleUpperCase(lang)}</textPath>
              </text>
            </svg>
            {/* Les deux mâchoires : la même image, découpée le long de la morsure */}
            <span style={{ clipPath: CLIP_HAUT }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- deux fichiers fixes, rien à optimiser */}
              <img {...SOURIRE} sizes="100vw" loading="lazy" decoding="async" />
            </span>
            <span className={s.bas} style={{ clipPath: CLIP_BAS }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- deux fichiers fixes, rien à optimiser */}
              <img {...SOURIRE} sizes="100vw" loading="lazy" decoding="async" />
            </span>
          </span>
          <span aria-hidden className={s.mots}>
            <span className="label">{ticket.eyebrow}</span>
            <span className="affiche">{ticket.title[0]} <span>{ticket.title[1]}</span></span>
          </span>
        </button>
      )}
    </div>
  );
}
