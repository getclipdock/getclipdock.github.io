/* The working model of ClipDock, and the tour it gives by itself until somebody takes over. */

import { $, $$, between, calm, clock, icon, megabytes, narrow, wait, whileSeen } from "./tools.js";
import { sky } from "./sky.js";

const root = document.documentElement;
const stage = $(".stage");
const app = $("#app");
const field = $("[data-link]");
const card = $("[data-card]");
const rows = $("[data-rows]");
const word = $("[data-word]");

/* ------------------------------------------------------------------- the looks */

// Name, the two colours of its button, the sky it brings along, and the light that falls on the text.
const LOOKS = {
  system: ["Match Windows", "#f1f2f5", "#17191d", "night"],
  light: ["Light", "#f1f2f5", "#3a5bd0", "night"],
  dark: ["Dark", "#17191d", "#4260cf", "night"],
  midnight: ["Midnight", "#000000", "#ffffff", "midnight"],
  glass: ["Glass", "#dfe9ff", "#7fa8ee", "glass"],
  aurora: ["Aurora", "#06202b", "#34e5ac", "aurora"],
  dawn: ["Dawn", "#ffc9dc", "#c22a63", "dawn"],
  dusk: ["Dusk", "#43184f", "#ff8a65", "dusk"],
  paper: ["Paper", "#eae0cd", "#a03f22", "paper"],
  matcha: ["Matcha", "#d5e3c9", "#33693f", "matcha"],
  mocha: ["Mocha", "#1d1613", "#e3a869", "mocha"],
  pop: ["Pop", "#ffd23f", "#5b3df5", "pop"],
};
const LIGHTS = {
  night: "#b3c0ff", midnight: "#dfe6ff", glass: "#a9d6ff", aurora: "#8af0cb", dawn: "#ffbcc0", dusk: "#ffb29a", paper: "#f3d09c", matcha: "#c9e6ae", mocha: "#f4c391", pop: "#ffdf70",
};
const looks = $("[data-looks]");
const atNight = matchMedia("(prefers-color-scheme: dark)");
let worn = "dark";
let byHand = false;
let seen = true;

function paint() {
  // A look somebody picked stays for the whole page.  The tour gives the sky back.
  const name = seen || byHand ? LOOKS[worn][3] : "night";
  sky.wear(name);
  root.style.setProperty("--light", LIGHTS[name]);
}

function wear(id) {
  worn = id;
  app.dataset.look = id === "system" ? (atNight.matches ? "dark" : "light") : id === "glass" ? "glass-dark" : id;
  for (const button of $$("button", looks)) button.setAttribute("aria-pressed", String(button.dataset.id === id));
  $("output", looks).textContent = LOOKS[id][0];
  paint();
}

looks.innerHTML = "<output></output>" + Object.entries(LOOKS).map(([id, [name, first, second]]) => (
  `<button type="button" data-id="${id}" aria-label="${name}" title="${name}" style="--swatch:linear-gradient(135deg,${first} 50%,${second} 50%)"></button>`
)).join("");
looks.addEventListener("click", ({ target }) => {
  if (!target.dataset.id) return;
  byHand = true;
  dissolve(() => wear(target.dataset.id));
});
atNight.addEventListener("change", () => worn === "system" && wear("system"));

/* ------------------------------------------------------------- what can be tried */

