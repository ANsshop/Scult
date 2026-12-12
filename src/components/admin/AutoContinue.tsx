"use client";

import { useEffect, useRef } from "react";

/**
 * Pendant l'envoi d'une campagne : relance la suite toute seule, tant que la page reste ouverte. Chaque envoi
 * dure une vingtaine de secondes au plus (une requête web ne peut pas durer) ; ce bouton enchaîne les suivants.
 */
export function AutoContinue({ action, id, className }: { action: (form: FormData) => void; id: string; className?: string }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => form.current?.requestSubmit(), 1200);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <form ref={form} action={action}>
      <input type="hidden" name="intent" value="continue" />
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={className}>Continuer l&apos;envoi</button>
    </form>
  );
}
