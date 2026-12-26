/* The page around the window. */

import { $, $$, between, calm, clock, eachFrame, icon, megabytes, mix, narrow, smooth, thrifty, wait, whenSeen, whileSeen } from "./tools.js";
import { sky } from "./sky.js";
import { FILM } from "./window.js";

/* ---------------------------------------------------------------- the download */

const onWindows = /Windows/.test(navigator.userAgent);
const next = $("[data-next]");

for (const button of $$("[data-get]")) {
  if (onWindows) {
    button.addEventListener("click", () => setTimeout(() => next.open || next.showModal(), 500));
    continue;
  }
  // On a phone or a Mac the installer is of no use, but a link for later is.
  const words = $("span", button);
  words.textContent = button.classList.contains("small") ? "Send to my PC" : "Send it to my PC";
  button.addEventListener("click", async (event) => {
    event.preventDefault();
    const page = location.href.split("#")[0];
    try {
      if (navigator.share) await navigator.share({ title: "ClipDock for Windows", url: page });
      else {
        await navigator.clipboard.writeText(page);
        words.textContent = "Link copied";
      }
    } catch { /* The visitor changed their mind. */ }
  });
}
if (!onWindows) for (const facts of $$("[data-facts]")) facts.textContent = "ClipDock runs on Windows 10 and 11. Send yourself this page and open it there.";
$("[data-close]").addEventListener("click", () => next.close());
next.addEventListener("click", (event) => event.target === next && next.close());

fetch("https://api.github.com/repos/Abdalllah10Ahmed/ClipDock/releases/latest")
  .then((answer) => (answer.ok ? answer.json() : null))
  .then((release) => {
    const setup = release?.assets.find((file) => file.name === "ClipDock-Setup.exe");
    if (!setup) return;
    for (const version of $$("[data-version]")) version.textContent = release.tag_name.replace(/^v/, "");
    for (const size of $$("[data-size-now]")) size.textContent = `${Math.round(setup.size / 1e6)} MB`;
  })
  .catch(() => {});

// The strip is only there while no other download button is in view.
const strip = $(".strip");
const inView = new Set();
const buttonsWatcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) inView[isIntersecting ? "add" : "delete"](target);
  const shown = !inView.size;
  strip.classList.toggle("shown", shown);
  strip.setAttribute("aria-hidden", String(!shown));
  for (const link of $$("a", strip)) link.tabIndex = shown ? 0 : -1;
});
for (const part of ["#top", ".stage", ".last"]) buttonsWatcher.observe($(part));

/* --------------------------------------------------------- one sky for all of it */

// How the light behaves while a part is in the middle of the screen, and in between it changes slowly.
const MOODS = [
  ["#top", { glow: 1, warm: 1, calm: 0 }],
  [".stage", { glow: 1, warm: 0.95, calm: 0 }],
  [".play", { glow: 0.86, warm: 0.6, calm: 0.45 }],
  ["#sites", { glow: 0.72, warm: 0.42, calm: 0.72 }],
  ["#part", { glow: 0.66, warm: 0.34, calm: 0.9 }],
  ["#hold", { glow: 0.5, warm: 0.1, calm: 0.85 }],
  [".also", { glow: 0.62, warm: 0.4, calm: 0.9 }],
  ["#film", { glow: 0.85, warm: 0.8, calm: 0.45 }],
  ["#before", { glow: 0.52, warm: 0.3, calm: 1 }],
  ["#questions", { glow: 0.52, warm: 0.3, calm: 1 }],
  [".last", { glow: 1, warm: 1, calm: 0 }],
].map(([selector, mood]) => ({ element: $(selector), mood }));

function placeMoods() {
  for (const stop of MOODS) {
    const box = stop.element.getBoundingClientRect();
    stop.at = box.top + scrollY + box.height / 2 - innerHeight / 2;
  }
  MOODS[0].at = 0;
}

