/**
 * Widok "Dieta" (view-diet) — wydzielony z app.js.
 * Zarządza formularzami: profil diety, spiżarnia, przepisy, plan posiłków, lista zakupów.
 */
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
} from "../diet.js";
import { findNutritionItem, NUTRITION_SEED } from "../data/nutritionSeed.js";
import { activeProfile } from "../profiles.js";
import { calculateTDEE } from "../bodyMetrics.js";
import { todayKey } from "../datastore.js";

const DIET_TASTE_TAGS = ["wegetariańskie", "wegańskie", "bez laktozy", "bez glutenu", "niskowęglowodanowe", "wysokobiałkowe"];
const DIET_STORES = ["Biedronka", "Lidl", "Auchan", "Kaufland", "Carrefour", "Netto"];

let recipeIngredientDraft = [];
let dietTasteTagsEl;
let dietPreferredStoresEl;
let recipeTagsEl;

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

function setPressedTags(container, tags) {
  container.querySelectorAll(".tag-pill").forEach((pill) => {
    pill.setAttribute("aria-pressed", tags.includes(pill.dataset.tag) ? "true" : "false");
  });
}

function getPressedTags(container) {
  return Array.from(container.querySelectorAll('.tag-pill[aria-pressed="true"]')).map((p) => p.dataset.tag);
}

function nutritionOptionsHtml() {
  return NUTRITION_SEED.map((it) => `<option value="${it.id}">${it.namePl} (${it.kcal100} kcal/100${it.unit})</option>`).join("");
}

