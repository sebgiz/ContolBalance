/**
 * ModuleRegistry (G3) — rejestr modułów domenowych (Sen, Praca, Aktywność,
 * Zadania, docelowo Dieta w G7). Patrz ARCHITECTURE_MANIFEST.md §7d, §7n
 * i faza teorii w RESEARCH_NOTES.md §11.
 *
 * Zakres świadomie ograniczony do kontraktu DANYCH/AGREGACJI
 * (weeklySummary) — NIE unifikacji UI. Dzisiejsze UI modułów zostaje tam,
 * gdzie jest (quick actions, stat tiles, listy w app.js) i nie przechodzi
 * przez wspólny `render(container)`. Wymuszenie tego teraz oznaczałoby
 * przebudowę układu widoku "Dziś" większą niż uzasadnia ten krok —
 * odłożone do G7, kiedy pierwszy prawdziwie nowy moduł (Dieta) pokaże,
 * czy i jak wspólny render ma sens.
 *
 * Pole `decisionRules` (było w pierwotnej fazie teorii) świadomie
 * POMINIĘTE w implementacji — DecisionEngine (src/decisionEngine.js)
 * operuje dziś na płaskiej liście `reminders` tworzonych przez
 * użytkownika w UI, nie na regułach deklarowanych przez moduł. Dodanie
 * tego pola bez realnego konsumenta byłoby przedwczesną abstrakcją
 * (Smart Failure Handling — koryguj kurs, nie buduj na zapas).
 *
 * @typedef {object} ModuleManifest
 * @property {string} key — unikalny identyfikator (np. "sleep")
 * @property {string} label — etykieta do UI
 * @property {string} icon — emoji/ikona do UI
 * @property {string} dataShape — opis pola(-ól) w DaySummary (dokumentacja,
 *   nie walidacja w runtime — REUSE-FIRST, bez zod/ajv w V1)
 * @property {'built-in'|'free-external'|'paid-external'} [monetization] —
 *   deklarowane już teraz, nieużywane jeszcze w logice — żeby kontrakt nie
 *   zamykał drogi na moduły zewnętrzne (Architecture Manifest §7m)
 * @property {string} [container] — kategoria domenowa (np. "zdrowie",
 *   "praca", "finanse", "organizacja"), TYLKO metadana opisowa. Rejestr
 *   zostaje płaski — nic tu nie grupuje modułów po tym polu. Patrz
 *   RESEARCH_NOTES.md §17 i ARCHITECTURE_MANIFEST.md §7zc.
 * @property {string} [description] — jedno zdanie po ludzku, do czego
 *   służy moduł — WYŁĄCZNIE do ekranu "Sklep" (§20, Architecture
 *   Manifest §7zf), nie do dokumentacji technicznej (to rola
 *   `dataShape`).
 * @property {(days: object[]) => object} [weeklySummary] — wkład modułu
 *   do bilansu tygodniowego (scalany shallow-merge z innymi modułami)
 */

const modules = [];

/** @param {ModuleManifest} manifest */
export function registerModule(manifest) {
  if (!manifest || !manifest.key) throw new Error("Moduł musi mieć `key`");
  if (modules.some((m) => m.key === manifest.key)) {
    throw new Error(`Moduł o kluczu "${manifest.key}" już zarejestrowany`);
  }
  modules.push(manifest);
}

/** @returns {ModuleManifest[]} kopia listy zarejestrowanych modułów */
export function allModules() {
  return modules.slice();
}

/**
 * Składa wkład wszystkich zarejestrowanych modułów w bilans tygodniowy.
 * Moduły bez `weeklySummary` (np. Zadania — koncepcja wyłącznie dzienna)
 * są pomijane. Shallow-merge — moduły nie powinny dziś kolidować kluczami
 * (każdy ma własną, nienachodzącą przestrzeń pól).
 * @param {object[]} days
 * @returns {object}
 */
export function weeklySummaryAll(days) {
  let result = {};
  for (const m of modules) {
    if (typeof m.weeklySummary === "function") {
      result = { ...result, ...m.weeklySummary(days) };
    }
  }
  return result;
}

/** Wyłącznie do testów/resetu stanu modułu — nieużywane w runtime appki. */
export function _resetForTests() {
  modules.length = 0;
}
