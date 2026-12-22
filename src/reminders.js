/**
 * Moduł przypomnień i budzika.
 * Reminder { id, label, triggerAt, repeat:'none'|'daily', active,
 *            severity:'gentle'|'visual'|'firm', category?:'work'|'general'|'sleep',
 *            suppressIf?:'sleepStarted'|'workStarted', pendingAck, lastFiredDate, lastNotifiedAt }
 *
 * Logika "czy i jak eskalować" NIE jest tu — tylko w decisionEngine.js
 * (ARCHITECTURE_MANIFEST.md §7a, invariant 5). Ten moduł wykonuje
 * side effects (notyfikacje, zapisy) na podstawie zwróconych Decision[].
 *
 * Ograniczenie (zarejestrowane w ROADMAP "Zarejestrowane ryzyka"): działa
 * niezawodnie, gdy aplikacja jest otwarta (karta/PWA) — pełna niezawodność
 * w tle wymaga V2 natywnego wrappera, patrz ARCHITECTURE_MANIFEST.md §6.
 */
import { DataStore, genId } from "./datastore.js";
import { evaluate } from "./decisionEngine.js";
import { listScheduleBlocks, effectiveDayMode } from "./schedule.js";

export const BEDTIME_REMINDER_ID = "bedtime-default";
export const WAKETIME_REMINDER_ID = "waketime-default";

export async function requestNotificationPermission() {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "default") {
    return await Notification.requestPermission();
  }
  return Notification.permission;
}

export async function addReminder(label, triggerAt, repeat = "none", severity = "gentle", category = "general") {
  const reminder = {
    id: genId(),
    label,
    triggerAt,
    repeat,
    active: true,
    severity,
    category,
    suppressIf: null,
    pendingAck: false,
    lastFiredDate: null,
    lastNotifiedAt: null,
    snoozeUntil: null,
  };
  await DataStore.saveReminder(reminder);
  return reminder;
}

/** Reguła startowa G2: przypomnienie o porze snu, auto-wygaszane gdy sen już rozpoczęty. */
export async function setupBedtimeReminder(time, severity = "visual") {
  const reminder = {
    id: BEDTIME_REMINDER_ID,
    label: "Pora snu",
    triggerAt: time,
    repeat: "daily",
    active: true,
    severity,
    category: "sleep",
    suppressIf: "sleepStarted",
    pendingAck: false,
    lastFiredDate: null,
    lastNotifiedAt: null,
    snoozeUntil: null,
  };
  await DataStore.saveReminder(reminder);
  return reminder;
}

export async function disableBedtimeReminder() {
  const all = await DataStore.listReminders();
  const r = all.find((x) => x.id === BEDTIME_REMINDER_ID);
  if (!r) return;
  r.active = false;
  await DataStore.saveReminder(r);
}

/**
 * Reguła "Pobudka" — symetryczna do Pory snu, po drugiej stronie nocy.
 * Auto-wygaszana, gdy sen już zakończony (patrz decisionEngine suppressIf).
 * Jedyna reguła z dedykowaną akcją "Wstałem", która realnie kończy sen
 * (patrz app.js — baner pokazuje dla niej inne przyciski niż zwykłe "Zrobione").
 * Badania przed implementacją (ARCHITECTURE_MANIFEST §7b): przyciski akcji na
 * powiadomieniu działają tylko na Android/Chrome, nie na iOS (potwierdzone w
 * Apple Developer Forums, wątek 726793 — iOS pokazuje wyłącznie domyślny "View").
 * Dlatego wspólna ścieżka (oba systemy) to otwarcie appki i baner w UI;
 * przyciski na samym powiadomieniu to tylko progresywne wzbogacenie dla Androida.
 */
export async function setupWaketimeReminder(time, severity = "visual") {
  const reminder = {
    id: WAKETIME_REMINDER_ID,
    label: "Pobudka",
    triggerAt: time,
    repeat: "daily",
    active: true,
    severity,
    category: "sleep",
    suppressIf: "sleepEnded",
    pendingAck: false,
    lastFiredDate: null,
    lastNotifiedAt: null,
    snoozeUntil: null,
  };
  await DataStore.saveReminder(reminder);
  return reminder;
}

export async function disableWaketimeReminder() {
  const all = await DataStore.listReminders();
  const r = all.find((x) => x.id === WAKETIME_REMINDER_ID);
  if (!r) return;
  r.active = false;
  await DataStore.saveReminder(r);
}

