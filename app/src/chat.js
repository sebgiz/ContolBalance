/**
 * Czat testerski P2P (G9) — patrz ARCHITECTURE_MANIFEST.md §7e, RESEARCH_NOTES.md §4.
 *
 * Biblioteka: Trystero (MIT), strategia "ws-relay" (sygnalizacja WebRTC przez
 * własny lub użytkownika relay WebSocket). Trystero jest ładowane bezpośrednio
 * z CDN jako ES Module z przypiętą wersją — projekt nie ma kroku budowania
 * (vanilla ES modules), więc to jest zgodny z architekturą sposób użycia
 * biblioteki zewnętrznej. Wersja przypięta: 0.26.0. Jeśli trzeba będzie podbić
 * wersję, zmień TYLKO stałą TRYSTERO_URL poniżej.
 *
 * KLUCZOWY INVARIANT (wymóg właściciela): treść wiadomości NIGDY nie
 * przechodzi przez żaden serwer administracji aplikacji. Sygnalizacja relaya
 * WS przenosi wyłącznie dane potrzebne do nawiązania bezpośredniego połączenia
 * WebRTC (szyfrowanego end-to-end przez sam WebRTC/DTLS); treść wiadomości
 * płynie tylko tym bezpośrednim kanałem urządzenie-do-urządzenia i jest
 * zapisywana WYŁĄCZNIE lokalnie przez DataStore.
 *
 * Uwaga implementacyjna: moduł Trystero jest importowany LENIWIE (dynamiczny
 * import() dopiero przy pierwszej próbie połączenia), nie statycznie na
 * górze pliku. Dzięki temu reszta aplikacji (planer, przypomnienia) nie
 * zależy od dostępności CDN przy starcie — czat to jedyna funkcja appki
 * wymagająca internetu, więc jej ewentualny brak łączności nie powinien
 * blokować ładowania całej appki.
 */
import { DataStore, genId } from "./datastore.js";

const TRYSTERO_URL = "https://cdn.jsdelivr.net/npm/@trystero-p2p/ws-relay@0.26.0/+esm";
const APP_ID = "control-balance-chat-v1";
const CONSENT_KEY = "chatConsentAccepted";
const RELAY_URLS_KEY = "chatRelayUrls";

/** Domyślny adres lokalnego relaya WS. Publiczne relaye Nostr są w praktyce
 * nieregularne i często blokują headless/testowe połączenia, dlatego V1
 * korzysta z lokalnego relaya @trystero-p2p/ws-relay (domyślnie
 * ws://localhost:8765). Użytkownik może nadpisać listę w ustawieniach; bez
 * własnego relaya czat działa tylko między urządzeniami w tej samej sieci /
 * z dostępem do wspólnego relaya. */
const DEFAULT_RELAY_URLS = ["ws://localhost:8765"];

/** @type {Map<string, { room: any, send: Function, status: string }>} */
const activeRooms = new Map();

let trysteroModulePromise = null;
function loadTrystero() {
  if (!trysteroModulePromise) trysteroModulePromise = import(/* webpackIgnore: true */ TRYSTERO_URL);
  return trysteroModulePromise;
}

export async function getRelayUrls() {
  const saved = await DataStore.getSetting(RELAY_URLS_KEY);
  if (Array.isArray(saved) && saved.length) return saved;
  return DEFAULT_RELAY_URLS;
}

export async function setRelayUrls(urls) {
  await DataStore.setSetting(RELAY_URLS_KEY, urls);
}

export async function isConsentAccepted() {
  return (await DataStore.getSetting(CONSENT_KEY)) === true;
}

export async function acceptConsent() {
  await DataStore.setSetting(CONSENT_KEY, true);
}

/** Generuje krótki, czytelny kod zaproszenia (nie jest sekretem kryptograficznym —
 * to tylko identyfikator "pokoju" do sygnalizacji WebRTC). */
export function generateInviteCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 10);
}

export function inviteLink(code) {
  const url = new URL(location.href);
  url.hash = `chat=${code}`;
  return url.toString();
}

