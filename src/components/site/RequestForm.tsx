"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PLATFORMS } from "@/lib/content/partners";
import { sendRequestAction, type RequestState } from "@/lib/requests/actions";
import { currentVisit, storedArrival } from "@/lib/track/session";

/**
 * Le formulaire des pages /b2b (« vous » : un revendeur en ligne, sa société et son site) et /affiliation (« tu » :
 * où il publie et son compte) : qui écrit, comment lui répondre, et son message.
 * La demande part dans l'admin (Influenceurs → Demandes) et la boutique en est prévenue par e-mail ; rien n'est
 * automatique derrière. Avec elle part la provenance de la visite, comme pour la liste d'attente.
 * `site` est un piège à robots : un champ invisible, qu'un visiteur ne remplit jamais.
 */
export function RequestForm({ kind, note }: { kind: "b2b" | "affiliation"; note: string }) {
  const [state, action, pending] = useActionState<RequestState, FormData>(sendRequestAction, null);
  const [source, setSource] = useState("");
  const vous = kind === "b2b";
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture one-shot du navigateur
    setSource((storedArrival() ?? currentVisit())?.source ?? "");
  }, []);

  if (state?.ok) {
    return (
      <p role="status" className="rounded-card border border-rose bg-white px-5 py-5 text-noir">
        <strong className="display block text-[1.35rem] leading-none">{vous ? "C'est envoyé." : "C'est envoyé."}</strong>
        <span className="mt-2 block text-[0.95rem]">{state.message}</span>
      </p>
    );
  }
  const LABEL = "label text-discret";
  return (
    // L'envoi est lancé à la main : laissé à `action=`, React vide le formulaire après chaque réponse, y compris un
    // refus — il faudrait tout retaper pour un champ oublié. Sans JavaScript, le formulaire part quand même (`action`).
    <form action={action} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }} className="grid gap-4 sm:grid-cols-2" noValidate>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="source" value={source} />
      <label className="block"><span className={LABEL}>{vous ? "Votre nom" : "Ton nom ou ton pseudo"}</span><input name="name" required autoComplete="name" maxLength={80} className="input mt-2 h-12" /></label>
      <label className="block"><span className={LABEL}>E-mail</span><input name="email" type="email" required autoComplete="email" inputMode="email" maxLength={254} className="input mt-2 h-12" /></label>
      {vous ? (
        <>
          <label className="block"><span className={LABEL}>Société</span><input name="company" required autoComplete="organization" maxLength={120} className="input mt-2 h-12" /></label>
          <label className="block"><span className={LABEL}>Adresse de votre site</span><input name="handle" required inputMode="url" autoCapitalize="none" maxLength={160} className="input mt-2 h-12" /></label>
          <label className="block sm:col-span-2"><span className={LABEL}>Pays</span><input name="country" autoComplete="country-name" maxLength={60} className="input mt-2 h-12 sm:max-w-[calc(50%-0.5rem)]" /></label>
        </>
      ) : (
        <>
          <label className="block"><span className={LABEL}>Où tu publies</span>
            <select name="platform" defaultValue="tiktok" className="input mt-2 h-12">{PLATFORMS.filter(([k]) => k !== "salle").map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>
          </label>
          <label className="block"><span className={LABEL}>Ton compte ou le lien de ta page</span><input name="handle" required maxLength={160} autoCapitalize="none" className="input mt-2 h-12" /></label>
        </>
      )}
      <label className="block sm:col-span-2"><span className={LABEL}>{vous ? "Votre message" : "Ton message"}</span>
        <textarea name="message" rows={5} maxLength={2000} className="input mt-2 h-auto py-3" />
      </label>
      {/* Piège à robots : hors de l'écran, hors de la tabulation, ignoré des lecteurs d'écran */}
      <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[200vw] h-0 w-0 opacity-0" />
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending} className="!h-14 px-10">{pending ? "Un instant…" : vous ? "Envoyer la demande" : "Envoyer ma demande"}</Button>
        <p role="alert" className="mt-3 min-h-5 text-sm text-rose">{state && !state.ok ? state.message : ""}</p>
        <p className="text-[0.8rem] leading-relaxed text-discret">{note} <Link href="/confidentialite" className="underline underline-offset-4 hover:text-rose">Confidentialité</Link></p>
      </div>
    </form>
  );
}
