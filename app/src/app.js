/**
 * Bootstrap aplikacji: nawigacja między widokami + spięcie modułów domenowych z DOM.
 */
import { DataStore, todayKey, requestPersistentStorage } from "./datastore.js";
import { renderDayTimeline } from "./timeline.js";
import { isSleepRunning, startSleep, stopSleep, migrateLegacySleepState } from "./sleep.js";
import { isWorkRunning, startWork, stopWork, activeWorkLabel, migrateLegacyWorkState } from "./work.js";
import { ACTIVITY_TYPES, MEAL_TYPE_KEY, addActivity, removeActivity, activityLabel, activityDisplayLabel, colorForActivityType } from "./activity.js";
import {
  listScheduleBlocks,
  createScheduleBlock,
  updateScheduleBlock,
  deleteScheduleBlock,
  setScheduleBlockActive,
  occurrencesForDate,
  effectiveDayMode,
  recurrenceLabel,
  editSingleOccurrence,
  undoSingleOccurrenceCorrection,
} from "./schedule.js";
import { listTasksForDate, createTask, toggleTaskOnDate, removeTask, isTaskDoneOn, taskRecurrenceLabel } from "./tasks.js";
import {
  requestNotificationPermission,
  addReminder,
  removeReminder,
  setReminderActive,
  checkDueReminders,
  acknowledgeReminder,
  getPendingEscalations,
  setupBedtimeReminder,
  setupWaketimeReminder,
  snoozeReminder,
  handleNotificationAction,
  BEDTIME_REMINDER_ID,
  WAKETIME_REMINDER_ID,
} from "./reminders.js";
import { formatHoursMin, formatDecimalHours, daySummaryStats, weekSummary, WEEKLY_TARGETS } from "./dashboard.js";
import { allModules } from "./moduleRegistry.js";
import {
  ensureDefaultProfile,
  activeProfile,
  listProfiles,
  getActiveProfileId,
  setActiveProfileId,
  createProfile,
  renameProfile,
  setProfileEnabledModules,
  setProfileBodyData,
  deleteProfile,
} from "./profiles.js";
import { calculateBMR, calculateTDEE } from "./bodyMetrics.js";
import {
  getBudgetProfile,
  saveBudgetProfile,
  addBudgetEntry,
  removeBudgetEntry,
  listBudgetEntries,
  monthTotals,
  EXPENSE_CATEGORIES,
} from "./budget.js";
import {
  isConsentAccepted,
  acceptConsent,
  createThread,
  joinThread,
  connectThread,
  disconnectThread,
  sendMessage as sendChatMessage,
  threadStatus,
  inviteLink,
  getRelayUrls,
  setRelayUrls,
} from "./chat.js";
import { WHO5_QUESTIONS, WHO5_SCALE, isoWeekKey, getCheckinForWeek, saveWeeklyCheckin, recentCheckins } from "./wellbeing.js";
import {
  getDietProfile,
  saveDietProfile,
  listRecipes,
  createRecipe,
  removeRecipe,
  recipeCaloriesPerServing,
  listPantryItems,
  addPantryAmount,
  removePantryItem,
  listMealPlanEntries,
  addMealPlanEntry,
  removeMealPlanEntry,
  markMealEaten,
  generateShoppingList,
  generateMealPlan,
} from "./diet.js";
import { NUTRITION_SEED, findNutritionItem } from "./data/nutritionSeed.js";
import { init as initDietView, render as renderDietView } from "./views/dietView.js";
import { init as initBudgetView, render as renderBudgetView } from "./views/budgetView.js";
import { initOnboarding, isOnboardingComplete } from "./onboarding.js";

initDietView();
initBudgetView();

const dateEl = document.getElementById("header-date");
dateEl.textContent = new Date().toLocaleDateString("pl-PL", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

// ---- Nawigacja ----
// Trzy wejścia do tej samej logiki (ikona Profilu w nagłówku + Dock dolny +
// szuflada hamburgera), RESEARCH_NOTES §23 — przebudowa po dwóch odrzuconych
// próbach (§21/§22). Dock renderowany dynamicznie (patrz renderDock poniżej)
// — stąd `nav.bottom-nav button` to LIVE query, nie zamrożony NodeList z
// czasu, gdy bar był statycznym HTML-em (kiedyś pusty na starcie od §23).
function switchToView(viewId) {
  document.querySelectorAll("section.view").forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
  document
    .querySelectorAll("nav.bottom-nav button")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === viewId));
  if (viewId === "view-week") renderWeek();
  if (viewId === "view-chat" && !currentThreadId) renderChatThreadList();
  if (viewId === "view-schedule") renderScheduleBlockList();
  if (viewId === "view-diet") renderDietView();
  if (viewId === "view-budget") renderBudgetView();
  if (viewId === "view-store") renderStoreView();
  if (viewId === "view-profile") renderProfileScreen();
}

const navDrawerOverlay = document.getElementById("nav-drawer-overlay");
document.getElementById("btn-hamburger").addEventListener("click", () => {
  navDrawerOverlay.hidden = false;
});
document.getElementById("btn-close-drawer").addEventListener("click", () => {
  navDrawerOverlay.hidden = true;
});
navDrawerOverlay.querySelectorAll(".nav-drawer-list button[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    switchToView(btn.dataset.view);
    navDrawerOverlay.hidden = true;
  });
});

// Ikona Profilu w nagłówku (§23) — stałe, zawsze widoczne wejście do
// "Profil" jako realnego, odrębnego kontenera (feedback właściciela po
// §21/§22: pozycja na liście w szufladzie nie wystarczała).
document.getElementById("btn-profile-avatar").addEventListener("click", () => {
  switchToView("view-profile");
});

/**
 * Inicjał aktywnego profilu w nagłówku (ta sama logika co hero na ekranie
 * Profil, §22) — wywoływane z renderDock (startup + każda zmiana modułów)
 * i z renderProfileScreen (np. po zmianie nazwy, która nie przechodzi przez
 * applyModuleVisibility).
 */
function updateHeaderAvatar(profile) {
  const el = document.getElementById("profile-avatar-header-initial");
  if (el) el.textContent = profile?.name ? profile.name.trim().charAt(0).toUpperCase() : "?";
}

// ---- Profile i wybór modułów (G8, część lokalna, 2026-11-15) ----
// Patrz RESEARCH_NOTES §16, Architecture Manifest §7z, src/profiles.js.
// Moduły, które mają WŁASNY widok nawigacyjny (w odróżnieniu od sleep/
// work/activity, które żyją wyłącznie jako bloki `[data-module]` w "Dziś") —
// wyłączenie chowa przycisk w drawerze i usuwa go z kandydatów na slot
// w Dock (patrz renderDock, §23).
const MODULE_NAV_VIEW = { tasks: "view-tasks", diet: "view-diet", budget: "view-budget" };

async function applyModuleVisibility() {
  const profile = await activeProfile();
  const enabled = new Set(profile ? profile.enabledModules : allModules().map((m) => m.key));

  document.querySelectorAll("[data-module]").forEach((el) => {
    el.hidden = !enabled.has(el.dataset.module);
  });

  for (const [moduleKey, viewId] of Object.entries(MODULE_NAV_VIEW)) {
    const show = enabled.has(moduleKey);
    document.querySelectorAll(`.nav-drawer-list button[data-view="${viewId}"]`).forEach((btn) => {
      btn.hidden = !show;
    });
    // Jeśli właśnie wyłączony moduł był aktywnym widokiem — wróć na "Dziś"
    // (zamiast zostawić użytkownika na schowanym, niedostępnym z nawigacji ekranie).
    if (!show && document.getElementById(viewId)?.classList.contains("active")) {
      switchToView("view-today");
    }
  }

  await renderDock();
}

// Liczba ŚRODKOWYCH slotów w Dock — poza dwoma zakotwiczonymi krańcami
// ("Dziś"/"Plan" po lewej, "Sklep" po prawej). Razem z krańcami daje max
// 5 pozycji w barze — ten sam limit, co dotychczasowy (RESEARCH_NOTES §7.3).
const DOCK_MIDDLE_SLOTS = 2;

/**
 * Dock (RESEARCH_NOTES §23) — pasek dolny o STAŁEJ pozycji, ale WYBIERANEJ
 * zawartości (wzorzec iOS/macOS Dock — nie dwa ruchome paski). "Dziś" i
 * "Plan" zakotwiczone po lewej (home + rdzeń appki wybrany świadomie w
 * §7y, nie moduł do wyłączania), "Sklep" zakotwiczone po prawej (stąd się
 * dodaje/odłącza moduły — wzorem "More always last" z Taskito, §23.2).
 * Środek: do DOCK_MIDDLE_SLOTS modułów z MODULE_NAV_VIEW WŁĄCZONYCH w
 * aktywnym profilu, w kolejności kontenerów (CONTAINER_ORDER) — w pełni
 * deterministyczne, bez nowego trybu "Edit"/przeciągania (ryzyko
 * udokumentowane w §23.3 — case study Bloomberga: ręczne reorderowanie
 * historycznie nie działa). Moduł, który nie zmieścił się w slotach,
 * zostaje dostępny tylko z drawera — to ZAMIERZONY, łagodny overflow
 * (Taskito robi to samo), nie błąd.
 */
async function renderDock() {
  const profile = await activeProfile();
  const enabled = new Set(profile ? profile.enabledModules : allModules().map((m) => m.key));
  updateHeaderAvatar(profile);

  const containerRank = new Map(groupModulesByContainer().map((g, i) => [g.key, i]));
  const moduleContainer = (key) => allModules().find((m) => m.key === key)?.container;
  const moduleLabel = (key) => allModules().find((m) => m.key === key)?.label || key;

  const middleKeys = Object.keys(MODULE_NAV_VIEW)
    .filter((key) => enabled.has(key))
    .sort((a, b) => (containerRank.get(moduleContainer(a)) ?? 99) - (containerRank.get(moduleContainer(b)) ?? 99))
    .slice(0, DOCK_MIDDLE_SLOTS);

  const items = [
    { view: "view-today", label: "Dziś" },
    { view: "view-schedule", label: "Plan" },
    ...middleKeys.map((key) => ({ view: MODULE_NAV_VIEW[key], label: moduleLabel(key) })),
    { view: "view-store", label: "Sklep" },
  ];

  const activeViewId = document.querySelector("section.view.active")?.id || "view-today";
  const dockEl = document.getElementById("bottom-nav");
  dockEl.innerHTML = items
    .map(
      (it) => `<button data-view="${it.view}"${it.view === activeViewId ? ' class="active"' : ""}>${it.label}</button>`
    )
    .join("");
  dockEl.querySelectorAll("button[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchToView(btn.dataset.view));
  });
}

const profileSelectEl = document.getElementById("profile-select");
const profileRenameInputEl = document.getElementById("profile-rename-input");
const storeModuleListEl = document.getElementById("store-module-list");
const profileSexEl = document.getElementById("profile-sex");
const profileBirthYearEl = document.getElementById("profile-birth-year");
const profileHeightCmEl = document.getElementById("profile-height-cm");
const profileWeightKgEl = document.getElementById("profile-weight-kg");
const profileActivityLevelEl = document.getElementById("profile-activity-level");

// Grupowanie modułów wg pola `container` z manifestu (RESEARCH_NOTES
// §17/§20) — czysto prezentacyjne, ModuleRegistry zostaje płaski (żadna
// zmiana w moduleRegistry.js). Współdzielone przez ekran "Sklep" (§7zf) —
// jedyne dziś miejsce, które tego potrzebuje (pigułki w drawerze z §7ze
// zastąpione tym ekranem po decyzji właściciela, RESEARCH_NOTES §20.4).
// Kolejność kontenerów ustalona (nie alfabetyczna) — "zdrowie" pierwsze,
// bo dziś ma najwięcej modułów (Sen/Praca osobno, Aktywność, Dieta).
const CONTAINER_ORDER = ["zdrowie", "praca", "organizacja", "finanse"];
const CONTAINER_LABELS = { zdrowie: "Zdrowie", praca: "Praca", organizacja: "Organizacja", finanse: "Finanse" };