function lightFor(place) {
  const after = MOODS.findIndex((stop) => stop.at > place);
  if (after === 0) return MOODS[0].mood;
  if (after < 0) return MOODS.at(-1).mood;
  const [from, to] = [MOODS[after - 1], MOODS[after]];
  const share = smooth((place - from.at) / (to.at - from.at));
  return Object.fromEntries(Object.keys(from.mood).map((name) => [name, mix(from.mood[name], to.mood[name], share)]));
}

placeMoods();
new ResizeObserver(placeMoods).observe(document.body);

/* ----------------------------------------------- what happens while you scroll */

const frame = $("[data-win]");
const hold = $("#hold");
const holdWords = { percent: $("[data-percent]"), state: $("[data-status]"), amount: $("[data-amount]"), rail: $("[data-rail]") };
const SIZE = 280;
let furthest = 0;
let shown = 0;
let movedAt = -1e4;
let oldState = "";

function leanWindow() {
  // It lies back a little at first, and stands up when you come closer.
  const away = between(0, (frame.getBoundingClientRect().top - innerHeight * 0.16) / (innerHeight * 0.5), 1);
  frame.style.setProperty("--lean", away.toFixed(4));
  frame.classList.toggle("flat", away === 0);
}

function followHold(now) {
  const box = hold.getBoundingClientRect();
  // It is complete a little before the page goes on, so that everybody sees it finish.
  const share = between(0, -box.top / ((box.height - innerHeight) * 0.9), 1);
  if (box.top > innerHeight * 0.6) furthest = 0;
  // A download never runs backwards, so scrolling up does not take anything away.
  if (share > furthest) {
    furthest = share;
    movedAt = now;
  }
  const coming = between(0, 1 - box.top / (innerHeight * 0.75), 1);
  const going = between(0, box.bottom / innerHeight, 1);
  sky.want({ filled: Math.min(coming, going) });
}

function drawHold(passed, now) {
  shown = furthest < shown - 0.2 ? furthest : mix(shown, furthest, 1 - Math.exp(-passed * 9));
  if (furthest - shown < 0.002) shown = furthest;
  const state = furthest === 1 && shown > 0.99 ? "done" : now - movedAt < 320 || furthest - shown > 0.004 ? "running" : "paused";
  holdWords.percent.textContent = `${state === "done" ? 100 : Math.floor(shown * 100 + 0.001)}%`;
  holdWords.amount.textContent = state === "done" ? `${SIZE} MB` : `${Math.round(shown * SIZE)} MB of ${SIZE} MB`;
  holdWords.rail.style.transform = `scaleX(${shown})`;
  sky.want({ fill: shown, awake: state === "paused" ? 0 : 1 });
  if (state === oldState) return;
  oldState = state;
  hold.dataset.state = state;
  holdWords.state.textContent = { running: "Downloading", paused: "Paused", done: "Saved" }[state];
}

function follow() {
  sky.want(lightFor(scrollY));
  if (!calm) {
    leanWindow();
    followHold(performance.now());
  }
}

addEventListener("scroll", follow, { passive: true });
addEventListener("resize", follow);
follow();
if (calm) {
  hold.dataset.state = "paused";
  holdWords.rail.style.transform = "scaleX(.43)";
  $("[data-how]").textContent = "Pause a download, close ClipDock, switch off your PC. Later it goes on from the same place, not from zero.";
} else {
  let stop = null;
  whileSeen(hold, (visible) => {
    stop?.();
    stop = visible ? eachFrame(drawHold) : null;
    if (!visible) sky.want({ filled: 0 });
  });
}

/* ------------------------------------------------------- does it work with ...? */

