/**
 * DataStore — jedyny punkt dostępu do danych aplikacji.
 * Kontrakt zdefiniowany w ARCHITECTURE_MANIFEST.md §2, §5.
 * UI NIGDY nie rozmawia z IndexedDB bezpośrednio — tylko przez ten moduł.
 *
 * V1: implementacja lokalna (IndexedDB).
 * V2 (patrz ROADMAP G3) podmieni wnętrze tego pliku na adapter sync+backend,
 * zachowując identyczne publiczne API poniżej.
 */

const DB_NAME = "control-balance";
const DB_VERSION = 7;
const STORE_DAYS = "days";
const STORE_REMINDERS = "reminders";
const STORE_SETTINGS = "settings";
const STORE_CHAT_THREADS = "chatThreads";
const STORE_CHAT_MESSAGES = "chatMessages";
const STORE_SCHEDULE_BLOCKS = "scheduleBlocks";
const STORE_WELLBEING = "wellbeingCheckins";
const STORE_TASKS = "tasks";
const STORE_RECIPES = "recipes";
const STORE_PANTRY = "pantryItems";
const STORE_MEAL_PLAN = "mealPlanEntries";
const STORE_BUDGET_ENTRIES = "budgetEntries";
/** Pełna lista store'ów — jedyne miejsce do zaktualizowania przy dodaniu
 * nowego store'a, żeby backup/restore (G15, §7w) automatycznie go objął. */
const ALL_STORES = [
  STORE_DAYS, STORE_REMINDERS, STORE_SETTINGS, STORE_CHAT_THREADS,
  STORE_CHAT_MESSAGES, STORE_SCHEDULE_BLOCKS, STORE_WELLBEING, STORE_TASKS,
  STORE_RECIPES, STORE_PANTRY, STORE_MEAL_PLAN, STORE_BUDGET_ENTRIES,
];

