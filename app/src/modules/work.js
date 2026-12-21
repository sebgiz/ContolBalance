/**
 * Manifest modułu Praca — rejestrowany w ModuleRegistry (G3). Logika
 * start/stop bloków zostaje w src/work.js (niezmieniona).
 */
import { totalWorkMinutes } from "../work.js";
import { WEEKLY_TARGETS } from "../weeklyTargets.js";

export default {
  key: "work",
  label: "Praca",
  icon: "💼",
  // Kategoria domenowa (RESEARCH_NOTES.md §17) — tylko metadana opisowa,
  // NIE hierarchiczne grupowanie w ModuleRegistry/UI (celowo odłożone).
  container: "praca",
  description: "Śledzenie czasu pracy — start/stop bloków pracy w ciągu dnia.",
  dataShape: "day.workBlocks: WorkBlock[] { startedAt, endedAt, label }",
  monetization: "built-in",
  weeklySummary(days) {
    const totalWork = days.reduce((s, d) => s + totalWorkMinutes(d), 0);
    return {
      totalWork,
      workAlarm: totalWork / 60 > WEEKLY_TARGETS.workAlarmHours,
    };
  },
};
