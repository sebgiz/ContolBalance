/**
 * Widok podsumowania dnia/tygodnia (prosty, V1 — bez wykresów, patrz ROADMAP G2).
 */
import { totalActivityMinutes, mealEntries } from "./activity.js";
import { totalWorkMinutes } from "./work.js";
import { weeklySummaryAll } from "./moduleRegistry.js";
import "./modules/index.js"; // rejestruje moduły wbudowane (G3, RESEARCH_NOTES §11)

// Re-eksport dla wstecznej zgodności — app.js importował WEEKLY_TARGETS
// stąd przed G3; realna definicja w weeklyTargets.js (uniknięcie cyklu
// importów z modułami, które też jej potrzebują).
export { WEEKLY_TARGETS } from "./weeklyTargets.js";

export function formatHoursMin(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m} min`;
  return `${h} godz ${m} min`;
}

/**
 * Format godzin dziesiętnych — JEDYNY uzasadniony wyjątek od
 * `formatHoursMin()`: tylko dla ŚREDNICH/zagregowanych statystyk, gdzie
 * precyzja co do minuty to szum (np. "śr. 7,5h/dzień" z wielu dni).
 * Przecinek, NIE kropka — polska lokalizacja (badanie, RESEARCH_NOTES
 * §13: `toFixed(1)` dawał dotąd "7.5h", niepoprawne dla pl-PL).
 */
export function formatDecimalHours(hours) {
  return `${hours.toFixed(1).replace(".", ",")}h`;
}

// Dzienne punkty odniesienia wg nauki (patrz RESEARCH_NOTES.md §1, §6.3) —
// sen i aktywność mają naturalny dobowy/tygodniowy wymiar, praca jest
// informacyjna (limit jest tygodniowy, zależny od trybu dnia).
const SLEEP_TARGET_RANGE_H = [7, 9];
const ACTIVITY_DAILY_TARGET_MIN = 30; // ze 150-300 min/tydz. WHO / 7
const MEAL_GAP_WARN_MIN = 5 * 60; // >5h bez posiłku — sygnał, nie limit medyczny
const MEAL_LATE_HOUR = 20; // ostatni posiłek po 20:00 — flaga

/** Odstępy w minutach między kolejnymi posiłkami w ciągu dnia. */
export function mealGapsMin(day) {
  const meals = mealEntries(day);
  const gaps = [];
  for (let i = 1; i < meals.length; i++) {
    const diffMs = new Date(meals[i].startedAt) - new Date(meals[i - 1].startedAt);
    gaps.push(Math.round(diffMs / 60000));
  }
  return gaps;
}

export function lastMealIsLate(day) {
  const meals = mealEntries(day);
  if (!meals.length) return false;
  const last = new Date(meals[meals.length - 1].startedAt);
  return last.getHours() >= MEAL_LATE_HOUR;
}

/**
 * @param {object} day DaySummary
 * @param {Array<{done:boolean}>} [tasksForDay] zadania z wystąpieniem tego
 *        dnia (src/tasks.js#listTasksForDate) — od V5 zadania nie są już
 *        częścią `day`, więc trzeba je podać osobno (RESEARCH_NOTES §12).
 */
export function daySummaryStats(day, tasksForDay = []) {
  const gaps = mealGapsMin(day);
  return {
    sleepHours: day.sleep ? day.sleep.hours : null,
    sleepInTargetRange: day.sleep && day.sleep.hours != null
      ? day.sleep.hours >= SLEEP_TARGET_RANGE_H[0] && day.sleep.hours <= SLEEP_TARGET_RANGE_H[1]
      : null,
    activityMin: totalActivityMinutes(day),
    activityTargetMin: ACTIVITY_DAILY_TARGET_MIN,
    workMin: totalWorkMinutes(day),
    mealsCount: mealEntries(day).length,
    maxMealGapMin: gaps.length ? Math.max(...gaps) : null,
    mealGapWarning: gaps.some((g) => g > MEAL_GAP_WARN_MIN),
    lastMealLate: lastMealIsLate(day),
    tasksDone: tasksForDay.filter((t) => t.done).length,
    tasksTotal: tasksForDay.length,
  };
}

/**
 * Bilans tygodniowy — od G3 (ModuleRegistry) składany z wkładu
 * zarejestrowanych modułów (`weeklySummaryAll`), nie liczony tu wprost.
 * Patrz src/modules/*.js (sleep/work/activity) i RESEARCH_NOTES §11.
 */
export function weekSummary(days) {
  return weeklySummaryAll(days);
}