/** Drzemka — odkłada ponowne odpalenie przypomnienia o N minut, bez kończenia eskalacji na stałe. */
export async function snoozeReminder(id, minutes = 10) {
  const all = await DataStore.listReminders();
  const r = all.find((x) => x.id === id);
  if (!r) return;
  r.pendingAck = false;
  r.snoozeUntil = new Date(Date.now() + minutes * 60000).toISOString();
  await DataStore.saveReminder(r);
}

export async function setReminderActive(id, active) {
  const all = await DataStore.listReminders();
  const r = all.find((x) => x.id === id);
  if (!r) return;
  r.active = active;
  await DataStore.saveReminder(r);
}

export async function removeReminder(id) {
  await DataStore.deleteReminder(id);
}

/** Użytkownik potwierdza przypomnienie ("Zrobione") — kończy eskalację. */
export async function acknowledgeReminder(id) {
  const all = await DataStore.listReminders();
  const r = all.find((x) => x.id === id);
  if (!r) return;
  r.pendingAck = false;
  await DataStore.saveReminder(r);
}

function todayStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Odpala powiadomienie. Gdy service worker jest aktywny, używamy
 * registration.showNotification() z `actions` — na Androidzie/Chrome
 * da to prawdziwe przyciski na powiadomieniu (np. "Wstałem"/"Drzemka").
 * iOS je ignoruje i pokazuje tylko domyślne "View" (potwierdzone badaniem,
 * patrz komentarz przy setupWaketimeReminder) — to nie błąd, tylko limit
 * platformy; wspólna ścieżka (otwarcie appki → baner w UI) działa wszędzie.
 */
async function fireNotification(reminder) {
  const isWaketime = reminder.id === WAKETIME_REMINDER_ID;
  const actions = isWaketime
    ? [
        { action: "woke", title: "Wstałem" },
        { action: "snooze", title: "Drzemka 10 min" },
      ]
    : undefined;

  if ("Notification" in window && Notification.permission === "granted") {
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification("ControlBalance", {
          body: reminder.label,
          tag: reminder.id,
          data: { reminderId: reminder.id },
          actions,
        });
      } else {
        new Notification("ControlBalance", { body: reminder.label, tag: reminder.id });
      }
    } catch (_) {
      new Notification("ControlBalance", { body: reminder.label, tag: reminder.id });
    }
  }
  window.dispatchEvent(new CustomEvent("cb:reminder-fired", { detail: reminder }));
}

/** Obsługa akcji klikniętej na powiadomieniu (przekazanej z service workera). */
export async function handleNotificationAction(reminderId, action) {
  if (action === "snooze") {
    await snoozeReminder(reminderId, 10);
    return;
  }
  if (action === "woke" && reminderId === WAKETIME_REMINDER_ID) {
    // Finalizację snu (stopSleep) wykonuje app.js — ma dostęp do stanu
    // startedAt w localStorage, którego service worker nie widzi.
    window.dispatchEvent(new CustomEvent("cb:action-woke"));
    return;
  }
  await acknowledgeReminder(reminderId);
}

/**
 * Pobiera dzień+przypomnienia, woła DecisionEngine.evaluate(), wykonuje
 * zwrócone decyzje. Wywoływane cyklicznie z app.js.
 */
export async function checkDueReminders(todayKeyFn) {
  const date = todayKeyFn();
  const [day, reminders, blocks] = await Promise.all([
    DataStore.getDay(date),
    DataStore.listReminders(),
    listScheduleBlocks(),
  ]);
  const now = new Date();

  // DayMode od G11 jest wyliczany z harmonogramu (day.mode to już tylko
  // wyjątek na ten dzień) — nakładamy wyliczoną wartość na kopię dnia
  // przekazywaną do DecisionEngine, nie zmieniając kontraktu evaluate().
  const effectiveDay = { ...day, mode: effectiveDayMode(day, blocks, date) };
  const decisions = evaluate({ day: effectiveDay, reminders, now });

  for (const decision of decisions) {
    const reminder = reminders.find((r) => r.id === decision.reminderId);
    if (!reminder) continue;

    if (decision.type === "auto-ack") {
      reminder.pendingAck = false;
      await DataStore.saveReminder(reminder);
      continue;
    }

    if (decision.type === "fire") {
      reminder.pendingAck = true;
      reminder.lastNotifiedAt = now.toISOString();
      if (!decision.repeatFire) reminder.lastFiredDate = todayStr(now);
      await DataStore.saveReminder(reminder);
      await fireNotification({ ...reminder, severity: decision.severity });
    }
  }
}

/** Przypomnienia aktualnie w eskalacji (do baneru w UI). */
export async function getPendingEscalations() {
  const all = await DataStore.listReminders();
  return all.filter((r) => r.active && r.pendingAck && (r.severity === "visual" || r.severity === "firm"));
}
