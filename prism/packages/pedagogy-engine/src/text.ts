/** Small text utilities. Heuristic, English-only in v1 — documented as such. */

export function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /[a-z0-9]/i.test(s));
}

/** Vowel-group syllable estimate with common English adjustments. */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/**
 * Flesch–Kincaid Grade Level (Kincaid, Fishburne, Rogers & Chissom, 1975):
 * 0.39·(words/sentences) + 11.8·(syllables/words) − 15.59
 */
export function fleschKincaidGrade(text: string): number | null {
  const ws = words(text);
  const ss = sentences(text);
  if (ws.length < 10 || ss.length === 0) return null;
  const syl = ws.reduce((n, w) => n + syllables(w), 0);
  return 0.39 * (ws.length / ss.length) + 11.8 * (syl / ws.length) - 15.59;
}

const STOP = new Set(
  "a an and are as at be been but by can do does for from has have how i if in into is it its may more must not of on or our should so than that the their them then there these they this to was we were what when where which who will with you your".split(
    " ",
  ),
);
export function contentWords(text: string): Set<string> {
  return new Set(words(text).filter((w) => w.length > 3 && !STOP.has(w)).map(stem));
}
/** Crude suffix stripper so "reversing"/"reverse" match. */
export function stem(w: string): string {
  return w.replace(/(ing|ed|es|s|ly|ment|tion|ions)$/, "").replace(/e$/, "");
}
