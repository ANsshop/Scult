"use client";

import { createElement, useEffect, useRef, useState } from "react";

/**
 * La scène 3D du tirage au sort, sur l'accueil (demandée le 2026-12-04 : « j'aimerais que l'image soit une scène
 * 3D »). Le fichier vient de scripts/3d/scene_tirage.py : le bouffon debout, un banc devant lui, et sur le banc le
 * pot et le trousseau de clés de la salle. On la fait tourner au doigt ou à la souris ; sinon elle se balance
 * lentement d'un côté à l'autre.
 *
 * Même règle que le pot (Pot3D) : la visionneuse et le modèle (3,5 Mo) ne se chargent qu'à l'approche de la
 * section. En attendant — et pour toujours sans WebGL — c'est l'image fixe de la même scène, prise sous le même
 * angle (scripts/3d/scene-tirage-poster.mjs).
 *
 * La vue : un grand-angle bas, près du pot, pour qu'il paraisse gros devant le bouffon. La rotation est bornée
 * (on ne passe pas derrière lui) et le zoom coupé (la molette fait défiler la page).
 */
const SRC = "/models/scene-tirage-fools.glb?v=1";
const TARGET = "0m 0.79m 0.61m";
const RADIUS = "0.95m";
const ORBIT = (theta: number) => `${theta}deg 98.8deg ${RADIUS}`;
/**
 * L'angle de champ, en hauteur : 70°. Dans un cadre plus haut que large, la visionneuse élargit d'elle-même le champ
 * vertical : on le resserre (réglé à l'œil, sur les captures) pour que le bouffon et le pot remplissent le cadre
 * quelle que soit sa forme.
 */
const fov = (aspect: number) => `${(aspect >= 1 ? 70 : (2 * Math.atan(Math.tan((35 * Math.PI) / 180) * aspect ** 0.7) * 180) / Math.PI).toFixed(1)}deg`;
const SWAY = 15; // degrés, de part et d'autre
const PERIOD = 5200; // ms entre deux bascules

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function TirageScene({ alt, hint, className = "" }: { alt: string; hint: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false); // la visionneuse est chargée
  const [shown, setShown] = useState(false); // la scène est affichée
  const [touched, setTouched] = useState(false);
  const [field, setField] = useState("70deg");

  // Le champ suit la forme du cadre (voir `fov`).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => { if (el.clientHeight) setField(fov(el.clientWidth / el.clientHeight)); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // La visionneuse, à l'approche de la section seulement.
  useEffect(() => {
    const el = box.current;
    if (!el || !hasWebGL()) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import("@google/model-viewer").then(() => setReady(true)).catch(() => { /* pas de 3D : l'image fixe reste */ });
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Le balancement, tant qu'on n'y touche pas ; il reprend quelques secondes après.
  useEffect(() => {
    const el = viewer.current;
    if (!ready || !el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let side = 1;
    let pausedUntil = 0;
    const onLoad = () => setShown(true);
    const onCamera = (e: Event) => {
      if ((e as CustomEvent<{ source?: string }>).detail?.source !== "user-interaction") return;
      pausedUntil = Date.now() + 6000;
      setTouched(true);
    };
    el.addEventListener("load", onLoad);
    el.addEventListener("camera-change", onCamera);
    const swing = () => {
      if (calm || Date.now() < pausedUntil || document.hidden) return;
      el.setAttribute("camera-orbit", ORBIT(side * SWAY));
      side = -side;
    };
    const first = window.setTimeout(swing, 900);
    const timer = window.setInterval(swing, PERIOD);
    return () => {
      el.removeEventListener("load", onLoad);
      el.removeEventListener("camera-change", onCamera);
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [ready]);

  return (
    <div ref={box} className={`relative overflow-hidden bg-fond ${className}`}>
      <picture>
        <source media="(min-width: 768px)" srcSet="/models/scene-tirage-fools-poster-haut.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element -- image fixe de la scène, déjà à la bonne taille */}
        <img src="/models/scene-tirage-fools-poster-carre.webp" alt={alt} loading="lazy" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${shown ? "opacity-0" : "opacity-100"}`} />
      </picture>
      {ready && createElement("model-viewer", {
        ref: viewer,
        src: SRC,
        alt,
        class: `absolute inset-0 transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"}`,
        "camera-controls": "", "disable-zoom": "", "disable-pan": "", "interaction-prompt": "none", "touch-action": "pan-y",
        "camera-target": TARGET, "camera-orbit": ORBIT(0), "field-of-view": field, "max-field-of-view": field, "min-field-of-view": field,
        "min-camera-orbit": `-38deg 82deg ${RADIUS}`, "max-camera-orbit": `38deg 106deg ${RADIUS}`,
        // Un balancement lent : la visionneuse rejoint le nouvel angle en douceur.
        "interpolation-decay": "900",
        "shadow-intensity": "1.2", "shadow-softness": "0.8", exposure: "1", "environment-image": "neutral",
        style: { width: "100%", height: "100%", background: "transparent" },
      })}
      {shown && (
        <p aria-hidden className={`label pointer-events-none absolute bottom-4 left-4 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 !text-[0.62rem] text-white/80 transition-opacity duration-500 ${touched ? "opacity-0" : "opacity-100"}`}>{hint}</p>
      )}
    </div>
  );
}
