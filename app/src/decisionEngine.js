/**
 * DecisionEngine — jedyny punkt, w którym zapada decyzja "czy i jak mocno
 * przypomnieć / zasugerować". Patrz ARCHITECTURE_MANIFEST.md §7a.
 *
 * Kontrakt: evaluate(context) -> Decision[]
 *   context: { day, reminders, now }
 *   Decision: { type:'fire'|'auto-ack', reminderId, severity, label, repeatFire }
 *
 * V2 (G2): implementacja czysto regułowa. Żaden inny moduł nie zawiera
 * własnej logiki "czy eskalować" — tylko woła evaluate() i wykonuje
 * zwrócone decyzje (side effects: notyfikacje, zapis stanu, UI).
 *
 * V3+ (dopiero gdy konkretny moduł tego wymaga, patrz manifest §7a):
 * ta funkcja może delegować WYBRANE decyzje do lokalnego, open-source LLM —
 * kontrakt wejścia/wyjścia (context -> Decision[]) pozostaje identyczny,
 * więc UI i moduły domenowe nie wymagają zmian.
 */

const REPEAT_INTERVAL_MS = {
  visual: 5 * 60 * 1000, // ponawiaj co 5 min dopóki nieodnotowane
  firm: 2 * 60 * 1000, // co 2 min — mocniejsza eskalacja
};

function todayStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isDue(reminder, now) {
  if (reminder.repeat === "daily") {
    const [hh, mm] = reminder.triggerAt.split(":").map(Number);
    return now.getHours() > hh || (now.getHours() === hh && now.getMinutes() >= mm);
  }
  return now >= new Date(reminder.triggerAt);
}

function firedToday(reminder, now) {
  return reminder.lastFiredDate === todayStr(now);
}

/** Czy warunek wstrzymujący przypomnienie jest już spełniony (np. sen rozpoczęty/zakończony). */
function suppressConditionMet(reminder, day) {
  if (reminder.suppressIf === "sleepStarted") {
    return !!(day && day.sleep && day.sleep.startedAt);
  }
  if (reminder.suppressIf === "sleepEnded") {
    return !!(day && day.sleep && day.sleep.endedAt);
  }
  if (reminder.suppressIf === "workStarted") {
    return !!(day && day.workBlocks && day.workBlocks.some((b) => !b.endedAt));
  }
  return false;
}

/** Czy DayMode wygasza tę kategorię przypomnień (np. praca w trybie 'sick'). */
function suppressedByDayMode(reminder, dayMode) {
  if (!reminder.category || reminder.category !== "work") return false;
  return dayMode === "sick" || dayMode === "vacation" || dayMode === "holiday";
}

/**
 * @param {{day: object, reminders: object[], now: Date}} context
 * @returns {Array<{type:string, reminderId:string, severity:string, label:string, repeatFire:boolean}>}
 */
export function evaluate({ day, reminders, now }) {
  const decisions = [];
  const dayMode = day?.mode || "work";

  for (const r of reminders) {
    if (!r.active) continue;
    if (suppressedByDayMode(r, dayMode)) continue;
    if (r.snoozeUntil && now.getTime() < new Date(r.snoozeUntil).getTime()) continue;

    const conditionMet = suppressConditionMet(r, day);

    if (conditionMet) {
      if (r.pendingAck) {
        decisions.push({ type: "auto-ack", reminderId: r.id, severity: r.severity, label: r.label, repeatFire: false });
      }
      continue; // warunek spełniony — nic więcej do zrobienia dla tego przypomnienia
    }

    if (!isDue(r, now)) continue;

    if (!r.pendingAck) {
      if (r.repeat === "daily" && firedToday(r, now)) continue; // już odpalone dziś, czeka na ack albo minął dzień
      decisions.push({ type: "fire", reminderId: r.id, severity: r.severity, label: r.label, repeatFire: false });
    } else if (r.severity !== "gentle") {
      const interval = REPEAT_INTERVAL_MS[r.severity] || REPEAT_INTERVAL_MS.visual;
      const last = r.lastNotifiedAt ? new Date(r.lastNotifiedAt).getTime() : 0;
      if (now.getTime() - last >= interval) {
        decisions.push({ type: "fire", reminderId: r.id, severity: r.severity, label: r.label, repeatFire: true });
      }
    }
  }

  return decisions;
}
