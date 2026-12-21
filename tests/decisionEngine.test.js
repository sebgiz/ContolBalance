import { describe, it, expect } from "vitest";
import { evaluate } from "../app/src/decisionEngine.js";

function makeReminder(overrides = {}) {
  return {
    id: "r1",
    label: "Test",
    triggerAt: "08:00",
    repeat: "none",
    active: true,
    severity: "gentle",
    category: "general",
    suppressIf: null,
    pendingAck: false,
    lastFiredDate: null,
    lastNotifiedAt: null,
    snoozeUntil: null,
    ...overrides,
  };
}

function time(hh, mm = 0, ss = 0, date = "2026-12-21") {
  return new Date(`${date}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`);
}

describe("DecisionEngine.evaluate", () => {
  it("fires a one-time reminder when due", () => {
    const reminder = makeReminder({ triggerAt: "2026-12-21T08:00:00" });
    const decisions = evaluate({ day: {}, reminders: [reminder], now: time(8, 30) });
    expect(decisions).toHaveLength(1);
    expect(decisions[0]).toMatchObject({ type: "fire", reminderId: "r1", repeatFire: false });
  });

  it("does not fire a one-time reminder before due time", () => {
    const reminder = makeReminder({ triggerAt: "2026-12-21T08:00:00" });
    const decisions = evaluate({ day: {}, reminders: [reminder], now: time(7, 30) });
    expect(decisions).toHaveLength(0);
  });

  it("fires a daily reminder only once per day", () => {
    const reminder = makeReminder({ repeat: "daily", triggerAt: "08:00" });
    const decisionsFirst = evaluate({ day: {}, reminders: [reminder], now: time(9) });
    expect(decisionsFirst).toHaveLength(1);

    const alreadyFired = { ...reminder, lastFiredDate: "2026-12-21" };
    const decisionsSecond = evaluate({ day: {}, reminders: [alreadyFired], now: time(9) });
    expect(decisionsSecond).toHaveLength(0);
  });

  it("suppresses sleep reminder when sleep already started", () => {
    const reminder = makeReminder({ category: "sleep", suppressIf: "sleepStarted" });
    const day = { sleep: { startedAt: "2026-12-21T23:00:00" } };
    const decisions = evaluate({ day, reminders: [reminder], now: time(23, 30) });
    expect(decisions).toHaveLength(0);
  });

  it("auto-acks a pending reminder when suppress condition is met", () => {
    const reminder = makeReminder({
      category: "sleep",
      suppressIf: "sleepStarted",
      pendingAck: true,
    });
    const day = { sleep: { startedAt: "2026-12-21T23:00:00" } };
    const decisions = evaluate({ day, reminders: [reminder], now: time(23, 30) });
    expect(decisions).toHaveLength(1);
    expect(decisions[0]).toMatchObject({ type: "auto-ack", reminderId: "r1" });
  });

  it("suppresses work reminders in sick/vacation/holiday mode", () => {
    const reminder = makeReminder({ category: "work" });
    for (const mode of ["sick", "vacation", "holiday"]) {
      const decisions = evaluate({ day: { mode }, reminders: [reminder], now: time(9) });
      expect(decisions).toHaveLength(0);
    }
  });

  it("respects snoozeUntil", () => {
    const snoozeUntil = new Date("2026-12-21T10:00:00").toISOString();
    const reminder = makeReminder({ snoozeUntil });
    const decisions = evaluate({ day: {}, reminders: [reminder], now: time(9, 30) });
    expect(decisions).toHaveLength(0);
  });

  it("fires after snooze expires", () => {
    const now = new Date("2026-12-21T10:00:00.001Z");
    const reminder = makeReminder({
      snoozeUntil: new Date("2026-12-21T09:50:00.000Z").toISOString(),
      triggerAt: "2026-12-21T08:00:00.000Z",
    });
    const decisions = evaluate({ day: {}, reminders: [reminder], now });
    expect(decisions).toHaveLength(1);
  });

  it("repeats visual reminder after interval", () => {
    const nowEarly = new Date("2026-12-21T07:55:00.000Z");
    const nowAfter = new Date("2026-12-21T08:00:00.001Z");
    const reminder = makeReminder({
      severity: "visual",
      repeat: "daily",
      triggerAt: "08:00",
      pendingAck: true,
      lastNotifiedAt: new Date("2026-12-21T07:50:00.000Z").toISOString(),
      lastFiredDate: "2026-12-21",
    });
    const decisions = evaluate({ day: {}, reminders: [reminder], now: nowEarly });
    expect(decisions).toHaveLength(0);

    const decisionsAfterInterval = evaluate({ day: {}, reminders: [reminder], now: nowAfter });
    expect(decisionsAfterInterval).toHaveLength(1);
    expect(decisionsAfterInterval[0]).toMatchObject({ type: "fire", repeatFire: true });
  });

  it("does not repeat gentle reminders", () => {
    const reminder = makeReminder({
      severity: "gentle",
      pendingAck: true,
      lastNotifiedAt: new Date("2026-12-21T07:00:00").toISOString(),
    });
    const decisions = evaluate({ day: {}, reminders: [reminder], now: time(12) });
    expect(decisions).toHaveLength(0);
  });

  it("ignores inactive reminders", () => {
    const reminder = makeReminder({ active: false });
    const decisions = evaluate({ day: {}, reminders: [reminder], now: time(12) });
    expect(decisions).toHaveLength(0);
  });
});
