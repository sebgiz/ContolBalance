/**
 * Moduł Budżet (2026-11-15) — RESEARCH_NOTES §16.4, Architecture Manifest
 * §7zb. Osobna domena od G7 (Dieta) — pieniądze, nie jedzenie (zgodnie z
 * wcześniejszą decyzją "G7 nie optymalizuje kosztów", patrz RESEARCH_NOTES
 * §15). Dane wpisywane ręcznie w V1 — żadnego łączenia z innymi modułami
 * (szyna zdarzeń z §7za jest gotowa, ale świadomie niepodłączona, brak
 * konkretnego powodu/konsumenta po drugiej stronie na razie).
 */
import { DataStore } from "./datastore.js";

const SETTING_BUDGET_PROFILE = "budgetProfile";

function uid() {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** @returns {Promise<{monthlyLimit:number|null, plannedIncome:number|null, savingsGoal:number|null}>} */
export async function getBudgetProfile() {
  const saved = await DataStore.getSetting(SETTING_BUDGET_PROFILE);
  return saved || { monthlyLimit: null, plannedIncome: null, savingsGoal: null };
}

export async function saveBudgetProfile(profile) {
  await DataStore.setSetting(SETTING_BUDGET_PROFILE, profile);
}

/**
 * @param {{type:'expense'|'income', amount:number, category:string, note?:string, date:string}} input
 */
export async function addBudgetEntry(input) {
  const entry = {
    id: uid(),
    type: input.type,
    amount: Number(input.amount) || 0,
    category: input.category || "inne",
    note: input.note || "",
    date: input.date,
  };
  await DataStore.saveBudgetEntry(entry);
  return entry;
}

export async function removeBudgetEntry(id) {
  await DataStore.deleteBudgetEntry(id);
}

export async function listBudgetEntries() {
  return DataStore.listBudgetEntries();
}

/** @param {string} dateKey "YYYY-MM-DD" @returns {string} "YYYY-MM" */
function monthKeyOf(dateKey) {
  return dateKey.slice(0, 7);
}

/** Wpisy danego miesiąca kalendarzowego (domyślnie bieżący, wg `dateKey` podanego jako punkt odniesienia). */
export async function entriesForMonth(monthKey) {
  const all = await listBudgetEntries();
  return all.filter((e) => monthKeyOf(e.date) === monthKey);
}

/** @returns {Promise<{spent:number, income:number, net:number}>} */
export async function monthTotals(monthKey) {
  const entries = await entriesForMonth(monthKey);
  const spent = entries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);
  const income = entries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
  return { spent, income, net: income - spent };
}

/**
 * Suma wydatków w zakresie dat [fromDateKey, toDateKey] włącznie —
 * używane przez `weeklySummary` modułu (bilans tygodniowy w "Tydzień").
 */
export function spentInRange(entries, fromDateKey, toDateKey) {
  return entries
    .filter((e) => e.type === "expense" && e.date >= fromDateKey && e.date <= toDateKey)
    .reduce((s, e) => s + e.amount, 0);
}

export const EXPENSE_CATEGORIES = ["jedzenie", "transport", "rachunki", "rozrywka", "zdrowie", "inne"];
