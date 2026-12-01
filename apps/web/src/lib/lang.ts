/**
 * Tiny bilingual helper (বাংলা / English).
 *
 * The chosen language is stored in localStorage. `L(bn, en)` picks the right
 * string at call time, so it works in components, plain functions and data
 * modules alike. The App shell keeps a React state mirror of the language
 * and remounts the page tree when it changes, so every string re-renders in
 * the newly chosen language.
 */
export type Lang = "bn" | "en";

const KEY = "apkforge_lang";

export function getLang(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "bn";
  } catch {
    return "bn";
  }
}

export function setLang(lang: Lang): void {
  try {
    localStorage.setItem(KEY, lang);
  } catch { /* storage unavailable — the in-memory state still applies */ }
  document.documentElement.lang = lang === "bn" ? "bn" : "en";
}

/** Pick the Bengali or English text for the current language. */
export function L(bn: string, en: string): string {
  return getLang() === "en" ? en : bn;
}

/** Date/time locale matching the current language. */
export function dateLocale(): string {
  return getLang() === "en" ? "en-GB" : "bn-BD";
}
