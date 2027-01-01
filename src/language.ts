import { createContext, useContext } from "react";
import strings from "./english.json";
import questions from "./questions.en.json";
import notes from "./notes.en.json";
import type { Question } from "./model";

export type Language = "pl" | "en";
export const LanguageContext = createContext<Language>("pl");
const dictionary: Record<string, string> = { ...strings, film: "video" };
const rows: Record<string, (string | number)[]> = questions;
const reviewedNoteCount = 415;
export function translate(text: string): string {
  const key = text.trim().replace(/\s+/g, " ");
  if (Object.prototype.hasOwnProperty.call(dictionary, key))
    return text.replace(/\S[\s\S]*\S|\S/, () => dictionary[key]);
  return text
    .replace("Twój wybór ·", "Your choice ·")
    .replace("Klucz ·", "Key ·")
    .replace(/^Pytanie /, "Question ")
    .replace(/, bieżące/g, ", current")
    .replace(/, bez odpowiedzi/, ", unanswered")
    .replace(/, poprawnie/, ", correct")
    .replace(/, błędnie/, ", incorrect")
    .replace(/% poprawnych/, "% correct")
    .replace(/^Dostępne pytania: (\d+) z /, "Available questions: $1 of ")
    .replace(/^Dostępne offline · (\d+) z /, "Available offline · $1 of ")
    .replace(/^Dlaczego „(.+)”\?$/, (_, v) => "Why “" + translate(v) + "”?")
    .replace(/^Twoja odpowiedź: /, "Your answer: ")
    .replace(/Poprawna: /, "Correct: ")
    .replace(/Brak odpowiedzi/, "No answer")
    .replace(
      /(Your answer: |Correct: |Your choice · |Key · )(Tak|Nie)\b/g,
      (_, prefix, answer) => prefix + dictionary[answer],
    )
    .replace(
      /^(Błędy|Zapisane|Baza offline|Aktualizacja) · /,
      (_, v) => dictionary[v] + " · ",
    )
    .replace(
      /^Pobierz (.+) i potwierdź instalację w Androidzie\.$/,
      "Download $1 and confirm installation in Android.",
    )
    .replace(
      /^Zwolnij miejsce. Potrzeba ok. /,
      "Free up space. You need about ",
    );
}
export function questionText(q: Question, lang: Language, index = -1): string {
  const value = lang === "en" && !q.archived && rows[q.revision]?.[index + 1];
  return typeof value === "string" && value
    ? value
    : index < 0
      ? q.text
      : q.options[index];
}
export function explanation(q: Question) {
  const id = rows[q.revision]?.at(-1);
  return typeof id === "number"
    ? { text: notes[id], draft: id >= reviewedNoteCount }
    : null;
}
export function useLanguage() {
  const lang = useContext(LanguageContext);
  return { lang, tr: lang === "en" ? translate : (s: string) => s };
}
