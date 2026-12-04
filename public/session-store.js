// Keeps work in this browser tab only (sessionStorage), so nothing is saved on
// a server and it disappears when the tab is closed:
// - the latest board, so the Board page can show it;
// - a transcript draft, so it survives the trip to the sign-in page.
// Storage can be unavailable (private modes, blocked cookies); then nothing is
// kept and the page works as before.
const BOARD_KEY = "pegboard.latestBoard";
const DRAFT_KEY = "pegboard.transcriptDraft";

function defaultStorage() {
  try { return globalThis.sessionStorage ?? null; } catch { return null; }
}

function write(storage, key, value) {
  try { storage?.setItem(key, value); return true; } catch { return false; }
}

export function saveLatestBoard(extraction, storage = defaultStorage()) {
  return write(storage, BOARD_KEY, JSON.stringify({ extraction, savedAt: new Date().toISOString() }));
}

// Returns { extraction, savedAt } or null if there is nothing usable.
export function loadLatestBoard(storage = defaultStorage()) {
  try {
    const saved = JSON.parse(storage?.getItem(BOARD_KEY) ?? "null");
    const extraction = saved?.extraction;
    const usable = extraction && typeof extraction === "object" && extraction.case && typeof extraction.case === "object";
    return usable ? { extraction, savedAt: typeof saved.savedAt === "string" ? saved.savedAt : "" } : null;
  } catch {
    return null;
  }
}

export function saveTranscriptDraft(text, storage = defaultStorage()) {
  return write(storage, DRAFT_KEY, text);
}

// Returns the saved draft once, then forgets it.
export function takeTranscriptDraft(storage = defaultStorage()) {
  try {
    const draft = storage?.getItem(DRAFT_KEY) ?? "";
    storage?.removeItem(DRAFT_KEY);
    return draft;
  } catch {
    return "";
  }
}
