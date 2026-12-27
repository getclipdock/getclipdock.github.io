/* The page around the window. */

import { $, $$, between, calm, clock, eachFrame, everyWhileSeen, icon, megabytes, mix, narrow, smooth, thrifty, wait, whenSeen, whileSeen } from "./tools.js";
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
  [".play", { glow: 0.9, warm: 0.7, calm: 0.35 }],
  ["#sites", { glow: 0.8, warm: 0.55, calm: 0.6 }],
  [".pair", { glow: 0.78, warm: 0.5, calm: 0.68 }],
  ["#more", { glow: 0.8, warm: 0.55, calm: 0.62 }],
  [".watch", { glow: 0.72, warm: 0.5, calm: 0.72 }],
  ["#questions", { glow: 0.76, warm: 0.55, calm: 0.7 }],
  [".last", { glow: 1, warm: 0.95, calm: 0.1 }],
].map(([selector, mood]) => ({ element: $(selector), mood }));

function placeMoods() {
  const end = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  for (const stop of MOODS) {
    const box = stop.element.getBoundingClientRect();
    stop.at = Math.min(end, box.top + scrollY + box.height / 2 - innerHeight / 2);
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

const frame = $("[data-win]");

function follow() {
  // The sky is far away, so it moves less than the page.
  sky.want({ ...lightFor(scrollY), drift: calm ? 0 : scrollY / innerHeight * 0.13 });
  if (calm) return;
  // The window lies back a little at first, and stands up when you come closer.
  const away = between(0, (frame.getBoundingClientRect().top - innerHeight * 0.16) / (innerHeight * 0.5), 1);
  frame.style.setProperty("--lean", away.toFixed(4));
  frame.classList.toggle("flat", away === 0);
}

new ResizeObserver(() => {
  placeMoods();
  follow();
}).observe(document.body);
addEventListener("scroll", follow, { passive: true });
placeMoods();
follow();

/* -------------------------------------------------------------- stops, goes on */

// A short story that plays by itself: seconds, from, to, what the PC does, and the words for it.
const SIZE = 280;
const STORY = [
  [3.2, 0, 0.43, "running", "Downloading"],
  [1.5, 0.43, 0.43, "paused", "Paused at 43%"],
  [2.3, 0.43, 0.43, "off", "The PC is switched off"],
  [1.6, 0.43, 0.43, "paused", "On again, still at 43%"],
  [3.8, 0.43, 1, "running", "Goes on from 43%"],
  [2.6, 1, 1, "done", "Saved"],
];
const keep = $("#hold");
const keepWords = { percent: $("[data-percent]"), story: $("[data-story]"), amount: $("[data-amount]"), rail: $("[data-rail]") };
let chapter = 0;
let into = 0;

function tellStory(passed) {
  into += passed;
  if (into >= STORY[chapter][0]) {
    into = 0;
    chapter = (chapter + 1) % STORY.length;
  }
  const [long, from, to, state, words] = STORY[chapter];
  const share = mix(from, to, into / long);
  keepWords.percent.textContent = `${Math.floor(share * 100 + 0.001)}%`;
  keepWords.rail.style.transform = `translateX(${(share - 1) * 100}%)`;
  keepWords.amount.textContent = state === "done" ? `${SIZE} MB` : `${Math.round(share * SIZE)} MB of ${SIZE} MB`;
  if (keepWords.story.textContent === words && keep.dataset.state === state) return;
  keep.dataset.state = state;
  keepWords.story.textContent = words;
}

if (calm) keepWords.rail.style.transform = "translateX(-57%)";
else everyWhileSeen(keep, 100, tellStory);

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
    if (found) glide(lane, found.offsetLeft + found.offsetWidth / 2);
    else if (lane.aim !== null) drift(lane, placeOf(lane));
  }
  const locked = key.length > 2 && LOCKED.find((name) => plain(name).startsWith(key));
  const trouble = key.length > 2 && Object.keys(TROUBLE).find((name) => plain(name).startsWith(key));
  if (!key) answer.textContent = usual;
  else if (hits.length && !(trouble && plain(trouble) === key)) tell("Yes.", `It worked with ${together(hits.slice(0, 5).map(({ name }) => name))}.`);
  else if (locked) tell("No.", `${locked} locks its files, and ClipDock doesn't break locks.`);
  else if (trouble) tell("Not right now.", `${trouble}: ${TROUBLE[trouble]}.${hits.length ? ` ${together(hits.map(({ name }) => name))} works.` : ""}`);
  else if (key.length > 2) tell("Maybe.", "It isn't on this list, but ClipDock knows more than a thousand sites. Paste a link and see.");
  else answer.textContent = usual;
}

