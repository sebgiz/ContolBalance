/**
 * Szyna zdarzeń między modułami (G8, 2026-11-15) — RESEARCH_NOTES §16.4,
 * Architecture Manifest §7za.
 *
 * Cel: moduły domenowe mogą się PRZENIKAĆ (reagować na to, co dzieje się
 * w innych modułach) bez sztywnego sprzężenia (moduł A nigdy nie
 * importuje modułu B wprost, żeby go o czymś poinformować). To ogólna
 * INFRASTRUKTURA — żadny moduł dziś niczego nie emituje i niczego nie
 * nasłuchuje. Konkretne połączenia (np. Dieta→Budżet) dodaje się PO
 * tym, jak oba końce realnie istnieją i jest wiadomo, co dokładnie ma
 * się przenieść — to świadomie odłożone (Smart Failure Handling: nie
 * budować konkretnej logiki na zapas, bez realnego konsumenta).
 *
 * ODRĘBNE od `DecisionEngine` (Architecture Manifest §7a, invariant #5):
 * ta szyna przenosi DANE/FAKTY między modułami ("coś się stało tam"),
 * nigdy decyzje UI ("czy przypomnieć", "jak mocno eskalować") — te
 * zawsze zostają wyłącznie w `DecisionEngine`, bez wyjątków.
 *
 * Konwencja nazw zdarzeń: `"<moduleKey>:<zdarzenie>"`, np.
 * `"diet:mealEaten"`, `"diet:pantryChanged"` — prefiks modułu źródła,
 * żeby uniknąć kolizji nazw między modułami.
 */

const listeners = new Map(); // eventName -> Set<handler>

/**
 * Nasłuchuje na zdarzenie. Bezpieczne wołać wielokrotnie z tym samym
 * handlerem — `Set` dedupuje.
 * @param {string} eventName
 * @param {(payload: any) => void} handler
 * @returns {() => void} funkcja do wypisania się (odpowiednik `off`)
 */
export function onModuleEvent(eventName, handler) {
  if (!listeners.has(eventName)) listeners.set(eventName, new Set());
  listeners.get(eventName).add(handler);
  return () => offModuleEvent(eventName, handler);
}

export function offModuleEvent(eventName, handler) {
  listeners.get(eventName)?.delete(handler);
}

/**
 * Emituje zdarzenie — woła WSZYSTKICH nasłuchujących, po kolei.
 * Błąd w jednym handlerze jest logowany i NIE przerywa pozostałych
 * (jeden źle napisany odbiorca nie może wywrócić modułu, który emituje —
 * emitujący moduł nie wie i nie powinien wiedzieć, kto nasłuchuje).
 * @param {string} eventName
 * @param {any} [payload]
 */
export function emitModuleEvent(eventName, payload) {
  const handlers = listeners.get(eventName);
  if (!handlers) return;
  for (const handler of handlers) {
    try {
      handler(payload);
    } catch (err) {
      console.error(`[moduleEvents] handler dla "${eventName}" zgłosił błąd:`, err);
    }
  }
}

/** Wyłącznie do testów/resetu stanu — nieużywane w runtime appki. */
export function _resetForTests() {
  listeners.clear();
}
