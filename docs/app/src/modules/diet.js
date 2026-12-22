/**
 * Manifest modułu Dieta — rejestrowany w ModuleRegistry (G3). Logika
 * zostaje w src/diet.js. Patrz RESEARCH_NOTES.md §14, ARCHITECTURE
 * MANIFEST.md §7t.
 *
 * Brak `weeklySummary` — analogicznie do modułu Zadania (§7q): sensowny
 * bilans tygodniowy (np. "śr. kalorii/dzień") wymagałby przejścia
 * wszystkich zaplanowanych/zjedzonych posiłków z 7 dni i przeliczenia —
 * policzalne, ale świadomie odłożone, bo nikt jeszcze o taki bilans nie
 * poprosił (Smart Failure Handling — nie budować na zapas).
 */
export default {
  key: "diet",
  label: "Dieta",
  icon: "🍲",
  // Kategoria domenowa (RESEARCH_NOTES.md §17) — tylko metadana opisowa,
  // NIE hierarchiczne grupowanie w ModuleRegistry/UI (celowo odłożone).
  container: "zdrowie",
  description: "Przepisy, wirtualna spiżarnia, plan posiłków i lista zakupów.",
  dataShape:
    "Recipe[] (store 'recipes'): { id, name, tags, servings, ingredients: {foodId, amountG}[] }; " +
    "PantryItem[] (store 'pantryItems'): { id, foodId, amountG }; " +
    "MealPlanEntry[] (store 'mealPlanEntries'): { id, date, mealSlot, recipeId, servings, eaten }; " +
    "DietProfile (settings 'dietProfile'): { calorieGoal, tasteTags, preferredStores }",
  monetization: "built-in",
};