const QUALITIES = [["2160p 60fps", 712], ["1440p 60fps", 336], ["1080p 60fps", 282], ["720p 60fps", 160], ["480p 30fps", 42]];
const FILM = { title: "Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film", picture: "img/bunny.webp", time: "10:35", length: 635, size: 282 };
const SONG = { title: "I Move On (Sintel's Song)", picture: "img/sintel.webp", time: "2:49", sizes: [[320, 6.8], [256, 5.4], [192, 4.1], [128, 2.7]] };
const PHOTOS = [3.6, 3.1, 3.9, 2.7, 2.9];
const LIST = [
  ["Big Buck Bunny", "9:56", 208], ["Sintel", "14:48", 311], ["Tears of Steel", "12:14", 257], ["Cosmos Laundromat - First Cycle", "12:10", 280], ["Glass Half", "3:13", 41],
  ["Caminandes 3: Llamigos", "2:30", 48], ["Spring", "7:44", 204], ["Agent 327: Operation Barbershop", "3:52", 62], ["Coffee Run", "3:05", 44],
];
const PLAYS = {
  video: { says: "video.", link: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", mode: "video", off: ["photos"], show: () => showFilm(false) },
  song: { says: "song.", link: "https://soundcloud.com/janmorgenstern/i-move-on-sintels-song", mode: "audio", off: ["video", "photos", "subtitles", "playlist"], show: showSong },
  photos: { says: "photos.", link: "https://www.instagram.com/p/orbit/", mode: "photos", off: ["video", "audio", "thumbnail", "subtitles"], show: showPhotos },
  playlist: { says: "playlist.", link: "https://www.youtube.com/playlist?list=PL6B3937A5D230E335", mode: "playlist", off: ["video", "audio", "photos", "thumbnail", "subtitles"], show: showList },
  part: { says: "clip.", link: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", mode: "video", off: ["photos"], show: () => showFilm(true) },
};
const folder = `<span class="soft">${icon("folder")}Downloads</span>`;
const options = `<span class="soft">${icon("options")}Options</span>`;
const go = (words) => `<button type="button" class="go">${icon("download")}<span>${words}</span></button>`;
const about = ({ picture, time, title }, line) => `<div class="about"><span class="pic" style="--pic:url(${picture})"><i>${time}</i></span><span><b>${title}</b><small>${line}</small></span></div>`;

function secondsOf(words) {
  const parts = words.trim().split(":").map(Number);
  return parts.some(Number.isNaN) ? null : parts.reduce((sum, part) => sum * 60 + part, 0);
}

function showFilm(part) {
  card.innerHTML = `${about(FILM, "YouTube · Blender")}
    ${part ? `<div class="acts"><span>Only save</span><input class="time" value="1:20" aria-label="From"><span>to</span><input class="time" value="2:45" aria-label="To"><small data-hint></small></div>` : ""}
    <div class="acts"><select aria-label="Quality"></select>${options}${folder}${go("Download")}</div>`;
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
    addJob({ ...FILM, time: part ? clock(share * FILM.length) : FILM.time, about: `YouTube · ${name.split(" ")[0]}${part ? ` · ${times[0].value} to ${times[1].value}` : ""}`, size: size * share });
  };
}

function showSong() {
  card.innerHTML = `${about(SONG, "SoundCloud · Jan Morgenstern")}
    <div class="acts"><select aria-label="Quality">${SONG.sizes.map(([rate, size]) => `<option>MP3 ${rate} kbps · ${size} MB</option>`).join("")}</select>${options}${folder}${go("Download")}</div>`;
  $(".go", card).onclick = () => {
    const [rate, size] = SONG.sizes[$("select", card).selectedIndex];
    addJob({ ...SONG, about: `SoundCloud · MP3 · ${rate} kbps`, size });
  };
}

function showPhotos() {
  const taken = PHOTOS.map((_, number) => number !== 1);
  card.innerHTML = `
    <div class="about"><span><b>Views from orbit</b><small>Instagram · NASA · 5 photos</small></span></div>
    <div class="sumline"><span data-count></span><span data-size></span></div>
    <div class="tiles">${PHOTOS.map((_, number) => `<button type="button" aria-label="Photo ${number + 1}" style="--pic:url(img/photo-${number + 1}.webp)"></button>`).join("")}</div>
    <div class="acts"><select aria-label="Format"><option>Original · JPG</option><option>PNG</option><option>JPG, up to 2048 pixels</option></select>${options}${folder}${go("")}</div>`;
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
    <div class="acts"><select aria-label="Quality"><option>Up to 1080p</option></select>${options}${folder}${go("")}</div>`;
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

/* --------------------------------------------------------------- the downloads */

let hasty = false;  // the tour has no time to lose

function countRunning() {
  $("[data-running]").textContent = $$(".row.busy", rows).length || "";
}

function addJob({ title, picture, time, about: line, size }) {
  const row = document.createElement("li");
  row.className = "row busy new";
  row.innerHTML = `
    <span class="pic" style="--pic:url(${picture})">${time ? `<i>${time}</i>` : ""}</span>
    <span class="what"><b>${title}</b><small></small><span class="track"><i></i></span></span>
    <span class="do"><button type="button" data-hold-row aria-label="Pause">${icon("pause")}</button><button type="button" data-drop aria-label="Remove">${icon("close")}</button></span>`;
  rows.prepend(row);
  while (rows.children.length > 5) rows.lastElementChild.remove();
  const words = $("small", row);
  const bar = $(".track i", row);
  const hold = $("[data-hold-row]", row);
  // The time runs faster here than in real life, so the speed that is shown stays a believable one.
  const seconds = hasty ? 1.3 : between(2.3, size / 95, 3.3);
  const usual = Math.min(size / seconds, 47);
  const TICK = 0.125;
  let done = 0;
  let running = true;

  const draw = (speed, left) => {
    const percent = `${Math.floor(done / size * 100)}%`;
    const part = `${percent} · ${megabytes(done)} of ${megabytes(size)}`;
    if (narrow.matches) words.textContent = running ? `${percent} · ${megabytes(done)}` : `Paused · ${percent}`;
    else words.textContent = running ? `${line} · ${part} · ${speed.toFixed(1)} MB/s · ${left} s left` : `${line} · Paused · ${part}`;
  };
  const advance = () => {
    if (!row.isConnected) {
      clearInterval(timer);
      return;
    }
    const now = performance.now();
    const mood = 1 + 0.16 * Math.sin(now / 420) + 0.07 * Math.sin(now / 97);
    if (running && !document.hidden) done = Math.min(size, done + size / seconds * mood * TICK);
    bar.style.transform = `scaleX(${done / size})`;
    draw(usual * mood, Math.max(1, Math.ceil((size - done) / size * seconds)));
    if (done < size) return;
    clearInterval(timer);
    row.classList.remove("busy");
    row.classList.add("saved");
    words.textContent = `${line} · ${megabytes(size)}`;
    $(".track", row).remove();
    $(".do", row).innerHTML = icon("play") + icon("folder") + icon("more");
    countRunning();
  };
  const timer = setInterval(advance, TICK * 1000);
  advance();
  hold.addEventListener("click", () => {
    running = !running;
    row.classList.toggle("paused", !running);
    hold.innerHTML = icon(running ? "pause" : "play");
    hold.setAttribute("aria-label", running ? "Pause" : "Go on");
  });
  $("[data-drop]", row).addEventListener("click", () => {
    row.remove();
    countRunning();
  });
  countRunning();
}

/* --------------------------------------------------------------- from link to card */

const words = new Map([[word.textContent.trim(), $("span", word)]]);
for (const { says } of Object.values(PLAYS)) {
  if (words.has(says)) continue;
  const one = Object.assign(document.createElement("span"), { textContent: says });
  word.append(one);
  words.set(says, one);
}
let said = $("span", word);
said.className = "here";

function say(text) {
  const next = words.get(text);
  if (next === said) return;
  for (const one of words.values()) if (one !== said) one.className = "";
  // Start below without being seen, so that every change goes the same way.
  void next.offsetWidth;
  said.className = "gone";
  next.className = "here";
  said = next;
}

/* The old window fades away over the new one.  Only one picture is drawn, and the graphics card does the rest. */
function dissolve(change) {
  if (calm || !seen) {
    change();
    return;
  }
  for (const old of $$(".ghost", app.parentElement)) old.remove();
  const ghost = app.cloneNode(true);
  ghost.removeAttribute("id");
  ghost.classList.add("ghost");
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  const picks = $$("select", app);
  $$("select", ghost).forEach((one, number) => { one.selectedIndex = picks[number].selectedIndex; });
  app.after(ghost);
  $(".modes", ghost).scrollLeft = $(".modes", app).scrollLeft;
  change();
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "cubic-bezier(.4, 0, .5, 1)", fill: "forwards" }).finished.then(() => ghost.remove(), () => ghost.remove());
}

function setMode(play) {
  for (const mode of $$("[data-mode]", app)) {
    mode.classList.toggle("on", mode.dataset.mode === play.mode);
    mode.classList.toggle("off", play.off.includes(mode.dataset.mode));
  }
  // On a phone the row is wider than the window, so bring the chosen one into view.
  const bar = $(".modes", app);
  const on = $(".on", bar);
  const left = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
  bar.scrollTo({ left, behavior: calm ? "auto" : "smooth" });
  bar.classList.toggle("moved", left > 0);
}

let turn = 0;

async function start(name, { byItself = false, look = "" } = {}) {
  const mine = ++turn;
  const play = PLAYS[name];
  for (const button of $$("[data-play]")) button.setAttribute("aria-pressed", String(button.dataset.play === name));
  say(play.says);
  dissolve(() => {
    if (look) wear(look);
    card.hidden = false;
    field.textContent = play.link;
    setMode(play);
    card.classList.remove("fresh");
    if (calm || byItself) play.show();
    else card.innerHTML = '<div class="reading"><i></i><span><i></i><i></i></span></div>';
  });
  if (calm) return;
  if (!byItself) {
    await wait(520);
    if (mine !== turn) return;
    play.show();
    card.classList.add("fresh");
    return;
  }
  await wait(850);
  if (mine !== turn || !guided) return;
  const button = $(".go", card);
  button.classList.add("pressed");
  await wait(140);
  button.classList.remove("pressed");
  hasty = true;
  button.click();
  hasty = false;
}

/* -------------------------------------------------------------------- the tour */

const KINDS = ["video", "song", "photos", "playlist", "part"];
const COATS = ["dark", "dusk", "aurora", "glass", "midnight"];
const STAY = 2.5;
let guided = !calm;

function stay(button) {
  button.style.setProperty("--stay", `${STAY}s`);
  button.classList.add("timed");
  return new Promise((done) => {
    let spent = 0;
    const timer = setInterval(() => {
      if (seen && !document.hidden) spent += 0.1;
      if (guided && spent < STAY) return;
      clearInterval(timer);
      button.classList.remove("timed");
      done();
    }, 100);
  });
}

async function giveTour() {
  for (let stop = 0; guided; stop += 1) {
    const name = KINDS[stop % KINDS.length];
    // The colours come along with every second word only, or the whole page would flicker.
    const look = stop % 2 ? "" : COATS[(stop / 2) % COATS.length];
    start(name, { byItself: true, look: byHand ? "" : look });
    await stay($(`[data-play=${name}]`));
  }
}

// Whoever presses something has taken over.
stage.addEventListener("pointerdown", () => { guided = false; });
stage.addEventListener("keydown", () => { guided = false; });

for (const button of $$("[data-play]")) button.addEventListener("click", () => start(button.dataset.play));
$("[data-clear]").addEventListener("click", () => {
  turn += 1;
  field.textContent = "";
  card.hidden = true;
  for (const button of $$("[data-play]")) button.setAttribute("aria-pressed", "false");
});

whileSeen(stage, (visible) => {
  seen = visible;
  paint();
});
wear("dark");
setMode(PLAYS.video);
showFilm(false);
if (!calm) wait(1200).then(giveTour);
