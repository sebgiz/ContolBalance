/**
 * Onboarding wizard (GOAL V2.0.2).
 * Pełnoekranowy wizard wyświetlany przy pierwszym uruchomieniu.
 * Zbiera dane biometryczne, cele i włączone moduły, a następnie zapisuje
 * je do `DataStore` i istniejącego systemu profili (`profiles.js`).
 */
import { DataStore } from "./datastore.js";
import {
  ensureDefaultProfile,
  listProfiles,
  getActiveProfileId,
  setActiveProfileId,
  setProfileBodyData,
  setProfileEnabledModules,
} from "./profiles.js";
import { calculateBMR, calculateTDEE } from "./bodyMetrics.js";

const ONBOARDING_KEY = "cb:onboardingComplete";

/** @returns {boolean} */
export function isOnboardingComplete() {
  try {
    return localStorage.getItem(ONBOARDING_KEY) === "1";
  } catch (_) {
    return false;
  }
}

export function markOnboardingComplete() {
  try {
    localStorage.setItem(ONBOARDING_KEY, "1");
  } catch (_) {
    // ignore
  }
}

export function resetOnboarding() {
  try {
    localStorage.removeItem(ONBOARDING_KEY);
  } catch (_) {
    // ignore
  }
}

const STEPS = [
  {
    id: "welcome",
    title: "Witaj w ControlBalance",
    body: "Osobisty asystent balansu życia. Twoje dane zostają na urządzeniu — bez logowania, bez chmury.",
  },
  {
    id: "body",
    title: "Twój profil",
    body: "Pozwól obliczyć spersonalizowane wskaźniki (BMR/TDEE) i dopasować sugestie.",
  },
  {
    id: "goals",
    title: "Twoje priorytety",
    body: "Zaznacz obszary, nad którymi chcesz aktualnie pracować.",
  },
  {
    id: "modules",
    title: "Moduły",
    body: "Włącz te sekcje, których potrzebujesz. Zawsze możesz zmienić to później.",
  },
  {
    id: "ready",
    title: "Gotowe",
    body: "Zaczynamy. Możesz w dowolnym momencie wrócić do tych ustawień w profilu.",
  },
];

const ALL_GOALS = [
  { key: "sleep", label: "Sen i regeneracja" },
  { key: "work", label: "Praca i produktywność" },
  { key: "diet", label: "Dieta i odżywianie" },
  { key: "activity", label: "Ruch i aktywność" },
  { key: "budget", label: "Budżet i finanse" },
  { key: "wellbeing", label: "Zdrowie psychiczne" },
];

/** @param {{key:string,label:string,container:string,icon?:string}[]} allModules */
function createWizardHTML(allModules) {
  const sortedModules = [...allModules].sort((a, b) => a.label.localeCompare(b.label));
  return `
    <div id="onboarding-overlay" class="onboarding-overlay" hidden>
      <div class="onboarding-card">
        <div class="onboarding-progress">
          ${STEPS.map((s, idx) => `<span class="onboarding-dot" data-step="${idx}"></span>`).join("")}
        </div>
        <div class="onboarding-content">
          ${STEPS.map(
            (s, idx) => `
            <div class="onboarding-step" data-step="${idx}" hidden>
              <h2>${s.title}</h2>
              <p class="onboarding-lead">${s.body}</p>
              <div class="onboarding-fields"></div>
            </div>
          `
          ).join("")}
        </div>
        <div class="onboarding-actions">
          <button type="button" id="onboarding-prev" class="ghost-small">Wstecz</button>
          <button type="button" id="onboarding-next" class="primary">Dalej</button>
        </div>
      </div>
    </div>
    <template id="onboarding-fields-body">
      <label class="onboarding-field">
        <span>Płeć</span>
        <select id="ob-sex">
          <option value="">Nie podaję</option>
          <option value="M">Mężczyzna</option>
          <option value="K">Kobieta</option>
        </select>
      </label>
      <label class="onboarding-field">
        <span>Rok urodzenia</span>
        <input type="number" id="ob-birth-year" min="1900" max="2100" placeholder="np. 1990" />
      </label>
      <label class="onboarding-field">
        <span>Wzrost (cm)</span>
        <input type="number" id="ob-height" min="50" max="270" placeholder="np. 175" />
      </label>
      <label class="onboarding-field">
        <span>Waga (kg)</span>
        <input type="number" id="ob-weight" min="20" max="300" step="0.1" placeholder="np. 70" />
      </label>
    </template>
    <template id="onboarding-fields-goals">
      <div class="onboarding-chips" id="ob-goals">
        ${ALL_GOALS.map((g) => `<button type="button" class="onboarding-chip" data-value="${g.key}">${g.label}</button>`).join("")}
      </div>
    </template>
    <template id="onboarding-fields-modules">
      <div class="onboarding-modules" id="ob-modules">
        ${sortedModules
          .map(
            (m) => `
          <label class="onboarding-module-toggle">
            <input type="checkbox" value="${m.key}" checked />
            <span class="module-toggle-card">
              <strong>${m.label}</strong>
              <small>${m.container === "drawer" ? "w menu bocznym" : "na dolnym pasku"}</small>
            </span>
          </label>
        `
          )
          .join("")}
      </div>
    </template>
  `;
}

