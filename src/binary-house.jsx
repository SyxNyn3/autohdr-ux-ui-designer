import { useEffect, useRef } from "react";

/*
 * "Zeros and ones turn into a house" — the signature motion on autohdr.com's
 * signed-out homepage (README: "watch the zeros and ones turn into a house").
 * Recreated as a canvas: a field of flickering binary digits sweeps together
 * into a real exterior photo rendered in 0s and 1s, holds, then dissolves
 * back to noise and loops. Honors prefers-reduced-motion with a still frame.
 */

const SRC = "./media/c03-05.jpg"; // catalog "Exterior and sky" — a real listing photo
const CELL = 13; // css px per digit cell
const CYCLE_MS = 9000;
const NOISE_MS = 1400; // pure flicker before the sweep
const SWEEP_MS = 2800; // assemble left → right
const HOLD_MS = 2400; // finished house holds
// Dissolve is the remainder of the cycle.

const rand = (n) => (Math.random() * n) | 0;

// Fallback silhouette if the photo can't load: body + roof + door + windows,
// drawn into the same offscreen grid so the animation still resolves a house.
function drawFallbackHouse(g, w, h) {
  g.fillStyle = "#fff";
  const u = w / 100, v = h / 100;
  g.fillRect(22 * u, 38 * v, 56 * u, 62 * v);            // body
  g.beginPath();                                        // roof
  g.moveTo(14 * u, 40 * v); g.lineTo(50 * u, 10 * v); g.lineTo(86 * u, 40 * v);
  g.closePath(); g.fill();
  g.fillStyle = "#000";
  g.fillRect(44 * u, 62 * v, 12 * u, 38 * v);            // door
  g.fillStyle = "#fff";
  g.fillRect(28 * u, 50 * v, 12 * u, 12 * v);            // windows
  g.fillRect(60 * u, 50 * v, 12 * u, 12 * v);
  g.fillRect(28 * u, 66 * v, 12 * u, 12 * v);
  g.fillRect(60 * u, 66 * v, 12 * u, 12 * v);
}

export function BinaryHouse({ className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let cols = 0, rows = 0, cells = null; // cells[i] = target "0"|"1"
    let raf = 0, start = 0;

    // Sample the photo (cover-fit) into a cols×rows luminance grid; each cell
    // keeps the brighter of its pixels' threshold as its settled digit.
    function buildGrid() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, rect.width * dpr);
      canvas.height = Math.max(1, rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(8, Math.floor(rect.width / CELL));
      rows = Math.max(5, Math.floor(rect.height / CELL));
      const off = document.createElement("canvas");
      off.width = cols; off.height = rows;
      const g = off.getContext("2d", { willReadFrequently: true });
      const img = new Image();
      img.onload = () => {
        // cover-fit the photo into the cell grid
        const s = Math.max(cols / img.width, rows / img.height);
        const dw = img.width * s, dh = img.height * s;
        g.drawImage(img, (cols - dw) / 2, (rows - dh) / 2, dw, dh);
        settle(g.getImageData(0, 0, cols, rows).data);
      };
      img.onerror = () => { drawFallbackHouse(g, cols, rows); settle(g.getImageData(0, 0, cols, rows).data); };
      img.src = SRC;
      function settle(data) {
        cells = new Array(cols * rows);
        for (let i = 0; i < cells.length; i++) {
          const lum = (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) / 255;
          cells[i] = lum > 0.52 ? "1" : "0";
        }
        if (reduced.matches) draw(NOISE_MS + SWEEP_MS + HOLD_MS / 2); // still: assembled house
      }
    }

    function draw(t) {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${Math.round(CELL * 0.74)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textBaseline = "top";
      // phase within the loop
      let edge = -1;
      if (t < NOISE_MS) edge = -1;
      else if (t < NOISE_MS + SWEEP_MS) edge = ((t - NOISE_MS) / SWEEP_MS) * (cols + 8) - 4;
      else if (t < NOISE_MS + SWEEP_MS + HOLD_MS) edge = cols + 8;
      else {
        // dissolve sweeps right → left back into noise
        const p = (t - NOISE_MS - SWEEP_MS - HOLD_MS) / (CYCLE_MS - NOISE_MS - SWEEP_MS - HOLD_MS);
        edge = cols + 8 - p * (cols + 16);
      }
      const assembled = cells != null && edge >= cols;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          let ch, alpha;
          if (assembled || (cells && x < edge)) {
            ch = cells[i];
            // luminance-mapped brightness: "1" cells glow brighter than "0"s
            alpha = ch === "1" ? 0.85 : 0.4;
          } else {
            ch = Math.random() < 0.5 ? "0" : "1";
            alpha = 0.28;
          }
          ctx.fillStyle = ch === "1"
            ? `rgba(190,250,255,${alpha})`
            : `rgba(48,212,241,${alpha})`;
          ctx.fillText(ch, x * CELL + 1, y * CELL + 1);
        }
      }
    }

    function frame(now) {
      if (!start) start = now;
      draw((now - start) % CYCLE_MS);
      raf = requestAnimationFrame(frame);
    }

    let ro;
    function resize() {
      cancelAnimationFrame(raf);
      buildGrid();
      if (!reduced.matches) { start = 0; raf = requestAnimationFrame(frame); }
    }
    ro = new ResizeObserver(resize);
    ro.observe(canvas);
    reduced.addEventListener("change", resize);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      reduced.removeEventListener("change", resize);
    };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
