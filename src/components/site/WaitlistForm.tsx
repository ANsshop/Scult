"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/client";
import { currentVisit, storedArrival } from "@/lib/track/session";
import { joinWaitlistAction, type WaitlistState } from "@/lib/waitlist/actions";

/**
 * Le formulaire de la liste d'attente : une adresse e-mail, un bouton. Avant
 * la sortie, il tient la place du bloc d'achat sur la fiche produit.
 *
 * `compact` : la version d'une ligne, pour la section du pot de l'accueil (DosePot.tsx, 2026-12-22 : « comme le
 * produit n'est pas encore disponible, au lieu d'un seul bouton "Voir le produit", un formulaire d'e-mail pour
 * avertir quand il sera dispo »). Le champ et le bouton côte à côte, à la hauteur des boutons d'achat qu'ils
 * remplacent, une seule ligne de mention dessous ; l'inscription faite, le mot de confirmation prend la même place
 * (rien ne bouge autour). Sur ordinateur, dans une colonne étroite, le bouton passe sous le champ. L'alignement du
 * texte vient du bloc qui le reçoit.
 *
 * Avec l'adresse part la provenance de la visite (celle de la mesure
 * d'audience, Suivi.tsx : « tiktok », « instagram », « direct »…) : l'admin
 * dit ainsi d'où viennent les inscrits. `site` est un piège à robots : un
 * champ invisible, qu'un visiteur ne remplit jamais.
 *
 * Langue (lib/i18n) : l'action répond en français ; son message est traduit ici, à l'affichage.
 */
export function WaitlistForm({ when, className = "", compact = false }: { when: string; className?: string; compact?: boolean }) {
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlistAction, null);
  const [from, setFrom] = useState({ source: "", device: "" });
  // L'adresse du dernier envoi. Après une adresse refusée, React remet le formulaire à ses valeurs de départ : le
  // champ se vidait, et il fallait tout retaper pour corriger une lettre. Elle devient donc la valeur de départ du
  // champ. Le champ reste libre (React ne tient pas sa valeur) : ce qu'on tape avant que la page soit réveillée —
  // téléphone lent — reste en place ; un champ tenu par React effaçait cette saisie au réveil (WebKit, 2026-12-22).
  const [sent, setSent] = useState("");
  const keep = (e: FormEvent<HTMLFormElement>) => setSent(String(new FormData(e.currentTarget).get("email") ?? ""));
  const { t, lp, lang } = useI18n();
  const id = useId();

  useEffect(() => {
    // La provenance notée par la mesure d'audience (lib/track/session.ts) ; sur la page d'arrivée, ce formulaire peut
    // s'afficher avant elle : `currentVisit()` la calcule alors. Vide si le navigateur refuse le suivi.
    const source = (storedArrival() ?? currentVisit())?.source ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture one-shot du navigateur
    setFrom({ source, device: window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop" });
  }, []);

  const hidden = (
    <>
      <input type="hidden" name="source" value={from.source} />
      <input type="hidden" name="device" value={from.device} />
      {/* Piège à robots : hors de l'écran, hors de la tabulation, ignoré des lecteurs d'écran */}
      <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[200vw] h-0 w-0 opacity-0" />
    </>
  );
  // La page de confidentialité n'existe qu'en français : en anglais, le lien le dit (« (FR) », comme dans le pied de page)
  const privacy = <Link href={lp("/confidentialite")} className="underline underline-offset-4 hover:text-rose">{t("Confidentialité")}{lang === "en" && " (FR)"}</Link>;

  if (compact) {
    const error = state && !state.ok ? t(state.message) : "";
    // Le bloc mesure sa propre largeur (`@container`) : sur ordinateur, sous 20,5 rem, le champ et le bouton ne
    // tiennent plus côte à côte et s'empilent. La confirmation reprend dans chaque cas la hauteur du formulaire.
    const ligne = "mt-[0.3rem] text-[0.68rem] leading-[1.2] md:mt-2 md:text-[0.75rem]";
    return (
      <div className={`@container ${className}`}>
        {state?.ok ? (
          <p role="status" className="flex min-h-[3.85rem] flex-col justify-center rounded-chip border border-rose bg-white px-4 py-2 md:min-h-[4.4rem] md:@max-[20.5rem]:min-h-[7.9rem]">
            <strong className="display block text-[1.05rem] leading-none md:text-[1.2rem]">{t("Tu es sur la liste.")}</strong>
            <span className="mt-1.5 block text-[0.72rem] leading-tight text-doux md:text-[0.8rem]">{t(state.message)}</span>
          </p>
        ) : (
          <form action={action} onSubmit={keep} noValidate>
            <label htmlFor={`${id}-email`} className="sr-only">{t("Ton e-mail, pour être prévenu à la sortie")}</label>
            <div className="flex gap-2 md:@max-[20.5rem]:flex-col">
              <input id={`${id}-email`} name="email" type="email" defaultValue={sent || undefined}required autoComplete="email" inputMode="email" placeholder={t("toi@exemple.fr")} aria-describedby={`${id}-note ${id}-etat`} aria-invalid={error ? true : undefined} className="input !h-11 min-w-0 flex-1 bg-white !px-3.5 !text-[1rem] md:!h-12 md:!px-4 md:@max-[20.5rem]:flex-none" />
              <Button type="submit" disabled={pending} className="!h-11 shrink-0 !px-3.5 !text-[0.68rem] whitespace-nowrap md:!h-12 md:!px-6 md:!text-[0.75rem]">{t(pending ? "Un instant…" : "Préviens-moi")}</Button>
            </div>
            {hidden}
            {/* Une seule ligne sous le champ : la mention, ou l'erreur quand il y en a une */}
            <p id={`${id}-etat`} role="alert" className={error ? `${ligne} font-semibold text-rose` : "sr-only"}>{error}</p>
            <p id={`${id}-note`} className={error ? "hidden" : `${ligne} text-discret`}>
              {t("Un seul e-mail, le jour de la sortie.")} {privacy}
            </p>
          </form>
        )}
      </div>
    );
  }

  if (state?.ok) {
    return (
      <p role="status" className={`rounded-card border border-rose bg-white px-5 py-4 ${className}`}>
        <strong className="display block text-[1.35rem] leading-none">{t("Tu es sur la liste.")}</strong>
        <span className="mt-2 block text-[0.95rem] text-doux">{t(state.message)}</span>
      </p>
    );
  }
  return (
    <form action={action} onSubmit={keep} className={className} noValidate>
      <label htmlFor="liste-email" className="label text-discret">{t("Ton e-mail, pour être prévenu à la sortie")}</label>
      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
        <input id="liste-email" name="email" type="email" defaultValue={sent || undefined}required autoComplete="email" inputMode="email" placeholder={t("toi@exemple.fr")} aria-describedby="liste-note liste-etat" className="input h-14 w-full min-w-0 shrink-0 bg-white px-4 text-[1rem] sm:w-auto sm:flex-1 sm:shrink" />
        <Button type="submit" disabled={pending} className="!h-14 shrink-0 sm:px-8">{t(pending ? "Un instant…" : "Préviens-moi")}</Button>
      </div>
      {hidden}
      <p id="liste-etat" role="alert" className="mt-2 min-h-5 text-sm text-rose">{state && !state.ok ? t(state.message) : ""}</p>
      <p id="liste-note" className="text-[0.8rem] leading-relaxed text-discret">
        {t(`Un seul e-mail, le jour de la sortie (${when}). Ton adresse ne sert à rien d'autre.`)} {privacy}
      </p>
    </form>
  );
}
