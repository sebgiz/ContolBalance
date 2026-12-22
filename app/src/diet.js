/**
 * Moduł Dieta i Zakupy (G7, 2026-10-22) — logika domenowa. Patrz
 * RESEARCH_NOTES.md §14 (faza teorii, w tym pogłębienie po feedbacku
 * właściciela) i ARCHITECTURE_MANIFEST.md §7t.
 *
 * ŚWIADOMY zakres V1 (potwierdzony przez właściciela, AskUserQuestion):
 * kalorie (statyczna lokalna baza — src/data/nutritionSeed.js), przepisy,
 * planer posiłków (własny prosty silnik regułowy, BEZ ML), profil z
 * preferowanymi sklepami, wirtualna lodówka/spiżarnia napędzająca listę
 * zakupów. BEZ integracji gazetek sklepów — przeniesiona do G10 (wymaga
 * własnego serwera-pośrednika na CORS, patrz RESEARCH_NOTES §14.3.1).
 *
 * Kształty danych (wszystkie store'y niezależne, patrz src/datastore.js V6):
 *
 * Recipe: { id, name, tags: string[] (np. 'wegetariańskie','bez laktozy'),
 *   servings: number, ingredients: [{ foodId, amountG }],
 *   prepMinutes: number|null, batchFriendly: boolean }
 *   — ingredients to CAŁY przepis (na `servings` porcji), amountG w
 *   gramach/mililitrach zgodnie z jednostką danego składnika w
 *   NUTRITION_SEED. foodId ŚWIADOMIE musi istnieć w NUTRITION_SEED (nie
 *   dowolny tekst) — to jedyny sposób, żeby kalorie i lista zakupów
 *   liczyły się automatycznie bez zgadywania. Składnik spoza listy to
 *   świadome ograniczenie V1 (baza będzie rozszerzana, patrz TEST_CHECKLIST).
 *   `prepMinutes`/`batchFriendly` (G7, §15.2 RESEARCH_NOTES, dodane po
 *   feedbacku "dieta nadrzędna, dobór dania wg trybu dnia") — pozwalają
 *   `suggestRecipes()`/`generateMealPlan()` preferować dania "leniwe"/
 *   jednogarnkowe w dni zapracowane, bez wpływu na kalorie/makro.
 *
 * PantryItem ("wirtualna lodówka"): { id, foodId, amountG }
 *   — jeden wpis na foodId (agregacja przy dodawaniu, nie duplikaty).
 *
 * MealPlanEntry: { id, date: 'YYYY-MM-DD',
 *   mealSlot: 'śniadanie'|'obiad'|'kolacja'|'przekąska',
 *   recipeId, servings: number, eaten: boolean }
 *   — `eaten: true` zdejmuje składniki (przeskalowane wg servings) ze
 *   spiżarni; nie cofa się automatycznie przy odznaczeniu (świadomie —
 *   patrz TEST_CHECKLIST, "Świadomie NIE w zakresie").
 *
 * DietProfile (pojedynczy obiekt w STORE_SETTINGS, klucz "dietProfile"):
 *   { calorieGoal: number|null, tasteTags: string[], preferredStores: string[] }
 *   — BRAK osobnego store'u (REUSE-FIRST, AGENTS.md §2): to jeden rekord,
 *   nie kolekcja, więc pasuje do istniejącego wzorca klucz-wartość.
 */
import { DataStore, genId } from "./datastore.js";
import { NUTRITION_SEED, findNutritionItem, kcalForAmount } from "./data/nutritionSeed.js";
import { effectiveDayMode, listScheduleBlocks } from "./schedule.js";

export { NUTRITION_SEED, findNutritionItem };

const DIET_PROFILE_KEY = "dietProfile";
const DEFAULT_PROFILE = { calorieGoal: null, tasteTags: [], preferredStores: [] };

// ---- Profil ----
export async function getDietProfile() {
  const stored = await DataStore.getSetting(DIET_PROFILE_KEY);
  return stored ? { ...DEFAULT_PROFILE, ...stored } : { ...DEFAULT_PROFILE };
}

