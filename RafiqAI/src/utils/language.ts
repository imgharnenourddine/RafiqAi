export type BackendLanguage = "french" | "english";

export function normalizeFrontendLanguage(value?: string): BackendLanguage {
  if (!value) return "french";
  const normalized = value.toLowerCase().trim();

  if (
    normalized.includes("english") ||
    normalized.includes("anglais") ||
    normalized === "en"
  ) {
    return "english";
  }

  return "french";
}

export function getSpeechLocale(language?: string) {
  return normalizeFrontendLanguage(language) === "english" ? "en-US" : "fr-FR";
}

export function getLocalizedText(
  value: string | Record<string, string> | undefined,
  language?: string,
  fallback = ""
) {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  const lang = normalizeFrontendLanguage(language);
  return value[lang] || value.french || value.english || fallback;
}