function groupModulesByContainer() {
  const groups = new Map();
  for (const m of allModules()) {
    const key = m.container || "inne";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  const orderedKeys = [
    ...CONTAINER_ORDER.filter((k) => groups.has(k)),
    ...Array.from(groups.keys()).filter((k) => !CONTAINER_ORDER.includes(k)),
  ];
  return orderedKeys.map((key) => ({ key, label: CONTAINER_LABELS[key] || "Inne", modules: groups.get(key) }));
}

async function renderProfileScreen() {
  const profiles = await listProfiles();
  const activeId = await getActiveProfileId();
  const active = profiles.find((p) => p.id === activeId) || profiles[0];

  profileSelectEl.innerHTML = profiles
    .map((p) => `<option value="${p.id}"${p.id === active?.id ? " selected" : ""}>${p.name}</option>`)
    .join("");
  profileRenameInputEl.value = active ? active.name : "";

  profileSexEl.value = active?.sex || "";
  profileBirthYearEl.value = active?.birthYear ?? "";
  profileHeightCmEl.value = active?.heightCm ?? "";
  profileWeightKgEl.value = active?.weightKg ?? "";
  profileActivityLevelEl.value = active?.activityLevel ?? "";

  // Hero tożsamości (§22) — inicjał + nazwa, niezależnie od reszty pól.
  const headerNameEl = document.getElementById("profile-header-name");
  const avatarEl = document.getElementById("profile-avatar-initial");
  if (headerNameEl) headerNameEl.textContent = active ? active.name : "—";
  if (avatarEl) avatarEl.textContent = active?.name ? active.name.trim().charAt(0).toUpperCase() : "?";
  updateHeaderAvatar(active);

  renderProfileBmrPreview(active);
}

/**
 * Podgląd BMR/TDEE na samym ekranie "Profil" (§22) — natychmiastowy
 * feedback, że wypełnione dane faktycznie coś liczą, zanim właściciel
 * w ogóle dojdzie do Diety. Ta sama logika co podpowiedź w Diecie
 * (renderDietCalorieSuggestion) — Shared Kernel, dwa miejsca odczytu.
 */
function renderProfileBmrPreview(profile) {
  const el = document.getElementById("profile-bmr-preview");
  if (!el) return;
  const bmr = calculateBMR(profile || {});
  const tdee = calculateTDEE(profile || {});
  if (!bmr) {
    el.textContent = "";
    return;
  }
  el.textContent = tdee
    ? `BMR: ${bmr} kcal/dzień (spoczynkowo) · TDEE: ${tdee} kcal/dzień (z aktywnością)`
    : `BMR: ${bmr} kcal/dzień (spoczynkowo) · wybierz poziom aktywności, żeby policzyć TDEE`;
}

document.getElementById("btn-save-body-profile").addEventListener("click", async () => {
  const activeId = await getActiveProfileId();
  if (!activeId) return;
  await setProfileBodyData(activeId, {
    sex: profileSexEl.value || null,
    birthYear: profileBirthYearEl.value ? Number(profileBirthYearEl.value) : null,
    heightCm: profileHeightCmEl.value ? Number(profileHeightCmEl.value) : null,
    weightKg: profileWeightKgEl.value ? Number(profileWeightKgEl.value) : null,
    activityLevel: profileActivityLevelEl.value ? Number(profileActivityLevelEl.value) : null,
  });
  // Odśwież podgląd na samym ekranie Profil + sugestię w Diecie (§21) —
  // jeśli ten drugi widok jest akurat otwarty.
  await renderProfileScreen();
  renderDietCalorieSuggestion();
});

// Ekran "Sklep" (§20/§7zf, 2026-11-15) — karty modułów grupowane wg
// container, "Dodaj"/"Odłącz" per moduł dla AKTYWNEGO profilu. Zastępuje
// pigułki wcześniej żyjące w drawerze (decyzja właściciela po fazie
// teorii — stały przycisk nawigacji, nie schowany ekran ustawień, mimo
// że research RESEARCH_NOTES §20.3 rekomendował inaczej).
async function renderStoreView() {
  const profiles = await listProfiles();
  const activeId = await getActiveProfileId();
  const active = profiles.find((p) => p.id === activeId) || profiles[0];
  const enabled = new Set(active ? active.enabledModules : []);

  storeModuleListEl.innerHTML = groupModulesByContainer()
    .map(({ label, modules }) => {
      const cards = modules
        .map((m) => {
          const isOn = enabled.has(m.key);
          return `<div class="list-item store-card">
            <div class="store-card-text">
              <div>${m.icon} ${m.label}</div>
              ${m.description ? `<div class="meta store-card-desc">${m.description}</div>` : ""}
            </div>
            <button type="button" class="ghost-small" data-module-key="${m.key}" aria-pressed="${isOn}">${isOn ? "Odłącz" : "Dodaj"}</button>
          </div>`;
        })
        .join("");
      return `<div class="store-group-label">${label}</div><div class="list">${cards}</div>`;
    })
    .join("");

  storeModuleListEl.querySelectorAll("[data-module-key]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!active) return;
      const pressed = btn.getAttribute("aria-pressed") === "true";
      const newEnabled = pressed
        ? active.enabledModules.filter((k) => k !== btn.dataset.moduleKey)
        : [...active.enabledModules, btn.dataset.moduleKey];
      await setProfileEnabledModules(active.id, newEnabled);
      await applyModuleVisibility();
      await renderStoreView();
    });
  });
}

profileSelectEl.addEventListener("change", async () => {
  await setActiveProfileId(profileSelectEl.value);
  await renderProfileScreen();
  await renderStoreView();
  await applyModuleVisibility();
});

document.getElementById("btn-add-profile").addEventListener("click", async () => {
  const name = window.prompt("Nazwa nowego profilu:");
  if (!name) return;
  const profile = await createProfile(name, []);
  await setActiveProfileId(profile.id);
  await renderProfileScreen();
  await renderStoreView();
  await applyModuleVisibility();
});

document.getElementById("btn-rename-profile").addEventListener("click", async () => {
  const activeId = await getActiveProfileId();
  if (!activeId || !profileRenameInputEl.value.trim()) return;
  await renameProfile(activeId, profileRenameInputEl.value);
  await renderProfileScreen();
});

document.getElementById("btn-delete-profile").addEventListener("click", async () => {
  const activeId = await getActiveProfileId();
  if (!activeId) return;
  if (!window.confirm("Usunąć ten profil? Dane modułów zostają (są wspólne) — usuwa się tylko zestaw włączonych modułów tego profilu.")) return;
  const ok = await deleteProfile(activeId);
  if (!ok) {
    window.alert("To jedyny profil — nie można go usunąć.");
    return;
  }
  await renderProfileScreen();
  await renderStoreView();
  await applyModuleVisibility();
});

// ---- Podpowiedzi "na żądanie" (ikonka ⓘ) ----
// Feedback właściciela 2026-10-21: "opisy tłumaczące powinny być ukryte,
// rozwijać się dla zainteresowanych, później to przeszkadza" — odwraca
// standard "zawsze widoczny .field-caption" wprowadzony w G14. Jeden
// delegowany handler na całą appkę (przyciski .info-dot mogą być dodawane
// dynamicznie w przyszłości, nie trzeba wtedy nic rejestrować osobno).
let openInfoPopover = null;
let openInfoPopoverBtn = null;
function closeInfoPopover() {
  if (openInfoPopover) openInfoPopover.remove();
  if (openInfoPopoverBtn) openInfoPopoverBtn.classList.remove("open");
  openInfoPopover = null;
  openInfoPopoverBtn = null;
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".info-dot");
  if (!btn) {
    closeInfoPopover();
    return;
  }
  e.stopPropagation();
  const wasOpenForThisBtn = openInfoPopoverBtn === btn;
  closeInfoPopover();
  if (wasOpenForThisBtn) return; // drugi klik na tej samej ikonce = zamknij
  const pop = document.createElement("div");
  pop.className = "info-popover";
  pop.setAttribute("role", "tooltip");
  pop.textContent = btn.dataset.tip || "";
  document.body.appendChild(pop);
  const rect = btn.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - 276));
  pop.style.left = `${left}px`;
  pop.style.top = `${rect.bottom + 6}px`;
  btn.classList.add("open");
  openInfoPopover = pop;
  openInfoPopoverBtn = btn;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeInfoPopover();
});

// ---- Wygląd: jasny/ciemny/automatyczny (feedback właściciela 2026-10-21,
// G4) — ustawienie wczytywane też przez inline-script w <head> (zapobiega
// mignięciu); tu tylko synchronizujemy selektor i obsługujemy zmianę. ----
const themeSelect = document.getElementById("theme-select");
function currentThemePreference() {
  try {
    const v = localStorage.getItem("cb:theme");
    return v === "light" || v === "dark" ? v : "auto";
  } catch (_) {
    return "auto";
  }
}
function applyTheme(theme) {
  if (theme === "light" || theme === "dark") {
    document.documentElement.setAttribute("data-theme", theme);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    localStorage.setItem("cb:theme", theme);
  } catch (_) {
    /* localStorage niedostępny — wybór nie przetrwa odświeżenia w tej sesji */
  }
}
themeSelect.value = currentThemePreference();
themeSelect.addEventListener("change", () => applyTheme(themeSelect.value));

const MODE_LABEL = { work: "Praca", off: "Wolne", sick: "Choroba", vacation: "Urlop", holiday: "Święto" };

// ---- Tryb dnia — od G11 WYLICZANY z harmonogramu (src/schedule.js); ten
// selektor ustawia już tylko WYJĄTEK na dany dzień, patrz RESEARCH_NOTES.md §6 ----
const modeSelect = document.getElementById("day-mode-select");
modeSelect.addEventListener("change", async () => {
  const date = todayKey();
  const day = await DataStore.getDay(date);
  day.mode = modeSelect.value || null;
  await DataStore.saveDay(day);
  renderToday();
});