const ask = $("#site");
const answer = $("[data-answer]");
const wall = $("[data-wall]");
const lanesHome = $("[data-lanes]");
const names = $$("li", wall).map((item) => ({ marks: [item], name: item.textContent, key: plain(item.textContent) }));
const usual = answer.textContent;
const lanes = [];
const NICKNAMES = {
  twitter: "x", insta: "instagram", ig: "instagram", fb: "facebook", facebok: "facebook", yt: "youtube", ytmusic: "youtubemusic", shorts: "youtubeshorts", reels: "facebookreels", tiktoc: "tiktok",
  snap: "snapchat", tg: "telegram", archiveorg: "internetarchive", nyt: "newyorktimes", f1: "formula1", yallakoora: "yallakora", elyoum7: "youm7", iheartradio: "iheart",
};
const LOCKED = ["Netflix", "Disney+", "Prime Video", "Amazon Prime", "Hulu", "Max", "HBO Max", "Peacock", "Paramount+", "Apple TV+", "Apple Music", "Spotify", "Tidal", "Deezer", "Crunchyroll", "Shahid"];
const TROUBLE = {
  "Sky News": "it only opens for a real browser", Newgrounds: "it only opens for a real browser", "C-SPAN": "it only opens for a real browser", IMDb: "it only opens for a real browser",
  "Khan Academy": "it only opens or a real browser", NBA: "it moved to a locked player. The NBA's YouTube channel works", UEFA: "it uses a player nobody has support for yet",
  Audiomack: "it changed its site, and the fix has not arrived yet", "Al Jazeera": "it could not be reached when it was tried", "Google Drive": "it gave no answer when it was tried",
};

function plain(words) {
  return words.toLowerCase().normalize("NFKD").replace(/[^a-z0-9+]/g, "");
}

function together(words) {
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

function tell(strong, rest) {
  answer.replaceChildren(Object.assign(document.createElement("b"), { textContent: strong }), ` ${rest}`);
}

function look() {
  const typed = plain(ask.value.replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\.(com|net|org|tv|co|be).*$/, ""));
  const key = NICKNAMES[typed] ?? typed;
  const fits = (other) => (key.length < 3 ? other === key || (key.length === 2 && other.startsWith(key)) : other.includes(key));
  const hits = key ? names.filter(({ key: other }) => fits(other) || (key === "x" && other === "xphotos")) : [];
  for (const home of [wall, lanesHome]) home.classList.toggle("searching", Boolean(key));
  for (const one of names) for (const mark of one.marks) mark.classList.toggle("hit", hits.includes(one));
  for (const lane of lanes) {
    // Every row with a match glides until the match is in the middle.
    const found = lane.items.find((item) => item.classList.contains("hit"));
    lane.aim = found ? found.offsetLeft + found.offsetWidth / 2 - innerWidth / 2 - lane.width / 2 : null;
    lane.element.classList.toggle("found", Boolean(found));
  }
  const locked = key.length > 2 && LOCKED.find((name) => plain(name).startsWith(key));
  const trouble = key.length > 2 && Object.keys(TROUBLE).find((name) => plain(name).startsWith(key));
  if (!key) answer.textContent = usual;
  else if (hits.length && !(trouble && plain(trouble) === key)) tell("Yes.", `${together(hits.slice(0, 5).map(({ name }) => name))} ${hits.length === 1 ? "was" : "were"} tried and worked.`);
  else if (locked) tell("No.", `${locked} locks its files, and ClipDock doesn't break locks.`);
  else if (trouble) tell("Not right now.", `${trouble}: ${TROUBLE[trouble]}.${hits.length ? ` ${together(hits.map(({ name }) => name))} works.` : ""}`);
  else if (key.length > 2) tell("Maybe.", "It isn't on this list, but ClipDock knows more than a thousand sites. Paste a link and see.");
  else answer.textContent = usual;
}

ask.addEventListener("input", look);

