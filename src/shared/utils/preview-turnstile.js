// Catalog grids autoplay every visible card's preview video at once — on the
// video template and preset grids that is dozens of simultaneous video
// decodes, which drags the page (worse when zoomed, because more cards count
// as "visible"). This coordinator grants playback to ONE card at a time and
// rotates down the visible list in DOM order: a card plays through its
// cycle, then the turn passes to the next. Hovering a card claims the turn
// until the pointer leaves. Reduced-motion and hidden-tab rules stay with
// each card — the turnstile only decides *who may play*.

const cards = new Map(); // token -> { order, visible, active, onPlay, onPause, getDwell }
let sequence = 0;
let activeToken = null;
let hoverToken = null;
let timer = null;

const FALLBACK_DWELL = 6000;
const MIN_DWELL = 2500;
const MAX_DWELL = 12000;

function orderedTokens() {
  return [...cards.entries()]
    .filter(([, entry]) => entry.visible)
    .sort((a, b) => a[1].order - b[1].order)
    .map(([token]) => token);
}

function clearTimer() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function pause(token) {
  const entry = cards.get(token);
  if (entry) {
    entry.active = false;
    entry.onPause();
  }
}

function play(token) {
  const entry = cards.get(token);
  if (!entry || !entry.visible) return;
  if (activeToken && activeToken !== token) pause(activeToken);
  activeToken = token;
  entry.active = true;
  entry.onPlay();
}

function dwellFor(token) {
  const entry = cards.get(token);
  const dwell = entry?.getDwell?.();
  return Number.isFinite(dwell)
    ? Math.min(MAX_DWELL, Math.max(MIN_DWELL, dwell))
    : FALLBACK_DWELL;
}

function schedule() {
  clearTimer();
  if (!activeToken || !cards.get(activeToken)?.visible) return;
  timer = setTimeout(advance, dwellFor(activeToken));
}

function advance() {
  // A hovered card keeps the turn — the pointer is the user's explicit pick.
  if (hoverToken && cards.get(hoverToken)?.visible) {
    play(hoverToken);
    schedule();
    return;
  }
  const list = orderedTokens();
  if (!list.length) {
    activeToken = null;
    return;
  }
  const index = list.indexOf(activeToken);
  play(list[(index + 1) % list.length] ?? list[0]);
}

function sync() {
  if (hoverToken && cards.get(hoverToken)?.visible) {
    play(hoverToken);
    schedule();
    return;
  }
  if (activeToken && cards.get(activeToken)?.visible) {
    schedule();
    return;
  }
  const list = orderedTokens();
  if (list.length) play(list[0]);
  else activeToken = null;
}

// When the tab hides, pause whoever holds the turn; on return, resume the
// same card rather than restarting the rotation.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (activeToken) pause(activeToken);
  } else {
    sync();
  }
});

export function registerPreviewTurn(onPlay, onPause, getDwell) {
  const token = {};
  cards.set(token, {
    order: sequence++,
    visible: false,
    active: false,
    onPlay,
    onPause,
    getDwell,
  });
  return {
    setVisible(visible) {
      const entry = cards.get(token);
      if (!entry) return;
      if (entry.visible === visible) return;
      entry.visible = visible;
      if (!visible && activeToken === token) {
        activeToken = null;
        entry.active = false;
      }
      sync();
    },
    claim() {
      hoverToken = token;
      sync();
    },
    release() {
      if (hoverToken === token) hoverToken = null;
      sync();
    },
    destroy() {
      if (activeToken === token) activeToken = null;
      if (hoverToken === token) hoverToken = null;
      cards.delete(token);
      sync();
    },
  };
}
