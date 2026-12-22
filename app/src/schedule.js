/**
 * Harmonogram (G11) — bloki planu (ScheduleBlock) z regułą powtarzania,
 * z których WYLICZA się tryb dnia (DayMode) i listę "co dziś zaplanowane".
 * Patrz ARCHITECTURE_MANIFEST.md §7f, RESEARCH_NOTES.md §6.
 *
 * Silnik powtarzalności: rrule.js (RFC 5545), ten sam standard, na którym
 * oparte są Google Calendar / Apple Calendar / Outlook (REUSE-FIRST —
 * decyzja właściciela 2026-10-21). Biblioteka ładowana jako klasyczny
 * <script> (UMD, ES5) z CDN w index.html, globalna zmienna `window.rrule`.
 *
 * ScheduleBlock:
 * { id, kind: 'sleep'|'work'|'activity'|'meal', activityType?: string,
 *   label, startTime: 'HH:MM', durationMin: number,
 *   recurrence: { freq:'once'|'daily'|'weekly', byweekday: number[]|null,
 *                 startDate: 'YYYY-MM-DD', until: 'YYYY-MM-DD'|null,
 *                 exceptions?: string[] },  // "Koryguj" (patrz niżej) — daty
 *                                           // wyłączone z reguły cyklicznej
 *   dayModeFilter: DayMode|null,  // null = widoczny niezależnie od trybu;
 *                                 // ignorowane dla kind==='work' (to ONO definiuje tryb)
 *   active: boolean,
 *   correctionOf?: string,   // ustawione TYLKO na bloku-"korekcie" (patrz
 *   correctionDate?: string  // editSingleOccurrence) — id/data oryginału
 * }
 *
 * "Koryguj" (edycja JEDNEGO wystąpienia cyklicznego bloku, bez zmiany
 * reguły) — wzorzec RFC 5545 EXDATE + nadpisujące zdarzenie, ten sam co w
 * Google/Apple/Outlook Calendar (deferred w §7j/§7n, zrealizowane tutaj):
 * 1. data trafia do `recurrence.exceptions` ORYGINAŁU (ten dzień nie
 *    pojawi się już z reguły cyklicznej),
 * 2. nowy, niezależny blok `once` zakotwiczony na tej dacie reprezentuje
 *    skorygowane wystąpienie (`correctionOf`/`correctionDate` wskazują
 *    z powrotem na oryginał — wyłącznie do UI "Cofnij korektę").
 */
import { DataStore, genId } from "./datastore.js";

// Mapowanie JS Date#getDay() (0=niedziela..6=sobota) → stałe rrule.js (MO=0..SU=6, iCal).
const JS_DOW_TO_RRULE = [6, 0, 1, 2, 3, 4, 5]; // niedziela(0)->SU(6), poniedziałek(1)->MO(0), ...

function rruleLib() {
  const lib = window.rrule;
  if (!lib || !lib.RRule) {
    throw new Error("rrule.js nie jest załadowane (sprawdź <script> w index.html / CDN)");
  }
  return lib;
}

function parseLocalDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0); // południe, by uniknąć przesunięć DST
}

/** Buduje regułę rrule.js z zapisanej (uproszczonej) reprezentacji powtarzania. */
function buildRule(rec) {
  const { RRule } = rruleLib();
  const freqMap = { daily: RRule.DAILY, weekly: RRule.WEEKLY };
  return new RRule({
    freq: freqMap[rec.freq],
    byweekday: rec.freq === "weekly" ? (rec.byweekday || []).map((d) => JS_DOW_TO_RRULE[d]) : undefined,
    dtstart: parseLocalDate(rec.startDate),
    until: rec.until ? parseLocalDate(rec.until) : undefined,
  });
}

/** Czy blok ma wystąpienie w danym dniu (YYYY-MM-DD)? Liczone przez rrule.js (RFC 5545). */
export function blockOccursOn(block, dateKey) {
  const rec = block.recurrence;
  if (!rec) return false;
  if (rec.freq === "once") return rec.startDate === dateKey; // pojedyncze zdarzenie — zwykła data, bez RRULE
  if (rec.exceptions && rec.exceptions.includes(dateKey)) return false; // "Koryguj" — ten dzień wyłączony z reguły

  try {
    const rule = buildRule(rec);
    const dayStart = parseLocalDate(dateKey);
    const from = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), 0, 0, 0);
    const to = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), 23, 59, 59);
    return rule.between(from, to, true).length > 0;
  } catch (err) {
    // rrule.js niezaładowane (np. brak internetu/CDN niedostępny) — nie
    // wywalamy całego widoku "Dziś"; blok po prostu nie pojawi się dziś na
    // liście, zamiast crashować renderToday(). Patrz ARCHITECTURE_MANIFEST §7f.
    console.warn("schedule.js: nie można wyliczyć wystąpienia bloku", block.id, err.message);
    return false;
  }
}