export async function saveDietProfile(profile) {
  const merged = { ...DEFAULT_PROFILE, ...profile };
  await DataStore.setSetting(DIET_PROFILE_KEY, merged);
  return merged;
}

// ---- Przepisy ----
/** Kalorie na JEDNĄ porcję przepisu (suma składników / liczba porcji). */
export function recipeCaloriesPerServing(recipe) {
  if (!recipe.servings) return 0;
  const total = (recipe.ingredients || []).reduce(
    (sum, ing) => sum + kcalForAmount(ing.foodId, ing.amountG),
    0
  );
  return Math.round(total / recipe.servings);
}

export async function listRecipes() {
  return DataStore.listRecipes();
}

/** @param {{name:string, tags?:string[], servings:number, ingredients:{foodId:string,amountG:number}[], prepMinutes?:number|null, batchFriendly?:boolean}} input */
export async function createRecipe(input) {
  const recipe = {
    id: genId(),
    name: input.name,
    tags: input.tags || [],
    servings: Math.max(1, Number(input.servings) || 1),
    ingredients: (input.ingredients || []).filter((i) => i.foodId && i.amountG > 0),
    prepMinutes: input.prepMinutes !== null && input.prepMinutes !== undefined && input.prepMinutes !== ""
      ? Math.max(0, Number(input.prepMinutes))
      : null,
    batchFriendly: !!input.batchFriendly,
  };
  await DataStore.saveRecipe(recipe);
  return recipe;
}

export async function removeRecipe(id) {
  await DataStore.deleteRecipe(id);
}

/**
 * Prosty silnik doboru przepisów (REUSE-FIRST świadomie NIE na siłę —
 * brak dojrzałej biblioteki open-source do planowania posiłków, patrz
 * RESEARCH_NOTES §14.2): filtr wg tagów profilu smakowego (dopasowanie
 * "co najmniej jeden wspólny tag", albo brak filtra jeśli profil nie ma
 * tagów), posortowane wg bliskości do celu kalorycznego NA POSIŁEK.
 * Bez ML, bez zewnętrznej zależności.
 *
 * `options.busyDay` (G7, §15.2 RESEARCH_NOTES — "dieta nadrzędna, dobór
 * dania wg trybu dnia, NIE tylko kalorie") — gdy true, przepisy
 * `batchFriendly` lub o niskim `prepMinutes` są preferowane PRZED
 * dopasowaniem kalorycznym (sortowanie pierwszego rzędu po "koszcie
 * wysiłku", drugiego po bliskości kalorii). Domyślnie false — zero
 * zmiany zachowania dla istniejących wywołań bez 4. argumentu.
 */
export async function suggestRecipes(targetKcalPerMeal, tasteTags = [], limit = 5, options = {}) {
  const busyDay = !!options.busyDay;
  const all = await DataStore.listRecipes();
  const filtered = tasteTags.length
    ? all.filter((r) => (r.tags || []).some((t) => tasteTags.includes(t)))
    : all;
  const effortScore = (r) => {
    if (!busyDay) return 0;
    if (r.batchFriendly) return 0;
    return r.prepMinutes != null ? r.prepMinutes : 20; // brak danych = neutralne domyślne 20 min
  };
  return filtered
    .map((r) => ({ recipe: r, kcal: recipeCaloriesPerServing(r), effort: effortScore(r) }))
    .sort((a, b) => {
      if (a.effort !== b.effort) return a.effort - b.effort;
      if (targetKcalPerMeal == null) return 0;
      return Math.abs(a.kcal - targetKcalPerMeal) - Math.abs(b.kcal - targetKcalPerMeal);
    })
    .slice(0, limit)
    .map((x) => x.recipe);
}

/**
 * Czy dany dzień jest "zapracowany" wg już śledzonego trybu dnia (G11
 * `effectiveDayMode` — harmonogram/G2 wyjątki jak choroba/urlop). Prosty
 * proxy (świadome uproszczenie): tylko jawny tryb "work" liczy się jako
 * zapracowany/mało czasu na gotowanie — "off"/"sick"/"vacation"/"holiday"
 * NIE (dzień wolny ma czas na bardziej wymagające dania). To NIE jest
 * pełna 4-kategoriowa klasyfikacja "siedzący/ruchowy/poprawny/błędny", o
 * której wspomniał właściciel — tylko to, co appka już i tak wylicza bez
 * nowego modelu danych (RESEARCH_NOTES §15.2).
 */
