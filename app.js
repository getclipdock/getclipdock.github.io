"use strict";

const $ = (selector, within = document) => within.querySelector(selector);
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const between = (low, value, high) => Math.min(high, Math.max(low, value));
const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const megabytes = (size) => (size >= 1000 ? `${(size / 1000).toFixed(1)} GB` : size < 20 ? `${size.toFixed(1)} MB` : `${Math.round(size)} MB`);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const atNight = matchMedia("(prefers-color-scheme: dark)");
const narrow = matchMedia("(max-width: 640px)");

function whenSeen(element, share, action) {
  const watcher = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      watcher.disconnect();
      action();
    }
  }, { threshold: share });
  watcher.observe(element);
}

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
if (!onWindows) $("[data-facts]").textContent = "ClipDock runs on Windows 10 and 11. Send yourself this page and open it there.";
$("[data-close]").addEventListener("click", () => next.close());
next.addEventListener("click", (event) => event.target === next && next.close());

fetch("https://api.github.com/repos/Abdalllah10Ahmed/ClipDock/releases/latest")
  .then((answer) => (answer.ok ? answer.json() : null))
  .then((release) => {
    const version = $("[data-version]");
    const setup = release?.assets.find((file) => file.name === "ClipDock-Setup.exe");
    if (!setup || !version) return;
    version.textContent = release.tag_name.replace(/^v/, "");
    $("[data-size-now]").textContent = `${Math.round(setup.size / 1e6)} MB`;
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

/* ------------------------------------------------------------------- the looks */

const LOOKS = [["system", "Match Windows", "#f1f2f5", "#17191d"], ["light", "Light", "#f1f2f5", "#3a5bd0"], ["dark", "Dark", "#17191d", "#4260cf"], ["midnight", "Midnight", "#000000", "#ffffff"], ["glass", "Glass", "#dfe9ff", "#7fa8ee"], ["aurora", "Aurora", "#06202b", "#34e5ac"], ["dawn", "Dawn", "#ffc9dc", "#c22a63"], ["dusk", "Dusk", "#43184f", "#ff8a65"], ["paper", "Paper", "#eae0cd", "#a03f22"], ["matcha", "Matcha", "#d5e3c9", "#33693f"], ["mocha", "Mocha", "#1d1613", "#e3a869"], ["pop", "Pop", "#ffd23f", "#5b3df5"]];
const app = $("#app");
const looks = $("[data-looks]");

function wear(id) {
  const night = atNight.matches;
  app.dataset.look = id === "system" ? (night ? "dark" : "light") : id === "glass" ? (night ? "glass-dark" : "glass-light") : id;
  for (const button of $$("button", looks)) button.setAttribute("aria-pressed", String(button.dataset.id === id));
  $("output", looks).textContent = LOOKS.find((look) => look[0] === id)[1];
}

looks.innerHTML = "<output></output>" + LOOKS.map(([id, name, first, second]) => (
  `<button type="button" data-id="${id}" aria-label="${name}" title="${name}" style="--swatch:linear-gradient(135deg,${first} 50%,${second} 50%)"></button>`
)).join("");
looks.addEventListener("click", (event) => event.target.dataset.id && wear(event.target.dataset.id));
wear("system");
atNight.addEventListener("change", () => wear($("[aria-pressed=true]", looks).dataset.id));

/* ---------------------------------------------------------- the working window */

const stage = $(".stage");
const field = $("[data-link]");
const card = $("[data-card]");
const rows = $("[data-rows]");
const QUALITIES = [["2160p 60fps", 712], ["1440p 60fps", 336], ["1080p 60fps", 282], ["720p 60fps", 160], ["480p 30fps", 42]];
const FILM = { title: "Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film", picture: "img/bunny.webp", time: "10:35", length: 635 };
const PHOTOS = [3.6, 3.1, 3.9, 2.7, 2.9];
const LIST = [
  ["Big Buck Bunny", "9:56", 208], ["Sintel", "14:48", 311], ["Tears of Steel", "12:14", 257], ["Cosmos Laundromat - First Cycle", "12:10", 280], ["Glass Half", "3:13", 41],
  ["Caminandes 3: Llamigos", "2:30", 48], ["Spring", "7:44", 204], ["Agent 327: Operation Barbershop", "3:52", 62], ["Coffee Run", "3:05", 44],
];
const PLAYS = {
  video: { link: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", mode: "video", off: ["photos"], show: () => showFilm(false) },
  part: { link: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", mode: "video", off: ["photos"], show: () => showFilm(true) },
  photos: { link: "https://www.instagram.com/p/orbit/", mode: "photos", off: ["video", "audio", "thumbnail", "subtitles"], show: showPhotos },
  playlist: { link: "https://www.youtube.com/playlist?list=PL6B3937A5D230E335", mode: "playlist", off: ["video", "audio", "photos", "thumbnail", "subtitles"], show: showList },
};
const folder = `<span class="soft">${icon("folder")}Downloads</span>`;
const go = (words) => `<button type="button" class="go">${icon("download")}<span>${words}</span></button>`;

function secondsOf(words) {
  const parts = words.trim().split(":").map(Number);
  return parts.some(Number.isNaN) ? null : parts.reduce((sum, part) => sum * 60 + part, 0);
}

function showFilm(part) {
  card.innerHTML = `
    <div class="about"><span class="pic" style="--pic:url(${FILM.picture})"><i>${FILM.time}</i></span><span><b>${FILM.title}</b><small>YouTube · Blender</small></span></div>
    ${part ? `<div class="acts"><span>Only save</span><input class="time" value="1:20" aria-label="From"><span>to</span><input class="time" value="2:45" aria-label="To"><small data-hint></small></div>` : ""}
    <div class="acts"><select aria-label="Quality"></select><span class="soft">${icon("options")}Options</span>${folder}${go("Download")}</div>`;
  const pick = $("select", card);
  const times = $$(".time", card);
  let share = 1;
  const refresh = () => {
    if (part) {
      const [from, to] = times.map((time) => secondsOf(time.value));
      const right = from !== null && to !== null && from < to && to <= FILM.length;
      share = right ? (to - from) / FILM.length : 1;
      $("[data-hint]", card).textContent = right ? `${clock(to - from)} of ${FILM.time}` : `Something between 0:00 and ${FILM.time}`;
      $(".go", card).disabled = !right;
    }
    const chosen = Math.max(0, pick.selectedIndex);
    pick.innerHTML = QUALITIES.map(([name, size]) => `<option>${name} · ${megabytes(size * share)}</option>`).join("");
    pick.selectedIndex = pick.dataset.ready ? chosen : 2;
    pick.dataset.ready = "yes";
  };
  refresh();
  times.forEach((time) => time.addEventListener("input", refresh));
  $(".go", card).onclick = () => {
    const [name, size] = QUALITIES[pick.selectedIndex];
    addJob({ title: FILM.title, picture: FILM.picture, time: part ? clock(share * FILM.length) : FILM.time, about: `YouTube · ${name.split(" ")[0]}${part ? ` · ${times[0].value} to ${times[1].value}` : ""}`, size: size * share });
  };
}

function showPhotos() {
  const taken = PHOTOS.map((_, number) => number !== 1);
  card.innerHTML = `
    <div class="about"><span><b>Views from orbit</b><small>Instagram · NASA · 5 photos</small></span></div>
    <div class="sumline"><span data-count></span><span data-size></span></div>
    <div class="tiles">${PHOTOS.map((_, number) => `<button type="button" aria-label="Photo ${number + 1}" style="--pic:url(img/photo-${number + 1}.webp)"></button>`).join("")}</div>
    <div class="acts"><select aria-label="Format"><option>Original · JPG</option><option>PNG</option><option>JPG, up to 2048 pixels</option></select><span class="soft">${icon("options")}Options</span>${folder}${go("")}</div>`;
  const size = () => PHOTOS.reduce((sum, one, number) => sum + (taken[number] ? one : 0), 0);
  const count = () => taken.filter(Boolean).length;
  const refresh = () => {
    $$(".tiles button", card).forEach((tile, number) => tile.setAttribute("aria-pressed", String(taken[number])));
    $("[data-count]", card).textContent = `${count()} of 5 photos`;
    $("[data-size]", card).textContent = megabytes(size());
    $(".go span", card).textContent = `Download ${count()} photo${count() === 1 ? "" : "s"}`;
    $(".go", card).disabled = !count();
  };
  $$(".tiles button", card).forEach((tile, number) => tile.addEventListener("click", () => {
    taken[number] = !taken[number];
    refresh();
  }));
  $(".go", card).onclick = () => addJob({ title: "Views from orbit", picture: "img/photo-1.webp", about: `Instagram · ${count()} photo${count() === 1 ? "" : "s"}`, size: size() });
  refresh();
}

function showList() {
  card.innerHTML = `
    <div class="about"><span><b>Blender Open Movies</b><small>YouTube · 9 videos</small></span></div>
    <div class="sumline"><span data-count></span><span data-size></span></div>
    <div class="picks">${LIST.map(([name, time, size], number) => `<label><input type="checkbox"${number === 4 ? "" : " checked"}><span>${name}</span><small>${time}</small><small>${size} MB</small></label>`).join("")}</div>
    <div class="acts"><select aria-label="Quality"><option>Up to 1080p</option></select><span class="soft">${icon("options")}Options</span>${folder}${go("")}</div>`;
  const boxes = $$("input", card);
  const size = () => LIST.reduce((sum, one, number) => sum + (boxes[number].checked ? one[2] : 0), 0);
  const count = () => boxes.filter((box) => box.checked).length;
  const refresh = () => {
    $("[data-count]", card).textContent = `${count()} of 9 videos`;
    $("[data-size]", card).textContent = count() ? megabytes(size()) : "";
    $(".go span", card).textContent = `Download ${count()} video${count() === 1 ? "" : "s"}`;
    $(".go", card).disabled = !count();
  };
  boxes.forEach((box) => box.addEventListener("change", refresh));
  $(".go", card).onclick = () => addJob({ title: "Blender Open Movies", picture: "img/cosmos.webp", about: `YouTube · ${count()} video${count() === 1 ? "" : "s"}`, size: size() });
  refresh();
}

function countRunning() {
  $("[data-running]").textContent = $$(".row.busy", rows).length || "";
}

function addJob({ title, picture, time, about, size }) {
  const row = document.createElement("li");
  row.className = "row busy new";
  row.innerHTML = `
    <span class="pic" style="--pic:url(${picture})">${time ? `<i>${time}</i>` : ""}</span>
    <span class="what"><b>${title}</b><small></small><span class="track"><i></i></span></span>
    <span class="do"><button type="button" data-hold aria-label="Pause">${icon("pause")}</button><button type="button" data-drop aria-label="Remove">${icon("close")}</button></span>`;
  rows.prepend(row);
  while (rows.children.length > 5) rows.lastElementChild.remove();
  const line = $("small", row);
  const bar = $(".track i", row);
  const hold = $("[data-hold]", row);
  const seconds = between(4, size / 42, 9);
  let done = 0;
  let running = true;
  let last = performance.now();
  let drawn = 0;

  const draw = (speed) => {
    const percent = `${Math.floor(done / size * 100)}%`;
    const part = `${percent} · ${megabytes(done)} of ${megabytes(size)}`;
    if (narrow.matches) line.textContent = running ? `${percent} · ${megabytes(done)}` : `Paused · ${percent}`;
    else line.textContent = running ? `${about} · ${part} · ${speed.toFixed(1)} MB/s · ${Math.max(1, Math.ceil((size - done) / speed))} s left` : `${about} · Paused · ${part}`;
    bar.style.width = `${done / size * 100}%`;
  };
  const step = (now) => {
    if (!row.isConnected) return;
    const speed = size / seconds * (1 + 0.16 * Math.sin(now / 420) + 0.07 * Math.sin(now / 97));
    if (running) done = Math.min(size, done + speed * Math.min(0.25, (now - last) / 1000));
    last = now;
    if (now - drawn > 120) {
      drawn = now;
      draw(speed);
    }
    if (done < size) {
      requestAnimationFrame(step);
      return;
    }
    row.classList.remove("busy");
    line.textContent = `${about} · ${megabytes(size)}`;
    $(".track", row).remove();
    $(".do", row).innerHTML = icon("play") + icon("folder") + icon("more");
    countRunning();
  };
  hold.addEventListener("click", () => {
    running = !running;
    row.classList.toggle("paused", !running);
    hold.innerHTML = icon(running ? "pause" : "play");
    hold.setAttribute("aria-label", running ? "Pause" : "Go on");
    drawn = 0;
  });
  $("[data-drop]", row).addEventListener("click", () => {
    row.remove();
    countRunning();
  });
  countRunning();
  requestAnimationFrame(step);
}

let turn = 0;
let touched = false;
stage.addEventListener("pointerdown", () => { touched = true; });

function setMode(play) {
  for (const mode of $$("[data-mode]")) {
    mode.classList.toggle("on", mode.dataset.mode === play.mode);
    mode.classList.toggle("off", play.off.includes(mode.dataset.mode));
  }
  // On a phone the row is wider than the window, so bring the chosen one into view.
  const bar = $(".modes");
  const on = $(".on", bar);
  const left = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
  bar.scrollTo({ left, behavior: calm ? "auto" : "smooth" });
  bar.classList.toggle("moved", left > 0);
}

async function start(name, byItself = false) {
  const mine = ++turn;
  const play = PLAYS[name];
  for (const button of $$("[data-play]")) button.setAttribute("aria-pressed", String(button.dataset.play === name));
  card.hidden = false;
  if (!calm) {
    card.innerHTML = '<div class="reading"><i></i><span><i></i><i></i></span></div>';
    field.classList.add("typing");
    // Pasted text comes at once, but seeing it arrive is what makes it clear.
    for (let letters = 0; letters <= play.link.length; letters += 2) {
      field.textContent = play.link.slice(0, letters + 1);
      await wait(14);
      if (mine !== turn) return;
    }
    setMode(play);
    await wait(700);
    if (mine !== turn) return;
    field.classList.remove("typing");
  }
  field.textContent = play.link;
  setMode(play);
  play.show();
  if (!byItself) return;
  await wait(1300);
  if (mine !== turn || touched) return;
  const button = $(".go", card);
  button.classList.add("pressed");
  await wait(170);
  button.classList.remove("pressed");
  button.click();
}

for (const button of $$("[data-play]")) button.addEventListener("click", () => start(button.dataset.play));
$("[data-clear]").addEventListener("click", () => {
  turn += 1;
  field.classList.remove("typing");
  field.textContent = "";
  card.hidden = true;
  for (const button of $$("[data-play]")) button.setAttribute("aria-pressed", "false");
});
if (calm) start("video");
else {
  setMode(PLAYS.video);
  showFilm(false);
  whenSeen(app, 0.35, () => touched || start("video", true));
}

/* ------------------------------------------------------- does it work with ...? */

const ask = $("#site");
const answer = $("[data-answer]");
const wall = $("[data-wall]");
const names = $$("li", wall).map((item) => ({ item, name: item.textContent, key: plain(item.textContent) }));
const usual = answer.textContent;
const NICKNAMES = {
  twitter: "x", insta: "instagram", ig: "instagram", fb: "facebook", facebok: "facebook", yt: "youtube", ytmusic: "youtubemusic", shorts: "youtubeshorts", reels: "facebookreels", tiktoc: "tiktok",
  snap: "snapchat", tg: "telegram", archiveorg: "internetarchive", nyt: "newyorktimes", f1: "formula1", yallakoora: "yallakora", elyoum7: "youm7", iheartradio: "iheart",
};
const LOCKED = ["Netflix", "Disney+", "Prime Video", "Amazon Prime", "Hulu", "Max", "HBO Max", "Peacock", "Paramount+", "Apple TV+", "Apple Music", "Spotify", "Tidal", "Deezer", "Crunchyroll", "Shahid"];
const TROUBLE = {
  "Sky News": "it only opens for a real browser", Newgrounds: "it only opens for a real browser", "C-SPAN": "it only opens for a real browser", IMDb: "it only opens for a real browser",
  "Khan Academy": "it only opens for a real browser", NBA: "it moved to a locked player. The NBA's YouTube channel works", UEFA: "it uses a player nobody has support for yet",
  Audiomack: "it changed its site, and the fix has not arrived yet", "Al Jazeera": "it could not be reached when it was tried", "Google Drive": "it gave no answer when it was tried",
};

function plain(words) {
  return words.toLowerCase().normalize("NFKD").replace(/[^a-z0-9+]/g, "");
}

function together(words) {
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

function say(strong, rest) {
  answer.replaceChildren(Object.assign(document.createElement("b"), { textContent: strong }), ` ${rest}`);
}

ask.addEventListener("input", () => {
  const typed = plain(ask.value.replace(/^https?:\/\/(www\.|m\.)?/, "").replace(/\.(com|net|org|tv|co|be).*$/, ""));
  const key = NICKNAMES[typed] ?? typed;
  const fits = (other) => (key.length < 3 ? other === key || (key.length === 2 && other.startsWith(key)) : other.includes(key));
  const hits = key ? names.filter(({ key: other }) => fits(other) || (key === "x" && other === "xphotos")) : [];
  wall.classList.toggle("searching", Boolean(key));
  for (const { item } of names) item.classList.remove("hit");
  hits.forEach(({ item }) => item.classList.add("hit"));
  const locked = key.length > 2 && LOCKED.find((name) => plain(name).startsWith(key));
  const trouble = key.length > 2 && Object.keys(TROUBLE).find((name) => plain(name).startsWith(key));
  if (!key) answer.textContent = usual;
  else if (hits.length && !(trouble && plain(trouble) === key)) say("Yes.", `${together(hits.slice(0, 5).map(({ name }) => name))} ${hits.length === 1 ? "was" : "were"} tried and worked.`);
  else if (locked) say("No.", `${locked} locks its files, and ClipDock doesn't break locks.`);
  else if (trouble) say("Not right now.", `${trouble}: ${TROUBLE[trouble]}.${hits.length ? ` ${together(hits.map(({ name }) => name))} works.` : ""}`);
  else if (key.length > 2) say("Maybe.", "It isn't on this list, but ClipDock knows more than a thousand sites. Paste a link and see.");
  else answer.textContent = usual;
});

if (!calm) {
  const examples = ["TikTok", "Instagram", "Netflix", "Reddit", "SoundCloud", "Facebook", "X", "YouTube"];
  let shown = 0;
  setInterval(() => {
    if (document.activeElement !== ask && !ask.value) ask.placeholder = examples[shown = (shown + 1) % examples.length];
  }, 2400);
}

/* ------------------------------------------------------- only the part you need */

const FRAMES = 64;
const SIDE = 8;
const cut = $("[data-cut]");
const reel = $("[data-reel]");
const screen = $("[data-screen]");
const chosen = $("[data-chosen]");
const ends = Object.fromEntries($$("[data-end]").map((end) => [end.dataset.end, end]));
const part = { from: 80, to: 165 };
let playing = part.from;
let held = false;

function frameAt(seconds) {
  const number = between(0, Math.round(seconds / FILM.length * (FRAMES - 1)), FRAMES - 1);
  return `${(number % SIDE) / (SIDE - 1) * 100}% ${Math.floor(number / SIDE) / (SIDE - 1) * 100}%`;
}

function look(seconds) {
  screen.style.backgroundPosition = frameAt(seconds);
  $("[data-now]").textContent = clock(seconds);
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
  $("[data-saves]").textContent = `${megabytes(282 * wide)} instead of 282 MB`;
}

function setEnd(name, seconds) {
  if (name === "from") part.from = between(0, seconds, part.to - 5);
  else part.to = between(part.from + 5, seconds, FILM.length);
  drawPart();
  look(part[name]);
}

for (const [name, end] of Object.entries(ends)) {
  end.addEventListener("pointerdown", (event) => {
    held = true;
    end.setPointerCapture(event.pointerId);
  });
  end.addEventListener("pointermove", (event) => {
    if (!end.hasPointerCapture(event.pointerId)) return;
    const area = reel.getBoundingClientRect();
    setEnd(name, (event.clientX - area.left) / area.width * FILM.length);
  });
  end.addEventListener("lostpointercapture", () => { held = false; playing = part.from; });
  end.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -30, PageUp: 30 }[event.key];
    if (!by) return;
    event.preventDefault();
    setEnd(name, part[name] + by);
  });
}

let grip = null;
chosen.addEventListener("pointerdown", (event) => {
  held = true;
  grip = { x: event.clientX, from: part.from, long: part.to - part.from };
  chosen.setPointerCapture(event.pointerId);
});
chosen.addEventListener("pointermove", (event) => {
  if (!grip) return;
  const moved = (event.clientX - grip.x) / reel.getBoundingClientRect().width * FILM.length;
  part.from = between(0, grip.from + moved, FILM.length - grip.long);
  part.to = part.from + grip.long;
  drawPart();
  look(part.from);
});
chosen.addEventListener("lostpointercapture", () => { grip = null; held = false; playing = part.from; });

drawPart();
look(part.from);
// All frames of the film are one picture of 800 KB, so it waits until it is nearly in view.
new IntersectionObserver((entries, watcher) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  watcher.disconnect();
  cut.classList.add("ready");
}, { rootMargin: "900px" }).observe(cut);
if (!calm) {
  let near = false;
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; }).observe(cut);
  setInterval(() => {
    if (!near || held) return;
    playing += FILM.length / FRAMES;
    if (playing >= part.to) playing = part.from;
    look(playing);
  }, 420);
}

