import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  isOnboardingComplete,
  markOnboardingComplete,
  resetOnboarding,
  initOnboarding,
} from "../site/app/src/onboarding.js";
import { DataStore } from "../site/app/src/datastore.js";
import { activeProfile } from "../site/app/src/profiles.js";

const FAKE_MODULES = [
  { key: "sleep", label: "Sen", container: "dock" },
  { key: "diet", label: "Dieta", container: "drawer" },
  { key: "budget", label: "Budżet", container: "drawer" },
];

describe("onboarding flags", () => {
  beforeEach(() => {
    resetOnboarding();
  });

  it("is incomplete by default", () => {
    expect(isOnboardingComplete()).toBe(false);
  });

  it("marks complete", () => {
    markOnboardingComplete();
    expect(isOnboardingComplete()).toBe(true);
  });

  it("can be reset", () => {
    markOnboardingComplete();
    resetOnboarding();
    expect(isOnboardingComplete()).toBe(false);
  });
});

describe("onboarding wizard UI", () => {
  beforeEach(() => {
    resetOnboarding();
    document.body.innerHTML = "";
  });

  afterEach(() => {
    const overlay = document.getElementById("onboarding-overlay");
    if (overlay) overlay.remove();
  });

  it("renders the wizard overlay", async () => {
    await initOnboarding(FAKE_MODULES, () => {});
    const overlay = document.getElementById("onboarding-overlay");
    expect(overlay).not.toBeNull();
    expect(overlay.hidden).toBe(false);
    expect(document.querySelector(".onboarding-step h2").textContent).toBe("Witaj w ControlBalance");
  });

  it("advances through steps and saves profile data", async () => {
    const completed = new Promise((resolve) => initOnboarding(FAKE_MODULES, resolve));

    // Step 1: welcome -> next
    document.getElementById("onboarding-next").click();

    // Step 2: body -> fill data -> next
    await new Promise((r) => setTimeout(r, 10));
    document.getElementById("ob-sex").value = "M";
    document.getElementById("ob-birth-year").value = "1990";
    document.getElementById("ob-height").value = "180";
    document.getElementById("ob-weight").value = "80";
    document.getElementById("onboarding-next").click();

    // Step 3: goals -> select one -> next
    await new Promise((r) => setTimeout(r, 10));
    document.querySelector('[data-value="sleep"]').click();
    document.getElementById("onboarding-next").click();

    // Step 4: modules -> leave defaults -> next
    await new Promise((r) => setTimeout(r, 10));
    document.getElementById("onboarding-next").click();

    // Step 5: ready -> finish
    await new Promise((r) => setTimeout(r, 10));
    document.getElementById("onboarding-next").click();

    await completed;

    const profile = await activeProfile();
    expect(profile).not.toBeNull();
    expect(profile.name).toBe("Ja");
    expect(profile.sex).toBe("M");
    expect(profile.heightCm).toBe(180);
    expect(profile.weightKg).toBe(80);
    expect(profile.enabledModules).toContain("sleep");
    expect(profile.enabledModules).toContain("diet");

    const goals = await DataStore.getSetting("cb:onboardingGoals");
    expect(goals).toContain("sleep");
  });
});
