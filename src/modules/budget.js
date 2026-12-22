/**
 * Manifest modułu Budżet — rejestrowany w ModuleRegistry (G3). Logika
 * zostaje w src/budget.js. Patrz RESEARCH_NOTES.md §16.4, Architecture
 * Manifest §7zb.
 *
 * Brak `weeklySummary` — analogicznie do modułów Zadania (§7q) i Dieta
 * (§7t): wpisy budżetu żyją we WŁASNYM, niezależnym store (nie w
 * dokumencie dnia), więc `weeklySummaryAll(days)` (synchroniczne,
 * operujące tylko na przekazanej tablicy dni) nie ma jak ich policzyć
 * bez dodatkowego zapytania do bazy. Bilans miesięczny/tygodniowy
 * liczony bezpośrednio w widoku "Budżet" (src/budget.js#monthTotals),
 * nie przez ten mechanizm.
 */
export default {
  key: "budget",
  label: "Budżet",
  icon: "💰",
  // Kategoria domenowa (RESEARCH_NOTES.md §17) — tylko metadana opisowa,
  // NIE hierarchiczne grupowanie w ModuleRegistry/UI (celowo odłożone).
  container: "finanse",
  description: "Limit miesięczny, planowany dochód, cel oszczędności i wpisy wydatek/dochód.",
  dataShape:
    "BudgetEntry[] (store 'budgetEntries'): { id, type: 'expense'|'income', amount, category, note, date }; " +
    "BudgetProfile (settings 'budgetProfile'): { monthlyLimit, plannedIncome, savingsGoal }",
  monetization: "built-in",
};
