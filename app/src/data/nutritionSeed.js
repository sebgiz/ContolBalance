/**
 * Statyczna, lokalna baza wartości odżywczych generycznych składników —
 * ZERO zapytań sieciowych w runtime (Architecture Manifest §8, inwariant
 * 2). Zbudowana RAZ, ręcznie wyselekcjonowana (nie pełny zrzut bazy —
 * patrz RESEARCH_NOTES.md §14.1): wartości orientacyjne, zgodne co do
 * rzędu wielkości ze standardowymi tabelami USDA FoodData Central
 * (SR Legacy/Foundation Foods — domena publiczna, generyczne składniki,
 * nie produkty markowe), dopasowane do najpopularniejszych składników
 * polskiej kuchni/zakupów. Jednostki: kcal/białko/tłuszcz/węglowodany na
 * 100 g (lub 100 ml dla płynów) — spójnie z etykietami produktów w PL.
 *
 * Celowo NIE jest to pełna baza (miliony produktów markowych jak Open
 * Food Facts) — to byłoby za duże na appkę bez build stepu i niepotrzebne
 * dla planera posiłków operującego na składnikach, nie kodach kreskowych
 * (RESEARCH_NOTES §14.1, wniosek).
 *
 * @typedef {{id:string, namePl:string, kcal100:number, proteinG100:number,
 *            fatG100:number, carbsG100:number, unit:'g'|'ml'}} NutritionItem
 */

