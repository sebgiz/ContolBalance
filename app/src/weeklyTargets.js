/**
 * Progi tygodniowe dla portfela modułów (G4) — zatwierdzona przez
 * właściciela synteza modeli psychologicznych, patrz RESEARCH_NOTES.md §3.
 *
 * Wydzielone do osobnego pliku w G3 (ModuleRegistry, RESEARCH_NOTES §11),
 * żeby uniknąć cyklu importów: moduły w src/modules/ (work.js, activity.js)
 * potrzebują tych progów do swojego weeklySummary(), a dashboard.js re-
 * eksportuje stąd WEEKLY_TARGETS dla wstecznej zgodności (app.js importował
 * je dotąd z dashboard.js).
 */
export const WEEKLY_TARGETS = {
  workAlarmHours: 55, // Wheel of Life / PERMA-A — alarm przepracowania
  activityTargetMinRange: [150, 300], // PERMA+/WHO — 2,5-5h/tydz.
  relationsTargetMin: 420, // PERMA-R/SDT/Wheel of Life — ~7h/tydz.
  // Zabawa/kultura: brak progu w minutach — liczy się LICZBA DNI z choć
  // jedną aktywnością tego typu; 0 dni/tydz. = ostrzeżenie (Wheel of Life).
  // Rozwój/nauka: świadomie BEZ twardego targetu — tylko widoczność.
};