// ---- Dziś: render ----
async function renderToday() {
  const date = todayKey();
  const day = await DataStore.getDay(date);
  const blocks = await listScheduleBlocks();
  const mode = effectiveDayMode(day, blocks, date);

  modeSelect.value = day.mode || "";
  document.getElementById("mode-badge").textContent =
    `Dziś: ${MODE_LABEL[mode] || mode}${day.mode ? " (wyjątek)" : " (wg harmonogramu)"}`;
  // Bloki odrzucone na "Zaplanowane na dziś" (patrz renderTodaySchedule) nie
  // pojawiają się na osi czasu ani w "Teraz/Dalej" — to jest sens odrzucenia
  // (feedback właściciela 2026-10-21, §7n). Sama lista pokazuje WSZYSTKO,
  // żeby dało się cofnąć odrzucenie.
  const rejectedIds = new Set(day.rejectedScheduleBlockIds || []);
  const visibleOccurrences = occurrencesForDate(blocks, day, date).filter((b) => !rejectedIds.has(b.id));
  // Zadania — od V5 niezależny store (RESEARCH_NOTES §12), nie day.tasks.
  // Jedno pobranie na render, dzielone przez: punkty na osi czasu, listę
  // "Zadania dziś" (renderTasks) i statystyki (daySummaryStats).
  const todayTasks = await listTasksForDate(date);
  // Zadania z opcjonalną godziną → punkty na osi czasu (hybryda Zadania↔Plan,
  // 2026-10-22, RESEARCH_NOTES §11). Zadania bez godziny zostają WYŁĄCZNIE
  // w checkliście (sekcja Zadania) — nie trafiają na oś.
  const taskPoints = todayTasks
    .filter((t) => t.time)
    .map((t) => ({ label: t.title, timeAbsMin: minutesOfTime(t.time), done: isTaskDoneOn(t, date) }));
  renderDayTimeline(day, "day-timeline", visibleOccurrences, taskPoints);
  await renderNowNext(blocks, day, date, rejectedIds);

  const stats = daySummaryStats(day, todayTasks.map((t) => ({ done: isTaskDoneOn(t, date) })));
  const sleepEl = document.getElementById("stat-sleep");
  sleepEl.textContent = stats.sleepHours != null ? `${stats.sleepHours}h` : "—";
  sleepEl.style.color = stats.sleepInTargetRange === false ? "var(--alert)" : "";
  document.getElementById("stat-activity").textContent = formatHoursMin(stats.activityMin);
  document.getElementById("stat-activity-sub").textContent = `cel ~${stats.activityTargetMin} min/dzień`;
  document.getElementById("stat-work").textContent = formatHoursMin(stats.workMin);
  document.getElementById("stat-meals").textContent = String(stats.mealsCount);
  const mealsSub = document.getElementById("stat-meals-sub");
  if (stats.lastMealLate) mealsSub.textContent = "ostatni posiłek późno";
  else if (stats.mealGapWarning) mealsSub.textContent = "długa przerwa między posiłkami";
  else mealsSub.textContent = " ";

  // Hero card
  const todayHeroDate = document.getElementById("today-hero-date");
  if (todayHeroDate) {
    todayHeroDate.textContent = new Date().toLocaleDateString("pl-PL", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }
  const heroBalance = document.getElementById("today-hero-balance");
  if (heroBalance) {
    const parts = [];
    if (stats.sleepHours != null) parts.push(`${stats.sleepHours}h snu`);
    parts.push(`${formatHoursMin(stats.activityMin)} aktywności`);
    parts.push(`${formatHoursMin(stats.workMin)} pracy`);
    heroBalance.textContent = parts.join(" · ");
  }

  renderTodaySchedule(blocks, day, date);

  const sleepBtn = document.getElementById("btn-sleep-toggle");
  const sleepRunning = await isSleepRunning();
  sleepBtn.classList.toggle("running", sleepRunning);
  document.getElementById("qa-sleep-label").textContent = sleepRunning ? "Zakończ sen" : "Rozpocznij sen";

  const workBtn = document.getElementById("btn-work-toggle");
  const workRunning = await isWorkRunning();
  workBtn.classList.toggle("running", workRunning);
  document.getElementById("qa-work-label").textContent = workRunning ? "Zakończ pracę" : "Rozpocznij pracę";

  const list = document.getElementById("activity-list");
  list.innerHTML = "";
  if (!day.activities.length) {
    list.innerHTML = `<div class="empty-hint">Brak aktywności dziś — dodaj pierwszą powyżej.</div>`;
  }
  for (const a of day.activities) {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <div>
        <div>${colorDotHtml(colorForActivityType(a.type))}${activityDisplayLabel(a)}</div>
        <div class="meta">${formatHoursMin(a.durationMin)}</div>
      </div>
      <button class="danger-ghost" data-remove-activity="${a.id}">Usuń</button>
    `;
    list.appendChild(item);
  }
  list.querySelectorAll("[data-remove-activity]").forEach((b) => {
    b.addEventListener("click", async () => {
      await removeActivity(date, b.dataset.removeActivity);
      renderToday();
    });
  });

  renderTasks(todayTasks, date);
}

// ---- Harmonogram (G11): lista "co dziś zaplanowane" na widoku Dziś ----
const KIND_ICON = { work: "💼", sleep: "🌙", activity: "🏃", meal: "🍽" };

// Kolor kropki per ScheduleBlock (kind+activityType) — jeden wspólny punkt
// prawdy z timeline.js (colorForActivityType w activity.js), feedback
// właściciela 2026-10-21, RESEARCH_NOTES §9.2.
function colorForScheduleBlock(b) {
  if (b.color) return b.color;
  if (b.kind === "sleep") return "#4A5578";
  if (b.kind === "work") return "#1C2033";
  return colorForActivityType(b.kind === "meal" ? MEAL_TYPE_KEY : b.activityType);
}

// Paleta swatchy do wyboru koloru bloku w Planie — Google Calendar wzorzec
// (kilka stałych odcieni, nie dowolny color picker), feedback właściciela
// 2026-10-21, §7n. `null` = "domyślny" (kolor wg typu aktywności).
const SCHED_COLOR_SWATCHES = [
  null,
  "#4A5578", "#1C2033", "#E8935C", "#C0695A",
  "#7A9E7E", "#9C8AA5", "#D4AF37", "#5B8A9A",
];
function colorDotHtml(color) {
  return `<span class="color-dot" style="background:${color}"></span>`;
}

// Lista jest domyślnie zatwierdzona — nie ma przycisku "zatwierdź", bo nic
// nie wymaga potwierdzenia, dopóki użytkownik nie zdecyduje inaczej. Jedyna
// akcja to "Odrzuć" (dla tego dnia, nie na stałe — blok wraca jutro zgodnie
// z harmonogramem) / "Cofnij" dla już odrzuconych. Przechowujemy tylko
// WYJĄTKI (rejectedScheduleBlockIds), nie potwierdzenia — feedback
// właściciela 2026-10-21 ("nie chcę wszystkiego klikać"), §7n.
// "Koryguj" (edycja tylko tego dnia, bez zmiany reguły) — zrealizowane,
// patrz schedule.js#editSingleOccurrence i ARCHITECTURE_MANIFEST §7zd.
// Dostępne TYLKO dla bloków cyklicznych (freq != 'once') i TYLKO tu (Dziś),
// bo to jedyne miejsce z konkretnym dniem w kontekście — "Plan" pokazuje
// samą regułę, nie pojedyncze wystąpienia.
function renderTodaySchedule(blocks, day, date) {
  const list = document.getElementById("today-schedule-list");
  const todays = occurrencesForDate(blocks, day, date);
  const rejectedIds = new Set(day.rejectedScheduleBlockIds || []);
  list.innerHTML = "";
  if (!todays.length) {
    list.innerHTML = `<div class="empty-hint">Brak zaplanowanych bloków na dziś — dodaj je w zakładce "Plan".</div>`;
    return;
  }
  for (const b of todays) {
    const rejected = rejectedIds.has(b.id);
    const isCorrection = !!b.correctionOf;
    const canCorrect = !isCorrection && b.recurrence && b.recurrence.freq !== "once";
    const item = document.createElement("div");
    item.className = "list-item" + (rejected ? " done" : "");
    item.innerHTML = `
      <div>
        <div>${colorDotHtml(colorForScheduleBlock(b))}${KIND_ICON[b.kind] || ""} ${b.label}</div>
        <div class="meta">${b.startTime} · ${formatHoursMin(b.durationMin)}${rejected ? " · odrzucone na dziś" : ""}${isCorrection ? " · skorygowane na dziś" : ""}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
        <button class="ghost-small" data-toggle-reject="${b.id}">${rejected ? "Cofnij" : "Odrzuć"}</button>
        ${canCorrect ? `<button class="ghost-small" data-correct-occ="${b.id}">Koryguj</button>` : ""}
        ${isCorrection ? `<button class="ghost-small" data-undo-correction="${b.id}">Cofnij korektę</button>` : ""}
      </div>
    `;
    list.appendChild(item);
  }
  list.querySelectorAll("[data-toggle-reject]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.toggleReject;
      const current = await DataStore.getDay(date);
      const ids = new Set(current.rejectedScheduleBlockIds || []);
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      current.rejectedScheduleBlockIds = Array.from(ids);
      await DataStore.saveDay(current);
      renderToday();
    });
  });
  list.querySelectorAll("[data-correct-occ]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const block = todays.find((x) => x.id === btn.dataset.correctOcc);
      if (block) startCorrectingOccurrence(block, date);
    });
  });
  list.querySelectorAll("[data-undo-correction]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await undoSingleOccurrenceCorrection(btn.dataset.undoCorrection);
      renderToday();
    });
  });
}

// ---- "Teraz / Dalej" (zastępuje stare kropeczki sen/praca — wzorem
// nawigacji samochodowej, feedback właściciela 2026-10-21, §7.4).
// 2026-10-22: właściciel zrezygnował z przełącznika "Pokaż więcej/mniej" —
// stale 3 równorzędne kontenery (Teraz + 2 kolejne), rozłożone na całą
// szerokość (CSS grid 1fr×3), nie upakowane do lewej. Pusty slot (brak
// zaplanowanego bloku na danej pozycji) dostaje spójny, przygaszony
// wygląd zamiast zniknięcia — patrz ARCHITECTURE_MANIFEST §7s. ----
const NEXT_COUNT = 2;

function minutesOfTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Jeden slot siatki "Teraz/Dalej" — wypełniony lub pusty (patrz §13 — jeden
 * format czasu per znaczenie: punkt w czasie wyświetlany jako HH:MM). */
function nowNextSlotHtml({ isNow, icon, eyebrow, label, empty }) {
  const cls = ["nownext-slot"];
  if (isNow) cls.push("nownext-slot--now");
  if (empty) cls.push("nownext-slot--empty");
  return `
    <div class="${cls.join(" ")}">
      <div class="nownext-slot-icon">${icon}</div>
      <div class="nownext-slot-eyebrow">${eyebrow}</div>
      <div class="nownext-slot-label">${label}</div>
    </div>`;
}

async function renderNowNext(blocks, day, date, rejectedIds = new Set()) {
  const todays = occurrencesForDate(blocks, day, date)
    .filter((b) => !rejectedIds.has(b.id))
    .map((b) => {
      const startMin = minutesOfTime(b.startTime);
      return { ...b, startMin, endMin: startMin + b.durationMin };
    })
    .sort((a, b) => a.startMin - b.startMin);

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const content = document.getElementById("now-next-content");

  // Slot 1: "Teraz".
  let nowIcon = "✓";
  let nowLabel = "Brak planu";
  let nowEmpty = true;
  if (await isSleepRunning()) {
    nowIcon = "🌙";
    nowLabel = "Sen";
    nowEmpty = false;
  } else if (await isWorkRunning()) {
    nowIcon = "💼";
    nowLabel = `Praca (${await activeWorkLabel()})`;
    nowEmpty = false;
  } else {
    const current = todays.find((b) => b.startMin <= nowMin && nowMin < b.endMin);
    if (current) {
      nowIcon = KIND_ICON[current.kind] || "●";
      nowLabel = current.label;
      nowEmpty = false;
    }
  }

  // Sloty 2-3: kolejne zaplanowane bloki — punkt w czasie jako HH:MM
  // (spójnie z resztą appki, nie malejący odliczacz "za X min").
  const upcoming = todays.filter((b) => b.startMin > nowMin).slice(0, NEXT_COUNT);

  const slots = [
    nowNextSlotHtml({ isNow: true, icon: nowIcon, eyebrow: "Teraz", label: nowLabel, empty: nowEmpty }),
  ];
  for (let i = 0; i < NEXT_COUNT; i++) {
    const b = upcoming[i];
    if (b) {
      slots.push(
        nowNextSlotHtml({
          isNow: false,
          icon: KIND_ICON[b.kind] || "●",
          eyebrow: `o ${b.startTime}`,
          label: b.label,
          empty: false,
        })
      );
    } else {
      slots.push(
        nowNextSlotHtml({
          isNow: false,
          icon: "◌",
          eyebrow: " ",
          label: "Brak planu",
          empty: true,
        })
      );
    }
  }

  content.innerHTML = `<div class="nownext-grid">${slots.join("")}</div>`;
}

document.getElementById("btn-add-meal").addEventListener("click", async () => {
  await addActivity(MEAL_TYPE_KEY, 15);
  renderToday();
});

document.getElementById("btn-add-expense").addEventListener("click", () => {
  switchToView("view-budget");
  haptic(20);
});

// ---- Harmonogram: zakładka "Plan" ----
const schedKindSelect = document.getElementById("sched-kind");
const schedActivityTypeSelect = document.getElementById("sched-activity-type");
for (const t of ACTIVITY_TYPES) {
  const opt = document.createElement("option");
  opt.value = t.key;
  opt.textContent = t.label;
  schedActivityTypeSelect.appendChild(opt);
}
schedKindSelect.addEventListener("change", () => {
  schedActivityTypeSelect.hidden = schedKindSelect.value !== "activity";
});

const schedFreqSelect = document.getElementById("sched-freq");
const schedWeekdayRow = document.getElementById("sched-weekday-row");
schedFreqSelect.addEventListener("change", () => {
  schedWeekdayRow.hidden = schedFreqSelect.value !== "weekly";
});

// ---- Dni tygodnia jako "pigułki" zamiast checkboxów — nowocześniejszy
// wzorzec (Apple Fitness/Google Fit), feedback właściciela 2026-10-21,
// RESEARCH_NOTES §8.5. Stan trzymany na aria-pressed, nie na DOM <input>. ----
const weekdayPills = Array.from(schedWeekdayRow.querySelectorAll(".weekday-pill"));
weekdayPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    pill.setAttribute("aria-pressed", pill.getAttribute("aria-pressed") !== "true" ? "true" : "false");
  });
});
function selectedWeekdays() {
  return weekdayPills.filter((p) => p.getAttribute("aria-pressed") === "true").map((p) => Number(p.dataset.day));
}
function setSelectedWeekdays(days) {
  const set = new Set(days || []);
  weekdayPills.forEach((p) => p.setAttribute("aria-pressed", set.has(Number(p.dataset.day)) ? "true" : "false"));
}

// ---- Kolor bloku (opcjonalny, nadpisuje domyślny kolor typu) — paleta
// swatchy jak w Google Calendar (SCHED_COLOR_SWATCHES), feedback właściciela
// 2026-10-21, §7n. Ten sam wzorzec stanu co pigułki dni tygodnia (aria-pressed). ----
const schedColorRow = document.getElementById("sched-color-row");
schedColorRow.innerHTML = SCHED_COLOR_SWATCHES.map((c) =>
  c
    ? `<button type="button" class="color-swatch" style="background:${c}" data-color="${c}" aria-pressed="false" aria-label="Kolor ${c}"></button>`
    : `<button type="button" class="color-swatch color-swatch-default" data-color="" aria-pressed="true" aria-label="Domyślny kolor (wg typu)"></button>`
).join("");
const colorSwatches = Array.from(schedColorRow.querySelectorAll(".color-swatch"));
colorSwatches.forEach((sw) => {
  sw.addEventListener("click", () => {
    colorSwatches.forEach((s) => s.setAttribute("aria-pressed", "false"));
    sw.setAttribute("aria-pressed", "true");
  });
});
function selectedScheduleColor() {
  return colorSwatches.find((s) => s.getAttribute("aria-pressed") === "true")?.dataset.color || null;
}
function setSelectedScheduleColor(color) {
  colorSwatches.forEach((s) => s.setAttribute("aria-pressed", s.dataset.color === (color || "") ? "true" : "false"));
}

// ---- od/do → czas trwania (feedback właściciela 2026-10-21, §7.1: standard
// Google/Apple Calendar — nie ręczne liczenie minut). Koniec <= start oznacza
// przejście przez północ (np. Sen 23:00→07:00), wtedy +24h przed odjęciem. ----
const schedTimeInput = document.getElementById("sched-time");
const schedEndTimeInput = document.getElementById("sched-end-time");
const schedDurationPreview = document.getElementById("sched-duration-preview");

/** @returns {number|null} minuty trwania, albo null gdy pola niekompletne */
function computeScheduleDuration() {
  const start = schedTimeInput.value;
  const end = schedEndTimeInput.value;
  if (!start || !end) return null;
  let startMin = minutesOfTime(start);
  let endMin = minutesOfTime(end);
  if (endMin <= startMin) endMin += 24 * 60; // przejście przez północ
  return endMin - startMin;
}

function updateScheduleDurationPreview() {
  const dur = computeScheduleDuration();
  if (dur == null) {
    schedDurationPreview.textContent = " ";
    return;
  }
  // Jeden format czasu trwania w CAŁEJ appce — formatHoursMin() (badanie
  // §13: to miejsce miało własny, osobny format "Xh Ymin" bez spacji,
  // niespójny z resztą appki). Patrz RESEARCH_NOTES.md §13.
  schedDurationPreview.textContent = formatHoursMin(dur);
}
schedTimeInput.addEventListener("input", updateScheduleDurationPreview);
schedEndTimeInput.addEventListener("input", updateScheduleDurationPreview);

async function renderScheduleBlockList() {
  // Sortowanie po godzinie startu — bez tego lista bloków w "Plan" jest w
  // kolejności dodawania, co przy kilku pozycjach jest nieczytelne
  // (feedback właściciela 2026-10-21, RESEARCH_NOTES §8).
  const blocks = (await listScheduleBlocks()).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const list = document.getElementById("schedule-block-list");
  list.innerHTML = "";
  if (!blocks.length) {
    list.innerHTML = `<div class="empty-hint">Brak zaplanowanych bloków — dodaj pierwszy powyżej.</div>`;
    return;
  }
  const KIND_LABEL = { work: "Praca", sleep: "Sen", activity: "Aktywność", meal: "Posiłek" };
  for (const b of blocks) {
    const item = document.createElement("div");
    item.className = "list-item" + (b.active ? "" : " done");
    item.innerHTML = `
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1">
        <input type="checkbox" ${b.active ? "checked" : ""} data-toggle-sched="${b.id}" />
        <span>
          <div>${colorDotHtml(colorForScheduleBlock(b))}${KIND_ICON[b.kind] || ""} ${b.label} · ${KIND_LABEL[b.kind] || b.kind}</div>
          <div class="meta">${b.startTime} · ${formatHoursMin(b.durationMin)} · ${recurrenceLabel(b)}</div>
        </span>
      </label>
      <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
        <button class="ghost-small" data-edit-sched="${b.id}">Edytuj</button>
        <button class="ghost-small" data-duplicate-sched="${b.id}">Duplikuj</button>
        <button class="danger-ghost" data-remove-sched="${b.id}">Usuń</button>
      </div>
    `;
    list.appendChild(item);
  }
  list.querySelectorAll("[data-toggle-sched]").forEach((cb) => {
    cb.addEventListener("change", async () => {
      await setScheduleBlockActive(cb.dataset.toggleSched, cb.checked);
      renderScheduleBlockList();
    });
  });
  list.querySelectorAll("[data-remove-sched]").forEach((b) => {
    b.addEventListener("click", async () => {
      await deleteScheduleBlock(b.dataset.removeSched);
      if (editingBlockId === b.dataset.removeSched) resetScheduleForm();
      renderScheduleBlockList();
    });
  });
  list.querySelectorAll("[data-duplicate-sched]").forEach((b) => {
    b.addEventListener("click", () => {
      const block = blocks.find((x) => x.id === b.dataset.duplicateSched);
      if (block) fillScheduleFormFromBlock(block, "duplicate");
    });
  });
  list.querySelectorAll("[data-edit-sched]").forEach((b) => {
    b.addEventListener("click", () => {
      const block = blocks.find((x) => x.id === b.dataset.editSched);
      if (block) fillScheduleFormFromBlock(block, "edit");
    });
  });
}

// ---- Jasny tryb "Edytuj"/"Duplikuj" — baner + tło formularza + Zapisz/
// Anuluj nazwane czasownikiem (feedback właściciela 2026-10-21, wzorzec
// GitHub Primer "Edit", RESEARCH_NOTES §9.1-9.3). `editingBlockId` ustawiony
// = Zapisz NADPISUJE ten blok; null = Zapisz tworzy nowy (zwykłe dodawanie
// albo duplikat).
let editingBlockId = null;
// "Koryguj" (edycja JEDNEGO wystąpienia, bez zmiany reguły) — trzeci stan
// formularza, odrębny od editingBlockId. Niezerowy = Zapisz woła
// editSingleOccurrence() zamiast update/createScheduleBlock. Patrz
// startCorrectingOccurrence() i schedule.js#editSingleOccurrence.
let correctingState = null;
const schedFormCard = document.getElementById("sched-form-card");
const schedEditBanner = document.getElementById("sched-edit-banner");
const btnAddSchedule = document.getElementById("btn-add-schedule");
const btnCancelScheduleEdit = document.getElementById("btn-cancel-schedule-edit");

function resetScheduleForm() {
  editingBlockId = null;
  correctingState = null;
  schedFormCard.classList.remove("sched-form-editing");
  schedEditBanner.hidden = true;
  btnCancelScheduleEdit.hidden = true;
  btnAddSchedule.textContent = "Dodaj do planu";
  document.getElementById("sched-label").value = "";
  schedTimeInput.value = "";
  schedEndTimeInput.value = "";
  updateScheduleDurationPreview();
  setSelectedWeekdays([1, 2, 3, 4, 5]);
  document.getElementById("sched-mode-filter").value = "";
  setSelectedScheduleColor(null);
  schedFreqSelect.disabled = false;
  document.getElementById("sched-until").disabled = false;
}

/**
 * Kopiuje dane istniejącego bloku do formularza — w trybie "duplicate"
 * Zapisz tworzy NOWY, niezależny blok (feedback 2026-10-21: "2. część
 * pracy po przerwie" bez wpisywania od zera, RESEARCH_NOTES §8.4); w trybie
 * "edit" Zapisz NADPISUJE ten sam blok (odpowiedź na "nie było intuicyjne,
 * jak zmienić konfigurację na weekend" — prawdziwa edycja w miejscu,
 * RESEARCH_NOTES §9.3).
 */
function fillScheduleFormFromBlock(block, mode) {
  schedKindSelect.value = block.kind;
  schedActivityTypeSelect.hidden = block.kind !== "activity";
  if (block.kind === "activity" && block.activityType) schedActivityTypeSelect.value = block.activityType;
  document.getElementById("sched-label").value = block.label || "";
  schedTimeInput.value = block.startTime || "";
  const dur = Number(block.durationMin) || 0;
  const startMin = block.startTime ? minutesOfTime(block.startTime) : 0;
  const endMin = (startMin + dur) % (24 * 60);
  schedEndTimeInput.value = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
  updateScheduleDurationPreview();
  schedFreqSelect.value = block.recurrence?.freq || "once";
  schedWeekdayRow.hidden = schedFreqSelect.value !== "weekly";
  setSelectedWeekdays(block.recurrence?.byweekday || []);
  document.getElementById("sched-until").value = block.recurrence?.until || "";
  document.getElementById("sched-mode-filter").value = block.dayModeFilter || "";
  setSelectedScheduleColor(block.color || null);

  editingBlockId = mode === "edit" ? block.id : null;
  schedFormCard.classList.add("sched-form-editing");
  schedEditBanner.hidden = false;
  schedEditBanner.textContent =
    mode === "edit"
      ? `✏️ Edytujesz: ${block.label} — zmiany zastąpią ten blok.`
      : `✏️ Duplikujesz: ${block.label} — zapisz jako nowy, niezależny blok.`;
  btnCancelScheduleEdit.hidden = false;
  btnAddSchedule.textContent = mode === "edit" ? "Zapisz zmiany" : "Zapisz duplikat";

  document.getElementById("sched-form-title").scrollIntoView({ block: "nearest" });
}

/**
 * "Koryguj" — przełącza na widok "Plan" i wypełnia formularz wartościami
 * TEGO wystąpienia, zakotwiczonego na `dateKey` jako `once` — reguła
 * powtarzania oryginału zostaje nietknięta. Freq/do-kiedy wyłączone
 * (disabled), żeby nie było sposobu przypadkiem przerobić korekty na
 * nowy cykl — korekta jest z definicji jednorazowa. Patrz
 * schedule.js#editSingleOccurrence, ARCHITECTURE_MANIFEST §7zd.
 */
function startCorrectingOccurrence(block, dateKey) {
  switchToView("view-schedule");

  schedKindSelect.value = block.kind;
  schedActivityTypeSelect.hidden = block.kind !== "activity";
  if (block.kind === "activity" && block.activityType) schedActivityTypeSelect.value = block.activityType;
  document.getElementById("sched-label").value = block.label || "";
  schedTimeInput.value = block.startTime || "";
  const dur = Number(block.durationMin) || 0;
  const startMin = block.startTime ? minutesOfTime(block.startTime) : 0;
  const endMin = (startMin + dur) % (24 * 60);
  schedEndTimeInput.value = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
  updateScheduleDurationPreview();
  schedFreqSelect.value = "once";
  schedFreqSelect.disabled = true;
  schedWeekdayRow.hidden = true;
  document.getElementById("sched-until").value = "";
  document.getElementById("sched-until").disabled = true;
  document.getElementById("sched-mode-filter").value = block.dayModeFilter || "";
  setSelectedScheduleColor(block.color || null);

  editingBlockId = null;
  correctingState = { originalId: block.id, dateKey };
  schedFormCard.classList.add("sched-form-editing");
  schedEditBanner.hidden = false;
  const [y, m, d] = dateKey.split("-");
  schedEditBanner.textContent =
    `✏️ Korygujesz: ${block.label} — zmiany dotyczą TYLKO dnia ${d}.${m}.${y}, reguła powtarzania zostaje bez zmian.`;
  btnCancelScheduleEdit.hidden = false;
  btnAddSchedule.textContent = "Zapisz korektę";

  document.getElementById("sched-form-title").scrollIntoView({ block: "nearest" });
}

btnCancelScheduleEdit.addEventListener("click", resetScheduleForm);

document.getElementById("btn-add-schedule").addEventListener("click", async () => {
  const kind = schedKindSelect.value;
  const time = schedTimeInput.value;
  const duration = computeScheduleDuration();
  const freq = schedFreqSelect.value;
  const until = document.getElementById("sched-until").value || null;
  const dayModeFilter = document.getElementById("sched-mode-filter").value || null;
  const labelInput = document.getElementById("sched-label").value.trim();
  if (!time || !duration) return;

  const KIND_DEFAULT_LABEL = { work: "Praca", sleep: "Sen", activity: "Aktywność", meal: "Posiłek" };
  let label = labelInput;
  let activityType = null;
  if (kind === "activity") {
    activityType = schedActivityTypeSelect.value;
    if (!label) label = activityLabel(activityType);
  } else if (!label) {
    label = KIND_DEFAULT_LABEL[kind];
  }

  const byweekday = freq === "weekly" ? selectedWeekdays() : undefined;

  const payload = {
    kind,
    activityType,
    label,
    startTime: time,
    durationMin: duration,
    freq,
    byweekday,
    startDate: correctingState ? correctingState.dateKey : todayKey(),
    until,
    dayModeFilter,
    color: selectedScheduleColor(),
  };

  try {
    if (correctingState) {
      await editSingleOccurrence(correctingState.originalId, correctingState.dateKey, payload);
    } else if (editingBlockId) {
      await updateScheduleBlock(editingBlockId, payload);
    } else {
      await createScheduleBlock(payload);
    }
  } catch (err) {
    const action = correctingState ? "zapisać korekty" : editingBlockId ? "zapisać zmian" : "dodać blokady";
    alert(`Nie udało się ${action}: ${err.message}`);
    return;
  }

  resetScheduleForm();
  await renderScheduleBlockList();
  renderToday();
});

// ---- Zadania (V5: niezależny store — patrz src/tasks.js, RESEARCH_NOTES §12) ----
/** @param {object[]} tasks zadania z wystąpieniem na `dateKey` (listTasksForDate) @param {string} dateKey */
function renderTasks(tasks, dateKey) {
  const list = document.getElementById("task-list");
  list.innerHTML = "";
  if (!tasks.length) {
    list.innerHTML = `<div class="empty-hint">Brak zadań na dziś.</div>`;
    return;
  }
  for (const t of tasks) {
    const done = isTaskDoneOn(t, dateKey);
    const recLabel = taskRecurrenceLabel(t);
    const item = document.createElement("div");
    item.className = "list-item" + (done ? " done" : "");
    item.innerHTML = `
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1">
        <input type="checkbox" ${done ? "checked" : ""} data-toggle-task="${t.id}" />
        <span>${t.time ? `<span class="meta">${t.time}</span> ` : ""}${t.title}${recLabel ? ` <span class="meta">· ${recLabel}</span>` : ""}</span>
      </label>
      <button class="danger-ghost" data-remove-task="${t.id}">Usuń</button>
    `;
    list.appendChild(item);
  }
  list.querySelectorAll("[data-toggle-task]").forEach((cb) => {
    cb.addEventListener("change", async () => {
      await toggleTaskOnDate(cb.dataset.toggleTask, dateKey);
      renderToday();
    });
  });
  list.querySelectorAll("[data-remove-task]").forEach((b) => {
    b.addEventListener("click", async () => {
      await removeTask(b.dataset.removeTask);
      renderToday();
    });
  });
}

// ---- Przypomnienia ----
const SEVERITY_LABEL = { gentle: "delikatnie", visual: "wizualnie", firm: "stanowczo" };

async function renderReminders() {
  const all = await DataStore.listReminders();
  const reminders = all.filter((r) => r.id !== BEDTIME_REMINDER_ID);

  const bedtime = all.find((r) => r.id === BEDTIME_REMINDER_ID);
  const bedtimeStatus = document.getElementById("bedtime-status");
  if (bedtime && bedtime.active) {
    bedtimeStatus.textContent = `Aktywna: codziennie o ${bedtime.triggerAt} (${SEVERITY_LABEL[bedtime.severity]}), wygasza automatycznie gdy sen już rozpoczęty.`;
    document.getElementById("bedtime-time").value = bedtime.triggerAt;
    document.getElementById("bedtime-severity").value = bedtime.severity;
  } else {
    bedtimeStatus.textContent = "Nieaktywna — ustaw godzinę i zapisz, by włączyć.";
  }

  const waketime = all.find((r) => r.id === WAKETIME_REMINDER_ID);
  const waketimeStatus = document.getElementById("waketime-status");
  if (waketime && waketime.active) {
    waketimeStatus.textContent = `Aktywna: codziennie o ${waketime.triggerAt} (${SEVERITY_LABEL[waketime.severity]}). Przycisk "Wstałem" realnie kończy sen i liczy godziny. Na Androidzie przyciski są też na samym powiadomieniu; na iOS trzeba otworzyć appkę (ograniczenie systemu).`;
    document.getElementById("waketime-time").value = waketime.triggerAt;
    document.getElementById("waketime-severity").value = waketime.severity;
  } else {
    waketimeStatus.textContent = "Nieaktywna — ustaw godzinę i zapisz, by włączyć.";
  }

  const list = document.getElementById("reminder-list");
  list.innerHTML = "";
  if (!reminders.length) {
    list.innerHTML = `<div class="empty-hint">Brak przypomnień.</div>`;
    return;
  }
  for (const r of reminders) {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1">
        <input type="checkbox" ${r.active ? "checked" : ""} data-toggle-reminder="${r.id}" />
        <span>
          <div>${r.label}${r.category === "work" ? " · praca" : ""}</div>
          <div class="meta">${r.repeat === "daily" ? "codziennie o " + r.triggerAt : new Date(r.triggerAt).toLocaleString("pl-PL")} · ${SEVERITY_LABEL[r.severity]}</div>
        </span>
      </label>
      <button class="danger-ghost" data-remove-reminder="${r.id}">Usuń</button>
    `;
    list.appendChild(item);
  }
  list.querySelectorAll("[data-toggle-reminder]").forEach((cb) => {
    cb.addEventListener("change", async () => {
      await setReminderActive(cb.dataset.toggleReminder, cb.checked);
      renderReminders();
    });
  });
  list.querySelectorAll("[data-remove-reminder]").forEach((b) => {
    b.addEventListener("click", async () => {
      await removeReminder(b.dataset.removeReminder);
      renderReminders();
    });
  });
}

document.getElementById("btn-save-bedtime").addEventListener("click", async () => {
  const time = document.getElementById("bedtime-time").value;
  const severity = document.getElementById("bedtime-severity").value;
  if (!time) return;
  await setupBedtimeReminder(time, severity);
  renderReminders();
});

document.getElementById("btn-save-waketime").addEventListener("click", async () => {
  const time = document.getElementById("waketime-time").value;
  const severity = document.getElementById("waketime-severity").value;
  if (!time) return;
  await setupWaketimeReminder(time, severity);
  renderReminders();
});

// ---- Eskalacja (baner + alarm dla 'firm') ----
// Dźwięki budzika: syntetyzowane (Web Audio), zero plików/zależności —
// appka jest offline-first bez własnego serwera, więc bundlowanie
// prawdziwych nagrań (natura/śmieszne) niosłoby ryzyko licencyjne i
// rozmiaru. Użytkownik wybiera "charakter", nie dokładne nagranie —
// decyzja właściciela 2026-10-21, §7n (patrz RESEARCH_NOTES.md §12).
let audioCtx = null;
function getAudioCtx() {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

/** Pojedynczy ton: sine/square/triangle o zadanej częstotliwości i obwiedni gain. */
function tone(ctx, { freq, type = "sine", start = 0, duration = 0.35, peakGain = 0.2 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

const ALARM_SOUNDS = {
  classic: (ctx) => tone(ctx, { freq: 880, duration: 0.35 }),
  gentle: (ctx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(620, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.75);
  },
  urgent: (ctx) => {
    [0, 0.14, 0.28].forEach((start) => tone(ctx, { freq: 1046, type: "square", start, duration: 0.1, peakGain: 0.18 }));
  },
  digital: (ctx) => {
    tone(ctx, { freq: 523, type: "square", start: 0, duration: 0.12, peakGain: 0.15 });
    tone(ctx, { freq: 392, type: "square", start: 0.15, duration: 0.15, peakGain: 0.15 });
  },
  chime: (ctx) => {
    // Dwa lekko rozstrojone oscylatory = pogłos dzwonka (efekt beatingu).
    [880, 886].forEach((freq) => tone(ctx, { freq, type: "triangle", duration: 1.0, peakGain: 0.1 }));
  },
  birds: (ctx) => {
    // Symulacja ćwierkania: 3 krótkie, szybko rosnące "świergoty" — NIE
    // prawdziwe nagranie, syntetyczne przybliżenie "przyjemnego" wzorca.
    [0, 0.18, 0.34].forEach((start, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const t0 = ctx.currentTime + start;
      osc.frequency.setValueAtTime(1800 + i * 200, t0);
      osc.frequency.exponentialRampToValueAtTime(2600 + i * 200, t0 + 0.08);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.15);
    });
  },
};

let cachedAlarmSound = "classic";
DataStore.getSetting("alarmSound").then((v) => {
  cachedAlarmSound = v || "classic";
  const select = document.getElementById("alarm-sound-select");
  if (select) select.value = cachedAlarmSound;
});
document.getElementById("alarm-sound-select").addEventListener("change", async (e) => {
  cachedAlarmSound = e.target.value;
  await DataStore.setSetting("alarmSound", cachedAlarmSound);
});
document.getElementById("btn-test-alarm-sound").addEventListener("click", () => {
  const value = document.getElementById("alarm-sound-select").value;
  playAlarmBeep(value);
});

function playAlarmBeep(soundId = cachedAlarmSound) {
  try {
    const ctx = getAudioCtx();
    (ALARM_SOUNDS[soundId] || ALARM_SOUNDS.classic)(ctx);
  } catch (_) {
    /* Web Audio niedostępne — pomijamy dźwięk, baner wizualny wystarcza */
  }
}

// Wywołania nakładają się (interval + event dla każdego odpalonego przypomnienia
// osobno) — token chroni przed tym, że wolniejsze starsze wywołanie nadpisze
// wynik nowszego (np. cofnie widoczność banera tuż po potwierdzeniu).
let escalationRenderToken = 0;
async function renderEscalationBanner() {
  const token = ++escalationRenderToken;
  const pending = await getPendingEscalations();
  if (token !== escalationRenderToken) return; // nowsze wywołanie już nadpisało stan
  const banner = document.getElementById("escalation-banner");
  if (!pending.length) {
    banner.hidden = true;
    banner.classList.remove("firm");
    return;
  }
  const top = pending.find((r) => r.severity === "firm") || pending[0];
  banner.hidden = false;
  banner.classList.toggle("firm", top.severity === "firm");

  if (top.id === WAKETIME_REMINDER_ID) {
    banner.innerHTML = `
      <span>${top.severity === "firm" ? "⏰" : "●"} ${top.label}</span>
      <span class="banner-actions">
        <button data-snooze-reminder="${top.id}">Drzemka 10 min</button>
        <button data-woke-reminder="${top.id}">Wstałem</button>
      </span>
    `;
    banner.querySelector("[data-woke-reminder]").addEventListener("click", async () => {
      await finishSleepFromReminder();
    });
    banner.querySelector("[data-snooze-reminder]").addEventListener("click", async () => {
      await snoozeReminder(top.id, 10);
      renderEscalationBanner();
    });
  } else {
    banner.innerHTML = `
      <span>${top.severity === "firm" ? "⏰" : "●"} ${top.label}</span>
      <button data-ack-reminder="${top.id}">Zrobione</button>
    `;
    banner.querySelector("[data-ack-reminder]").addEventListener("click", async () => {
      await acknowledgeReminder(top.id);
      renderEscalationBanner();
    });
  }
}

/** Przycisk "Wstałem" (baner lub powiadomienie) — realnie kończy sen i liczy godziny. */
async function finishSleepFromReminder() {
  if (await isSleepRunning()) {
    await stopSleep();
  }
  await acknowledgeReminder(WAKETIME_REMINDER_ID);
  renderToday();
  renderEscalationBanner();
}

// ---- Komunikaty z service workera (kliknięcie powiadomienia/akcji) ----
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", async (event) => {
    const msg = event.data;
    if (!msg || msg.type !== "cb:notification-action") return;
    if (msg.action === "woke" && msg.reminderId === WAKETIME_REMINDER_ID) {
      await finishSleepFromReminder();
    } else {
      await handleNotificationAction(msg.reminderId, msg.action);
      renderEscalationBanner();
    }
  });
}

