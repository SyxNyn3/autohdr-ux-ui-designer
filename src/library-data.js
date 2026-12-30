import { useSyncExternalStore } from "react";

// "My Library" state lives in this browser only, same pattern as feed
// reactions: saved tools, saved feed posts and recently viewed tools.
// Everything is simulated — nothing here uploads, authenticates or bills.
const storageKey = "autohdr-library-v1";
const MAX_RECENTS = 12;

let state = { savedTools: {}, savedPosts: {}, recents: [] };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === "object") {
    state = {
      savedTools: saved.savedTools && typeof saved.savedTools === "object" ? saved.savedTools : {},
      savedPosts: saved.savedPosts && typeof saved.savedPosts === "object" ? saved.savedPosts : {},
      recents: Array.isArray(saved.recents) ? saved.recents : [],
    };
  }
} catch {
  /* Storage may be disabled on local files. */
}

const subscribers = new Set();
function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    /* Session only. */
  }
  subscribers.forEach((listener) => listener());
}
export function subscribeLibrary(listener) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}
export function readLibrary() {
  return state;
}

// --- Saved tools -------------------------------------------------------
// Keyed by catalog asset id; the tab is stored so Library cards can link
// back to the right marketplace section even if routing changes later.
export function toggleSavedTool(asset, tab) {
  const id = asset.id;
  const savedTools = { ...state.savedTools };
  if (savedTools[id]) delete savedTools[id];
  else savedTools[id] = { id, tab, title: asset.title, at: Date.now() };
  state = { ...state, savedTools };
  persist();
  return Boolean(savedTools[id]);
}
export function isToolSaved(id) {
  return Boolean(state.savedTools[id]);
}

// --- Recently viewed ---------------------------------------------------
// Most-recent-first, deduplicated by asset+member so variant switches on the
// same tool don't flood the shelf. Capped — this is a recents list, not history.
export function recordRecentTool(asset, member, tab) {
  const key = asset.id + ":" + (member?.key ?? "");
  const recents = [
    { id: asset.id, member: member?.key, tab, title: asset.title, at: Date.now() },
    ...state.recents.filter((entry) => entry.id + ":" + (entry.member ?? "") !== key),
  ].slice(0, MAX_RECENTS);
  state = { ...state, recents };
  persist();
}

// --- Saved posts -------------------------------------------------------
// Posts live in the community view's fixtures, which the editor bundle does
// not load — so we store a render-ready snapshot (thumb, title, creator,
// feed route) at save time instead of just an id.
export function toggleSavedPost(snapshot) {
  const id = snapshot.id;
  const savedPosts = { ...state.savedPosts };
  if (savedPosts[id]) delete savedPosts[id];
  else savedPosts[id] = { ...snapshot, at: Date.now() };
  state = { ...state, savedPosts };
  persist();
  return Boolean(savedPosts[id]);
}
export function isPostSaved(id) {
  return Boolean(state.savedPosts[id]);
}
