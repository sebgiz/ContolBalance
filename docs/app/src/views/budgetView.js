/**
 * Widok "Budżet" (view-budget) — wydzielony z app.js.
 */
import {
  getBudgetProfile,
  saveBudgetProfile,
  addBudgetEntry,
  removeBudgetEntry,
  listBudgetEntries,
  monthTotals,
  EXPENSE_CATEGORIES,
} from "../budget.js";
import { todayKey } from "../datastore.js";

const budgetCategorySelect = document.getElementById("budget-entry-category");

async function renderBudgetEntryList() {
  const entries = await listBudgetEntries();
  const list = document.getElementById("budget-entry-list");
  list.innerHTML = "";
  if (!entries.length) {
    list.innerHTML = `<div class="empty-hint">Brak wpisów — dodaj pierwszy wydatek lub dochód powyżej.</div>`;
    return;
  }
  for (const e of entries) {
    const row = document.createElement("div");
    row.className = "list-item";
    const sign = e.type === "income" ? "+" : "−";
    row.innerHTML = `
      <span>${e.date} · ${e.category}${e.note ? " · " + e.note : ""} · ${sign}${e.amount} zł</span>
      <button class="danger-ghost" data-remove-budget-entry="${e.id}">Usuń</button>
    `;
    list.appendChild(row);
  }
  list.querySelectorAll("[data-remove-budget-entry]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await removeBudgetEntry(btn.dataset.removeBudgetEntry);
      await renderBudgetEntryList();
      await renderBudgetStats();
    });
  });
}

async function renderBudgetStats() {
  const monthKey = todayKey().slice(0, 7);
  const profile = await getBudgetProfile();
  const { spent, income, net } = await monthTotals(monthKey);
  document.getElementById("stat-budget-spent").textContent = `${spent} zł`;
  document.getElementById("stat-budget-remaining").textContent =
    profile.monthlyLimit != null ? `${profile.monthlyLimit - spent} zł` : "—";
  document.getElementById("stat-budget-income").textContent = `${income} zł`;
  document.getElementById("stat-budget-net").textContent = `${net >= 0 ? "+" : ""}${net} zł`;
}

export async function render() {
  const profile = await getBudgetProfile();
  document.getElementById("budget-monthly-limit").value = profile.monthlyLimit ?? "";
  document.getElementById("budget-planned-income").value = profile.plannedIncome ?? "";
  document.getElementById("budget-savings-goal").value = profile.savingsGoal ?? "";
  await renderBudgetStats();
  await renderBudgetEntryList();
}

export function init() {
  budgetCategorySelect.innerHTML = EXPENSE_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("");
  document.getElementById("budget-entry-date").value = todayKey();

  document.getElementById("btn-save-budget-profile").addEventListener("click", async () => {
    const toNumOrNull = (v) => (v === "" ? null : Number(v));
    await saveBudgetProfile({
      monthlyLimit: toNumOrNull(document.getElementById("budget-monthly-limit").value),
      plannedIncome: toNumOrNull(document.getElementById("budget-planned-income").value),
      savingsGoal: toNumOrNull(document.getElementById("budget-savings-goal").value),
    });
    await renderBudgetStats();
  });

  document.getElementById("btn-add-budget-entry").addEventListener("click", async () => {
    const amount = Number(document.getElementById("budget-entry-amount").value);
    if (!amount) return;
    await addBudgetEntry({
      type: document.getElementById("budget-entry-type").value,
      amount,
      category: budgetCategorySelect.value,
      note: document.getElementById("budget-entry-note").value.trim(),
      date: document.getElementById("budget-entry-date").value || todayKey(),
    });
    document.getElementById("budget-entry-amount").value = "";
    document.getElementById("budget-entry-note").value = "";
    await renderBudgetEntryList();
    await renderBudgetStats();
  });
}