window.addEventListener("cb:reminder-fired", (e) => {
  if (e.detail.severity === "firm") {
    playAlarmBeep();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  renderEscalationBanner();
});

// ---- Tydzień — bilans 6 modułów (G4, progi wg RESEARCH_NOTES.md §3) ----
const WEEK_PORTFOLIO_ROWS = [
  {
    key: "work",
    icon: "💼",
    label: "Praca",
    value: (s) => formatHoursMin(s.totalWork),
    target: (s) => `alarm >${WEEKLY_TARGETS.workAlarmHours}h/tydz.`,
    warn: (s) => s.workAlarm,
  },
  {
    key: "activity",
    icon: "🏃",
    label: "Aktywność fizyczna",
    value: (s) => formatHoursMin(s.physicalActivityMin),
    target: (s) => `cel ${WEEKLY_TARGETS.activityTargetMinRange[0] / 60}-${WEEKLY_TARGETS.activityTargetMinRange[1] / 60}h/tydz.`,
    warn: (s) => s.physicalActivityBelowTarget,
  },
  {
    key: "relations",
    icon: "🤝",
    label: "Relacje / kontakt społeczny",
    value: (s) => formatHoursMin(s.relationsMin),
    target: (s) => `cel ~${Math.round(WEEKLY_TARGETS.relationsTargetMin / 60)}h/tydz.`,
    warn: (s) => s.relationsBelowTarget,
  },
  {
    key: "culture",
    icon: "🎭",
    label: "Zabawa / kultura / rekreacja",
    value: (s) => `${s.cultureDaysCount} ${s.cultureDaysCount === 1 ? "dzień" : "dni"}`,
    target: () => "cel: choć 1 dzień/tydz.",
    warn: (s) => s.cultureWarning,
  },
  {
    key: "learning",
    icon: "📚",
    label: "Rozwój / nauka",
    value: (s) => formatHoursMin(s.learningMin),
    target: () => "bez twardego celu",
    warn: () => false,
  },
  {
    key: "sleep",
    icon: "🌙",
    label: "Sen",
    value: (s) => (s.avgSleep != null ? `śr. ${formatDecimalHours(s.avgSleep)}/dzień` : "—"),
    target: () => "cel 7-9h/dzień",
    warn: (s) => s.lowSleepStreak >= 3,
  },
];

function renderWeekPortfolio(summary) {
  const list = document.getElementById("week-portfolio-list");
  list.innerHTML = "";
  for (const row of WEEK_PORTFOLIO_ROWS) {
    const warn = row.warn(summary);
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <div>
        <div>${row.icon} ${row.label}</div>
        <div class="meta">${row.target(summary)}</div>
      </div>
      <div style="text-align:right">
        <div style="color:${warn ? "var(--alert)" : "var(--ink)"}">${row.value(summary)}</div>
      </div>
    `;
    list.appendChild(item);
  }
}

// ---- Pierścienie bilansu tygodniowego ("atrakcyjny gadżet" — feedback
// właściciela 2026-10-21, §7n, wzorem Apple Health / Xiaomi Zepp) ----
const RING_R = 20;
const RING_C = 2 * Math.PI * RING_R;

function ringSvg(id, color, icon, label) {
  return `
    <div class="ring-item">
      <svg viewBox="0 0 52 52">
        <circle class="ring-track" cx="26" cy="26" r="${RING_R}"></circle>
        <circle class="ring-fill" id="ring-fill-${id}" cx="26" cy="26" r="${RING_R}"
          style="stroke:${color}" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"></circle>
      </svg>
      <div class="ring-icon">${icon}</div>
      <div class="ring-label">${label}</div>
    </div>`;
}

function renderWeekRings(summary) {
  const container = document.getElementById("week-rings");
  // pct: 0=pusty, 1=pełny pierścień. Dla "Pracy" pełny pierścień = ZŁY znak
  // (zbliżanie się do progu alarmu przepracowania), stąd kolor warn zamiast
  // interpretacji "więcej=lepiej" jak w pozostałych.
  const rings = [
    { id: "sleep", icon: "🌙", label: "Sen", warn: summary.lowSleepStreak >= 3,
      pct: summary.avgSleep != null ? Math.min(1, summary.avgSleep / 9) : 0 },
    { id: "activity", icon: "🏃", label: "Aktywność", warn: summary.physicalActivityBelowTarget,
      pct: Math.min(1, summary.physicalActivityMin / WEEKLY_TARGETS.activityTargetMinRange[0]) },
    { id: "relations", icon: "🤝", label: "Relacje", warn: summary.relationsBelowTarget,
      pct: Math.min(1, summary.relationsMin / WEEKLY_TARGETS.relationsTargetMin) },
    { id: "culture", icon: "🎭", label: "Kultura", warn: summary.cultureWarning,
      pct: Math.min(1, summary.cultureDaysCount / 3) },
    { id: "work", icon: "💼", label: "Praca", warn: summary.workAlarm,
      pct: Math.min(1, summary.totalWork / 60 / WEEKLY_TARGETS.workAlarmHours) },
  ];
  container.innerHTML = rings
    .map((r) => ringSvg(r.id, r.warn ? "var(--alert)" : "var(--dusk)", r.icon, r.label))
    .join("");
  // Startujemy od pustego pierścienia (dashoffset=obwód) i dopiero PO
  // wstawieniu do DOM nadpisujemy docelowy offset — inaczej CSS transition
  // się nie uruchomi (brak "zmiany" do animowania przy pierwszym renderze).
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      for (const r of rings) {
        const el = document.getElementById(`ring-fill-${r.id}`);
        if (el) el.style.strokeDashoffset = String(RING_C * (1 - r.pct));
      }
    });
  });
}

// ---- Porównanie tydzień vs miesiąc (uśredniony tydzień z ostatnich 30 dni) ----
async function renderMonthCompare(summary) {
  const container = document.getElementById("week-month-compare");
  const monthDays = await DataStore.getRecentDays(30);
  if (monthDays.length < 7) {
    container.innerHTML = `<div class="empty-hint">Za mało historii (min. 7 dni) na porównanie tydzień/miesiąc.</div>`;
    return;
  }
  const monthSummary = weekSummary(monthDays);
  const normFactor = 7 / monthDays.length; // normalizacja do "przeciętnego tygodnia" w miesiącu

  const rows = [
    { label: "Sen (śr. godz/dzień)", week: summary.avgSleep || 0, month: monthSummary.avgSleep || 0, max: 9, fmt: formatDecimalHours },
    { label: "Aktywność fizyczna", week: summary.physicalActivityMin, month: monthSummary.physicalActivityMin * normFactor, max: WEEKLY_TARGETS.activityTargetMinRange[1], fmt: formatHoursMin },
    { label: "Relacje", week: summary.relationsMin, month: monthSummary.relationsMin * normFactor, max: WEEKLY_TARGETS.relationsTargetMin * 1.5, fmt: formatHoursMin },
    { label: "Praca", week: summary.totalWork, month: monthSummary.totalWork * normFactor, max: WEEKLY_TARGETS.workAlarmHours * 60, fmt: formatHoursMin },
  ];
  container.innerHTML =
    rows
      .map((r) => {
        const weekPct = Math.min(100, (r.week / r.max) * 100);
        const monthPct = Math.min(100, (r.month / r.max) * 100);
        return `
          <div class="cmp-row">
            <div class="cmp-row-label"><span>${r.label}</span><span>${r.fmt(r.week)} / śr. ${r.fmt(r.month)}</span></div>
            <div class="cmp-bar-track"><div class="cmp-bar-fill cmp-week" style="width:${weekPct}%"></div></div>
            <div class="cmp-bar-track"><div class="cmp-bar-fill cmp-month" style="width:${monthPct}%"></div></div>
          </div>`;
      })
      .join("") +
    `<div class="cmp-legend"><span>▬ ten tydzień</span><span>▬ śr. tydzień w miesiącu</span></div>`;
}

function renderWeekRiskNotes(summary) {
  const container = document.getElementById("week-risk-notes");
  container.innerHTML = "";
  const notes = [];
  if (summary.lowSleepStreak >= 3) {
    notes.push(`${summary.lowSleepStreak} dni z rzędu poniżej 6h snu. To miejsce na odpoczynek, nie na kolejne zadanie.`);
  }
  if (summary.workAlarm) {
    notes.push(`Praca ponad ${WEEKLY_TARGETS.workAlarmHours}h w tym tygodniu — sygnał przeciążenia (Wheel of Life / PERMA-A).`);
  }
  if (summary.relationsBelowTarget) {
    notes.push(`Mało czasu na relacje w tym tygodniu (cel ~${Math.round(WEEKLY_TARGETS.relationsTargetMin / 60)}h) — kontakt społeczny to część balansu, nie dodatek.`);
  }
  if (summary.cultureWarning) {
    notes.push(`Brak dnia z zabawą/kulturą/rekreacją w tym tygodniu.`);
  }
  for (const text of notes) {
    const note = document.createElement("div");
    note.className = "risk-note";
    note.style.marginTop = "10px";
    note.textContent = text;
    container.appendChild(note);
  }
}

/**
 * WHO-5 (G4b) — formularz 5 pytań jeśli tydzień jeszcze niewypełniony,
 * albo wynik + krótka historia jeśli już wypełniony. "Popraw odpowiedzi"
 * pozwala nadpisać check-in tego samego tygodnia (reuse DataStore.put).
 */
async function renderWho5Card(forceEdit = false) {
  const card = document.getElementById("who5-card");
  const weekKey = isoWeekKey();
  const existing = forceEdit ? null : await getCheckinForWeek(DataStore, weekKey);

  if (existing) {
    const history = await recentCheckins(DataStore, 8);
    const trend = history
      .map((c) => `<span class="who5-trend-dot" title="${c.weekKey}">${c.percentage}%</span>`)
      .join("");
    card.innerHTML = `
      <div class="list-item">
        <div>
          <div style="font-size:22px; font-weight:600;">${existing.percentage}%</div>
          <div class="meta">Ten tydzień (${existing.weekKey}) — suma surowa ${existing.raw}/25</div>
        </div>
        <div style="text-align:right">
          <button class="ghost-small" id="btn-who5-edit">Popraw odpowiedzi</button>
        </div>
      </div>
      ${
        existing.alert
          ? `<div class="risk-note" style="margin-top:10px">Wynik poniżej progu uwagi WHO-5. Jeśli to się utrzymuje tydzień po tygodniu, warto porozmawiać z kimś zaufanym albo specjalistą — to narzędzie przesiewowe, nie diagnoza.</div>`
          : ""
      }
      <div class="meta" style="margin-top:10px">Historia: ${trend}</div>
    `;
    document.getElementById("btn-who5-edit").addEventListener("click", () => renderWho5Card(true));
    return;
  }

  const questionsHtml = WHO5_QUESTIONS.map(
    (q, i) => `
    <div class="who5-question">
      <label class="field-label" for="who5-q-${i}">${q.text}</label>
      <select id="who5-q-${i}">
        <option value="" disabled selected>— wybierz —</option>
        ${WHO5_SCALE.map((s) => `<option value="${s.value}">${s.label}</option>`).join("")}
      </select>
    </div>
  `
  ).join("");
  card.innerHTML = `
    ${questionsHtml}
    <div class="inline-form">
      <button id="btn-who5-submit" class="accent">Zapisz WHO-5</button>
    </div>
  `;
  document.getElementById("btn-who5-submit").addEventListener("click", async () => {
    const values = WHO5_QUESTIONS.map((_, i) => document.getElementById(`who5-q-${i}`).value);
    if (values.some((v) => v === "")) {
      alert("Odpowiedz na wszystkie 5 pytań.");
      return;
    }
    await saveWeeklyCheckin(DataStore, values.map(Number));
    renderWho5Card();
  });
}

async function renderWeek() {
  const days = await DataStore.getRecentDays(7);
  const summary = weekSummary(days);

  const statsEl = document.getElementById("week-stats");
  statsEl.innerHTML = `
    <div class="stat-tile">
      <div class="value">${summary.avgSleep != null ? formatDecimalHours(summary.avgSleep) : "—"}</div>
      <div class="label">śr. sen</div>
    </div>
    <div class="stat-tile">
      <div class="value">${formatHoursMin(summary.physicalActivityMin)}</div>
      <div class="label">aktywność fizyczna</div>
    </div>
    <div class="stat-tile">
      <div class="value">${formatHoursMin(summary.totalWork)}</div>
      <div class="label">praca</div>
    </div>
  `;

  const barsEl = document.getElementById("week-sleep-bars");
  barsEl.innerHTML = "";
  const maxH = 10;
  for (const d of days) {
    const h = d.sleep?.hours || 0;
    const pct = Math.min(100, (h / maxH) * 100);
    const label = new Date(d.date).toLocaleDateString("pl-PL", { weekday: "short" });
    const col = document.createElement("div");
    col.className = "week-bar-col";
    col.innerHTML = `
      <div class="week-bar" style="height:${pct}%; background:${h < 6 ? "var(--alert)" : "var(--dusk)"}"></div>
      <div class="week-bar-label">${label}</div>
    `;
    barsEl.appendChild(col);
  }

  renderWeekRiskNotes(summary);
  renderWeekRings(summary);
  renderWeekPortfolio(summary);
  await renderMonthCompare(summary);
  await renderWho5Card();
}

// ---- Czat testerski P2P (G9) ----
let currentThreadId = null;

function escapeHtml(s) {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

async function maybeShowConsentOverlay() {
  if (await isConsentAccepted()) return true;
  const overlay = document.getElementById("chat-consent-overlay");
  overlay.hidden = false;
  return new Promise((resolve) => {
    document.getElementById("btn-accept-consent").addEventListener(
      "click",
      async () => {
        await acceptConsent();
        overlay.hidden = true;
        resolve(true);
      },
      { once: true }
    );
  });
}

async function renderChatThreadList() {
  const threads = await DataStore.listChatThreads();
  const list = document.getElementById("chat-thread-list");
  list.innerHTML = "";
  if (!threads.length) {
    list.innerHTML = `<div class="empty-hint">Brak czatów — utwórz zaproszenie albo dołącz po kodzie.</div>`;
    return;
  }
  for (const t of threads) {
    const item = document.createElement("button");
    item.className = "chat-thread-item";
    item.innerHTML = `
      <span>${escapeHtml(t.label)}</span>
      <span class="meta">${t.lastMessageAt ? new Date(t.lastMessageAt).toLocaleString("pl-PL") : "brak wiadomości"}</span>
    `;
    item.addEventListener("click", () => openThread(t.id, t.label));
    list.appendChild(item);
  }
}

async function renderChatMessages(threadId) {
  const messages = await DataStore.getChatMessages(threadId);
  const list = document.getElementById("chat-message-list");
  list.innerHTML = "";
  if (!messages.length) {
    list.innerHTML = `<div class="empty-hint">Brak wiadomości — napisz pierwszą poniżej.</div>`;
    return;
  }
  for (const m of messages) {
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${m.from === "me" ? "me" : "peer"}`;
    const time = new Date(m.sentAt).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
    bubble.innerHTML = `${escapeHtml(m.text)}<span class="time">${time}</span>`;
    list.appendChild(bubble);
  }
  list.scrollTop = list.scrollHeight;
}

function updateChatStatusLabel(status) {
  const el = document.getElementById("chat-conv-status");
  if (status === "connected") el.textContent = "🟢 połączono";
  else if (status === "error") el.textContent = "⚠️ brak internetu lub CDN czatu niedostępny — spróbuj ponownie";
  else if (status === "connecting") el.textContent = "… łączenie";
  else el.textContent = "🟡 oczekiwanie na drugą stronę…";
}

async function openThread(threadId, label) {
  if (currentThreadId && currentThreadId !== threadId) disconnectThread(currentThreadId);
  currentThreadId = threadId;

  document.getElementById("chat-threads-pane").hidden = true;
  document.getElementById("chat-conversation-pane").hidden = false;
  document.getElementById("chat-conv-status").textContent = "—";
  document.title = "ControlBalance";

  await renderChatMessages(threadId);

  connectThread(threadId, {
    onMessage: () => {
      if (currentThreadId === threadId) renderChatMessages(threadId);
    },
    onStatusChange: (status) => {
      if (currentThreadId === threadId) updateChatStatusLabel(status);
    },
  }).catch(() => {
    if (currentThreadId === threadId) updateChatStatusLabel("error");
  });
  updateChatStatusLabel(threadStatus(threadId));
}

function closeThread() {
  if (currentThreadId) disconnectThread(currentThreadId);
  currentThreadId = null;
  document.getElementById("chat-conversation-pane").hidden = true;
  document.getElementById("chat-threads-pane").hidden = false;
  renderChatThreadList();
}

async function shareInvite(link) {
  try {
    if (navigator.share) {
      await navigator.share({ title: "Zaproszenie do ControlBalance", text: "Dołącz do mnie w ControlBalance:", url: link });
      return;
    }
  } catch (_) {
    // Użytkownik anulował lub share nie jest dostępny — fallback do clipboard.
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(link);
  }
}

document.getElementById("btn-create-invite").addEventListener("click", async () => {
  if (!(await maybeShowConsentOverlay())) return;
  const thread = await createThread();
  const link = inviteLink(thread.id);
  const display = document.getElementById("invite-display");
  display.hidden = false;
  const sharedVia = navigator.share ? "udostępniony przez system" : "skopiowany do schowka";
  display.innerHTML = `
    Kod: <strong>${thread.id}</strong><br />
    Link: <code style="word-break:break-all">${link}</code><br />
    Wyślij ten kod lub link osobie, z którą chcesz czatować — niech wklei go w "Dołącz do czatu".
    <div class="meta" style="margin-top:8px">📋 Link ${sharedVia}.</div>
  `;
  await shareInvite(link);
  await renderChatThreadList();
});

document.getElementById("btn-join-thread").addEventListener("click", async () => {
  if (!(await maybeShowConsentOverlay())) return;
  const input = document.getElementById("join-code-input");
  const code = input.value.trim();
  if (!code) return;
  const thread = await joinThread(code);
  input.value = "";
  await renderChatThreadList();
  await openThread(thread.id, thread.label);
});

document.getElementById("btn-back-to-threads").addEventListener("click", closeThread);

(async function initChatRelayInput() {
  const input = document.getElementById("chat-relay-urls");
  if (!input) return;
  input.value = (await getRelayUrls()).join(", ");
  document.getElementById("btn-save-chat-relay").addEventListener("click", async () => {
    const urls = input.value
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!urls.length) {
      window.alert("Podaj przynajmniej jeden adres relaya.");
      return;
    }
    await setRelayUrls(urls);
    window.alert("Zapisano adresy relaya. Ponownie otwórz czat, aby użyć nowych ustawień.");
  });
})();

