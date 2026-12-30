// Simulated publishing for the design exercise: posts a photographer "shares"
// to the feed are kept in this browser only, like feed reactions. Nothing
// leaves the page — AGENTS.md keeps uploads, generation, auth and billing
// disabled, and a feed post here is just a local snapshot of media the kit
// already ships.
const storageKey = "autohdr-published-v1";
const MAX_POSTS = 50;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let published = load();
const subscribers = new Set();

export function subscribePublished(listener) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}
export function readPublished() {
  return published;
}
function commit(next) {
  published = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(published));
  } catch {
    /* Storage may be disabled; session state still works. */
  }
  subscribers.forEach((listener) => listener());
}

// entry: { feedCategory, caption, address, toolName, media }
// The feed pipeline turns this into a normal post shape in index.jsx.
export function publishPost(entry) {
  const post = {
    id: "pub-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    feedCategory: entry.feedCategory,
    caption: (entry.caption || "").trim(),
    address: (entry.address || "").trim(),
    toolName: entry.toolName || "",
    media: entry.media,
    publishedAt: Date.now(),
  };
  commit([post, ...published].slice(0, MAX_POSTS));
  return post;
}

export function deletePublishedPost(id) {
  commit(published.filter((post) => post.id !== id));
}