ask.addEventListener("input", look);

/* Three copies of a row lie side by side, and the screen looks at the middle of them. */
const placeOf = (lane) => -new DOMMatrixReadOnly(getComputedStyle(lane.element).transform).m41;
const from = (lane, place) => ((place - lane.width / 2) % lane.width + lane.width) % lane.width;

function drift(lane, place) {
  const [start, end] = [lane.width / 2, lane.width * 1.5].map((x) => ({ transform: `translate3d(${-x}px, 0, 0)` }));
  const long = lane.width / lane.speed * 1000;
  lane.motion?.cancel();
  lane.motion = lane.element.animate([start, end], { duration: long, iterations: Infinity, direction: lane.back ? "reverse" : "normal" });
  const share = from(lane, place) / lane.width;
  lane.motion.currentTime = (lane.back ? 1 - share : share) * long;
  lane.motion.playbackRate = lane.rate;
  lane.aim = null;
}

function glide(lane, middle) {
  if (lane.aim === middle) return;
  const here = placeOf(lane);
  const wanted = middle - innerWidth / 2;
  const far = ((wanted - here) % lane.width + lane.width * 1.5) % lane.width - lane.width / 2;
  // Begin in the copy that leaves room to both sides.
  const begin = from(lane, here) + lane.width / 2;
  lane.motion?.cancel();
  lane.motion = lane.element.animate(
    [{ transform: `translate3d(${-begin}px, 0, 0)` }, { transform: `translate3d(${-(begin + far)}px, 0, 0)` }],
    { duration: 950, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "forwards" },
  );
  lane.aim = middle;
}

function hurry(lane, rate) {
  lane.rate = rate;
  if (lane.aim === null) lane.motion?.updatePlaybackRate(rate);
}

function layLanes() {
  const count = narrow.matches ? 6 : 5;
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
      lanes.push({ element, items, back: number % 2 === 1, speed: 22 + (number * 7) % 13, width: 0, aim: null, rate: 1, motion: null });
    }
  }
  for (const [number, lane] of lanes.entries()) {
    const width = lane.element.scrollWidth / 3;
    if (Math.abs(width - lane.width) < 1) continue;
    // The names everybody knows come first.
    const share = lane.width ? from(lane, placeOf(lane)) / lane.width : 0;
    const place = lane.width ? width * (share + 0.5) : width - innerWidth * (0.10 + (number * 0.37) % 0.16);
    lane.width = width;
    drift(lane, place);
  }
  look();
}