/* -------------------------------------------------------------- stops, goes on */

const SIZE = 280;
const hold = $("[data-hold]");
const holdButton = $("[data-hold-button]");
let share = 0.43;
let state = "paused";
let before = 0;

function drawHold() {
  $("[data-fill]").style.transform = `scaleX(${share})`;
  $("[data-percent]").textContent = `${Math.floor(share * 100)}%`;
  $("[data-state]").textContent = { paused: "Paused", running: "Downloading", done: "Saved" }[state];
  $("[data-amount]").textContent = state === "done" ? `${SIZE} MB` : `${Math.round(share * SIZE)} MB of ${SIZE} MB`;
  hold.classList.toggle("stopped", state === "paused");
}

function setHold(wanted) {
  state = wanted;
  holdButton.innerHTML = icon(state === "running" ? "pause" : "play");
  holdButton.setAttribute("aria-label", { paused: "Go on", running: "Pause", done: "Once more" }[state]);
  before = performance.now();
  drawHold();
  if (state === "running") requestAnimationFrame(moveHold);
}

function moveHold(now) {
  if (state !== "running") return;
  share = Math.min(1, share + Math.max(0, now - before) / 9000);
  before = now;
  if (share >= 1) setHold("done");
  else {
    drawHold();
    requestAnimationFrame(moveHold);
  }
}

holdButton.addEventListener("click", () => {
  if (state === "done") share = 0;
  setHold(state === "running" ? "paused" : "running");
});
drawHold();
if (!calm) {
  whenSeen($(".big"), 0.6, () => {
    if (state !== "paused" || share !== 0.43) return;
    share = 0.12;
    setHold("running");
    const stopAt = () => {
      if (state !== "running") return;
      if (share >= 0.43) setHold("paused");
      else requestAnimationFrame(stopAt);
    };
    requestAnimationFrame(stopAt);
  });
}

/* -------------------------------------------------------------------- the film */

const video = $("[data-video]");
const startButton = $("[data-start]");
video.controls = false;

function playFilm() {
  startButton.hidden = true;
  video.controls = true;
  video.play().catch(() => {});
}

startButton.addEventListener("click", playFilm);
video.addEventListener("click", () => startButton.hidden || playFilm());
video.addEventListener("ended", () => {
  startButton.hidden = false;
  video.controls = false;
  video.load();
});
$(".plain[href='#film']").addEventListener("click", playFilm);
