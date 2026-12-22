/**
 * Moduł aktywności fizycznej: szybkie dodawanie (typ + czas trwania).
 */
import { DataStore, genId, todayKey } from "./datastore.js";

// Portfel modułów "życia w balansie" (RESEARCH_NOTES.md §3, rozszerzony
// do logowania wg feedbacku właściciela 2026-10-21, §7.2) — Praca i Sen
// mają już własne, dedykowane mechanizmy start/stop, więc nie powtarzamy
// ich tutaj jako "aktywność".
export const ACTIVITY_TYPES = [
  { key: "walk", label: "Spacer" },
  { key: "run", label: "Bieganie" },
  { key: "gym", label: "Siłownia" },
  { key: "stretch", label: "Rozciąganie" },
  { key: "social", label: "Spotkanie / Relacje" },
  { key: "culture", label: "Kultura / Rozrywka" },
  { key: "learning", label: "Nauka / Rozwój" },
  { key: "other", label: "Inne" },
];

// Posiłek jest logowany tym samym mechanizmem co aktywność (reuse-first —
// G11), ale NIE liczy się do minut aktywności fizycznej (patrz
// totalActivityMinutes). Regularność posiłków — RESEARCH_NOTES.md §6.3.
export const MEAL_TYPE_KEY = "posilek";

// Paleta kolorów per kategoria aktywności — feedback właściciela
// 2026-10-21 ("czy wszystko będzie szare?"), RESEARCH_NOTES §9.2 (przewodnik
// Google Calendar: koduj JEDEN wymiar, tu: typ aktywności). Zastępuje jeden
// płaski zielony kolor dla całego kind:'activity' na osi czasu i listach —
// patrz timeline.js, app.js. "other" ma neutralny, stonowany kolor (koszyk
// "resztowy", nie własna kategoria życia).
export const ACTIVITY_TYPE_COLORS = {
  walk: "#7FA6C9",
  run: "#E0735B",
  gym: "#B3492E",
  stretch: "#6FB3A0",
  social: "#D06BA6",
  culture: "#8B6BC9",
  learning: "#4E7FC9",
  other: "#9B9488",
};
export const MEAL_COLOR = "#C98A4B";

/** Kolor dla kategorii aktywności (lub posiłku) — jeden wspólny punkt prawdy dla całej appki. */
export function colorForActivityType(type) {
  if (type === MEAL_TYPE_KEY) return MEAL_COLOR;
  return ACTIVITY_TYPE_COLORS[type] || ACTIVITY_TYPE_COLORS.other;
}

// Rozdzielenie na "aktywność fizyczna" (ma własny cel 2,5-5h/tydz., patrz
// RESEARCH_NOTES.md §3) i pozostałe moduły portfela life-balance — każdy ze
// swoim progiem, liczone osobno w G4 (src/dashboard.js). "other" zostaje w
// koszyku fizycznym — to pierwotny kosz "Inne" z czasów, gdy loggger miał
// tylko sport (przed rozszerzeniem portfela w G12), nie nowy moduł.
const PHYSICAL_ACTIVITY_KEYS = ["walk", "run", "gym", "stretch", "other"];
export const LIFE_BALANCE_CATEGORY_KEYS = ["social", "culture", "learning"];

export function isPhysicalActivityType(type) {
  return PHYSICAL_ACTIVITY_KEYS.includes(type);
}

/** @param {string|null} customLabel własna nazwa aktywności (feedback 2026-10-21, §7.2) — opcjonalna, niezależna od kategorii */
export async function addActivity(type, durationMin, startedAt = new Date().toISOString(), intensity = null, customLabel = null) {
  const date = todayKey(new Date(startedAt));
  const day = await DataStore.getDay(date);
  const activity = { id: genId(), type, startedAt, durationMin: Number(durationMin), intensity, customLabel: customLabel || null };
  day.activities = [...(day.activities || []), activity];
  await DataStore.saveDay(day);
  return activity;
}

export async function removeActivity(date, activityId) {
  const day = await DataStore.getDay(date);
  day.activities = (day.activities || []).filter((a) => a.id !== activityId);
  await DataStore.saveDay(day);
}

/** Suma minut WSZYSTKICH nie-posiłkowych aktywności (sport + relacje/kultura/nauka razem) — zachowane dla zgodności z istniejącym kafelkiem "Aktywność" na widoku Dziś. */
export function totalActivityMinutes(day) {
  return (day.activities || [])
    .filter((a) => a.type !== MEAL_TYPE_KEY)
    .reduce((sum, a) => sum + (a.durationMin || 0), 0);
}

/** Suma minut tylko aktywności fizycznej (sport) — używane do celu 2,5-5h/tydz. w G4. */
export function physicalActivityMinutes(day) {
  return (day.activities || [])
    .filter((a) => isPhysicalActivityType(a.type))
    .reduce((sum, a) => sum + (a.durationMin || 0), 0);
}

/** Suma minut dla jednej kategorii portfela life-balance (np. "social"). */
export function categoryMinutes(day, categoryKey) {
  return (day.activities || [])
    .filter((a) => a.type === categoryKey)
    .reduce((sum, a) => sum + (a.durationMin || 0), 0);
}

/** Czy danego dnia jest choć jeden wpis danej kategorii? (np. "czy był dzień z kulturą/rozrywką") */
export function hasCategoryEntry(day, categoryKey) {
  return (day.activities || []).some((a) => a.type === categoryKey);
}

export function mealEntries(day) {
  return (day.activities || [])
    .filter((a) => a.type === MEAL_TYPE_KEY)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export function activityLabel(key) {
  if (key === MEAL_TYPE_KEY) return "Posiłek";
  return ACTIVITY_TYPES.find((t) => t.key === key)?.label || key;
}

/** Nazwa do wyświetlenia — własna etykieta ma priorytet nad nazwą kategorii. */
export function activityDisplayLabel(activity) {
  return activity.customLabel || activityLabel(activity.type);
}