if (!calm) {
  document.documentElement.classList.add("lanes-run");
  layLanes();
  document.fonts?.ready.then(layLanes);
  addEventListener("resize", layLanes);
  whileSeen(lanesHome, (visible) => {
    for (const lane of lanes) if (lane.aim === null) lane.motion?.[visible ? "play" : "pause"]();
  });
  for (const kind of ["pointerover", "pointerleave"]) {
    // A row slows down while the mouse is on it, so that its names can be read and pressed.
    lanesHome.addEventListener(kind, ({ target, pointerType }) => {
      const over = kind === "pointerover" && pointerType === "mouse" ? target.closest(".lane") : null;
      for (const lane of lanes) hurry(lane, lane.element === over ? 0.12 : 1);
    });
  }
  lanesHome.addEventListener("click", ({ target }) => {
    if (target.tagName !== "B") return;
    ask.value = target.textContent;
    look();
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
const now = $("[data-now]");
const ends = Object.fromEntries($$("[data-end]").map((end) => [end.dataset.end, end]));
const part = { from: 80, to: 165 };
let reelWide = reel.clientWidth;
let playing = part.from;
let held = false;
let touched = false;
let allowed = true;

function frameAt(seconds) {
  const number = between(0, Math.round(seconds / FILM.length * (FRAMES - 1)), FRAMES - 1);
  return `${(number % SIDE) / (SIDE - 1) * 100}% ${Math.floor(number / SIDE) / (SIDE - 1) * 100}%`;
}

function showMoment(seconds) {
  const [picture, words] = [frameAt(seconds), clock(seconds)];
  if (screen.style.backgroundPosition !== picture) screen.style.backgroundPosition = picture;
  if (now.textContent !== words) now.textContent = words;
  needle.style.transform = `translateX(${seconds / FILM.length * reelWide}px)`;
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
  cut.classList.add("held");
  // While somebody drags, the small pictures are quicker than any film.
  screen.classList.remove("rolling");
  movie.pause();
}

function letGo() {
  held = false;
  cut.classList.remove("held");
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
new ResizeObserver(() => {
  reelWide = reel.clientWidth;
  showMoment(held ? part.from : playing);
}).observe(reel);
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
  let waited = 0;
  whileSeen(cut, (visible) => {
    if (!visible) movie.pause();
    else if (introDone && !held) roll();
  });
  everyWhileSeen(cut, 200, (passed) => {
    if (held || !introDone) return;
    if (screen.classList.contains("rolling")) {
      const moment = movie.currentTime;
      if (moment >= part.to || moment < part.from - 1) movie.currentTime = part.from;
      else showMoment(moment);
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
}

/* ------------------------------------------- the rest of it, one thing at a time */

// Each one fills a small scene.  Some also give a rhythm, what to do in it, and how often to do it for a still picture.
const SCENES = {
  music: (scene) => {
    scene.innerHTML = `<div class="wave">${Array.from({ length: 30 }, (_, n) => `<i style="--h:${(0.22 + 0.78 * Math.abs(Math.sin(n * 0.9) * Math.cos(n * 0.37 + 0.4))).toFixed(2)};--d:${(-((n * 37) % 17) / 9).toFixed(1)}s"></i>`).join("")}</div>`;
  },
  photos: (scene) => {
    scene.innerHTML = `<div class="fan">${[1, 3, 4, 5, 2].map((number, place) => `<img src="img/photo-${number}.webp" alt="" style="--n:${place}">`).join("")}</div>`;
    const cards = $$("img", scene);
    return [1500, () => {
      const top = cards.shift();
      top.classList.add("away");
      cards.forEach((one, place) => one.style.setProperty("--n", place));
      setTimeout(() => {
        top.classList.remove("away");
        top.style.setProperty("--n", cards.length);
        cards.push(top);
      }, 480);
    }];
  },
  playlists: (scene) => {
    const films = [["Big Buck Bunny", 208], ["Sintel", 311], ["Tears of Steel", 257], ["Glass Half", 41]];
    scene.innerHTML = `<ul class="ticks">${films.map(([name, size]) => `<li><i>${icon("check")}</i><span>${name}</span><em>${size} MB</em></li>`).join("")}</ul>`;
    const lines = $$("li", scene);
    let step = 0;
    return [520, () => {
      step += 1;
      lines.forEach((line, place) => line.classList.toggle("on", step > place && !(place === 1 && step > 5)));
    }, 6];
  },
  subtitles: (scene) => {
    const lines = ["Good morning.", "A butterfly!", "Don't move."];
    scene.innerHTML = '<div class="srt"><small></small><p></p></div>';
    const [time, words] = [$("small", scene), $("p", scene)];
    let step = 0;
    return [75, () => {
      const line = Math.floor(step / 26) % lines.length;
      time.textContent = `00:00:${12 + line * 4},000 --> 00:00:${15 + line * 4},200`;
      words.textContent = lines[line].slice(0, step % 26);
      step += 1;
    }, 24];
  },
  many: (scene) => {
    scene.innerHTML = `<div class="pours">${[3.4, 5.2, 4.1, 6.3].map((seconds, place) => `<div style="--s:${seconds}s;--d:${-place * 1.3}s"><i></i></div>`).join("")}</div>`;
  },
  browser: (scene) => {
    scene.innerHTML = `<div class="tab"><div><i></i><i></i><i></i><span>instagram.com/reel/</span></div><b><img src="img/icon-32.png" width="18" height="18" alt="">Save with ClipDock</b></div><img class="dock" src="img/icon-192.png" alt=""><span class="flying">${icon("link")}</span><svg class="hand" viewBox="0 0 24 24"><path d="M5 3l14 8.5-6.2 1.3L9.8 19z"/></svg>`;
  },
  engine: (scene) => {
    scene.innerHTML = '<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50"/><circle class="run" cx="60" cy="60" r="50" pathLength="100"/><path d="m43 61 12 12 24-26" pathLength="100"/></svg>';
  },
  looks: (scene) => {
    const all = ["dark", "aurora", "dawn", "midnight", "matcha", "dusk", "paper", "mocha", "pop", "light"];
    scene.innerHTML = '<div class="mini"><span><i></i><i></i><i></i></span><div><b></b><b></b><b></b></div></div>';
    const mini = $(".mini", scene);
    let step = 0;
    mini.dataset.look = all[0];
    return [1100, () => { mini.dataset.look = all[step = (step + 1) % all.length]; }];
  },
};

const show = $("[data-show]");
const stand = $("[data-stand]");
const bits = $$("[data-bit]");
const EACH = 5.6;
let current = -1;
let beat = null;
let sinceBeat = 0;
let spentHere = 0;

function present(number) {
  if (number === current) return;
  current = number;
  spentHere = sinceBeat = 0;
  bits.forEach((bit, place) => {
    bit.classList.toggle("on", place === number);
    $("button", bit).setAttribute("aria-pressed", String(place === number));
  });
  for (const old of $$(".scene", stand)) {
    if (calm) old.remove();
    else {
      old.classList.add("leaves");
      old.addEventListener("animationend", ({ target }) => target === old && old.remove());
    }
  }
  const scene = document.createElement("div");
  scene.className = "scene";
  stand.append(scene);
  beat = SCENES[bits[number].dataset.bit](scene) ?? null;
  if (calm && beat) for (let times = 0; times < (beat[2] ?? 0); times += 1) beat[1]();
  // A fresh line under the picture starts to fill again.
  const caption = Object.assign(document.createElement("p"), { textContent: $("p", bits[number]).textContent });
  $("p:last-child", show).replaceWith(caption);
}

present(0);
bits.forEach((bit, number) => {
  const button = $("button", bit);
  button.addEventListener("click", () => present(number));
  button.addEventListener("focus", () => present(number));
  bit.addEventListener("pointerenter", ({ pointerType }) => pointerType === "mouse" && present(number));
});
if (!calm) {
  // It goes through them slowly, and waits while the mouse is there.
  const home = $("#more");
  show.style.setProperty("--stay", `${EACH}s`);
  show.classList.add("timed");
  everyWhileSeen(home, 35, (passed) => {
    sinceBeat += passed * 1000;
    if (beat && sinceBeat >= beat[0]) {
      sinceBeat = 0;
      beat[1]();
    }
    if (!home.matches(":hover") || !matchMedia("(hover: hover)").matches) spentHere += passed;
    if (spentHere >= EACH) present((current + 1) % bits.length);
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
  document.documentElement.classList.add("arrives");
  for (const one of $$("[data-rise]")) whenSeen(one, 0.15, () => one.classList.add("here"));
}
wait(60).then(() => document.documentElement.classList.add("awake"));
