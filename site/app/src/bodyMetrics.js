/**
 * Wspólne obliczenia metaboliczne (BMR/TDEE) na bazie danych
 * biometrycznych profilu (`profiles.js`, pole `ProfileBodyData`) —
 * "Shared Kernel" (DDD — mały, wspólny kawałek modelu, z którego
 * korzysta więcej niż jeden moduł domenowy, patrz RESEARCH_NOTES.md
 * §21.4) dla modułów, które potrzebują danych o ciele użytkownika.
 * Dziś konsument: Dieta (sugerowany cel kaloryczny). Docelowo:
 * Aktywność (kalorie spalone wg MET × waga) mogłaby korzystać z tego
 * samego `weightKg` bez duplikowania pola — świadomie NIE podłączone
 * teraz (Smart Failure Handling — nikt o to jeszcze nie poprosił).
 *
 * Wzór: Mifflin-St Jeor (1990) — zalecany przez Academy of Nutrition
 * and Dietetics jako najdokładniejszy ogólny wzór BMR dla zdrowych
 * dorosłych (w badaniach: trafność ±10% dla 82% osób, lepsza niż
 * starszy Harris-Benedict — 73%). Nie uwzględnia masy mięśniowej/tkanki
 * tłuszczowej (Katch-McArdle byłby dokładniejszy, ale wymaga % tkanki
 * tłuszczowej — pola, którego nie mamy i nikt o niego nie prosił).
 */

const MIN_AGE = 1;
const MAX_AGE = 130;

/**
 * @param {{sex?: "M"|"K"|null, birthYear?: number|null, heightCm?: number|null, weightKg?: number|null}} body
 * @returns {number|null} BMR w kcal/dzień, albo null jeśli brakuje
 *   któregoś z wymaganych pól lub dane są niesensowne (np. wiek < 0).
 */
export function calculateBMR(body) {
  if (!body) return null;
  const { sex, birthYear, heightCm, weightKg } = body;
  if (!sex || !birthYear || !heightCm || !weightKg) return null;
  if (heightCm <= 0 || weightKg <= 0) return null;

  const age = new Date().getFullYear() - birthYear;
  if (age < MIN_AGE || age > MAX_AGE) return null;

  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === "M" ? base + 5 : base - 161);
}

/**
 * @param {{sex?, birthYear?, heightCm?, weightKg?, activityLevel?: number|null}} body
 * @returns {number|null} TDEE w kcal/dzień (BMR × mnożnik aktywności),
 *   albo null jeśli brakuje BMR lub poziomu aktywności.
 */
export function calculateTDEE(body) {
  const bmr = calculateBMR(body);
  if (!bmr || !body?.activityLevel) return null;
  const tdee = bmr * Number(body.activityLevel);
  if (!Number.isFinite(tdee) || tdee <= 0) return null;
  return Math.round(tdee);
}
