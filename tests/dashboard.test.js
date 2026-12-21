import { describe, it, expect } from "vitest";
import { formatHoursMin, formatDecimalHours, daySummaryStats, weekSummary } from "../app/src/dashboard.js";

describe("formatHoursMin", () => {
  it("formats minutes only", () => {
    expect(formatHoursMin(25)).toBe("25 min");
  });

  it("formats hours and minutes", () => {
    expect(formatHoursMin(95)).toBe("1 godz 35 min");
  });

  it("formats whole hours", () => {
    expect(formatHoursMin(120)).toBe("2 godz 0 min");
  });
});

describe("formatDecimalHours", () => {
  it("uses polish comma", () => {
    expect(formatDecimalHours(7.5)).toBe("7,5h");
  });
});

describe("daySummaryStats", () => {
  it("reports sleep in target range", () => {
    const stats = daySummaryStats({ sleep: { hours: 8 } });
    expect(stats.sleepHours).toBe(8);
    expect(stats.sleepInTargetRange).toBe(true);
  });

  it("detects meal gap warning", () => {
    const day = {
      activities: [
        { type: "posilek", startedAt: "2026-12-21T08:00:00", durationMin: 30 },
        { type: "posilek", startedAt: "2026-12-21T15:00:00", durationMin: 30 },
      ],
    };
    const stats = daySummaryStats(day);
    expect(stats.mealGapWarning).toBe(true);
    expect(stats.maxMealGapMin).toBe(420);
  });

  it("counts tasks done", () => {
    const stats = daySummaryStats({}, [{ done: true }, { done: false }, { done: true }]);
    expect(stats.tasksDone).toBe(2);
    expect(stats.tasksTotal).toBe(3);
  });

  it("flags late last meal", () => {
    const day = {
      activities: [{ type: "posilek", startedAt: "2026-12-21T21:00:00", durationMin: 30 }],
    };
    const stats = daySummaryStats(day);
    expect(stats.lastMealLate).toBe(true);
  });
});

describe("weekSummary", () => {
  it("aggregates sleep and work across days", () => {
    const days = [
      { sleep: { hours: 7 }, workBlocks: [{ startedAt: "T09:00", endedAt: "T17:00" }] },
      { sleep: { hours: 9 }, workBlocks: [] },
    ];
    const summary = weekSummary(days);
    expect(summary.avgSleep).toBe(8);
    expect(summary.workAlarm).toBe(false);
  });

  it("triggers work alarm above 55 hours", () => {
    const days = Array(7).fill({
      workBlocks: [{ startedAt: "2026-12-21T08:00:00", endedAt: "2026-12-21T18:00:00" }],
    });
    const summary = weekSummary(days);
    expect(summary.workAlarm).toBe(true);
  });

  it("warns when no culture day", () => {
    const days = [{ activities: [] }];
    const summary = weekSummary(days);
    expect(summary.cultureWarning).toBe(true);
    expect(summary.cultureDaysCount).toBe(0);
  });
});