async function handleSendChatMessage() {
  const input = document.getElementById("chat-message-input");
  const text = input.value;
  if (!text.trim() || !currentThreadId) return;
  try {
    await sendChatMessage(currentThreadId, text);
    input.value = "";
    await renderChatMessages(currentThreadId);
  } catch (err) {
    document.getElementById("chat-conv-status").textContent = `⚠️ ${err.message}`;
  }
}
document.getElementById("btn-send-message").addEventListener("click", async () => {
  haptic(10);
  await handleSendChatMessage();
});
document.getElementById("chat-message-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSendChatMessage();
});

function haptic(pattern = 20) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {
    // Vibration API niedostępny (iOS / uprawnienia / brakujące API).
  }
}

// ---- Event listenery akcji ----
document.getElementById("btn-sleep-toggle").addEventListener("click", async () => {
  if (await isSleepRunning()) {
    await stopSleep();
  } else {
    await startSleep();
  }
  haptic(20);
  renderToday();
});

document.getElementById("btn-work-toggle").addEventListener("click", async () => {
  if (await isWorkRunning()) {
    await stopWork();
  } else {
    await startWork();
  }
  haptic(20);
  renderToday();
});

const activityTypeSelect = document.getElementById("activity-type");
for (const t of ACTIVITY_TYPES) {
  const opt = document.createElement("option");
  opt.value = t.key;
  opt.textContent = t.label;
  activityTypeSelect.appendChild(opt);
}

