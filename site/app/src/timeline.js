/**
 * Pasek czasu dnia — hero wizualny ekranu "Dziś".
 * Przeprojektowany wg feedbacku właściciela 2026-10-21 (RESEARCH_NOTES §7.4):
 * punkt "teraz" jest ZAWSZE na środku, tło-miarka "przesuwa się" wraz z
 * upływem czasu (okno czasowe wyśrodkowane na "teraz", nie cały dzień
 * naraz); większe znaczniki co pełną godzinę, mniejsze co 15 min — jak
 * prawdziwa miarka/playhead ruler z edytorów wideo (nie znaleziono gotowej
 * małej biblioteki realizującej to dokładnie, więc rysujemy własnym SVG,
 * zero nowych zależności).
 *
 * Rozszerzone wg kolejnej rundy feedbacku (2026-10-21, RESEARCH_NOTES §8):
 * oś rysuje TERAZ też zaplanowane (jeszcze nie wykonane) bloki z "Plan"
 * (parametr scheduledOccurrences) — stylem "tentative" (przerywana obwódka,
 * niższa opacity), POD realnymi wpisami (sen/praca/aktywność już
 * wykonanymi), które mają pełne, nasycone wypełnienie. Przerwy między
 * blokami są delikatnie podświetlone, nie są po prostu pustym tłem.
 *
 * Kolory (2026-10-21, RESEARCH_NOTES §9.2): sen/praca mają własne, stałe
 * kolory (`kind`); aktywności i posiłki kolorowane per KATEGORIA
 * (`activityType`/posiłek) przez `colorForActivityType()` z activity.js —
 * jeden wspólny punkt prawdy, inaczej "Siłownia"/"Kultura"/"Nauka" byłyby
 * nierozróżnialne (wszystkie jako kind:'activity').
 *
 * Zadania z godziną (2026-10-22, hybryda Zadania↔Plan, RESEARCH_NOTES §11):
 * to NIE są bloki-zakresy jak reszta osi — to punkty w czasie (zadanie nie
 * ma czasu trwania). Rysowane jako osobny znacznik (romb nad paskiem +
 * pionowa kreska), celowo odróżniony od prostokątów sen/praca/aktywność,
 * żeby nie sugerować fałszywego "zakresu trwania" zadania.
 */
import { colorForActivityType, MEAL_TYPE_KEY } from "./activity.js";

const COLORS = {
  sleep: "#4A5578",
  work: "#1C2033",
  now: "#E8935C",
  gap: "#B8A98A",
  task: "#6F8F3E",
  taskDone: "#9AAB8A",
};

/** Kolor segmentu zaplanowanego bloku (ScheduleBlock: kind + activityType).
 * Niestandardowy `b.color` (feedback właściciela 2026-10-21, §7n) ma
 * pierwszeństwo przed domyślnym kolorem typu. */
function colorForScheduledBlock(b) {
  if (b.color) return b.color;
  if (b.kind === "sleep") return COLORS.sleep;
  if (b.kind === "work") return COLORS.work;
  return colorForActivityType(b.kind === "meal" ? MEAL_TYPE_KEY : b.activityType);
}

/** Kolor segmentu realnego wpisu aktywności/posiłku (day.activities[i]). */
function colorForActivityEntry(a) {
  return colorForActivityType(a.type);
}

const WINDOW_MIN = 360; // 6h okno widoczne (3h przed/po "teraz")