function renderRecipeIngredientDraft() {
  const list = document.getElementById("recipe-ingredient-draft-list");
  list.innerHTML = "";
  if (!recipeIngredientDraft.length) {
    list.innerHTML = `<div class="empty-hint">Brak składników — dodaj przynajmniej jeden.</div>`;
    return;
  }
  recipeIngredientDraft.forEach((ing, idx) => {
    const item = findNutritionItem(ing.foodId);
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <span>${item ? item.namePl : ing.foodId} — ${ing.amountG} g/ml</span>
      <button class="danger-ghost" data-remove-draft-ing="${idx}">Usuń</button>
    `;
    list.appendChild(row);
  });
  list.querySelectorAll("[data-remove-draft-ing]").forEach((b) => {
    b.addEventListener("click", () => {
      recipeIngredientDraft.splice(Number(b.dataset.removeDraftIng), 1);
      renderRecipeIngredientDraft();
    });
  });
}

async function renderPantryList() {
  const list = document.getElementById("pantry-list");
  const items = await listPantryItems();
  list.innerHTML = "";
  if (!items.length) {
    list.innerHTML = `<div class="empty-hint">Spiżarnia jest pusta.</div>`;
    return;
  }
  for (const it of items) {
    const n = findNutritionItem(it.foodId);
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <span>${n ? n.namePl : it.foodId} — ${it.amountG} g/ml</span>
      <button class="danger-ghost" data-remove-pantry="${it.id}">Usuń</button>
    `;
    list.appendChild(row);
  }
  list.querySelectorAll("[data-remove-pantry]").forEach((b) => {
    b.addEventListener("click", async () => {
      await removePantryItem(b.dataset.removePantry);
      renderPantryList();
    });
  });
}

async function renderRecipeList() {
  const list = document.getElementById("recipe-list");
  const recipeSelect = document.getElementById("mealplan-recipe");
  const recipes = await listRecipes();
  recipeSelect.innerHTML = recipes.map((r) => `<option value="${r.id}">${r.name}</option>`).join("");
  list.innerHTML = "";
  if (!recipes.length) {
    list.innerHTML = `<div class="empty-hint">Brak zapisanych przepisów.</div>`;
    return;
  }
  for (const r of recipes) {
    const kcal = recipeCaloriesPerServing(r);
    const effortLabel = r.batchFriendly
      ? "jednogarnkowe"
      : r.prepMinutes != null
      ? `${r.prepMinutes} min`
      : "";
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <span>${r.name} <span class="meta">· ${kcal} kcal/porcję · ${r.servings} porcje${effortLabel ? ` · ${effortLabel}` : ""}${r.tags.length ? ` · ${r.tags.join(", ")}` : ""}</span></span>
      <button class="danger-ghost" data-remove-recipe="${r.id}">Usuń</button>
    `;
    list.appendChild(row);
  }
  list.querySelectorAll("[data-remove-recipe]").forEach((b) => {
    b.addEventListener("click", async () => {
      await removeRecipe(b.dataset.removeRecipe);
      renderRecipeList();
      renderMealPlanList();
    });
  });
}

async function renderMealPlanList() {
  const list = document.getElementById("mealplan-list");
  const entries = await listMealPlanEntries();
  const recipes = await listRecipes();
  const recipeById = new Map(recipes.map((r) => [r.id, r]));
  list.innerHTML = "";
  if (!entries.length) {
    list.innerHTML = `<div class="empty-hint">Nic jeszcze nie zaplanowano.</div>`;
    return;
  }
  const sorted = [...entries].sort((a, b) => (a.date + a.mealSlot).localeCompare(b.date + b.mealSlot));
  for (const e of sorted) {
    const r = recipeById.get(e.recipeId);
    const row = document.createElement("div");
    row.className = "list-item" + (e.eaten ? " done" : "");
    row.innerHTML = `
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1">
        <input type="checkbox" ${e.eaten ? "checked disabled" : ""} data-toggle-eaten="${e.id}" />
        <span><span class="meta">${e.date} · ${e.mealSlot}</span> ${r ? r.name : "(usunięty przepis)"} <span class="meta">· ${e.servings} porcje</span></span>
      </label>
      <button class="danger-ghost" data-remove-mealplan="${e.id}">Usuń</button>
    `;
    list.appendChild(row);
  }
  list.querySelectorAll("[data-toggle-eaten]").forEach((cb) => {
    cb.addEventListener("change", async () => {
      await markMealEaten(cb.dataset.toggleEaten);
      renderMealPlanList();
      renderPantryList();
    });
  });
  list.querySelectorAll("[data-remove-mealplan]").forEach((b) => {
    b.addEventListener("click", async () => {
      await removeMealPlanEntry(b.dataset.removeMealplan);
      renderMealPlanList();
    });
  });
}

async function renderDietCalorieSuggestion() {
  const hintEl = document.getElementById("diet-calorie-suggestion");
  if (!hintEl) return;
  const profile = await activeProfile();
  const tdee = calculateTDEE(profile || {});
  if (!tdee) {
    hintEl.style.display = "none";
    hintEl.innerHTML = "";
    return;
  }
  hintEl.style.display = "block";
  hintEl.innerHTML =
    `Szacowane zapotrzebowanie wg profilu (TDEE): <strong>${tdee} kcal/dzień</strong> ` +
    `<button type="button" id="btn-use-tdee-suggestion" class="ghost-small">Użyj</button>`;
  document.getElementById("btn-use-tdee-suggestion").addEventListener("click", () => {
    document.getElementById("diet-calorie-goal").value = tdee;
  });
}

async function renderShoppingList() {
  const list = document.getElementById("shopping-list");
  list.innerHTML = `<div class="empty-hint">Wybierz zakres dni i kliknij „Oblicz”.</div>`;
}

export async function render() {
  const profile = await getDietProfile();
  document.getElementById("diet-calorie-goal").value = profile.calorieGoal ?? "";
  setPressedTags(dietTasteTagsEl, profile.tasteTags);
  setPressedTags(dietPreferredStoresEl, profile.preferredStores);
  document.getElementById("mealplan-date").value = todayKey();
  await renderDietCalorieSuggestion();
  await renderPantryList();
  await renderRecipeList();
  await renderMealPlanList();
  await renderShoppingList();
}

export function init() {
  dietTasteTagsEl = document.getElementById("diet-taste-tags");
  dietPreferredStoresEl = document.getElementById("diet-preferred-stores");
  recipeTagsEl = document.getElementById("recipe-tags");

  buildTagPillRow(dietTasteTagsEl, DIET_TASTE_TAGS);
  buildTagPillRow(dietPreferredStoresEl, DIET_STORES);
  buildTagPillRow(recipeTagsEl, DIET_TASTE_TAGS);

  document.getElementById("pantry-food").innerHTML = nutritionOptionsHtml();
  document.getElementById("recipe-ingredient-food").innerHTML = nutritionOptionsHtml();
  renderRecipeIngredientDraft();

  document.getElementById("btn-save-diet-profile").addEventListener("click", async () => {
    const calorieGoalRaw = document.getElementById("diet-calorie-goal").value;
    await saveDietProfile({
      calorieGoal: calorieGoalRaw ? Number(calorieGoalRaw) : null,
      tasteTags: getPressedTags(dietTasteTagsEl),
      preferredStores: getPressedTags(dietPreferredStoresEl),
    });
  });

  document.getElementById("btn-add-pantry").addEventListener("click", async () => {
    const foodId = document.getElementById("pantry-food").value;
    const amountG = Number(document.getElementById("pantry-amount").value);
    if (!foodId || !amountG || amountG <= 0) return;
    await addPantryAmount(foodId, amountG);
    document.getElementById("pantry-amount").value = "";
    renderPantryList();
  });

  document.getElementById("btn-add-recipe-ingredient").addEventListener("click", () => {
    const foodId = document.getElementById("recipe-ingredient-food").value;
    const amountG = Number(document.getElementById("recipe-ingredient-amount").value);
    if (!foodId || !amountG || amountG <= 0) return;
    recipeIngredientDraft.push({ foodId, amountG });
    document.getElementById("recipe-ingredient-amount").value = "";
    renderRecipeIngredientDraft();
  });

  document.getElementById("btn-save-recipe").addEventListener("click", async () => {
    const name = document.getElementById("recipe-name").value.trim();
    const servings = Number(document.getElementById("recipe-servings").value);
    if (!name || !servings || servings < 1 || !recipeIngredientDraft.length) return;
    const prepMinutesRaw = document.getElementById("recipe-prep-minutes").value;
    await createRecipe({
      name,
      servings,
      tags: getPressedTags(recipeTagsEl),
      ingredients: recipeIngredientDraft,
      prepMinutes: prepMinutesRaw ? Number(prepMinutesRaw) : null,
      batchFriendly: document.getElementById("recipe-batch-friendly").checked,
    });
    document.getElementById("recipe-name").value = "";
    document.getElementById("recipe-servings").value = "2";
    document.getElementById("recipe-prep-minutes").value = "";
    document.getElementById("recipe-batch-friendly").checked = false;
    setPressedTags(recipeTagsEl, []);
    recipeIngredientDraft = [];
    renderRecipeIngredientDraft();
    renderRecipeList();
  });

  document.getElementById("btn-generate-plan").addEventListener("click", async () => {
    const days = Math.max(1, Number(document.getElementById("generate-plan-days").value) || 7);
    await generateMealPlan(todayKey(), days, { mealSlot: "obiad" });
    renderMealPlanList();
  });

  document.getElementById("btn-add-mealplan").addEventListener("click", async () => {
    const date = document.getElementById("mealplan-date").value;
    const mealSlot = document.getElementById("mealplan-slot").value;
    const recipeId = document.getElementById("mealplan-recipe").value;
    const servings = Number(document.getElementById("mealplan-servings").value);
    if (!date || !recipeId || !servings || servings < 1) return;
    await addMealPlanEntry({ date, mealSlot, recipeId, servings });
    renderMealPlanList();
  });

  document.getElementById("btn-generate-shopping-list").addEventListener("click", async () => {
    const daysAhead = Math.max(1, Number(document.getElementById("shopping-days-ahead").value) || 7);
    const from = todayKey();
    const toDate = new Date();
    toDate.setDate(toDate.getDate() + (daysAhead - 1));
    const to = todayKey(toDate);
    const missing = await generateShoppingList(from, to);
    const list = document.getElementById("shopping-list");
    list.innerHTML = "";
    if (!missing.length) {
      list.innerHTML = `<div class="empty-hint">Nic do dokupienia — albo spiżarnia pokrywa plan, albo plan jest pusty.</div>`;
      return;
    }
    for (const m of missing) {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `<span>${m.namePl} — ${m.missingAmount} ${m.unit}</span>`;
      list.appendChild(row);
    }
  });
}
