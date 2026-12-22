/**
 * Moduł zadań — od V5 (2026-10-22) NIEZALEŻNY byt z własnym store'em
 * (`DataStore.listTasks/saveTask/deleteTask`), analogicznie do ScheduleBlock
 * (src/schedule.js). Patrz RESEARCH_NOTES.md §12 (faza teorii: porównanie
 * Google Tasks, Things 3, TickTick, Sunsama, Reclaim.ai) i
 * ARCHITECTURE_MANIFEST.md §7q.
 *
 * Dlaczego NIE jako część day.tasks (jak do G16): zadanie musiało żyć
 * niezależnie od dnia utworzenia, żeby dało się je zaplanować na przyszłość
 * i zrobić cyklicznym — właściciel zgłosił to jako realne ograniczenie
 * ("mogę dodać zadanie tylko na dziś"), nie kosmetyczny brak. Stare wpisy
 * z `day.tasks` są migrowane jednorazowo przy otwarciu DB w nowej wersji
 * (patrz src/datastore.js, DB_VERSION 5).
 *
 * Task:
 * { id, title,
 *   date: 'YYYY-MM-DD'|null,  // null = "Kiedykolwiek" — zawsze widoczne,
 *                              // niezależnie od dnia (wzorem Things 3 "Anytime")
 *   time: 'HH:MM'|null,       // opcjonalna godzina — hybryda z G16, zostaje
 *                              // bez zmian: punkt na osi czasu (src/timeline.js)
 *   recurrence: { freq: 'none'|'daily'|'weekly', byweekday: number[]|null },
 *                              // ŚWIADOMIE prostszy silnik niż rrule.js
 *                              // Planu (§7q) — wniosek z badania §12: żadna
 *                              // z porównanych appek nie dzieli silnika
 *                              // powtarzalności zadań z kalendarzem.
 *                              // byweekday: JS Date#getDay() (0=niedziela..6=sobota).
 *   done: boolean,            // znacznik ukończenia dla freq:'none' (w tym
 *                              // "Kiedykolwiek") — jedno zadanie, jedno "zrobione"
 *   doneDates: string[],      // dla freq:'daily'/'weekly' — daty, w których
 *                              // TO KONKRETNE wystąpienie zostało odhaczone
 *                              // (jedno zadanie, wiele niezależnych wystąpień)
 *   priority: 'normal' }
 */
import { DataStore, genId, todayKey } from "./datastore.js";

const WEEKDAY_NAMES = ["nd", "pon", "wt", "śr", "czw", "pt", "sob"];

/** Czy zadanie ma wystąpienie danego dnia (YYYY-MM-DD)? */
export function taskOccursOn(task, dateKey) {
  const rec = task.recurrence || { freq: "none" };
  if (rec.freq === "none") {
    return task.date == null ? true : task.date === dateKey; // null = Kiedykolwiek
  }
  if (!task.date) return false; // daily/weekly wymaga daty startowej
  if (dateKey < task.date) return false; // jeszcze nie zaczęło się powtarzać
  if (rec.freq === "daily") return true;
  if (rec.freq === "weekly") {
    const dow = new Date(dateKey + "T12:00:00").getDay();
    return (rec.byweekday || []).includes(dow);
  }
  return false;
}

/** Czy TO KONKRETNE wystąpienie (dateKey) jest odhaczone? */
export function isTaskDoneOn(task, dateKey) {
  const rec = task.recurrence || { freq: "none" };
  if (rec.freq === "none") return !!task.done;
  return (task.doneDates || []).includes(dateKey);
}

/** Krótki opis powtarzalności, do wyświetlenia przy zadaniu (wzorem schedule.js#recurrenceLabel). */
export function taskRecurrenceLabel(task) {
  const rec = task.recurrence || { freq: "none" };
  if (rec.freq === "daily") return "codziennie";
  if (rec.freq === "weekly") {
    const days = (rec.byweekday || []).map((d) => WEEKDAY_NAMES[d]).join(", ");
    return days ? `co tydzień: ${days}` : "co tydzień";
  }
  if (task.date == null) return "kiedykolwiek";
  return null; // jednorazowe z konkretną datą — data wystarczy jako opis
}

/** Wszystkie zadania z wystąpieniem danego dnia, posortowane: z godziną najpierw (wg godziny), potem reszta wg tytułu. */
export async function listTasksForDate(dateKey = todayKey()) {
  const all = await DataStore.listTasks();
  return all
    .filter((t) => taskOccursOn(t, dateKey))
    .sort((a, b) => {
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return a.title.localeCompare(b.title, "pl");
    });
}

/**
 * @param {{title:string, date?:string|null, time?:string|null,
 *          freq?:'none'|'daily'|'weekly', byweekday?:number[]}} input
 */
export async function createTask(input) {
  const task = {
    id: genId(),
    title: input.title,
    date: input.date || null,
    time: input.time || null,
    recurrence: {
      freq: input.freq || "none",
      byweekday: input.freq === "weekly" ? input.byweekday || [] : null,
    },
    done: false,
    doneDates: [],
    priority: input.priority || "normal",
  };
  await DataStore.saveTask(task);
  return task;
}

/** Odhacza/cofa TO KONKRETNE wystąpienie zadania na dany dzień (nie całe zadanie, jeśli cykliczne). */
export async function toggleTaskOnDate(taskId, dateKey) {
  const all = await DataStore.listTasks();
  const task = all.find((t) => t.id === taskId);
  if (!task) return;
  const rec = task.recurrence || { freq: "none" };
  if (rec.freq === "none") {
    task.done = !task.done;
  } else {
    const doneDates = new Set(task.doneDates || []);
    if (doneDates.has(dateKey)) doneDates.delete(dateKey);
    else doneDates.add(dateKey);
    task.doneDates = [...doneDates];
  }
  await DataStore.saveTask(task);
  return task;
}

export async function removeTask(taskId) {
  await DataStore.deleteTask(taskId);
}
