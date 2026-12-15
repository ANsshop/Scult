"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { currentVisit } from "@/lib/track/session";

const SENT = "scult_suivi";

/**
 * La mesure d'audience, pour l'admin : une visite par onglet et d'où elle vient (plateforme, campagne, lien d'un
 * partenaire), les pages vues, les fiches produit vues, le premier ajout au panier, et un signe de vie toutes les
 * 30 secondes tant que l'onglet est à l'écran (les visiteurs en ligne).
 *
 * Sans cookie et sans donnée personnelle : l'identifiant est tiré au hasard, vit dans l'onglet (sessionStorage,
 * lib/track/session.ts) et disparaît à sa fermeture. Rien n'est envoyé si le navigateur demande à ne pas être
 * suivi, ni depuis l'admin.
 *
 * L'ajout au panier se lit sur la pastille du panier (`data-cart-badge`) : son
 * chiffre monte juste après un geste du visiteur. Le panier lui-même n'est pas
 * modifié pour ça.
 */
export function Suivi() {
  const path = usePathname();
  const here = useRef(path);
  useEffect(() => { here.current = path; }, [path]);

  // Le signe de vie : toutes les 30 secondes, seulement quand l'onglet est à l'écran.
  useEffect(() => {
    const beat = window.setInterval(() => {
      if (document.visibilityState !== "visible" || here.current.startsWith("/admin")) return;
      const visit = currentVisit();
      if (!visit) return;
      fetch("/api/suivi", { method: "POST", body: JSON.stringify({ type: "ping", sid: visit.sid, path: here.current }), headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }, 30_000);
    return () => window.clearInterval(beat);
  }, []);

  useEffect(() => {
    if (path.startsWith("/admin")) return;
    const visit = currentVisit();
    if (!visit) return;
    const { sid, device, ...arrival } = visit;
    let sent: string[];
    try { sent = JSON.parse(sessionStorage.getItem(SENT) ?? "[]"); } catch { return; }
    const post = (payload: Record<string, unknown>) => fetch("/api/suivi", { method: "POST", body: JSON.stringify({ sid, path, device, ...payload }), headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    const send = (type: "visit" | "product_view" | "add_to_cart", key: string) => {
      if (sent.includes(key)) return;
      sent.push(key);
      try { sessionStorage.setItem(SENT, JSON.stringify(sent)); } catch { /* tant pis */ }
      // L'arrivée porte toute la provenance ; les autres signaux, la plateforme seulement.
      post(type === "visit" ? { type, ...arrival } : { type, source: arrival.source });
    };
    // Une page de plus dans une visite déjà commencée (l'arrivée, elle, compte pour la première).
    if (sent.includes("visit")) post({ type: "page" });
    send("visit", "visit");
    // Une fiche produit vue, en français comme en anglais (/en/products/…).
    if (/^\/(produits|en\/products)\//.test(path)) send("product_view", `vue:${path}`);

    // L'ajout au panier : la pastille du panier monte dans les secondes qui suivent un clic ou une touche.
    const count = () => Number([...document.querySelectorAll<HTMLElement>("[data-cart-badge]")].find((el) => el.offsetParent !== null)?.textContent?.replace(/\D/g, "") || 0);
    let last = -1;
    let gesture = 0;
    const settle = window.setTimeout(() => { last = count(); }, 1500); // le panier enregistré se recharge à l'arrivée : ce n'est pas un ajout
    const onGesture = () => { gesture = Date.now(); };
    const observer = new MutationObserver(() => {
      if (last < 0) return;
      const now = count();
      if (now > last && Date.now() - gesture < 4000) send("add_to_cart", "panier");
      last = now;
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture, { passive: true });
    return () => {
      window.clearTimeout(settle);
      observer.disconnect();
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, [path]);

  return null;
}