function minutesOfDay(iso) {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

function minutesOfTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function fmtHour(absMin) {
  const wrapped = (Math.round(absMin) % 1440 + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  return `${String(h).padStart(2, "0")}:00`;
}

/**
 * @param {object} day DaySummary (zawsze dzisiejszy, patrz app.js)
 * @param {string} containerId id elementu, do którego wstrzykujemy SVG
 * @param {Array<{kind:string, startTime:string, durationMin:number}>} [scheduledOccurrences]
 *        zaplanowane bloki na dziś (z occurrencesForDate, src/schedule.js) —
 *        rysowane jako "tentative" pod realnymi wpisami.
 * @param {Array<{label:string, timeAbsMin:number, done:boolean}>} [taskPoints]
 *        zadania z opcjonalną godziną (day.tasks.filter(t => t.time)) —
 *        rysowane jako punkty (nie zakresy), patrz komentarz na górze pliku.
 */
export function renderDayTimeline(day, containerId, scheduledOccurrences = [], taskPoints = []) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const width = 1000;
  const height = 70;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const pxPerMin = width / WINDOW_MIN;
  const toX = (absMin) => width / 2 + (absMin - nowMin) * pxPerMin;

  // --- Zaplanowane (jeszcze niewykonane) — warstwa "tentative" ---
  const plannedSegments = scheduledOccurrences.map((b) => {
    const start = minutesOfTime(b.startTime);
    return { startAbs: start, endAbs: start + b.durationMin, color: colorForScheduledBlock(b) };
  });

  // --- Realne, wykonane/trwające wpisy — warstwa pełna ---
  const realSegments = [];

  if (day.sleep && day.sleep.startedAt && day.sleep.endedAt) {
    const start = minutesOfDay(day.sleep.startedAt);
    const end = minutesOfDay(day.sleep.endedAt);
    if (end > start) realSegments.push({ startAbs: start, endAbs: end, color: COLORS.sleep });
  }

  for (const wb of day.workBlocks || []) {
    if (!wb.startedAt) continue;
    const start = minutesOfDay(wb.startedAt);
    const end = wb.endedAt ? minutesOfDay(wb.endedAt) : nowMin;
    if (end <= start) continue;
    realSegments.push({ startAbs: start, endAbs: end, color: COLORS.work });
  }

  for (const a of day.activities || []) {
    if (!a.startedAt) continue;
    const start = minutesOfDay(a.startedAt);
    const dur = a.durationMin || 30;
    realSegments.push({ startAbs: start, endAbs: start + dur, color: colorForActivityEntry(a) });
  }

  // --- Przerwy: liczone na połączonej (zaplanowane+realne) liście, sąsiadujące pary ---
  const merged = [...plannedSegments, ...realSegments].sort((a, b) => a.startAbs - b.startAbs);
  const gapRects = [];
  for (let i = 1; i < merged.length; i++) {
    const prevEnd = merged[i - 1].endAbs;
    const curStart = merged[i].startAbs;
    if (curStart > prevEnd) {
      const x1 = toX(prevEnd);
      const x2 = toX(curStart);
      gapRects.push(
        `<rect x="${Math.max(0, x1)}" y="18" width="${Math.max(0, Math.min(x2, width) - Math.max(0, x1))}" height="8" rx="4" fill="${COLORS.gap}" opacity="0.35" />`
      );
    }
  }

  // Znaczniki: większe co 60 min (z etykietą), mniejsze co 15 min (bez etykiety).
  const windowStart = nowMin - WINDOW_MIN / 2;
  const windowEnd = nowMin + WINDOW_MIN / 2;
  const firstQuarter = Math.floor(windowStart / 15) * 15;
  const ticks = [];
  for (let m = firstQuarter; m <= windowEnd; m += 15) {
    const isHour = Math.round(m) % 60 === 0;
    const x = toX(m);
    ticks.push(
      isHour
        ? `<line x1="${x}" y1="40" x2="${x}" y2="52" stroke="var(--muted)" stroke-width="1.5" />
           <text x="${x}" y="66" font-size="13" fill="var(--muted)" text-anchor="middle">${fmtHour(m)}</text>`
        : `<line x1="${x}" y1="40" x2="${x}" y2="46" stroke="var(--border)" stroke-width="1" />`
    );
  }

  // Blok CAŁKOWICIE poza widocznym oknem (np. zaplanowany wieczorem,
  // oglądany rano — realny przypadek, nie edge case) dawał x > width, co
  // bez clampu robiło ujemny `width` w SVG (niepoprawny atrybut, konsola
  // błąd, choć wizualnie niewidoczne). Znalezione przy weryfikacji funkcji
  // "Koryguj" (§7zd), naprawione tutaj jako realny bug niezależny od niej.
  const clampedRectWidth = (x, w) => Math.max(0, Math.min(w, width - Math.max(0, x)));

  const plannedRects = plannedSegments
    .map((s) => {
      const x = toX(s.startAbs);
      const w = (s.endAbs - s.startAbs) * pxPerMin;
      return `<rect x="${Math.max(0, x)}" y="8" width="${clampedRectWidth(x, w)}" height="28" rx="4" fill="${s.color}" opacity="0.28" stroke="${s.color}" stroke-width="1.5" stroke-dasharray="4 3" />`;
    })
    .join("");

  const realRects = realSegments
    .map((s) => {
      const x = toX(s.startAbs);
      const w = (s.endAbs - s.startAbs) * pxPerMin;
      return `<rect x="${Math.max(0, x)}" y="8" width="${clampedRectWidth(x, w)}" height="28" rx="4" fill="${s.color}" />`;
    })
    .join("");

  // --- Zadania z godziną — punkty, nie zakresy (romb nad paskiem) ---
  const taskMarkers = taskPoints
    .map((t) => {
      const x = toX(t.timeAbsMin);
      if (x < -10 || x > width + 10) return "";
      const color = t.done ? COLORS.taskDone : COLORS.task;
      const label = String(t.label || "").replace(/[<&>]/g, (c) => ({ "<": "&lt;", "&": "&amp;", ">": "&gt;" }[c]));
      return `
        <line x1="${x}" y1="8" x2="${x}" y2="0" stroke="${color}" stroke-width="2" opacity="${t.done ? 0.5 : 0.9}" />
        <rect x="${x - 4}" y="-4" width="8" height="8" rx="1.5" fill="${color}" opacity="${t.done ? 0.6 : 1}" transform="rotate(45 ${x} 0)">
          <title>${label}</title>
        </rect>`;
    })
    .join("");

  const centerX = width / 2;

  el.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Oś czasu wokół teraz">
      <rect x="0" y="8" width="${width}" height="28" rx="4" fill="var(--track)" />
      ${gapRects.join("")}
      ${plannedRects}
      ${realRects}
      ${ticks.join("")}
      ${taskMarkers}
      <line x1="${centerX}" y1="0" x2="${centerX}" y2="40" stroke="${COLORS.now}" stroke-width="3" />
      <circle cx="${centerX}" cy="0" r="4" fill="${COLORS.now}" />
    </svg>
  `;
}
