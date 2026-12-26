/* Small things every part of the page uses. */

export const $ = (selector, within = document) => within.querySelector(selector);
export const $$ = (selector, within = document) => [...within.querySelectorAll(selector)];
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const between = (low, value, high) => Math.min(high, Math.max(low, value));
export const mix = (from, to, share) => from + (to - from) * share;
export const smooth = (share) => share * share * (3 - 2 * share);
export const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const megabytes = (size) => (size >= 1000 ? `${(size / 1000).toFixed(1)} GB` : size < 20 ? `${size.toFixed(1)} MB` : `${Math.round(size)} MB`);

// Some people ask Windows for less motion.  For them the page stands still and works the same.
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const narrow = matchMedia("(max-width: 640px)");
export const thrifty = Boolean(navigator.connection?.saveData);

export function whenSeen(element, share, action) {
  const watcher = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watcher.disconnect();
    action();
  }, { threshold: share });
  watcher.observe(element);
}

export function whileSeen(element, tell, margin = "0px") {
  new IntersectionObserver((entries) => tell(entries.at(-1).isIntersecting), { rootMargin: margin }).observe(element);
}

/* One clock for everything that moves. */
const acts = new Set();
let last = 0;

function turn(now) {
  const passed = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const act of acts) act(passed, now);
  if (acts.size) requestAnimationFrame(turn);
}

export function eachFrame(act) {
  acts.add(act);
  if (acts.size === 1) {
    last = performance.now();
    requestAnimationFrame(turn);
  }
  return () => acts.delete(act);
}