// Czas trwania jako godz+min (spójne z formularzem Planu, który ma od/do —
// gołe pole "min" myliło przy dłuższych aktywnościach, feedback właściciela
// 2026-10-21, §7n).
document.getElementById("btn-add-activity").addEventListener("click", async () => {
  const type = activityTypeSelect.value;
  const hInput = document.getElementById("activity-duration-h");
  const mInput = document.getElementById("activity-duration-m");
  const duration = (Number(hInput.value) || 0) * 60 + (Number(mInput.value) || 0);
  const customLabelInput = document.getElementById("activity-custom-label");
  const customLabel = customLabelInput.value.trim() || null;
  if (!duration || duration <= 0) return;
  await addActivity(type, duration, new Date().toISOString(), null, customLabel);
  hInput.value = "";
  mInput.value = "";
  customLabelInput.value = "";
  renderToday();
});

// ---- Zadania: powtarzalność (V5, RESEARCH_NOTES §12) — ten sam wzorzec
// "pigułek" dni tygodnia co w Planie (patrz weekdayPills wyżej), ale OSOBNY
// stan/elementy DOM: zadania mają własny, prostszy silnik powtarzalności
// (src/tasks.js), świadomie nie dzielony z rrule.js Planu. ----
const taskFreqSelect = document.getElementById("task-freq");
const taskWeekdayRow = document.getElementById("task-weekday-row");
taskFreqSelect.addEventListener("change", () => {
  taskWeekdayRow.hidden = taskFreqSelect.value !== "weekly";
});
const taskWeekdayPills = Array.from(taskWeekdayRow.querySelectorAll(".weekday-pill"));
taskWeekdayPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    pill.setAttribute("aria-pressed", pill.getAttribute("aria-pressed") !== "true" ? "true" : "false");
  });
});
function selectedTaskWeekdays() {
  return taskWeekdayPills.filter((p) => p.getAttribute("aria-pressed") === "true").map((p) => Number(p.dataset.day));
}