/** @returns {Promise<IDBDatabase>} */
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DAYS)) {
        db.createObjectStore(STORE_DAYS, { keyPath: "date" });
      }
      if (!db.objectStoreNames.contains(STORE_REMINDERS)) {
        db.createObjectStore(STORE_REMINDERS, { keyPath: "id" });
      }
      // V2 (G9 — czat testerski): wyłącznie lokalne magazyny, patrz
      // ARCHITECTURE_MANIFEST.md §7e. Żadna z tych danych nie opuszcza
      // urządzenia poza bezpośrednim połączeniem P2P z drugą stroną czatu.
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_CHAT_THREADS)) {
        db.createObjectStore(STORE_CHAT_THREADS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_CHAT_MESSAGES)) {
        const msgStore = db.createObjectStore(STORE_CHAT_MESSAGES, { keyPath: "id" });
        msgStore.createIndex("threadId", "threadId", { unique: false });
      }
      // V3 (G11 — harmonogram): bloki planu z regułą powtarzania (RRULE),
      // patrz src/schedule.js i ARCHITECTURE_MANIFEST.md §7f.
      if (!db.objectStoreNames.contains(STORE_SCHEDULE_BLOCKS)) {
        db.createObjectStore(STORE_SCHEDULE_BLOCKS, { keyPath: "id" });
      }
      // V4 (G4b — WHO-5): cotygodniowe check-iny dobrostanu, keyPath=weekKey
      // (ISO tydzień "YYYY-Www") — jeden wpis na tydzień, patrz src/wellbeing.js
      // i ARCHITECTURE_MANIFEST.md §7l.
      if (!db.objectStoreNames.contains(STORE_WELLBEING)) {
        db.createObjectStore(STORE_WELLBEING, { keyPath: "weekKey" });
      }
      // V5 (Hybryda Zadania↔Plan, pełny model — 2026-10-22): zadania
      // przestają być częścią dokumentu dnia (day.tasks) i dostają WŁASNY
      // store, analogicznie do scheduleBlocks — bo zadanie musi istnieć
      // niezależnie od tego, w jakim dniu je utworzono (data dowolna w
      // przyszłości, cykliczność, "Kiedykolwiek" bez daty). Patrz
      // RESEARCH_NOTES.md §12, src/tasks.js, ARCHITECTURE_MANIFEST.md §7q.
      if (!db.objectStoreNames.contains(STORE_TASKS)) {
        db.createObjectStore(STORE_TASKS, { keyPath: "id" });
      }
      // Migracja (tylko przy przejściu z DB_VERSION < 5): wyciągnij
      // zadania z dotychczasowych dokumentów dni (day.tasks) do nowego
      // store'u, zachowując id/title/done/time, z date = dzień dokumentu
      // (freq:'none' — stare zadania nigdy nie były cykliczne). Dzieje się
      // W TEJ SAMEJ transakcji versionchange (cursor po STORE_DAYS), więc
      // jest atomowa względem utworzenia STORE_TASKS powyżej.
      if (event.oldVersion > 0 && event.oldVersion < 5) {
        const daysStore = req.transaction.objectStore(STORE_DAYS);
        const tasksStore = req.transaction.objectStore(STORE_TASKS);
        daysStore.openCursor().onsuccess = (cursorEvent) => {
          const cursor = cursorEvent.target.result;
          if (!cursor) return; // koniec
          const day = cursor.value;
          if (Array.isArray(day.tasks) && day.tasks.length) {
            for (const t of day.tasks) {
              tasksStore.put({
                id: t.id,
                title: t.title,
                date: day.date,
                time: t.time || null,
                recurrence: { freq: "none", byweekday: null },
                done: !!t.done,
                doneDates: [],
                priority: t.priority || "normal",
              });
            }
            // Dzień zostaje bez `tasks` — od V5 to WYŁĄCZNIE źródło
            // historyczne dla innych pól (sen/praca/aktywności), zadania
            // czyta się już tylko z STORE_TASKS (src/tasks.js).
            day.tasks = [];
            cursor.update(day);
          }
          cursor.continue();
        };
      }
      // V6 (G7 — Dieta i Zakupy, 2026-10-22): 3 nowe, NIEZALEŻNE store'y —
      // przepisy, spiżarnia ("wirtualna lodówka"), wpisy planu posiłków.
      // Profil diety (cel kaloryczny, tagi smakowe, preferowane sklepy)
      // NIE dostaje osobnego store'u — to pojedynczy obiekt, więc żyje w
      // już istniejącym STORE_SETTINGS pod kluczem "dietProfile"
      // (REUSE-FIRST — AGENTS.md §2, brak powodu na nowy store dla
      // jednego rekordu). Patrz src/diet.js, RESEARCH_NOTES.md §14,
      // ARCHITECTURE_MANIFEST.md §7t. Brak migracji — store'y nowe, nic
      // wcześniej nie trzymało tych danych gdzie indziej.
      if (!db.objectStoreNames.contains(STORE_RECIPES)) {
        db.createObjectStore(STORE_RECIPES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_PANTRY)) {
        db.createObjectStore(STORE_PANTRY, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_MEAL_PLAN)) {
        const mealPlanStore = db.createObjectStore(STORE_MEAL_PLAN, { keyPath: "id" });
        mealPlanStore.createIndex("date", "date", { unique: false });
      }
      // V7 (moduł Budżet, 2026-11-15): wpisy wydatków/dochodów. Profil
      // budżetu (limit miesięczny, planowany dochód, cel oszczędności)
      // NIE dostaje osobnego store'u — jeden obiekt, więc żyje w
      // STORE_SETTINGS pod kluczem "budgetProfile" (REUSE-FIRST, ten sam
      // wzorzec co "dietProfile" z G7, §7t). Pierwszy moduł podłączony
      // pod szynę zdarzeń z §7za — patrz src/modules/budget.js.
      if (!db.objectStoreNames.contains(STORE_BUDGET_ENTRIES)) {
        const budgetStore = db.createObjectStore(STORE_BUDGET_ENTRIES, { keyPath: "id" });
        budgetStore.createIndex("date", "date", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let dbPromise = null;
function db() {
  if (!dbPromise) dbPromise = openDb();
  return dbPromise;
}

/** @param {string} storeName @param {"readonly"|"readwrite"} mode */
async function tx(storeName, mode) {
  const database = await db();
  return database.transaction(storeName, mode).objectStore(storeName);
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** @typedef {'work'|'off'|'sick'|'vacation'|'holiday'} DayMode — patrz ARCHITECTURE_MANIFEST.md §7c */

function emptyDay(date) {
  return {
    date,
    // DayMode jest od G11 WYLICZANY z harmonogramu (src/schedule.js,
    // effectiveDayMode()). To pole to już tylko WYJĄTEK na ten konkretny
    // dzień (np. "dziś choroba") — null = brak wyjątku, użyj wyliczonego.
    mode: null,
    sleep: null, // { startedAt, endedAt, hours, quality }
    activities: [], // Activity[]
    workBlocks: [], // WorkBlock[]
    tasks: [], // Task[]
    notes: "",
    // Id-y ScheduleBlock odrzuconych NA TEN DZIEŃ (lista "Zaplanowane na
    // dziś" jest domyślnie zatwierdzona — tu trzymamy tylko wyjątki, nie
    // każde potwierdzenie; feedback właściciela 2026-10-21, §7n).
    rejectedScheduleBlockIds: [],
  };
}

export const DataStore = {
  /** Pobiera podsumowanie dnia; tworzy pusty obiekt jeśli nie istnieje (nie zapisuje go). */
  async getDay(date) {
    const store = await tx(STORE_DAYS, "readonly");
    const result = await reqToPromise(store.get(date));
    return result || emptyDay(date);
  },

  /** Zapisuje pełny obiekt dnia. */
  async saveDay(day) {
    const store = await tx(STORE_DAYS, "readwrite");
    await reqToPromise(store.put(day));
    return day;
  },

  /** Pobiera N ostatnich dni (włącznie z dzisiejszym), posortowane rosnąco wg daty. */
  async getRecentDays(n = 7) {
    const store = await tx(STORE_DAYS, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.date.localeCompare(b.date)).slice(-n);
  },

  async listReminders() {
    const store = await tx(STORE_REMINDERS, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.triggerAt.localeCompare(b.triggerAt));
  },

  async saveReminder(reminder) {
    const store = await tx(STORE_REMINDERS, "readwrite");
    await reqToPromise(store.put(reminder));
    return reminder;
  },

  async deleteReminder(id) {
    const store = await tx(STORE_REMINDERS, "readwrite");
    await reqToPromise(store.delete(id));
  },

  // ---- Ustawienia (klucz-wartość; np. zgoda E2E na czat — G9) ----
  async getSetting(key) {
    const store = await tx(STORE_SETTINGS, "readonly");
    const result = await reqToPromise(store.get(key));
    return result ? result.value : undefined;
  },

  async setSetting(key, value) {
    const store = await tx(STORE_SETTINGS, "readwrite");
    await reqToPromise(store.put({ key, value }));
  },

  async deleteSetting(key) {
    const store = await tx(STORE_SETTINGS, "readwrite");
    await reqToPromise(store.delete(key));
  },

  // ---- Czat testerski P2P (G9) — wyłącznie lokalnie, patrz Architecture Manifest §7e ----
  async listChatThreads() {
    const store = await tx(STORE_CHAT_THREADS, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => (b.lastMessageAt || b.createdAt).localeCompare(a.lastMessageAt || a.createdAt));
  },

  async saveChatThread(thread) {
    const store = await tx(STORE_CHAT_THREADS, "readwrite");
    await reqToPromise(store.put(thread));
    return thread;
  },

  async deleteChatThread(id) {
    const store = await tx(STORE_CHAT_THREADS, "readwrite");
    await reqToPromise(store.delete(id));
  },

  async getChatMessages(threadId) {
    const store = await tx(STORE_CHAT_MESSAGES, "readonly");
    const index = store.index("threadId");
    const all = await reqToPromise(index.getAll(threadId));
    return all.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
  },

  async saveChatMessage(message) {
    const store = await tx(STORE_CHAT_MESSAGES, "readwrite");
    await reqToPromise(store.put(message));
    return message;
  },

  // ---- Harmonogram (G11) — patrz src/schedule.js ----
  async listScheduleBlocks() {
    const store = await tx(STORE_SCHEDULE_BLOCKS, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.startTime.localeCompare(b.startTime));
  },

  async saveScheduleBlock(block) {
    const store = await tx(STORE_SCHEDULE_BLOCKS, "readwrite");
    await reqToPromise(store.put(block));
    return block;
  },

  async deleteScheduleBlock(id) {
    const store = await tx(STORE_SCHEDULE_BLOCKS, "readwrite");
    await reqToPromise(store.delete(id));
  },

  // ---- WHO-5 dobrostan (G4b) — patrz src/wellbeing.js ----
  async listWellbeingCheckins() {
    const store = await tx(STORE_WELLBEING, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.weekKey.localeCompare(b.weekKey));
  },

  async saveWellbeingCheckin(checkin) {
    const store = await tx(STORE_WELLBEING, "readwrite");
    await reqToPromise(store.put(checkin));
    return checkin;
  },

  // ---- Zadania (V5 — pełny model, patrz src/tasks.js, RESEARCH_NOTES §12) ----
  async listTasks() {
    const store = await tx(STORE_TASKS, "readonly");
    return reqToPromise(store.getAll());
  },

  async saveTask(task) {
    const store = await tx(STORE_TASKS, "readwrite");
    await reqToPromise(store.put(task));
    return task;
  },

  async deleteTask(id) {
    const store = await tx(STORE_TASKS, "readwrite");
    await reqToPromise(store.delete(id));
  },

  // ---- Dieta i Zakupy (V6 — G7, patrz src/diet.js, RESEARCH_NOTES §14) ----
  async listRecipes() {
    const store = await tx(STORE_RECIPES, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.name.localeCompare(b.name, "pl"));
  },

  async saveRecipe(recipe) {
    const store = await tx(STORE_RECIPES, "readwrite");
    await reqToPromise(store.put(recipe));
    return recipe;
  },

  async deleteRecipe(id) {
    const store = await tx(STORE_RECIPES, "readwrite");
    await reqToPromise(store.delete(id));
  },

  async listPantryItems() {
    const store = await tx(STORE_PANTRY, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.name.localeCompare(b.name, "pl"));
  },

  async savePantryItem(item) {
    const store = await tx(STORE_PANTRY, "readwrite");
    await reqToPromise(store.put(item));
    return item;
  },

  async deletePantryItem(id) {
    const store = await tx(STORE_PANTRY, "readwrite");
    await reqToPromise(store.delete(id));
  },

  async listMealPlanEntries() {
    const store = await tx(STORE_MEAL_PLAN, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => a.date.localeCompare(b.date));
  },

  async saveMealPlanEntry(entry) {
    const store = await tx(STORE_MEAL_PLAN, "readwrite");
    await reqToPromise(store.put(entry));
    return entry;
  },

  async deleteMealPlanEntry(id) {
    const store = await tx(STORE_MEAL_PLAN, "readwrite");
    await reqToPromise(store.delete(id));
  },

  // ---- Budżet (moduł, 2026-11-15) ----
  async listBudgetEntries() {
    const store = await tx(STORE_BUDGET_ENTRIES, "readonly");
    const all = await reqToPromise(store.getAll());
    return all.sort((a, b) => b.date.localeCompare(a.date));
  },

  async saveBudgetEntry(entry) {
    const store = await tx(STORE_BUDGET_ENTRIES, "readwrite");
    await reqToPromise(store.put(entry));
    return entry;
  },

  async deleteBudgetEntry(id) {
    const store = await tx(STORE_BUDGET_ENTRIES, "readwrite");
    await reqToPromise(store.delete(id));
  },

  // ---- Backup / restore (G15, §7w — bezpieczeństwo danych) ----
  /**
   * Eksportuje WSZYSTKIE store'y do jednego zwykłego obiektu JSON-owalnego.
   * Celowo bez transakcji obejmującej całą bazę (IndexedDB i tak nie
   * gwarantuje globalnej atomowości między store'ami przy odczycie z
   * wielu transakcji readonly) — dla eksportu/backupu wystarczająca jest
   * "dość świeża" migawka, nie ścisła konsystencja transakcyjna.
   */
  async exportAll() {
    const stores = {};
    for (const name of ALL_STORES) {
      const store = await tx(name, "readonly");
      stores[name] = await reqToPromise(store.getAll());
    }
    return {
      app: "control-balance",
      dbVersion: DB_VERSION,
      exportedAt: new Date().toISOString(),
      stores,
    };
  },

  /**
   * Przywraca dane z obiektu wygenerowanego przez `exportAll()`.
   * Dla KAŻDEGO store'a obecnego w pliku backupu I istniejącego w
   * aktualnej wersji schematu: czyści store i wczytuje rekordy z pliku
   * (pełne zastąpienie, nie scalanie — backup to świadomie "wróć do tego
   * stanu", nie "dolej dane"). Store'y z pliku, które nie istnieją w
   * aktualnym schemacie (np. usunięty w nowszej wersji appki), są
   * świadomie ignorowane — zwraca listę pominiętych nazw, żeby UI mogło
   * o tym poinformować, zamiast fałszywie twierdzić "przywrócono 100%".
   * @param {{stores: Record<string, any[]>}} backup
   * @returns {Promise<{restored: string[], skipped: string[]}>}
   */
  async importAll(backup) {
    if (!backup || typeof backup !== "object" || !backup.stores || typeof backup.stores !== "object") {
      throw new Error("Nieprawidłowy plik kopii zapasowej — brak pola 'stores'.");
    }
    const restored = [];
    const skipped = [];
    for (const [name, records] of Object.entries(backup.stores)) {
      if (!ALL_STORES.includes(name)) {
        skipped.push(name);
        continue;
      }
      const store = await tx(name, "readwrite");
      await reqToPromise(store.clear());
      for (const record of Array.isArray(records) ? records : []) {
        await reqToPromise(store.put(record));
      }
      restored.push(name);
    }
    dbPromise = null; // odśwież uchwyt po masowej zmianie, dla porządku
    return { restored, skipped };
  },
};

/**
 * Prosi przeglądarkę o oznaczenie danych appki jako "trwałe"
 * (`navigator.storage.persist()`) — mniejsza szansa, że system wyczyści
 * IndexedDB pod presją miejsca na dysku (G15, §7w). Cicha, bezpieczna
 * operacja: brak wsparcia w przeglądarce traktowany jak `false`, nigdy
 * jako błąd — appka ma działać identycznie, jeśli API nie istnieje.
 * @returns {Promise<{supported: boolean, persisted: boolean}>}
 */
export async function requestPersistentStorage() {
  if (!navigator.storage || typeof navigator.storage.persist !== "function") {
    return { supported: false, persisted: false };
  }
  try {
    const already = (await navigator.storage.persisted?.()) || false;
    const persisted = already || (await navigator.storage.persist());
    return { supported: true, persisted };
  } catch {
    return { supported: true, persisted: false };
  }
}

export function genId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