function layLanes() {
  const count = narrow.matches ? 8 : 6;
  if (lanes.length !== count) {
    for (const one of names) one.marks.length = 1;
    lanes.length = 0;
    lanesHome.replaceChildren();
    for (let number = 0; number < count; number += 1) {
      const element = document.createElement("div");
      element.className = "lane";
      const mine = names.filter((_, index) => index % count === number);
      const items = [0, 1, 2].flatMap((copy) => mine.map((one, place) => {
        const mark = Object.assign(document.createElement("b"), { textContent: one.name });
        if (place * count + number < 24) mark.classList.add("known");
        one.marks.push(mark);
        element.append(mark);
        return copy === 1 ? mark : null;
      })).filter(Boolean);
      lanesHome.append(element);
      lanes.push({ element, items, offset: null, speed: (number % 2 ? -1 : 1) * (20 + (number * 7) % 13), aim: null, slow: 1 });
    }
  }
  for (const [number, lane] of lanes.entries()) {
    lane.width = lane.element.scrollWidth / 3;
    // The names everybody knows come first.
    lane.offset ??= lane.width / 2 - innerWidth * (0.10 + (number * 0.37) % 0.16);
  }
  look();
}

if (!calm) {
  document.documentElement.classList.add("lanes-run");
  layLanes();
  document.fonts?.ready.then(layLanes);
  addEventListener("resize", layLanes);
  let rush = 0;
  let before = scrollY;
  let over = null;
  lanesHome.addEventListener("pointermove", ({ target, pointerType }) => { over = pointerType === "mouse" ? target.closest(".lane") : null; });
  lanesHome.addEventListener("pointerleave", () => { over = null; });
  lanesHome.addEventListener("click", ({ target }) => {
    if (target.tagName !== "B") return;
    ask.value = target.textContent;
    look();
  });
  const drift = (passed) => {
    const quick = passed > 0 ? (scrollY - before) / passed : 0;
    before = scrollY;
    rush = mix(rush, between(-1, quick / 2600, 1), 1 - Math.exp(-passed * 5));
    for (const lane of lanes) {
      lane.slow = mix(lane.slow, over === lane.element ? 0.08 : 1, 1 - Math.exp(-passed * 6));
      if (lane.aim === null) lane.offset += (lane.speed * lane.slow + Math.sign(lane.speed) * Math.abs(rush) * 260) * passed;
      else {
        const far = ((lane.aim - lane.offset) % lane.width + lane.width * 1.5) % lane.width - lane.width / 2;
        lane.offset += far * (1 - Math.exp(-passed * 4.5));
      }
      lane.offset = (lane.offset % lane.width + lane.width) % lane.width;
      // Three copies lie side by side, and the screen looks at the middle of them.
      lane.element.style.transform = `translate3d(${-(lane.offset + lane.width / 2).toFixed(2)}px, 0, 0)`;
    }
  };
  let stop = null;
  whileSeen(lanesHome, (visible) => {
    stop?.();
    before = scrollY;
    stop = visible ? eachFrame(drift) : null;
  });

  const examples = ["TikTok", "Instagram", "Netflix", "Reddit", "SoundCloud", "Facebook", "X", "YouTube"];
  let example = 0;
  setInterval(() => {
    if (document.activeElement !== ask && !ask.value) ask.placeholder = examples[example = (example + 1) % examples.length];
  }, 2400);
}

/* ------------------------------------------------------- only the part you need */

const FRAMES = 64;
const SIDE = 8;
const cut = $("[data-cut]");
const reel = $("[data-reel]");
const screen = $("[data-screen]");
const movie = $("[data-movie]");
const chosen = $("[data-chosen]");
const needle = $("[data-needle]");
const ends = Object.fromEntries($$("[data-end]").map((end) => [end.dataset.end, end]));
const part = { from: 80, to: 165 };
let playing = part.from;
let held = false;
let touched = false;
let allowed = true;

function frameAt(seconds) {
  const number = between(0, Math.round(seconds / FILM.length * (FRAMES - 1)), FRAMES - 1);
  return `${(number % SIDE) / (SIDE - 1) * 100}% ${Math.floor(number / SIDE) / (SIDE - 1) * 100}%`;
}

function showMoment(seconds) {
  screen.style.backgroundPosition = frameAt(seconds);
  $("[data-now]").textContent = clock(seconds);
  needle.style.left = `${seconds / FILM.length * 100}%`;
}