function getBodyValues() {
  const sexEl = document.getElementById("ob-sex");
  const birthYearEl = document.getElementById("ob-birth-year");
  const heightEl = document.getElementById("ob-height");
  const weightEl = document.getElementById("ob-weight");
  return {
    sex: sexEl ? sexEl.value || null : null,
    birthYear: birthYearEl ? parseInt(birthYearEl.value, 10) || null : null,
    heightCm: heightEl ? parseInt(heightEl.value, 10) || null : null,
    weightKg: weightEl ? parseFloat(weightEl.value) || null : null,
  };
}

function getSelectedGoals() {
  const chips = document.querySelectorAll("#ob-goals .onboarding-chip.selected");
  return Array.from(chips).map((c) => c.dataset.value);
}

function getSelectedModules() {
  const checks = document.querySelectorAll("#ob-modules input[type=checkbox]:checked");
  return Array.from(checks).map((c) => c.value);
}

export async function initOnboarding(allModules, onComplete) {
  if (isOnboardingComplete()) return;

  const existing = document.getElementById("onboarding-overlay");
  if (existing) existing.remove();

  const wrapper = document.createElement("div");
  wrapper.innerHTML = createWizardHTML(allModules);
  document.body.appendChild(wrapper);

  const overlay = document.getElementById("onboarding-overlay");
  const steps = document.querySelectorAll(".onboarding-step");
  const dots = document.querySelectorAll(".onboarding-dot");
  const prevBtn = document.getElementById("onboarding-prev");
  const nextBtn = document.getElementById("onboarding-next");

  function injectFields(idx) {
    const stepEl = steps[idx];
    const fields = stepEl.querySelector(".onboarding-fields");
    const stepId = STEPS[idx].id;
    fields.innerHTML = "";
    const tpl = document.getElementById(`onboarding-fields-${stepId}`);
    if (tpl) {
      fields.appendChild(tpl.content.cloneNode(true));
      if (stepId === "goals") {
        fields.querySelectorAll(".onboarding-chip").forEach((chip) => {
          chip.addEventListener("click", () => chip.classList.toggle("selected"));
        });
      }
    }
  }

  let current = 0;
  function renderStep() {
    steps.forEach((s, i) => (s.hidden = i !== current));
    dots.forEach((d, i) => d.classList.toggle("active", i === current));
    injectFields(current);
    prevBtn.hidden = current === 0;
    nextBtn.textContent = current === STEPS.length - 1 ? "Zaczynamy" : "Dalej";
  }

  async function finish() {
    const body = getBodyValues();
    const goals = getSelectedGoals();
    const enabledModules = getSelectedModules();

    await ensureDefaultProfile(allModules.map((m) => m.key));
    const profiles = await listProfiles();
    const activeId = await getActiveProfileId();
    const profile = profiles.find((p) => p.id === activeId) || profiles[0];

    if (profile) {
      await setProfileBodyData(profile.id, body);
      await setProfileEnabledModules(profile.id, enabledModules);
      await DataStore.setSetting("cb:onboardingGoals", goals);
    }

    markOnboardingComplete();
    overlay.hidden = true;
    overlay.remove();
    if (onComplete) onComplete();
  }

  nextBtn.addEventListener("click", () => {
    if (current < STEPS.length - 1) {
      current += 1;
      renderStep();
    } else {
      finish();
    }
  });

  prevBtn.addEventListener("click", () => {
    if (current > 0) {
      current -= 1;
      renderStep();
    }
  });

  overlay.hidden = false;
  renderStep();
}

export async function getOnboardingGoals() {
  return (await DataStore.getSetting("cb:onboardingGoals")) || [];
}