/**
 * Dodaje `n` dni do `dateKey` ('YYYY-MM-DD'), operując na LOKALNYCH polach
 * daty (rok/miesiąc/dzień), nigdy przez `toISOString()` — ta sama pułapka,
 * co w `datastore.js#todayKey()`: `toISOString()` konwertuje na UTC, co w
 * strefie UTC+2 (Polska) cofa datę o 1 dzień dla dowolnej lokalnej
 * północy. Wykryte i naprawione przy weryfikacji `generateMealPlan()`
 * (smoke_g7_mealmode.py) — ten sam błąd był też w `app.js` przy liczeniu
 * "do" daty listy zakupów, poprawiony w tym samym micro-epizodzie.
 */
function addDaysToDateKey(dateKey, n) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export async function isBusyDay(dateKey) {
  const [day, blocks] = await Promise.all([DataStore.getDay(dateKey), listScheduleBlocks()]);
  return effectiveDayMode(day, blocks, dateKey) === "work";
}

/**
 * Generator planu posiłków na okres (G7, §15.3 RESEARCH_NOTES —
 * "baza potraw na okres do przodu"). Wypełnia `numDays` dni od `fromDate`
 * jednym posiłkiem dziennie (`options.mealSlot`, domyślnie 'obiad'),
 * dobierając przepis przez `suggestRecipes()` z uwzględnieniem trybu dnia
 * (`isBusyDay`) i unikając powtórki tego samego przepisu częściej niż raz
 * na `options.minGapDays` dni (wariacja — standardowa reguła w planerach
 * posiłków). Cel kaloryczny na posiłek liczony z `DietProfile.calorieGoal`
 * / 3 (uproszczenie: śniadanie/obiad/kolacja równej wielkości), albo brak
 * ograniczenia kalorycznego, jeśli cel nie ustawiony. ZAPISUJE wpisy przez
 * istniejące `addMealPlanEntry` — użytkownik może każdy z nich później
 * nadpisać/usunąć zwykłą ścieżką UI, zero nowego kontraktu.
 * @param {string} fromDate 'YYYY-MM-DD'
 * @param {number} numDays
 * @param {{mealSlot?:string, minGapDays?:number}} [options]
 * @returns {Promise<object[]>} utworzone MealPlanEntry (jeden na dzień, albo pominięty dzień jeśli brak przepisów)
 */
export async function generateMealPlan(fromDate, numDays, options = {}) {
  const mealSlot = options.mealSlot || "obiad";
  const minGapDays = options.minGapDays ?? 2;
  const profile = await getDietProfile();
  const targetKcalPerMeal = profile.calorieGoal ? Math.round(profile.calorieGoal / 3) : null;
  const recentByRecipe = new Map(); // recipeId -> ostatni indeks dnia, w którym użyty
  const created = [];
  for (let i = 0; i < numDays; i++) {
    const dateKey = addDaysToDateKey(fromDate, i);
    const busyDay = await isBusyDay(dateKey);
    const candidates = await suggestRecipes(targetKcalPerMeal, profile.tasteTags, 10, { busyDay });
    const pick =
      candidates.find((r) => {
        const last = recentByRecipe.get(r.id);
        return last === undefined || i - last >= minGapDays;
      }) || candidates[0];
    if (!pick) continue; // brak przepisów w bazie — nic do zaproponowania na ten dzień
    recentByRecipe.set(pick.id, i);
    const entry = await addMealPlanEntry({ date: dateKey, mealSlot, recipeId: pick.id, servings: 1 });
    created.push(entry);
  }
  return created;
}

// ---- Spiżarnia ("wirtualna lodówka") ----
export async function listPantryItems() {
  return DataStore.listPantryItems();
}

