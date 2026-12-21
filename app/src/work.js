/**
 * Moduł bloków pracy: start/stop, lista bloków dnia.
 *
 * Stan "licznik w trakcie" trzymany w `DataStore` (ustawienie
 * `activeWork`), NIE w `localStorage` — naprawa inwariantu #1, ten sam
 * powód i ten sam moment co w `sleep.js` (patrz komentarz tam).
 */
import { DataStore, genId, todayKey } from "./datastore.js";

const SETTING_WORK_ACTIVE = "activeWork";

export async function isWorkRunning() {
  return !!(await DataStore.getSetting(SETTING_WORK_ACTIVE));
}

export async function startWork(label = "Praca") {
  await DataStore.setSetting(SETTING_WORK_ACTIVE, { startedAt: new Date().toISOString(), label });
}

/** Migracja jednorazowa — ten sam powód co `sleep.js#migrateLegacySleepState`. */
const LEGACY_LS_WORK_ACTIVE = "cb_work_active";
export async function migrateLegacyWorkState() {
  const raw = localStorage.getItem(LEGACY_LS_WORK_ACTIVE);
  if (!raw) return;
  if (!(await DataStore.getSetting(SETTING_WORK_ACTIVE))) {
    try {
      await DataStore.setSetting(SETTING_WORK_ACTIVE, JSON.parse(raw));
    } catch {
      // Uszkodzony/nieoczekiwany format starego wpisu — nic do migrowania.
    }
  }
  localStorage.removeItem(LEGACY_LS_WORK_ACTIVE);
}

export async function stopWork() {
  const active = await DataStore.getSetting(SETTING_WORK_ACTIVE);
  if (!active) return null;
  const { startedAt, label } = active;
  await DataStore.deleteSetting(SETTING_WORK_ACTIVE);

  const date = todayKey();
  const day = await DataStore.getDay(date);
  const block = { id: genId(), startedAt, endedAt: new Date().toISOString(), label };
  day.workBlocks = [...(day.workBlocks || []), block];
  await DataStore.saveDay(day);
  return block;
}

export async function activeWorkLabel() {
  const active = await DataStore.getSetting(SETTING_WORK_ACTIVE);
  return active ? active.label : null;
}

export async function removeWorkBlock(date, blockId) {
  const day = await DataStore.getDay(date);
  day.workBlocks = (day.workBlocks || []).filter((b) => b.id !== blockId);
  await DataStore.saveDay(day);
}

export function totalWorkMinutes(day) {
  return (day.workBlocks || []).reduce((sum, b) => {
    if (!b.endedAt) return sum;
    return sum + (new Date(b.endedAt) - new Date(b.startedAt)) / 60000;
  }, 0);
}