/** @type {NutritionItem[]} */
export const NUTRITION_SEED = [
  // Mięso, ryby, jaja
  { id: "chicken-breast", namePl: "Pierś z kurczaka", kcal100: 165, proteinG100: 31, fatG100: 3.6, carbsG100: 0, unit: "g" },
  { id: "chicken-thigh", namePl: "Udko z kurczaka", kcal100: 209, proteinG100: 26, fatG100: 11, carbsG100: 0, unit: "g" },
  { id: "pork-loin", namePl: "Schab wieprzowy", kcal100: 242, proteinG100: 27, fatG100: 14, carbsG100: 0, unit: "g" },
  { id: "beef-lean", namePl: "Wołowina chuda", kcal100: 250, proteinG100: 26, fatG100: 15, carbsG100: 0, unit: "g" },
  { id: "salmon", namePl: "Łosoś", kcal100: 208, proteinG100: 20, fatG100: 13, carbsG100: 0, unit: "g" },
  { id: "cod", namePl: "Dorsz", kcal100: 82, proteinG100: 18, fatG100: 0.7, carbsG100: 0, unit: "g" },
  { id: "tuna-canned", namePl: "Tuńczyk w sosie własnym (puszka)", kcal100: 116, proteinG100: 26, fatG100: 1, carbsG100: 0, unit: "g" },
  { id: "egg", namePl: "Jajko kurze", kcal100: 143, proteinG100: 13, fatG100: 10, carbsG100: 1.1, unit: "g" },
  // Nabiał
  { id: "milk", namePl: "Mleko 2%", kcal100: 50, proteinG100: 3.4, fatG100: 2, carbsG100: 4.9, unit: "ml" },
  { id: "yogurt-natural", namePl: "Jogurt naturalny", kcal100: 61, proteinG100: 3.5, fatG100: 3.3, carbsG100: 4.7, unit: "g" },
  { id: "quark", namePl: "Twaróg półtłusty", kcal100: 143, proteinG100: 17, fatG100: 7, carbsG100: 3.5, unit: "g" },
  { id: "cheese-yellow", namePl: "Ser żółty", kcal100: 350, proteinG100: 25, fatG100: 27, carbsG100: 1.3, unit: "g" },
  { id: "butter", namePl: "Masło", kcal100: 717, proteinG100: 0.9, fatG100: 81, carbsG100: 0.1, unit: "g" },
  // Zboża, pieczywo, makarony
  { id: "rice-white", namePl: "Ryż biały (surowy)", kcal100: 130, proteinG100: 2.7, fatG100: 0.3, carbsG100: 28, unit: "g" },
  { id: "rice-brown", namePl: "Ryż brązowy (surowy)", kcal100: 111, proteinG100: 2.6, fatG100: 0.9, carbsG100: 23, unit: "g" },
  { id: "pasta", namePl: "Makaron (surowy)", kcal100: 131, proteinG100: 5, fatG100: 1.1, carbsG100: 25, unit: "g" },
  { id: "oats", namePl: "Płatki owsiane", kcal100: 379, proteinG100: 13, fatG100: 7, carbsG100: 67, unit: "g" },
  { id: "bread-wheat", namePl: "Chleb pszenny", kcal100: 265, proteinG100: 9, fatG100: 3.2, carbsG100: 49, unit: "g" },
  { id: "bread-rye", namePl: "Chleb żytni", kcal100: 250, proteinG100: 8.5, fatG100: 3.3, carbsG100: 48, unit: "g" },
  { id: "flour-wheat", namePl: "Mąka pszenna", kcal100: 364, proteinG100: 10, fatG100: 1, carbsG100: 76, unit: "g" },
  { id: "buckwheat", namePl: "Kasza gryczana (surowa)", kcal100: 343, proteinG100: 13, fatG100: 3.4, carbsG100: 72, unit: "g" },
  // Warzywa
  { id: "potato", namePl: "Ziemniak", kcal100: 77, proteinG100: 2, fatG100: 0.1, carbsG100: 17, unit: "g" },
  { id: "tomato", namePl: "Pomidor", kcal100: 18, proteinG100: 0.9, fatG100: 0.2, carbsG100: 3.9, unit: "g" },
  { id: "cucumber", namePl: "Ogórek", kcal100: 15, proteinG100: 0.7, fatG100: 0.1, carbsG100: 3.6, unit: "g" },
  { id: "carrot", namePl: "Marchew", kcal100: 41, proteinG100: 0.9, fatG100: 0.2, carbsG100: 10, unit: "g" },
  { id: "onion", namePl: "Cebula", kcal100: 40, proteinG100: 1.1, fatG100: 0.1, carbsG100: 9.3, unit: "g" },
  { id: "garlic", namePl: "Czosnek", kcal100: 149, proteinG100: 6.4, fatG100: 0.5, carbsG100: 33, unit: "g" },
  { id: "broccoli", namePl: "Brokuł", kcal100: 34, proteinG100: 2.8, fatG100: 0.4, carbsG100: 7, unit: "g" },
  { id: "spinach", namePl: "Szpinak", kcal100: 23, proteinG100: 2.9, fatG100: 0.4, carbsG100: 3.6, unit: "g" },
  { id: "bell-pepper", namePl: "Papryka", kcal100: 31, proteinG100: 1, fatG100: 0.3, carbsG100: 6, unit: "g" },
  { id: "cabbage", namePl: "Kapusta biała", kcal100: 25, proteinG100: 1.3, fatG100: 0.1, carbsG100: 5.8, unit: "g" },
  // Owoce
  { id: "apple", namePl: "Jabłko", kcal100: 52, proteinG100: 0.3, fatG100: 0.2, carbsG100: 14, unit: "g" },
  { id: "banana", namePl: "Banan", kcal100: 89, proteinG100: 1.1, fatG100: 0.3, carbsG100: 23, unit: "g" },
  { id: "orange", namePl: "Pomarańcza", kcal100: 47, proteinG100: 0.9, fatG100: 0.1, carbsG100: 12, unit: "g" },
  { id: "lemon", namePl: "Cytryna", kcal100: 29, proteinG100: 1.1, fatG100: 0.3, carbsG100: 9.3, unit: "g" },
  // Rośliny strączkowe, orzechy
  { id: "lentils", namePl: "Soczewica (surowa)", kcal100: 353, proteinG100: 25, fatG100: 1.1, carbsG100: 60, unit: "g" },
  { id: "chickpeas", namePl: "Ciecierzyca (surowa)", kcal100: 364, proteinG100: 19, fatG100: 6, carbsG100: 61, unit: "g" },
  { id: "beans-white", namePl: "Fasola biała (surowa)", kcal100: 333, proteinG100: 23, fatG100: 1, carbsG100: 60, unit: "g" },
  { id: "almonds", namePl: "Migdały", kcal100: 579, proteinG100: 21, fatG100: 50, carbsG100: 22, unit: "g" },
  { id: "peanut-butter", namePl: "Masło orzechowe", kcal100: 588, proteinG100: 25, fatG100: 50, carbsG100: 20, unit: "g" },
  // Tłuszcze, przyprawy, inne
  { id: "olive-oil", namePl: "Oliwa z oliwek", kcal100: 884, proteinG100: 0, fatG100: 100, carbsG100: 0, unit: "ml" },
  { id: "sunflower-oil", namePl: "Olej słonecznikowy", kcal100: 884, proteinG100: 0, fatG100: 100, carbsG100: 0, unit: "ml" },
  { id: "sugar", namePl: "Cukier", kcal100: 387, proteinG100: 0, fatG100: 0, carbsG100: 100, unit: "g" },
  { id: "honey", namePl: "Miód", kcal100: 304, proteinG100: 0.3, fatG100: 0, carbsG100: 82, unit: "g" },
  { id: "tofu", namePl: "Tofu", kcal100: 76, proteinG100: 8, fatG100: 4.8, carbsG100: 1.9, unit: "g" },
];

/** Szybkie wyszukanie wg id. */
export function findNutritionItem(id) {
  return NUTRITION_SEED.find((it) => it.id === id) || null;
}

/** Kalorie dla danej ilości (g/ml) składnika o danym id. 0, jeśli id nieznane. */
export function kcalForAmount(id, amountG) {
  const item = findNutritionItem(id);
  if (!item || !amountG) return 0;
  return Math.round((item.kcal100 * amountG) / 100);
}