/** Zwraca wszystkie aktywne bloki, które mają wystąpienie danego dnia (surowe, bez filtra trybu). */
export function rawOccurrencesForDate(blocks, dateKey) {
  return blocks.filter((b) => b.active && blockOccursOn(b, dateKey));
}

/** Czy dany dzień jest dniem pracy wg harmonogramu (istnieje aktywny blok kind='work')? */
export function isWorkDay(blocks, dateKey) {
  return rawOccurrencesForDate(blocks, dateKey).some((b) => b.kind === "work");
}

/**
 * Wyliczony tryb dnia: jawny wyjątek (day.mode) > harmonogram > domyślnie 'off'.
 * @param {object} day DaySummary (day.mode = wyjątek na ten dzień, może być null)
 * @param {object[]} blocks wszystkie ScheduleBlock
 * @param {string} dateKey YYYY-MM-DD
 */
export function effectiveDayMode(day, blocks, dateKey) {
  if (day && day.mode) return day.mode; // jawny wyjątek (choroba/urlop/święto/ręczna praca)
  return isWorkDay(blocks, dateKey) ? "work" : "off";
}

/** Bloki na dany dzień, odfiltrowane wg wyliczonego trybu (dayModeFilter). */
export function occurrencesForDate(blocks, day, dateKey) {
  const mode = effectiveDayMode(day, blocks, dateKey);
  return rawOccurrencesForDate(blocks, dateKey)
    .filter((b) => b.kind === "work" || !b.dayModeFilter || b.dayModeFilter === mode)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export async function listScheduleBlocks() {
  return DataStore.listScheduleBlocks();
}

/**
 * @param {{kind:string, activityType?:string, label:string, startTime:string,
 *          durationMin:number, freq:'once'|'daily'|'weekly', byweekday?:number[],
 *          startDate:string, until?:string, dayModeFilter?:string|null}} input
 */
export async function createScheduleBlock(input) {
  // Walidacja minimalna przez samo rrule.js (rzuci, jeśli opcje są niepoprawne) —
  // nie duplikujemy logiki dat, tylko sprawdzamy że silnik faktycznie to przyjmie.
  if (input.freq === "weekly") {
    const { RRule } = rruleLib();
    new RRule({
      freq: RRule.WEEKLY,
      byweekday: (input.byweekday || []).map((d) => JS_DOW_TO_RRULE[d]),
      dtstart: parseLocalDate(input.startDate),
      until: input.until ? parseLocalDate(input.until) : undefined,
    });
  }

  const block = {
    id: genId(),
    kind: input.kind,
    activityType: input.activityType || null,
    label: input.label,
    startTime: input.startTime,
    durationMin: Number(input.durationMin) || 0,
    recurrence: {
      freq: input.freq,
      byweekday: input.freq === "weekly" ? input.byweekday || [] : null,
      startDate: input.startDate,
      until: input.until || null,
    },
    dayModeFilter: input.dayModeFilter || null,
    color: input.color || null, // nadpisuje domyślny kolor typu (feedback 2026-10-21, §7n)
    active: true,
  };
  await DataStore.saveScheduleBlock(block);
  return block;
}

/**
 * Edycja w miejscu — zapisuje pod TYM SAMYM id (nadpisuje istniejący blok,
 * nie tworzy nowego). Odpowiedź na feedback właściciela 2026-10-21: wcześniej
 * jedyną ścieżką zmiany konfiguracji było Duplikuj (G13), co nie było
 * intuicyjne przy np. zmianie dni tygodnia na weekendowe w istniejącym
 * blocku. Patrz ARCHITECTURE_MANIFEST.md §7j (odwraca wcześniejszą decyzję
 * "edycja poza zakresem" z §7f/§7g).
 * @param {string} id istniejącego bloku
 * @param {object} input tej samej postaci co w createScheduleBlock()
 */
export async function updateScheduleBlock(id, input) {
  if (input.freq === "weekly") {
    const { RRule } = rruleLib();
    new RRule({
      freq: RRule.WEEKLY,
      byweekday: (input.byweekday || []).map((d) => JS_DOW_TO_RRULE[d]),
      dtstart: parseLocalDate(input.startDate),
      until: input.until ? parseLocalDate(input.until) : undefined,
    });
  }

  const all = await DataStore.listScheduleBlocks();
  const existing = all.find((b) => b.id === id);
  if (!existing) throw new Error("Blok do edycji nie istnieje (został usunięty w innej karcie?)");

  const block = {
    id,
    kind: input.kind,
    activityType: input.activityType || null,
    label: input.label,
    startTime: input.startTime,
    durationMin: Number(input.durationMin) || 0,
    recurrence: {
      freq: input.freq,
      byweekday: input.freq === "weekly" ? input.byweekday || [] : null,
      startDate: input.startDate,
      until: input.until || null,
    },
    dayModeFilter: input.dayModeFilter || null,
    color: input.color || null,
    active: existing.active, // edycja nie zmienia włącz/wyłącz — to osobny checkbox na liście
  };
  await DataStore.saveScheduleBlock(block);
  return block;
}

/**
 * "Koryguj" — edycja TYLKO jednego wystąpienia cyklicznego bloku (patrz
 * komentarz na górze pliku). Nie wywołuje `updateScheduleBlock` ani
 * `createScheduleBlock` — robi obie rzeczy naraz, atomowo z perspektywy
 * wywołującego (dwa zapisy, ale jedna operacja logiczna).
 * @param {string} originalBlockId id cyklicznego bloku do skorygowania
 * @param {string} dateKey 'YYYY-MM-DD' — który dzień korygujemy
 * @param {object} input tej samej postaci co w createScheduleBlock() —
 *   pole `freq` z input jest IGNOROWANE, korekta jest zawsze `once`
 */
export async function editSingleOccurrence(originalBlockId, dateKey, input) {
  const all = await DataStore.listScheduleBlocks();
  const original = all.find((b) => b.id === originalBlockId);
  if (!original) throw new Error("Oryginalny blok nie istnieje (został usunięty w innej karcie?)");
  if (!original.recurrence || original.recurrence.freq === "once") {
    throw new Error("Blok jednorazowy nie ma odrębnych wystąpień do korygowania — edytuj go wprost (Edytuj).");
  }

  const exceptions = new Set(original.recurrence.exceptions || []);
  exceptions.add(dateKey);
  await DataStore.saveScheduleBlock({
    ...original,
    recurrence: { ...original.recurrence, exceptions: Array.from(exceptions) },
  });

  const override = {
    id: genId(),
    kind: input.kind,
    activityType: input.activityType || null,
    label: input.label,
    startTime: input.startTime,
    durationMin: Number(input.durationMin) || 0,
    recurrence: { freq: "once", byweekday: null, startDate: dateKey, until: null },
    dayModeFilter: input.dayModeFilter || null,
    color: input.color || null,
    active: true,
    correctionOf: originalBlockId,
    correctionDate: dateKey,
  };
  await DataStore.saveScheduleBlock(override);
  return override;
}

/**
 * Cofa korektę z `editSingleOccurrence()` — usuwa blok-korektę i zdejmuje
 * wyjątek z oryginału, dzień wraca do zwykłego wystąpienia wg reguły.
 * @param {string} overrideBlockId id bloku-korekty (ten z `correctionOf`)
 */
export async function undoSingleOccurrenceCorrection(overrideBlockId) {
  const all = await DataStore.listScheduleBlocks();
  const override = all.find((b) => b.id === overrideBlockId);
  if (!override || !override.correctionOf) return;
  const original = all.find((b) => b.id === override.correctionOf);
  await DataStore.deleteScheduleBlock(overrideBlockId);
  if (original) {
    const exceptions = (original.recurrence.exceptions || []).filter((d) => d !== override.correctionDate);
    await DataStore.saveScheduleBlock({ ...original, recurrence: { ...original.recurrence, exceptions } });
  }
}

export async function deleteScheduleBlock(id) {
  await DataStore.deleteScheduleBlock(id);
}

export async function setScheduleBlockActive(id, active) {
  const all = await DataStore.listScheduleBlocks();
  const b = all.find((x) => x.id === id);
  if (!b) return;
  b.active = active;
  await DataStore.saveScheduleBlock(b);
}

export function recurrenceLabel(block) {
  const rec = block.recurrence;
  if (rec.freq === "once") return `jednorazowo (${rec.startDate})`;
  if (rec.freq === "daily") return rec.until ? `codziennie do ${rec.until}` : "codziennie";
  if (rec.freq === "weekly") {
    const names = ["nd", "pon", "wt", "śr", "czw", "pt", "sob"];
    const days = (rec.byweekday || []).map((d) => names[d]).join(", ");
    return rec.until ? `co tydzień: ${days}, do ${rec.until}` : `co tydzień: ${days}`;
  }
  return "—";
}
