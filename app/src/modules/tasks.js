/**
 * Manifest modułu Zadania — rejestrowany w ModuleRegistry (G3). Logika
 * zostaje w src/tasks.js.
 *
 * Od V5 (2026-10-22, RESEARCH_NOTES §12): zadania to NIEZALEŻNY store
 * (`DataStore.listTasks`), nie część dokumentu dnia — analogicznie do
 * ScheduleBlock. Brak `weeklySummary` tu pozostaje: "ile zadań wykonano w
 * tygodniu" wymagałoby przejścia WSZYSTKICH zadań i policzenia wystąpień
 * (taskOccursOn/isTaskDoneOn) dla każdego z 7 dni — policzalne, ale
 * świadomie odłożone, bo nikt jeszcze o taki bilans nie poprosił.
 */
export default {
  key: "tasks",
  label: "Zadania",
  icon: "✅",
  // Kategoria domenowa (RESEARCH_NOTES.md §17) — tylko metadana opisowa,
  // NIE hierarchiczne grupowanie w ModuleRegistry/UI (celowo odłożone).
  container: "organizacja",
  description: "Lista zadań z terminami i powtarzaniem — niezależna od harmonogramu dnia.",
  dataShape:
    "Task[] (własny store): { id, title, date: 'YYYY-MM-DD'|null, time?: 'HH:MM', " +
    "recurrence: { freq: 'none'|'daily'|'weekly', byweekday?: number[] }, done, doneDates: string[] }",
  monetization: "built-in",
};
