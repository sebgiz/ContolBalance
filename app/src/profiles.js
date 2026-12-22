/**
 * Profile i wybór modułów (G8, część lokalna, 2026-11-15) — RESEARCH_NOTES
 * §16, Architecture Manifest §7z.
 *
 * Profil = nazwany zestaw WŁĄCZONYCH modułów (`ModuleRegistry` z G3).
 * Dane modułów (dni, zadania, przepisy...) są WSPÓLNE/globalne dla
 * wszystkich profili — profil steruje tylko tym, co widać w UI, nie
 * czyje są dane (świadomie zakres B z RESEARCH_NOTES §16.2, nie pełny
 * multi-tenant z odrębnymi danymi — ten istnieje tylko jako teoria,
 * patrz §16.3). Wyłączenie modułu NIE usuwa jego danych — tylko chowa
 * wejścia UI, można włączyć z powrotem bez utraty historii.
 *
 * Przechowywane w `DataStore.settings` pod kluczami `userProfiles`
 * (lista) i `activeProfileId` — nie nowy store (REUSE-FIRST, G15
 * `exportAll`/`importAll` obejmuje to automatycznie, bo settings jest
 * już w `ALL_STORES`). Rozmyślnie inna nazwa niż istniejący
 * `dietProfile` (G7, preferencje diety) — to inny, niezależny koncept.
 */
import { DataStore } from "./datastore.js";

const KEY_PROFILES = "userProfiles";
const KEY_ACTIVE_PROFILE = "activeProfileId";

function uid() {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Dane biometryczne profilu (§21, 2026-11-15) — OPCJONALNE, dowiesz się
 * null/undefined jeśli nikt ich nie wpisał. Celowo na profilu (osoba
 * używająca appki), nie jako nowy, osobny koncept — "profil" już
 * oznacza "osobę i to, co ma włączone" (G8), to po prostu więcej
 * danych o tej samej osobie. Shared Kernel (DDD, patrz §21.4) dla
 * modułów, które potrzebują danych o ciele — dziś Dieta
 * (src/bodyMetrics.js), odczyt przez `activeProfile()`/`listProfiles()`,
 * żadnego nowego store'u.
 * @typedef {Object} ProfileBodyData
 * @property {"M"|"K"|null} [sex]
 * @property {number|null} [birthYear]
 * @property {number|null} [heightCm]
 * @property {number|null} [weightKg] — AKTUALNA waga, nie historia (patrz
 *   §21.4 — świadomie odłożone, brak dziś realnej potrzeby śledzenia
 *   trendu wagi w czasie; FHIR/aplikacje referencyjne trzymają to jako
 *   osobny log, co zrobimy, jeśli taka potrzeba się pojawi).
 * @property {number|null} [activityLevel] — mnożnik BMR→TDEE (1.2–1.9)
 */

/** @returns {Array<{id:string, name:string, enabledModules:string[]} & ProfileBodyData>} */
export async function listProfiles() {
  return (await DataStore.getSetting(KEY_PROFILES)) || [];
}

async function saveProfiles(profiles) {
  await DataStore.setSetting(KEY_PROFILES, profiles);
}

export async function getActiveProfileId() {
  return (await DataStore.getSetting(KEY_ACTIVE_PROFILE)) || null;
}

export async function setActiveProfileId(id) {
  await DataStore.setSetting(KEY_ACTIVE_PROFILE, id);
}

/**
 * Pierwsze uruchomienie (lub baza bez profili) — tworzy jeden domyślny
 * profil "Ja" z WSZYSTKIMI podanymi modułami włączonymi (zero zmiany
 * zachowania dla istniejącego użytkownika, który jeszcze nie słyszał o
 * profilach) i ustawia go jako aktywny. Bezpieczne wołać wielokrotnie —
 * no-op, jeśli profile już istnieją.
 * @param {string[]} allModuleKeys
 */
export async function ensureDefaultProfile(allModuleKeys) {
  const existing = await listProfiles();
  if (existing.length > 0) return;
  const defaultProfile = { id: uid(), name: "Ja", enabledModules: [...allModuleKeys] };
  await saveProfiles([defaultProfile]);
  await setActiveProfileId(defaultProfile.id);
}

/** @returns {Promise<{id:string, name:string, enabledModules:string[]}|null>} */
export async function activeProfile() {
  const profiles = await listProfiles();
  const activeId = await getActiveProfileId();
  return profiles.find((p) => p.id === activeId) || profiles[0] || null;
}

/** @param {string} name @param {string[]} enabledModules */
export async function createProfile(name, enabledModules = []) {
  const profiles = await listProfiles();
  const profile = { id: uid(), name: name.trim() || "Nowy profil", enabledModules: [...enabledModules] };
  profiles.push(profile);
  await saveProfiles(profiles);
  return profile;
}

export async function renameProfile(id, name) {
  const profiles = await listProfiles();
  const p = profiles.find((x) => x.id === id);
  if (!p) return;
  p.name = name.trim() || p.name;
  await saveProfiles(profiles);
}

export async function setProfileEnabledModules(id, enabledModules) {
  const profiles = await listProfiles();
  const p = profiles.find((x) => x.id === id);
  if (!p) return;
  p.enabledModules = [...enabledModules];
  await saveProfiles(profiles);
}

/**
 * Zapisuje dane biometryczne profilu (§21). Merge, nie replace — pola
 * nieobecne w `body` zostają niezmienione (pozwala formularzowi
 * wysłać tylko to, co faktycznie się zmieniło).
 * @param {string} id @param {ProfileBodyData} body
 */
export async function setProfileBodyData(id, body) {
  const profiles = await listProfiles();
  const p = profiles.find((x) => x.id === id);
  if (!p) return;
  Object.assign(p, body);
  await saveProfiles(profiles);
}

/**
 * Usuwa profil. Odmawia usunięcia OSTATNIEGO profilu (appka musi mieć
 * zawsze przynajmniej jeden — bez tego nie wiadomo, jakie moduły
 * pokazać). Jeśli usuwany profil był aktywny, aktywność przechodzi na
 * pierwszy pozostały.
 * @returns {Promise<boolean>} false = odmowa (ostatni profil)
 */
export async function deleteProfile(id) {
  const profiles = await listProfiles();
  if (profiles.length <= 1) return false;
  const remaining = profiles.filter((p) => p.id !== id);
  await saveProfiles(remaining);
  const activeId = await getActiveProfileId();
  if (activeId === id) await setActiveProfileId(remaining[0].id);
  return true;
}
