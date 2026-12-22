/**
 * Manifest modułu Sen — rejestrowany w ModuleRegistry (G3, RESEARCH_NOTES
 * §11). Logika start/stop licznika zostaje w src/sleep.js (niezmieniona) —
 * ten plik to WYŁĄCZNIE deklaracja kontraktu dla registry (dataShape,
 * wkład w bilans tygodniowy).
 */
function computeLowSleepStreak(days, threshold = 6) {
  let streak = 0;
  let max = 0;
  for (const d of days) {
    if (d.sleep && d.sleep.hours != null && d.sleep.hours < threshold) {
      streak += 1;
      max = Math.max(max, streak);
    } else {
      streak = 0;
    }
  }
  return max;
}

export default {
  key: "sleep",
  label: "Sen",
  icon: "🌙",
  // Kategoria domenowa (RESEARCH_NOTES.md §17) — tylko metadana opisowa,
  // NIE hierarchiczne grupowanie w ModuleRegistry/UI (celowo odłożone).
  container: "zdrowie",
  // Opis użytkownika (ekran "Sklep", §20) — zwykły tekst, NIE dataShape
  // (ten jest techniczny, dla dokumentacji kontraktu danych).
  description: "Śledzenie snu — start/stop licznika i godziny snu w bilansie dnia.",
  dataShape: "day.sleep: { startedAt, endedAt, hours, quality } | null",
  monetization: "built-in",
  weeklySummary(days) {
    const withSleep = days.filter((d) => d.sleep && d.sleep.hours != null);
    const avgSleep = withSleep.length
      ? withSleep.reduce((s, d) => s + d.sleep.hours, 0) / withSleep.length
      : null;
    return { avgSleep, lowSleepStreak: computeLowSleepStreak(days) };
  },
};