document.getElementById("btn-add-task").addEventListener("click", async () => {
  const input = document.getElementById("task-title");
  const dateInput = document.getElementById("task-date");
  const timeInput = document.getElementById("task-time");
  const title = input.value.trim();
  if (!title) return;
  const freq = taskFreqSelect.value;
  if (freq !== "none" && !dateInput.value) {
    alert("Powtarzające się zadanie potrzebuje daty startu (dzień, od którego ma się powtarzać).");
    return;
  }
  await createTask({
    title,
    date: dateInput.value || null,
    time: timeInput.value || null,
    freq,
    byweekday: freq === "weekly" ? selectedTaskWeekdays() : undefined,
  });
  input.value = "";
  dateInput.value = "";
  timeInput.value = "";
  taskFreqSelect.value = "none";
  taskWeekdayRow.hidden = true;
  renderToday();
});
document.getElementById("task-title").addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("btn-add-task").click();
});

document.getElementById("btn-add-reminder").addEventListener("click", async () => {
  const labelInput = document.getElementById("reminder-label");
  const timeInput = document.getElementById("reminder-time");
  const repeat = document.getElementById("reminder-repeat").value;
  const severity = document.getElementById("reminder-severity").value;
  const isWork = document.getElementById("reminder-is-work").checked;
  const label = labelInput.value.trim();
  if (!label || !timeInput.value) return;

  let triggerAt;
  if (repeat === "daily") {
    triggerAt = timeInput.value; // "HH:MM"
  } else {
    const [hh, mm] = timeInput.value.split(":").map(Number);
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    triggerAt = d.toISOString();
  }

  await addReminder(label, triggerAt, repeat, severity, isWork ? "work" : "general");
  labelInput.value = "";
  document.getElementById("reminder-is-work").checked = false;
  renderReminders();
});

