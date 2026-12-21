import { describe, it, expect } from "vitest";
import { calculateBMR, calculateTDEE } from "../app/src/bodyMetrics.js";

describe("calculateBMR", () => {
  it("returns null for incomplete data", () => {
    expect(calculateBMR({})).toBeNull();
    expect(calculateBMR({ sex: "M", weightKg: 70 })).toBeNull();
  });

  it("calculates BMR for a 30-year-old male", () => {
    const body = { sex: "M", birthYear: 1996, heightCm: 180, weightKg: 80 };
    const age = new Date().getFullYear() - 1996;
    const expected = Math.round(10 * 80 + 6.25 * 180 - 5 * age + 5);
    expect(calculateBMR(body)).toBe(expected);
  });

  it("calculates BMR for a 30-year-old female", () => {
    const body = { sex: "K", birthYear: 1996, heightCm: 165, weightKg: 60 };
    const age = new Date().getFullYear() - 1996;
    const expected = Math.round(10 * 60 + 6.25 * 165 - 5 * age - 161);
    expect(calculateBMR(body)).toBe(expected);
  });

  it("rejects non-positive measurements", () => {
    expect(calculateBMR({ sex: "M", birthYear: 1996, heightCm: 0, weightKg: 80 })).toBeNull();
    expect(calculateBMR({ sex: "M", birthYear: 1996, heightCm: 180, weightKg: -5 })).toBeNull();
  });

  it("rejects unrealistic ages", () => {
    expect(calculateBMR({ sex: "M", birthYear: 2200, heightCm: 180, weightKg: 80 })).toBeNull();
  });
});

describe("calculateTDEE", () => {
  it("returns null without BMR or activity level", () => {
    expect(calculateTDEE({})).toBeNull();
    expect(calculateTDEE({ sex: "M", birthYear: 1996, heightCm: 180, weightKg: 80 })).toBeNull();
  });

  it("calculates TDEE", () => {
    const body = { sex: "M", birthYear: 1996, heightCm: 180, weightKg: 80, activityLevel: 1.55 };
    const bmr = calculateBMR(body);
    expect(calculateTDEE(body)).toBe(Math.round(bmr * 1.55));
  });
});
