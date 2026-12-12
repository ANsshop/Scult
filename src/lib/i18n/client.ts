"use client";

import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { deep, formatMoney, langOfPath, localizePath, translate, type Lang } from "./core";

/**
 * La langue côté navigateur : elle se lit dans l'adresse (`/en…` = anglais). Mêmes outils que côté serveur.
 * `const { t, tr, lp, money, lang } = useI18n();`
 */
export function useI18n() {
  const lang: Lang = langOfPath(usePathname() ?? "/");
  return useMemo(() => ({
    lang,
    t: (text: string) => translate(lang, text),
    tr: <T,>(value: T): T => deep(lang, value),
    lp: (href: string) => localizePath(lang, href),
    money: (cents: number) => formatMoney(lang, cents),
  }), [lang]);
}