const pieces = Array.from({ length: 14 }, (_, number) => `<i style="background-position:${frameAt((number + 0.5) / 14 * FILM.length)}"></i>`).join("");
$("[data-frames]").innerHTML = pieces;
chosen.innerHTML = `<div class="frames">${pieces}</div>`;

function drawPart() {
  const left = part.from / FILM.length;
  const wide = (part.to - part.from) / FILM.length;
  chosen.style.left = `${left * 100}%`;
  chosen.style.width = `${wide * 100}%`;
  Object.assign(chosen.firstElementChild.style, { width: `${100 / wide}%`, left: `${-left / wide * 100}%` });
  for (const [name, end] of Object.entries(ends)) {
    end.style.left = `${part[name] / FILM.length * 100}%`;
    end.setAttribute("aria-valuenow", String(Math.round(part[name])));
    end.setAttribute("aria-valuetext", clock(part[name]));
  }
  $("[data-span]").textContent = `${clock(part.from)} to ${clock(part.to)}`;
  $("[data-saves]").textContent = `${megabytes(FILM.size * wide)} instead of ${FILM.size} MB`;
}

function setEnd(name, seconds) {
  if (name === "from") part.from = between(0, seconds, part.to - 5);
  else part.to = between(part.from + 5, seconds, FILM.length);
  drawPart();
  showMoment(part[name]);
}

function grab() {
  held = touched = true;
  // While somebody drags, the small pictures are quicker than any film.
  screen.classList.remove("rolling");
  movie.pause();
}

function letGo() {
  held = false;
  playing = part.from;
  roll();
}

function roll() {
  if (calm || !movie.src || movie.readyState < 1) return;
  movie.currentTime = part.from;
  movie.play().catch(({ name }) => {
    // Some phones play nothing by themselves while they save power.
    if (name !== "NotAllowedError") return;
    allowed = false;
    screen.classList.remove("rolling");
  });
}

// Some hosts cannot jump inside a film. Then the small pictures stay.
movie.addEventListener("seeked", () => { if (!held && allowed && Math.abs(movie.currentTime - part.from) < 3) screen.classList.add("rolling"); });
movie.addEventListener("loadedmetadata", () => touched || introDone ? roll() : null);

for (const [name, end] of Object.entries(ends)) {
  end.addEventListener("pointerdown", (event) => {
    grab();
    end.setPointerCapture(event.pointerId);
  });
  end.addEventListener("pointermove", (event) => {
    if (!end.hasPointerCapture(event.pointerId)) return;
    const area = reel.getBoundingClientRect();
    setEnd(name, (event.clientX - area.left) / area.width * FILM.length);
  });
  end.addEventListener("lostpointercapture", letGo);
  end.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -30, PageUp: 30 }[event.key];
    if (!by) return;
    event.preventDefault();
    grab();
    setEnd(name, part[name] + by);
  });
  end.addEventListener("keyup", () => held && letGo());
}

let grip = null;
chosen.addEventListener("pointerdown", (event) => {
  grab();
  grip = { x: event.clientX, from: part.from, long: part.to - part.from };
  chosen.setPointerCapture(event.pointerId);
});
chosen.addEventListener("pointermove", (event) => {
  if (!grip) return;
  const moved = (event.clientX - grip.x) / reel.getBoundingClientRect().width * FILM.length;
  part.from = between(0, grip.from + moved, FILM.length - grip.long);
  part.to = part.from + grip.long;
  drawPart();
  showMoment(part.from);
});
chosen.addEventListener("lostpointercapture", () => {
  grip = null;
  letGo();
});

let introDone = calm;
drawPart();
showMoment(part.from);
// All frames of the film are one picture of 800 KB, so it waits until it is nearly in view.
new IntersectionObserver((entries, watcher) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  watcher.disconnect();
  cut.classList.add("ready");
  if (!calm && !thrifty) movie.src = movie.dataset.src;
}, { rootMargin: "900px" }).observe(cut);