// ---- Dieta i Zakupy (G7) ----
// Stałe listy tagów/sklepów — małe, skonkretyzowane zbiory (ekrany mobilne,
// REUSE-FIRST: ten sam wzorzec pigułek co .weekday-pill/.color-swatch, ale
// o zmiennej szerokości treści, patrz .tag-pill w styles.css). Lista sklepów
// to najwięksi gracze dyskontowi/hipermarketowi w PL — wystarczająca dla V1
// profilu (dokładny wybór "najbliższych" sklepów po lokalizacji jest poza
// zakresem V1, patrz RESEARCH_NOTES §14.4).
// NOTE: DIET_TASTE_TAGS, DIET_STORES, buildTagPillRow and diet view helpers
// have moved to src/views/dietView.js. Kept here only for any lingering usages
// during the transition; remove once all dependent code is extracted.
const _DIET_TAGS_MOVED = true;

// Tag-pill helpers remain in app.js because they are reused by task form and
// other views. Diet-specific variants live in src/views/dietView.js.
function buildTagPillRow(container, options) {
  container.innerHTML = options
    .map((opt) => `<button type="button" class="tag-pill" data-tag="${opt}" aria-pressed="false">${opt}</button>`)
    .join("");
  container.querySelectorAll(".tag-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      pill.setAttribute("aria-pressed", pill.getAttribute("aria-pressed") !== "true" ? "true" : "false");
    });
  });
}
function getPressedTags(container) {
  return Array.from(container.querySelectorAll(".tag-pill[aria-pressed=\"true\"]")).map((p) => p.dataset.tag);
}
function setPressedTags(container, tags) {
  const set = new Set(tags || []);
  container.querySelectorAll(".tag-pill").forEach((p) => p.setAttribute("aria-pressed", set.has(p.dataset.tag) ? "true" : "false"));
}

// ---- Dieta i Zakupy (G7) oraz Budżet — UI przeniesione odpowiednio do
// src/views/dietView.js i src/views/budgetView.js. Wspólne helpers (tag-pill)
// pozostają wyżej. Nie usuwamy importów diet/budget na górze, bo inne widoki
// (Dziś/Tydzień) nadal z nich korzystają.

// ---- Bezpieczeństwo danych (G15) ----
requestPersistentStorage().then(({ supported, persisted }) => {
  const el = document.getElementById("storage-persist-status");
  if (!el) return;
  if (!supported) {
    el.textContent = "Trwały zapis danych: nieobsługiwany w tej przeglądarce.";
  } else if (persisted) {
    el.textContent = "Trwały zapis danych: włączony (mniejsza szansa na wyczyszczenie przez system).";
  } else {
    el.textContent = "Trwały zapis danych: przeglądarka nie potwierdziła (dane wciąż bezpieczne, ale bez tej dodatkowej gwarancji).";
  }
});

document.getElementById("btn-export-backup").addEventListener("click", async () => {
  const backup = await DataStore.exportAll();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `control-balance-backup-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

document.getElementById("btn-import-backup").addEventListener("click", () => {
  document.getElementById("import-backup-file").click();
});

document.getElementById("import-backup-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // umożliwia wybranie tego samego pliku drugi raz
  if (!file) return;
  const confirmed = window.confirm(
    "Przywrócenie z pliku ZASTĄPI wszystkie bieżące dane w tej przeglądarce (sen, praca, dieta, zadania, czat…). Tej operacji nie można odwrócić. Kontynuować?"
  );
  if (!confirmed) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const { restored, skipped } = await DataStore.importAll(parsed);
    let msg = `Przywrócono: ${restored.join(", ") || "(nic)"}.`;
    if (skipped.length) msg += ` Pominięto nieznane store'y: ${skipped.join(", ")}.`;
    window.alert(msg + " Appka zostanie teraz przeładowana.");
    location.reload();
  } catch (err) {
    window.alert("Nie udało się przywrócić kopii zapasowej: " + err.message);
  }
});

// ---- Instalacja PWA ----
let deferredInstallPrompt = null;
let installPromptConsumed = false;
const installBanner = document.getElementById("pwa-install-banner");
const installBannerBtn = document.getElementById("btn-install-pwa-banner");
const dismissBannerBtn = document.getElementById("btn-dismiss-pwa-banner");
const installInstructions = document.getElementById("pwa-install-instructions");
const installInstructionsText = document.getElementById("pwa-install-instructions-text");

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
         navigator.standalone === true ||
         document.referrer.startsWith("android-app://");
}

function isInAppBrowser() {
  // Heurystyka wykrywająca WebView / wbudowaną przeglądarkę skanera QR.
  const ua = navigator.userAgent || "";
  const wk = (window.webkit && window.webkit.messageHandlers) || false;
  return (
    /FBAN|FBAV|Instagram|Line|Twitter|WhatsApp|WeChat/i.test(ua) ||
    (/wv/.test(ua) && !/Chrome/.test(ua)) ||
    (/Version\/\d+\.\d+.*Safari/.test(ua) && !/Chrome/.test(ua) && !wk) ||
    (typeof window.Android !== "undefined") ||
    (window.location.hash === "#inapp")
  );
}

function isSamsungBrowser() {
  return /SamsungBrowser/.test(navigator.userAgent || "");
}

function getPlatformInstallInstructions() {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/.test(ua)) {
    return "Na iPhone/iPadzie: stuknij <strong>Udostępnij</strong> poniżej, a następnie <strong>Dodaj do ekranu głównego</strong>.";
  }
  if (isSamsungBrowser()) {
    return "W Samsung Internet: stuknij <strong>⋮</strong> (menu) → <strong>Dodaj stronę do ekranu głównego</strong> lub <strong>Zainstaluj aplikację</strong>.";
  }
  if (/Android/.test(ua)) {
    return "Na Androidzie: stuknij menu przeglądarki (⋮) i wybierz <strong>Dodaj do ekranu głównego</strong> lub <strong>Zainstaluj aplikację</strong>.";
  }
  return "W przeglądarce na komputerze: kliknij ikonę instalacji obok paska adresu.";
}

function hideInstallBanner() {
  if (installBanner) installBanner.hidden = true;
  if (installInstructions) installInstructions.hidden = true;
  try { localStorage.setItem("cb:pwaBannerDismissed", "1"); } catch (_) {}
}

function wasBannerDismissed() {
  try { return localStorage.getItem("cb:pwaBannerDismissed") === "1"; } catch (_) { return false; }
}

function showInstallBanner() {
  if (!installBanner || isStandalone() || wasBannerDismissed()) return;
  installBanner.hidden = false;
  if (installInstructions) {
    installInstructions.hidden = false;
    installInstructionsText.innerHTML = getPlatformInstallInstructions();
  }
  // Banner ma być widoczny nad onboardingiem — upewniamy się, że DOM jest przed overlayem.
  const overlay = document.querySelector(".onboarding-overlay");
  if (overlay && overlay.parentNode && installBanner.parentNode !== overlay.parentNode) {
    overlay.parentNode.insertBefore(installBanner, overlay);
  }
}

window.addEventListener("beforeinstallprompt", (e) => {
  // Nie blokujemy już promptu — Chrome/Samsung i tak wymaga gestu użytkownika.
  // Zamiast tego zachowujemy referencję i pokazujemy nasz banner.
  deferredInstallPrompt = e;
  showInstallBanner();
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  installPromptConsumed = true;
  hideInstallBanner();
});

async function triggerInstall() {
  if (isInAppBrowser()) {
    if (installInstructions) {
      installInstructions.hidden = false;
      installInstructionsText.innerHTML =
        "Aby zainstalować, otwórz tę stronę w Chrome (Android) lub Safari (iPhone/iPad). " +
        getPlatformInstallInstructions();
    } else {
      window.alert("Aby zainstalować ControlBalance, otwórz tę stronę w Chrome lub Safari.");
    }
    return;
  }
  if (!deferredInstallPrompt) {
    if (installInstructions) {
      installInstructions.hidden = false;
      installInstructionsText.innerHTML = getPlatformInstallInstructions();
    }
    return;
  }
  try {
    await deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === "accepted") {
      installPromptConsumed = true;
      hideInstallBanner();
    }
    deferredInstallPrompt = null;
  } catch (err) {
    console.warn("Błąd promptu instalacji:", err);
    deferredInstallPrompt = null;
  }
}

if (installBannerBtn) installBannerBtn.addEventListener("click", triggerInstall);
if (dismissBannerBtn) dismissBannerBtn.addEventListener("click", hideInstallBanner);

// Safari/Firefox nie wywołują beforeinstallprompt — pokazujemy instrukcję od razu.
if (!isStandalone() && !wasBannerDismissed()) {
  showInstallBanner();
}

// ---- Inicjalizacja ----
// Migracja jednorazowa PRZED pierwszym renderem (naprawa inwariantu #1,
// 2026-11-14) — jeśli ktoś ma w toku liczony sen/pracę w starym
// localStorage w momencie tej aktualizacji, przenosi to do DataStore,
// żeby renderToday() poniżej od razu zobaczył poprawny stan.
Promise.all([
  migrateLegacySleepState(),
  migrateLegacyWorkState(),
  ensureDefaultProfile(allModules().map((m) => m.key)),
]).then(async () => {
  if (!isOnboardingComplete()) {
    await initOnboarding(allModules(), async () => {
      await applyModuleVisibility();
      await renderProfileScreen();
      requestNotificationPermission();
      renderToday();
      renderReminders();
      renderEscalationBanner();
    });
  } else {
    await applyModuleVisibility();
    await renderProfileScreen();
    requestNotificationPermission();
    renderToday();
    renderReminders();
    renderEscalationBanner();
  }
});
setInterval(() => checkDueReminders(todayKey), 20000);
setInterval(renderEscalationBanner, 20000);
checkDueReminders(todayKey);

// Service Worker jest rejestrowany w app/index.html z domyślnym scope'em.
// Usunięto rejestrację tutaj, żeby uniknąć podwójnej rejestracji i błędnego
// scope /ControlBalance/app na innych hostach niż GitHub Pages.

// Otwarcie appki z linku zaproszenia (#chat=<kod>) → przełącz na widok czatu
// i poproś o dołączenie, ale dopiero po ekranie zgody (jeśli jeszcze nie zaakceptowana).
(async () => {
  const m = location.hash.match(/chat=([a-z0-9]+)/i);
  if (!m) return;
  document.querySelector('[data-view="view-chat"]').click();
  if (!(await maybeShowConsentOverlay())) return;
  const thread = await joinThread(m[1]);
  await renderChatThreadList();
  openThread(thread.id, thread.label);
})();
