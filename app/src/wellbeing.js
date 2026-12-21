/**
 * WHO-5 Well-Being Index — walidowane narzędzie kliniczne (Topp i in.,
 * Psychotherapy and Psychosomatics 2015), reuse-first zamiast własnego
 * "wskaźnika nastroju" (decyzja właściciela, RESEARCH_NOTES.md §3).
 * Dokładne brzmienie pytań i punktacja zweryfikowane w fazie teorii G4b —
 * patrz RESEARCH_NOTES.md §3.1 (oficjalna polska wersja WHO,
 * https://cdn.who.int/media/docs/default-source/mental-health/five-well-being-index-%28who-5%29/who-5_polish.pdf).
 *
 * Kontrakt zapisu: jeden check-in na tydzień kalendarzowy (ISO), w
 * DataStore pod kluczem `weekKey` ("YYYY-Www"), patrz Architecture
 * Manifest §7l.
 */

export const WHO5_QUESTIONS = [
  { id: "cheerful", text: "Czułam/Czułem się wesoła/wesoły i w dobrym nastroju" },
  { id: "calm", text: "Czułam/Czułem się spokojna/spokojny i odprężona/odprężony" },
  { id: "active", text: "Czułam/Czułem się aktywna/aktywny i energiczna/energiczny" },
  { id: "rested", text: "Budziłam/Budziłem się z uczuciem świeżości i wypoczęta/wypoczęty" },
  { id: "interested", text: "Moje życie codzienne było wypełnione interesującymi mnie sprawami" },
];

/** Oficjalna 6-punktowa skala WHO-5 (5 = najlepiej, 0 = najgorzej). */
export const WHO5_SCALE = [
  { value: 5, label: "Cały czas" },
  { value: 4, label: "Prawie cały czas" },
  { value: 3, label: "Więcej niż połowę czasu" },
  { value: 2, label: "Mniej niż połowę czasu" },
  { value: 1, label: "Od czasu do czasu" },
  { value: 0, label: "Nigdy" },
];

/** Próg kliniczny: suma surowa <13 (=<52%) ORAZ niezależnie — pojedyncze
 * pytanie ocenione na 0 lub 1 — oba sygnalizują potrzebę uwagi (oficjalna
 * instrukcja WHO, nie nasze przybliżenie — patrz RESEARCH_NOTES §3.1). */
const RAW_ALERT_THRESHOLD = 13;
const ITEM_ALERT_MAX = 1;
/** Zmiana ≥10 p.p. między tygodniami uznawana za istotną (oficjalna instrukcja WHO). */
export const SIGNIFICANT_CHANGE_POINTS = 10;

/**
 * Liczy wynik WHO-5 z 5 odpowiedzi (każda 0-5, w kolejności WHO5_QUESTIONS).
 * @param {number[]} answers
 * @returns {{raw:number, percentage:number, lowItem:boolean, alert:boolean}}
 */
export function computeWho5(answers) {
  const raw = answers.reduce((sum, v) => sum + Number(v), 0);
  const percentage = raw * 4;
  const lowItem = answers.some((v) => Number(v) <= ITEM_ALERT_MAX);
  const alert = raw < RAW_ALERT_THRESHOLD || lowItem;
  return { raw, percentage, lowItem, alert };
}

/** Klucz tygodnia ISO 8601 ("YYYY-Www"), zgodny ze standardem (tydzień
 * zaczyna się w poniedziałek, tydzień 1 = ten z pierwszym czwartkiem roku). */
export function isoWeekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7; // pon=0 ... niedz=6
  date.setUTCDate(date.getUTCDate() - dayNum + 3); // czwartek tego tygodnia
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const weekNum = 1 + Math.round((date - firstThursday) / (7 * 24 * 3600 * 1000));
  return `${date.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

/** @param {import("./datastore.js").DataStore} DataStore */
export async function getCheckinForWeek(DataStore, weekKey = isoWeekKey()) {
  const all = await DataStore.listWellbeingCheckins();
  return all.find((c) => c.weekKey === weekKey) || null;
}

/** Zapisuje check-in bieżącego tygodnia (nadpisuje, jeśli już wypełniony — pozwala poprawić). */
export async function saveWeeklyCheckin(DataStore, answers) {
  const weekKey = isoWeekKey();
  const { raw, percentage, lowItem, alert } = computeWho5(answers);
  const checkin = { weekKey, answers, raw, percentage, lowItem, alert, completedAt: new Date().toISOString() };
  await DataStore.saveWellbeingCheckin(checkin);
  return checkin;
}

/** Ostatnie N check-inów (rosnąco wg tygodnia) — do trendu w UI. */
export async function recentCheckins(DataStore, n = 8) {
  const all = await DataStore.listWellbeingCheckins();
  return all.slice(-n);
}