if (!calm) {
  // The whole film first, and then the two ends come in by themselves.
  whenSeen(cut, 0.55, () => {
    if (touched) return;
    let spent = 0;
    const stop = eachFrame((passed) => {
      spent += passed;
      const share = 1 - (1 - between(0, (spent - 0.35) / 1.7, 1)) ** 4;
      if (touched || share >= 1) {
        stop();
        introDone = true;
        if (touched) return;
        Object.assign(part, { from: 80, to: 165 });
        drawPart();
        roll();
        return;
      }
      part.from = mix(0, 80, share);
      part.to = mix(FILM.length, 165, share);
      drawPart();
      showMoment(part.from);
    });
  });
  let stop = null;
  let waited = 0;
  whileSeen(cut, (visible) => {
    stop?.();
    stop = null;
    if (!visible) {
      movie.pause();
      return;
    }
    if (introDone && !held) roll();
    stop = eachFrame((passed) => {
      if (held || !introDone) return;
      if (screen.classList.contains("rolling")) {
        const now = movie.currentTime;
        if (now >= part.to || now < part.from - 1) movie.currentTime = part.from;
        else showMoment(now);
        return;
      }
      // Without the film, for example on a slow connection, the small pictures go on.
      waited += passed;
      if (waited < 0.42) return;
      waited = 0;
      playing += FILM.length / FRAMES;
      if (playing >= part.to) playing = part.from;
      showMoment(playing);
    });
  });
}

/* --------------------------------------------------- small scenes that show it */

const SCENES = {
  music: (scene) => {
    scene.innerHTML = `<div class="wave">${Array.from({ length: 34 }, (_, n) => `<i style="--n:${n};--h:${(0.22 + 0.78 * Math.abs(Math.sin(n * 0.9) * Math.cos(n * 0.37 + 0.4))).toFixed(2)};--d:${(-((n * 37) % 17) / 10).toFixed(1)}s"></i>`).join("")}</div>`;
  },
  photos: (scene) => {
    scene.innerHTML = `<div class="fan">${[1, 3, 4, 5, 2].map((number, place) => `<img src="img/photo-${number}.webp" alt="" loading="lazy" style="--n:${place}">`).join("")}</div>`;
    const cards = $$("img", scene);
    return [1500, () => {
      const top = cards.shift();
      top.classList.add("away");
      cards.forEach((one, place) => one.style.setProperty("--n", place));
      setTimeout(() => {
        top.classList.remove("away");
        top.style.setProperty("--n", cards.length);
        cards.push(top);
      }, 420);
    }];
  },
  playlists: (scene) => {
    const films = [["Big Buck Bunny", 208], ["Sintel", 311], ["Tears of Steel", 257], ["Glass Half", 41]];
    scene.innerHTML = `<ul class="ticks">${films.map(([name, size]) => `<li><i>${icon("check")}</i><span>${name}</span><em>${size} MB</em></li>`).join("")}</ul>`;
    const lines = $$("li", scene);
    let step = 0;
    return [620, () => {
      step = (step + 1) % 10;
      lines.forEach((line, place) => line.classList.toggle("on", step > place && !(place === 1 && step > 5) && step < 10));
    }, 6];
  },
  subtitles: (scene) => {
    const lines = ["Good morning.", "A butterfly!", "It's looking at me.", "Don't move."];
    scene.innerHTML = '<div class="srt"><small></small><p></p></div>';
    const [time, words] = [$("small", scene), $("p", scene)];
    let step = 0;
    return [70, () => {
      const line = lines[Math.floor(step / 34) % lines.length];
      const from = 12 + (Math.floor(step / 34) % lines.length) * 4;
      time.textContent = `00:00:${from},000 --> 00:00:${from + 3},200`;
      words.textContent = line.slice(0, step % 34);
      step += 1;
    }, 30];
  },
  many: (scene) => {
    scene.innerHTML = `<div class="pours">${[3.4, 5.2, 4.1, 6.3, 2.9].map((seconds, place) => `<p style="--s:${seconds}s;--d:${-place * 1.3}s"><i></i></p>`).join("")}</div>`;
  },
  browser: (scene) => {
    scene.innerHTML = `<div class="tab"><p><i></i><i></i><i></i><span>instagram.com/reel/</span></p><b><img src="img/icon-32.png" width="16" height="16" alt="">Save with ClipDock</b></div><img class="dock" src="img/icon-192.png" width="54" height="54" alt=""><span class="flying">${icon("link")}</span><svg class="hand" viewBox="0 0 24 24"><path d="M5 3l14 8.5-6.2 1.3L9.8 19z"/></svg>`;
  },
  engine: (scene) => {
    scene.innerHTML = '<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50"/><circle class="run" cx="60" cy="60" r="50" pathLength="100"/><path d="m43 61 12 12 24-26" pathLength="100"/></svg>';
  },
  looks: (scene) => {
    const all = ["dark", "aurora", "dawn", "midnight", "matcha", "dusk", "paper", "mocha", "pop", "light"];
    scene.innerHTML = '<div class="mini"><span><i></i><i></i><i></i></span><p><b></b><b></b><b></b></p></div>';
    const mini = $(".mini", scene);
    let step = 0;
    mini.dataset.look = all[0];
    return [1300, () => { mini.dataset.look = all[step = (step + 1) % all.length]; }];
  },
};