/** Dodaje ilość do istniejącego wpisu dla danego foodId, albo tworzy nowy. */
export async function addPantryAmount(foodId, amountG) {
  const all = await DataStore.listPantryItems();
  const existing = all.find((i) => i.foodId === foodId);
  if (existing) {
    existing.amountG += amountG;
    await DataStore.savePantryItem(existing);
    return existing;
  }
  const item = { id: genId(), foodId, amountG };
  await DataStore.savePantryItem(item);
  return item;
}

export async function removePantryItem(id) {
  await DataStore.deletePantryItem(id);
}

// ---- Plan posiłków ----
export async function listMealPlanEntries() {
  return DataStore.listMealPlanEntries();
}

/** @param {{date:string, mealSlot:string, recipeId:string, servings?:number}} input */
export async function addMealPlanEntry(input) {
  const entry = {
    id: genId(),
    date: input.date,
    mealSlot: input.mealSlot,
    recipeId: input.recipeId,
    servings: Math.max(1, Number(input.servings) || 1),
    eaten: false,
  };
  await DataStore.saveMealPlanEntry(entry);
  return entry;
}

export async function removeMealPlanEntry(id) {
  await DataStore.deleteMealPlanEntry(id);
}

/**
 * Oznacza posiłek jako zjedzony i zdejmuje składniki (przeskalowane wg
 * servings/recipe.servings) ze spiżarni — nie schodzi poniżej zera
 * (brakujące traktujemy jako "i tak dokupione/nie było w spiżarni", nie
 * błąd). Odznaczenie (eaten:false) ŚWIADOMIE NIE zwraca składników do
 * spiżarni — patrz TEST_CHECKLIST "Świadomie NIE w zakresie".
 */
export async function markMealEaten(entryId) {
  const entries = await DataStore.listMealPlanEntries();
  const entry = entries.find((e) => e.id === entryId);
  if (!entry || entry.eaten) return entry;

  const recipes = await DataStore.listRecipes();
  const recipe = recipes.find((r) => r.id === entry.recipeId);
  if (recipe) {
    const scale = entry.servings / recipe.servings;
    const pantry = await DataStore.listPantryItems();
    for (const ing of recipe.ingredients || []) {
      const pantryItem = pantry.find((p) => p.foodId === ing.foodId);
      if (pantryItem) {
        pantryItem.amountG = Math.max(0, pantryItem.amountG - ing.amountG * scale);
        await DataStore.savePantryItem(pantryItem);
      }
    }
  }
  entry.eaten = true;
  await DataStore.saveMealPlanEntry(entry);
  return entry;
}

/**
 * Lista zakupów na zakres dat: suma składników zaplanowanych posiłków
 * (NIEZALEŻNIE od `eaten` — to planowanie Z WYPRZEDZENIEM, potrzeby
 * przyszłych dni) MINUS to, co już jest w spiżarni. Zwraca tylko
 * pozycje z brakiem > 0.
 */
export async function generateShoppingList(fromDate, toDate) {
  const [entries, recipes, pantry] = await Promise.all([
    DataStore.listMealPlanEntries(),
    DataStore.listRecipes(),
    DataStore.listPantryItems(),
  ]);
  const recipeById = new Map(recipes.map((r) => [r.id, r]));
  const pantryByFoodId = new Map(pantry.map((p) => [p.foodId, p.amountG]));

  const neededByFoodId = new Map();
  for (const entry of entries) {
    if (entry.date < fromDate || entry.date > toDate) continue;
    const recipe = recipeById.get(entry.recipeId);
    if (!recipe) continue;
    const scale = entry.servings / recipe.servings;
    for (const ing of recipe.ingredients || []) {
      const needed = (neededByFoodId.get(ing.foodId) || 0) + ing.amountG * scale;
      neededByFoodId.set(ing.foodId, needed);
    }
  }

  const list = [];
  for (const [foodId, neededG] of neededByFoodId) {
    const haveG = pantryByFoodId.get(foodId) || 0;
    const missingG = Math.round(neededG - haveG);
    if (missingG > 0) {
      const item = findNutritionItem(foodId);
      list.push({
        foodId,
        namePl: item ? item.namePl : foodId,
        missingAmount: missingG,
        unit: item ? item.unit : "g",
      });
    }
  }
  return list.sort((a, b) => a.namePl.localeCompare(b.namePl, "pl"));
}
