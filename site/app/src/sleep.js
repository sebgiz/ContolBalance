/**
 * Moduł snu: start/stop licznika, zapis godzin i jakości.
 *
 * Stan "licznik w trakcie" trzymany w `DataStore` (ustawienie
 * `activeSleepStartedAt`), NIE w `localStorage` — naprawa inwariantu #1
 * (ARCHITECTURE_MANIFEST §8: UI/moduły nigdy nie rozmawiają z surowym
 * storage poza `DataStore`), zrobiona PRZED G5, żeby ten stan przepłynął
 * przez przyszłą synchronizację wielu urządzeń (localStorage jest per
 * przeglądarka, nie synchronizuje się nigdzie).
 */
import { DataStore, todayKey } from "./datastore.js";

const SETTING_SLEEP_ACTIVE = "activeSleepStartedAt";

export async function isSleepRunning() {
  return !!(await DataStore.getSetting(SETTING_SLEEP_ACTIVE));
}

export async function startSleep() {
  await DataStore.setSetting(SETTING_SLEEP_ACTIVE, new Date().toISOString());
}

/** Kończy sen, liczy godziny, zapisuje do dnia DZISIEJSZEGO (dnia zakończenia snu). */
/**
 * Migracja jednorazowa (naprawa inwariantu #1, 2026-11-14): jeśli
 * istnieje stary wpis licznika snu w `localStorage` (sprzed tej
 * poprawki), przenosi go do `DataStore` i usuwa z `localStorage` — bez
 * tego ktoś, kto akurat ma w toku liczony sen w momencie aktualizacji
 * appki, bezpowrotnie straciłby ten stan (nowy kod czyta z `DataStore`,
 * który jest pusty). Bezpieczne wołać wielokrotnie — nic nie robi, gdy
 * starego klucza już nie ma.
 */
const LEGACY_LS_SLEEP_ACTIVE = "cb_sleep_active_started_at";
export async function migrateLegacySleepState() {
  const legacy = localStorage.getItem(LEGACY_LS_SLEEP_ACTIVE);
  if (!legacy) return;
  if (!(await DataStore.getSetting(SETTING_SLEEP_ACTIVE))) {
    await DataStore.setSetting(SETTING_SLEEP_ACTIVE, legacy);
  }
  localStorage.removeItem(LEGACY_LS_SLEEP_ACTIVE);
}

export async function stopSleep(quality = null) {
  const startedAt = await DataStore.getSetting(SETTING_SLEEP_ACTIVE);
  if (!startedAt) return null;
  const endedAt = new Date().toISOString();
  await DataStore.deleteSetting(SETTING_SLEEP_ACTIVE);

  const hours = (new Date(endedAt) - new Date(startedAt)) / 1000 / 60 / 60;
  const date = todayKey();
  const day = await DataStore.getDay(date);
  day.sleep = { startedAt, endedAt, hours: Math.round(hours * 10) / 10, quality };
  await DataStore.saveDay(day);
  return day.sleep;
}

/** Ręczne wprowadzenie snu (np. "spałem od 23:00 do 7:00"), bez licznika live. */
export async function logSleepManual(date, startedAt, endedAt, quality = null) {
  const hours = (new Date(endedAt) - new Date(startedAt)) / 1000 / 60 / 60;
  const day = await DataStore.getDay(date);
  day.sleep = {
    startedAt,
    endedAt,
    hours: Math.round(Math.abs(hours) * 10) / 10,
    quality,
  };
  await DataStore.saveDay(day);
  return day.sleep;
}