for (const scene of $$("[data-scene]")) {
  const [every, act, still = 0] = SCENES[scene.dataset.scene](scene) ?? [];
  if (calm) {
    for (let times = 0; times < still; times += 1) act();
    continue;
  }
  let waited = 0;
  let stop = null;
  whileSeen(scene, (visible) => {
    scene.classList.toggle("live", visible);
    stop?.();
    stop = visible && act ? eachFrame((passed) => {
      waited += passed * 1000;
      if (waited < every) return;
      waited = 0;
      act();
    }) : null;
  });
}

/* -------------------------------------------------------------------- the film */

const cinema = $(".cinema");
const video = $("[data-video]");
const preview = $("[data-preview]");
const startButton = $("[data-start]");
video.controls = false;

function playFilm() {
  cinema.classList.add("on");
  preview.pause();
  startButton.hidden = true;
  video.controls = true;
  video.play().catch(() => {});
}

startButton.addEventListener("click", playFilm);
$(".plain[href='#film']").addEventListener("click", playFilm);
// The lights go down while it plays.
video.addEventListener("play", () => sky.want({ hush: 1 }));
video.addEventListener("pause", () => sky.want({ hush: 0 }));
video.addEventListener("ended", () => {
  cinema.classList.remove("on");
  startButton.hidden = false;
  video.controls = false;
  if (!calm) preview.play().catch(() => {});
});
if (!calm && !thrifty) {
  whileSeen(cinema, (visible) => {
    if (!visible || cinema.classList.contains("on")) {
      preview.pause();
      return;
    }
    if (!preview.src) preview.src = preview.dataset.src;
    preview.play().catch(() => {});
  }, "200px");
}

/* ------------------------------------------------------- headlines that arrive */

if (!calm) {
  for (const line of $$("[data-rise]")) {
    line.setAttribute("aria-label", line.textContent);
    line.innerHTML = line.innerHTML.split(/\s*<br>\s*/).map((row) => (
      row.trim().split(/\s+/).map((one) => `<span class="w" aria-hidden="true"><span>${one}</span></span>`).join(" ")
    )).join("<br>");
    $$(".w > span", line).forEach((one, number) => one.style.setProperty("--n", number));
  }
  for (const group of $$("[data-soft]")) [...group.children].forEach((one, number) => one.style.setProperty("--n", number));
  document.documentElement.classList.add("arrives");
  for (const one of $$("[data-rise], [data-soft]")) whenSeen(one, 0.15, () => one.classList.add("here"));
}
wait(60).then(() => document.documentElement.classList.add("awake"));
