/**
 * Manifest modułu Aktywność — rejestrowany w ModuleRegistry (G3). Logika
 * (typy aktywności, kategorie, kolory) zostaje w src/activity.js
 * (niezmieniona). Ten moduł celowo zwraca KILKA sub-metryk naraz
 * (aktywność fizyczna, relacje, kultura, nauka) — to świadomie
 * szczegółowsza granularność niż plik domenowy, bo tak są dziś
 * zdefiniowane progi portfela (G4, RESEARCH_NOTES §3), nie błąd projektu.
 */
import { totalActivityMinutes, physicalActivityMinutes, categoryMinutes, hasCategoryEntry } from "../activity.js";
import { WEEKLY_TARGETS } from "../weeklyTargets.js";

export default {
  key: "activity",
  label: "Aktywność",
  icon: "🏃",
  // Kategoria domenowa (RESEARCH_NOTES.md §17) — tylko metadana opisowa,
  // NIE hierarchiczne grupowanie w ModuleRegistry/UI (celowo odłożone).
  container: "zdrowie",
  description: "Aktywność fizyczna, relacje, kultura i nauka — kilka kategorii w jednym module.",
  dataShape: "day.activities: Activity[] { type, durationMin, intensity, customLabel }",
  monetization: "built-in",
  weeklySummary(days) {
    const totalActivity = days.reduce((s, d) => s + totalActivityMinutes(d), 0);
    const physicalActivityMin = days.reduce((s, d) => s + physicalActivityMinutes(d), 0);
    const relationsMin = days.reduce((s, d) => s + categoryMinutes(d, "social"), 0);
    const learningMin = days.reduce((s, d) => s + categoryMinutes(d, "learning"), 0);
    const cultureDaysCount = days.filter((d) => hasCategoryEntry(d, "culture")).length;
    return {
      totalActivity,
      physicalActivityMin,
      physicalActivityBelowTarget: physicalActivityMin < WEEKLY_TARGETS.activityTargetMinRange[0],
      relationsMin,
      relationsBelowTarget: relationsMin < WEEKLY_TARGETS.relationsTargetMin,
      learningMin,
      cultureDaysCount,
      cultureWarning: cultureDaysCount === 0,
    };
  },
};