/** Wyciąga kod z wklejonego linku, jeśli to link; w przeciwnym razie zwraca tekst jak podano. */
export function parseInviteInput(input) {
  const trimmed = input.trim();
  const m = trimmed.match(/[#?&]chat=([a-z0-9]+)/i);
  if (m) return m[1];
  return trimmed;
}

/**
 * Dołącza do (lub tworzy) pokój o danym kodzie. Idempotentne — wołanie
 * drugi raz dla tego samego threadId zwraca ten sam uchwyt połączenia.
 * @param {string} threadId kod zaproszenia
 * @param {{onMessage: Function, onStatusChange: Function}} handlers
 */
export async function connectThread(threadId, handlers) {
  const existing = activeRooms.get(threadId);
  if (existing) return existing;

  // Rezerwujemy miejsce od razu (synchronicznie), żeby dwa szybkie wywołania
  // dla tego samego wątku (np. re-render UI) nie utworzyły dwóch pokoi.
  const pending = { room: null, send: null, status: "connecting" };
  activeRooms.set(threadId, pending);

  let joinRoom;
  try {
    ({ joinRoom } = await loadTrystero());
  } catch (err) {
    pending.status = "error";
    handlers.onStatusChange?.("error");
    activeRooms.delete(threadId);
    throw new Error("Nie udało się załadować modułu czatu (brak internetu lub CDN niedostępny): " + err.message);
  }

  const relayUrls = await getRelayUrls();
  const room = joinRoom({ appId: APP_ID, relayConfig: { urls: relayUrls, redundancy: relayUrls.length } }, threadId);
  const action = room.makeAction("msg");

  pending.room = room;
  pending.send = action.send;
  pending.status = "waiting";
  const entry = pending;

  const setStatus = (s) => {
    entry.status = s;
    handlers.onStatusChange?.(s);
  };

  room.onPeerJoin = () => setStatus("connected");
  room.onPeerLeave = () => setStatus("waiting");

  action.onMessage = async (text) => {
    const message = {
      id: genId(),
      threadId,
      from: "peer",
      text: String(text).slice(0, 4000),
      sentAt: new Date().toISOString(),
    };
    await DataStore.saveChatMessage(message);
    await touchThread(threadId);
    handlers.onMessage?.(message);
  };

  handlers.onStatusChange?.(entry.status);
  return entry;
}

async function touchThread(threadId) {
  const threads = await DataStore.listChatThreads();
  const t = threads.find((x) => x.id === threadId);
  if (t) {
    t.lastMessageAt = new Date().toISOString();
    await DataStore.saveChatThread(t);
  }
}

/** Tworzy nowy wątek (zaproszenie) i zapisuje go lokalnie. */
export async function createThread(label) {
  const id = generateInviteCode();
  const thread = { id, label: label || "Nowy czat", createdAt: new Date().toISOString(), lastMessageAt: null };
  await DataStore.saveChatThread(thread);
  return thread;
}

/** Dołącza do istniejącego zaproszenia (po stronie zaproszonego) i zapisuje wątek lokalnie. */
export async function joinThread(code, label) {
  const id = parseInviteInput(code);
  if (!id) throw new Error("Pusty kod zaproszenia");
  const threads = await DataStore.listChatThreads();
  const existing = threads.find((t) => t.id === id);
  if (existing) return existing;
  const thread = { id, label: label || "Dołączono do czatu", createdAt: new Date().toISOString(), lastMessageAt: null };
  await DataStore.saveChatThread(thread);
  return thread;
}

export async function sendMessage(threadId, text) {
  const clean = text.trim();
  if (!clean) return null;
  const entry = activeRooms.get(threadId);
  if (!entry || !entry.send) throw new Error("Wątek jeszcze się łączy — poczekaj chwilę i spróbuj ponownie.");
  entry.send(clean);
  const message = {
    id: genId(),
    threadId,
    from: "me",
    text: clean,
    sentAt: new Date().toISOString(),
  };
  await DataStore.saveChatMessage(message);
  await touchThread(threadId);
  return message;
}

export function threadStatus(threadId) {
  return activeRooms.get(threadId)?.status || "disconnected";
}

export function disconnectThread(threadId) {
  const entry = activeRooms.get(threadId);
  if (entry) {
    entry.room?.leave();
    activeRooms.delete(threadId);
  }
}
