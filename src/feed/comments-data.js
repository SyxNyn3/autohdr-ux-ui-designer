// Simulated comments for the design exercise, same contract as publish-data:
// everything stays in this browser. Each post also gets a few deterministic
// seeded comments so threads feel alive on first visit; the photographer's
// own replies persist in localStorage.
const storageKey = "autohdr-feed-comments-v1";

const NAMES = [
  "Maya R.", "Jordan P.", "Sam K.", "Alex T.", "Riley C.", "Casey L.",
  "Taylor M.", "Jamie W.", "Devon H.", "Quinn S.", "Avery B.", "Reese D.",
];
const TEXTS = [
  "That light is unreal — which preset is this?",
  "Saving this for my next listing shoot.",
  "The before/after on this one is clean.",
  "How many takes did this one take?",
  "Instant save. This is the look I've been chasing.",
  "The composition here is perfect for a feature wall.",
  "Recreating this tonight — thanks for posting!",
  "That sky replacement looks completely natural.",
  "This belongs on the leaderboard honestly.",
  "The detail in the shadows is so good.",
];

export function seededComments(postId) {
  // Deterministic per post so threads are stable across reloads.
  let h = 0;
  for (const ch of postId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const count = h % 4; // 0–3 seeded comments
  const out = [];
  for (let i = 0; i < count; i++) {
    const n = (h >> (i * 3)) % NAMES.length;
    const t = (h >> (i * 5 + 7)) % TEXTS.length;
    out.push({
      id: "seed-" + postId + "-" + i,
      author: NAMES[n],
      text: TEXTS[t],
      seeded: true,
    });
  }
  return out;
}

let mine = {};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === "object") mine = saved;
} catch {
  /* Session only. */
}
const subscribers = new Set();
export function subscribeComments(listener) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}
// Stable reference for useSyncExternalStore — only changes on commit.
export function readCommentStore() {
  return mine;
}
function commit(next) {
  mine = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(mine));
  } catch {
    /* Session only. */
  }
  subscribers.forEach((listener) => listener());
}
export function commentsFor(postId, store = mine) {
  const seeded = seededComments(postId);
  const own = store[postId] || [];
  return { all: [...seeded, ...own], count: seeded.length + own.length };
}
export function addComment(postId, text) {
  const clean = (text || "").trim();
  if (!clean) return;
  const entry = {
    id: "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    author: "You",
    text: clean,
    at: Date.now(),
  };
  commit({ ...mine, [postId]: [...(mine[postId] || []), entry] });
}
