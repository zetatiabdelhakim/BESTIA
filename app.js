// app.js: the screens, the House and the match. The rules live in game.js, the games in duels.js.
import { ANIMALS, STRENGTHS, CRAZINESS, MISSIONS, SURPRISES, dealCards, valueOf, edge, learn, level } from "./game.js";
import { createDuel, raceTarget, catSize } from "./duels.js";
import { FIGURES, FIGURE_STRENGTHS, playFigure, playDuelScene } from "./figures.js";
import { watchFloor, holdButton, touchOrHold } from "./touch.js";
import { allowed, unlock, closeSound, play, vibrate, say, stillSaying, hush, setLanguage } from "./sound.js";

const LANGUAGES = { en: "English", fr: "Français", ar: "العربية" };
const AVATARS = ["lion", "wolf", "eagle", "fox", "owl", "panther", "bull", "horse", "gazelle", "falcon", "shark", "snake"];
const COLORS = ["emerald", "coral", "sapphire", "brass", "plum", "turquoise", "olive", "ivory"];
const LENGTHS = [7, 11, 15];
const RESTS = { short: 20, normal: 40, long: 60 };
const MOST_PLAYERS = 12, MOST_OFF = 3;

const $ = id => document.getElementById(id);
const pick = list => list[Math.floor(Math.random() * list.length)];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const icon = name => `<svg class="art" aria-hidden="true"><use href="#${name}"/></svg>`;
const cat = mood => $(`cat-${mood}`).innerHTML;

// ---------- What is saved ----------

const read = (name, otherwise) => {
  try { return { ...otherwise, ...JSON.parse(localStorage.getItem(name)) }; } catch { return otherwise; }
};
const write = (name, value) => {
  try { localStorage.setItem(name, JSON.stringify(value)); } catch { /* the game also works without storage */ }
};
const newHouse = () => ({ players: [], tonight: [null, null], belt: null, results: {} });
const firstLanguage = () => ["fr", "ar"].find(code => navigator.language.startsWith(code)) ?? "en";

let house = read("bestia.house", newHouse());
let settings = read("bestia.settings", {
  language: firstLanguage(),
  length: 11, craziness: "funny", rest: "normal", forfeits: true, voice: true, sound: true, vibration: true, quiet: false,
});
const saveHouse = () => write("bestia.house", house);
const saveSettings = () => write("bestia.settings", settings);
// The match that was closed before its end, if both players are still in the House.
const savedMatch = () => { const saved = read("bestia.match", {}); return saved.sides?.every(s => playerOf(s.id)) ? saved : null; };
const forgetMatch = () => write("bestia.match", {});

const playerOf = id => house.players.find(p => p.id === id);
const tonight = () => house.tonight.map(playerOf);
const pairOf = (a, b) => [a.id, b.id].sort().join("|");
const resultOf = (a, b) => {
  const result = house.results[pairOf(a, b)];
  return result && [result[a.id] ?? 0, result[b.id] ?? 0];
};
// Two players with the same color: the second one plays in ivory, or in brass if both are ivory.
function colorsOf([a, b]) {
  const second = b?.color === a?.color ? (a?.color === "ivory" ? "brass" : "ivory") : b?.color;
  return [a?.color, second];
}

// ---------- Words ----------

const texts = {};
const textAt = key => key.split(".").reduce((node, part) => node[part], texts[settings.language]);
const safe = value => String(value).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// t() is for the page, with every name and number isolated. spoken() is plain text, for labels.
const t = (key, values = {}) => textAt(key).replace(/\{(\w+)\}/g, (_, name) => `<bdi>${safe(values[name])}</bdi>`);
const spoken = (key, values = {}) => textAt(key).replace(/\{(\w+)\}/g, (_, name) => values[name]);
// live() can change its language while it is on the screen. lineOf() picks one line of a list, and gives its key.
const live = (key, values = {}) => `<span data-text="${key}" data-values="${safe(JSON.stringify(values))}">${t(key, values)}</span>`;
const lineOf = key => `${key}.${Math.floor(Math.random() * textAt(key).length)}`;
const label = (key, values) => `aria-label="${safe(spoken(key, values))}"`;

function showTexts(root = document) {
  for (const node of root.querySelectorAll("[data-text]")) node.innerHTML = t(node.dataset.text, JSON.parse(node.dataset.values ?? "{}"));
  for (const node of root.querySelectorAll("[data-label]")) node.setAttribute("aria-label", spoken(node.dataset.label));
}
function useLanguage(code) {
  settings.language = code;
  document.documentElement.lang = code;
  document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
  setLanguage(code);
  showTexts();
  showHome();
}

// ---------- Seals ----------

const seal = (player, color = player.color) => `
  <span class="seal" style="--c: var(--${color})">${icon(player.avatar)}${house.belt === player.id ? `<svg class="belt" viewBox="0 0 120 40"><use href="#belt"/></svg>` : ""}</span>`;
const emptySeal = `<span class="seal empty"><svg class="art" viewBox="0 0 100 100"><path d="M50 30v40M30 50h40"/></svg></span>`;

// A seal travels above everything from one place to another, and arrives with weight.
async function fly(html, from, target) {
  const to = target.getBoundingClientRect();
  if (calm() || !from.width) return;
  const flyer = document.createElement("div");
  flyer.className = "flyer";
  flyer.innerHTML = html;
  Object.assign(flyer.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  if (flyer.showPopover !== undefined) flyer.popover = "manual";
  document.body.append(flyer);
  flyer.showPopover?.();
  target.style.visibility = "hidden";
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;
  await flyer.animate([{ transform: start }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.3, .9, .3, 1.08)" }).finished;
  target.style.visibility = "";
  flyer.remove();
  play("press");
}

// ---------- Home ----------

let openSlot = 0;

function showHome() {
  const players = tonight(), colors = colorsOf(players);
  for (const slot of [0, 1]) {
    const button = document.querySelector(`.player[data-slot="${slot}"]`), player = players[slot];
    button.innerHTML = player ? `${seal(player, colors[slot])}<span class="name" dir="auto">${safe(player.name)}</span>` : emptySeal;
    button.setAttribute("aria-label", player ? spoken("home.change", player) : spoken("home.choose"));
  }
  const [a, b] = players, result = a && b && resultOf(a, b), [x, y] = result || [0, 0];
  $("versus").innerHTML = a && b ? `<bdi dir="${document.dir}">${x} – ${y}</bdi>` : "";
  $("versus").setAttribute("aria-label", a && b ? spoken("home.score", { a: a.name, x, y, b: b.name }) : "");
  $("story").innerHTML = a && b && !result ? t("home.never") : "";
  showLengths();
}
// Each duel takes about 50 seconds, and then comes the rest.
const minutesOf = length => Math.round(4.5 + length * (50 + RESTS[settings.rest]) / 60);

function showLengths() {
  $("lengths").innerHTML = `<legend class="unseen">${t("home.lengths")}</legend>` + LENGTHS.map(n =>
    `<label><input type="radio" name="length" value="${n}" ${n === settings.length ? "checked" : ""}><span>${n}</span></label>`).join("");
  $("estimate").innerHTML = t(`home.length.${settings.length}`, { minutes: minutesOf(settings.length) });
}

// He opens one eye. The small pause before it is the joke.
let poking = false;
async function pokeCat() {
  if (poking) return;
  poking = true;
  const drawing = $("home-cat").querySelector(".cat");
  const line = lineOf("cat.poked");
  await sleep(550);
  drawing.classList.add("peeking");
  await sleep(350);
  if (!match) { // he says nothing over a match that has just begun
    $("story").innerHTML = t(line);
    say(line);
  }
  await sleep(2600);
  drawing.classList.remove("peeking");
  await sleep(500);
  poking = false;
  showHome();
}
const sleep = ms => new Promise(done => setTimeout(done, ms));

function openHouse(slot) {
  openSlot = slot;
  if (!house.players.length) return openForm();
  showHouse();
  $("house").showModal();
}

// ---------- The House ----------

let managing = false;

function showHouse() {
  const here = house.tonight[openSlot];
  $("house").innerHTML = `
    ${headOf("house.title")}
    <p class="hint">${t(managing ? "house.manage" : "house.hint")}</p>
    <div class="seals">
      ${house.players.map(p => `<button class="member ${!managing && p.id === here ? "chosen" : ""}" data-id="${p.id}" aria-label="${safe(p.name)}">
        ${seal(p)}<span class="name" dir="auto">${safe(p.name)}</span></button>`).join("")}
      ${house.players.length < MOST_PLAYERS ? `<button class="member add" ${label("house.add")}>${emptySeal}</button>` : ""}
    </div>`;
  for (const button of $("house").querySelectorAll("[data-id]")) {
    const { id } = button.dataset;
    touchOrHold(button, { touch: () => managing ? openPerson(id) : choosePlayer(id, button), hold: () => openPerson(id) });
  }
  $("house").querySelector(".add")?.addEventListener("click", () => openForm());
  watchClose($("house"));
}

function choosePlayer(id, button) {
  const from = button?.querySelector(".seal").getBoundingClientRect();
  const homes = [0, 1].map(slot => document.querySelector(`.player[data-slot="${slot}"] .seal`).getBoundingClientRect());
  const other = 1 - openSlot, old = house.tonight[openSlot], swap = id === house.tonight[other];
  if (swap) house.tonight.reverse();
  else house.tonight[openSlot] = id;
  saveHouse();
  showHome();
  $("house").close();
  if (id === old) return;
  const place = slot => document.querySelector(`.player[data-slot="${slot}"] .seal`);
  fly(place(openSlot).outerHTML, swap ? homes[other] : from ?? homes[openSlot], place(openSlot));
  if (swap && old) fly(place(other).outerHTML, homes[openSlot], place(other));
  else if (old && from) flyBack(playerOf(old), homes[openSlot], from);
}
// The old seal goes back to the velvet while the sheet closes.
function flyBack(player, from, to) {
  if (calm()) return;
  const flyer = document.createElement("div");
  flyer.className = "flyer";
  flyer.innerHTML = seal(player);
  Object.assign(flyer.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(flyer);
  const end = `translate(${to.left - from.left}px, ${innerHeight - from.top}px) scale(${to.width / from.width})`;
  flyer.animate([{ transform: "none", opacity: 1 }, { transform: end, opacity: 0.2 }], { duration: 480, easing: "cubic-bezier(.5, 0, .8, .5)" })
    .finished.then(() => flyer.remove());
}

// ---------- A player's page ----------

function openPerson(id) {
  const p = playerOf(id), others = house.players.filter(o => o !== p && resultOf(p, o));
  $("person").innerHTML = `
    ${headOf()}
    <div class="portrait">${seal(p)}<h2><bdi>${safe(p.name)}</bdi></h2>${house.belt === id ? `<p class="holder">${t("person.holder")}</p>` : ""}</div>
    <dl class="numbers"><div><dt>${t("person.wins")}</dt><dd>${p.wins}</dd></div><div><dt>${t("person.belts")}</dt><dd>${p.belts}</dd></div></dl>
    <h3>${t("person.animals")}</h3>
    <ul class="rows">${Object.keys(ANIMALS).map(a => `<li class="${p.strength[a]}">${icon(a)}<span>${t(`animals.${a}`)}</span><small>${t(`strengths.${p.strength[a]}`)}</small><b>${t("person.level", { n: level(p.xp[a] ?? 0) })}</b></li>`).join("")}</ul>
    <h3>${t("person.results")}</h3>
    ${others.length ? `<ul class="rows">${others.map(o => { const [x, y] = resultOf(p, o); return `<li>${seal(o)}<span><bdi>${safe(o.name)}</bdi></span><b><bdi>${x} – ${y}</bdi></b></li>`; }).join("")}</ul>` : `<p class="hint">${t("person.noResults")}</p>`}
    <div class="actions"><button class="second" id="change">${t("person.change")}</button><button class="quiet" id="remove">${t("person.remove")}</button></div>`;
  watchClose($("person"));
  $("change").onclick = () => openForm(p);
  $("remove").onclick = () => removePlayer(p);
  if (!$("person").open) $("person").showModal();
}

async function removePlayer(p) {
  if (!await ask(t("person.removeAsk", p), [["person.remove", true], ["words.cancel", false]])) return;
  house.players = house.players.filter(o => o !== p);
  house.tonight = house.tonight.map(id => id === p.id ? null : id);
  if (house.belt === p.id) house.belt = null;
  for (const pair of Object.keys(house.results)) if (pair.split("|").includes(p.id)) delete house.results[pair];
  saveHouse();
  $("person").close();
  refresh();
}
// Shows again whatever is open under a page that has just changed something.
function refresh() {
  showHome();
  if ($("house").open) house.players.length ? showHouse() : $("house").close();
  if ($("settings").open) showSettings();
}

// ---------- Adding or changing a player ----------

const choice = (name, value, text, checked, more = "") =>
  `<label class="choice"><input type="radio" name="${name}" value="${value}" ${checked ? "checked" : ""} ${more}><span>${text}</span></label>`;

function openForm(player) {
  const taken = house.players.filter(p => p !== player).map(p => p.avatar), used = house.players.map(p => p.color);
  const now = player ?? {
    name: "", avatar: AVATARS.find(a => !taken.includes(a)), color: COLORS.find(c => !used.includes(c)) ?? COLORS[house.players.length % 8],
    strength: Object.fromEntries(Object.keys(ANIMALS).map(a => [a, "normal"])),
  };
  const values = Object.values(now.strength), same = values.every(s => s === values[0]) ? values[0] : null;
  $("form").innerHTML = `
    ${headOf(player ? "form.edit" : "form.new", player)}
    <form novalidate>
      <label class="field"><span>${t("form.name")}</span><input name="name" maxlength="14" dir="auto" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${safe(now.name)}"></label>
      <fieldset class="avatars"><legend>${t("form.avatar")}</legend>${AVATARS.map(a =>
        `<label ${taken.includes(a) ? `title="${safe(spoken("form.taken", { avatar: textAt(`avatars.${a}`) }))}"` : ""}><input type="radio" name="avatar" value="${a}" aria-label="${safe(textAt(`avatars.${a}`))}" ${a === now.avatar ? "checked" : ""} ${taken.includes(a) ? "disabled" : ""}><span class="seal">${icon(a)}</span></label>`).join("")}
        <button type="button" class="no-cat" ${label("home.cat")}>${cat("asleep")}</button></fieldset>
      <fieldset class="colors"><legend>${t("form.color")}</legend>${COLORS.map(c =>
        `<label style="--c: var(--${c})"><input type="radio" name="color" value="${c}" aria-label="${safe(textAt(`colors.${c}`))}" ${c === now.color ? "checked" : ""}><span></span></label>`).join("")}</fieldset>
      <fieldset class="segments"><legend>${t("form.strength")}</legend>${FIGURE_STRENGTHS.map(s => choice("all", s, t(`strengths.${s}`), s === same)).join("")}</fieldset>
      <details ${same ? "" : "open"}><summary>${t("form.adjust")}</summary>${Object.keys(ANIMALS).map(a =>
        `<fieldset class="segments small"><legend>${t(`animals.${a}`)}</legend>${STRENGTHS.map(s => choice(a, s, t(`strengths.${s}`), s === now.strength[a])).join("")}</fieldset>`).join("")}</details>
      <p class="cat-says" id="form-says" role="status"></p>
      <button class="main">${t("words.save")}</button>
    </form>`;
  watchClose($("form"));
  const form = $("form").querySelector("form");
  const tint = () => form.style.setProperty("--c", `var(--${form.color.value})`);
  tint();
  form.querySelector(".no-cat").onclick = () => formSays("form.catRefuses");
  form.onchange = event => {
    tint();
    const { name, value } = event.target;
    if (name === "all") for (const a of Object.keys(ANIMALS)) form[a].value = value;
    else if (value === "off" && offIn(form) > MOST_OFF) { form[name].value = "easy"; formSays("form.limit"); }
    // The strength for all is chosen only while all the animals have it.
    for (const all of form.all) all.checked = Object.keys(ANIMALS).every(a => form[a].value === all.value);
  };
  form.onsubmit = event => { event.preventDefault(); saveForm(form, player); };
  if (!$("form").open) $("form").showModal();
  if (!player) form.name.focus?.();
}
const offIn = form => Object.keys(ANIMALS).filter(a => form[a].value === "off").length;
function formSays(key) {
  $("form-says").innerHTML = t(key);
  $("form-says").scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  say(key);
}

function saveForm(form, player) {
  const name = form.elements.name.value.trim();
  if (!name) { formSays("form.noName"); return form.elements.name.focus(); }
  const strength = Object.fromEntries(Object.keys(ANIMALS).map(a => [a, form[a].value]));
  const chosen = { name, avatar: form.avatar.value, color: form.color.value, strength };
  if (player) Object.assign(player, chosen);
  else {
    const id = `p${Math.max(0, ...house.players.map(p => Number(p.id.slice(1)))) + 1}`;
    player = { id, ...chosen, wins: 0, belts: 0, rating: {}, xp: {} };
    house.players.push(player);
    navigator.storage?.persist?.();
    // A new player sits down at once, unless the House was opened from Settings.
    if (!managing) house.tonight[openSlot] = id;
    if (!managing && $("house").open) $("house").close();
  }
  saveHouse();
  $("form").close();
  refresh();
  if ($("person").open) openPerson(player.id);
}

// ---------- Pages and questions ----------

const headOf = (title, values) => `<header class="head">${title ? `<h2>${t(title, values)}</h2>` : "<span></span>"}
  <button class="close" ${label("words.close")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>`;
function watchClose(dialog) { dialog.querySelector(".close").onclick = () => dialog.close(); }

// The cat asks, the buttons answer. Resolves with the value of the button, or undefined.
function ask(html, buttons, mood = "bored") {
  const note = $("note");
  note.innerHTML = `<div class="note-cat">${cat(mood)}</div><p>${html}</p><div class="actions">${buttons.map(([key], i) => `<button class="${i ? "quiet" : "main"}">${t(key)}</button>`).join("")}</div>`;
  note.showModal();
  return new Promise(done => {
    let answer;
    note.querySelectorAll("button").forEach((button, i) => { button.onclick = () => { answer = buttons[i][1]; note.close(); }; });
    note.addEventListener("close", () => done(answer), { once: true });
  });
}

function showSettings() {
  const toggle = (name, more = "") => `<label class="toggle"><span>${t(`settings.${name}`)}${more ? `<small>${more}</small>` : ""}</span><input type="checkbox" role="switch" name="${name}" ${settings[name] ? "checked" : ""}></label>`;
  $("settings").innerHTML = `
    ${headOf("settings.title")}
    <form>
      ${match ? "" : `<button type="button" class="row" id="open-house"><span>${t("settings.house")}</span><small>${t("settings.houseCount", { n: house.players.length })}</small></button>`}
      <fieldset class="segments"><legend>${t("settings.language")}</legend>${Object.entries(LANGUAGES).map(([code, name]) => choice("language", code, `<bdi lang="${code}">${name}</bdi>`, code === settings.language)).join("")}</fieldset>
      <fieldset class="segments"><legend>${t("settings.craziness")}</legend>${Object.keys(CRAZINESS).map(c => choice("craziness", c, t(`settings.crazinesses.${c}`), c === settings.craziness)).join("")}</fieldset>
      <fieldset class="segments"><legend>${t("settings.rest")}</legend>${Object.keys(RESTS).map(r => choice("rest", r, t(`settings.rests.${r}`), r === settings.rest)).join("")}</fieldset>
      ${toggle("forfeits", t("settings.forfeitsMore"))}
      ${toggle("voice")}
      ${toggle("sound")}
      ${navigator.vibrate ? toggle("vibration") : ""}
      ${toggle("quiet", t("settings.quietMore"))}
    </form>
    ${match ? "" : `<button class="quiet erase" id="erase">${t("settings.erase")}</button>`}`;
  watchClose($("settings"));
  if (!match) { // the players of a match stay as they are until the end
    $("open-house").onclick = () => { managing = true; showHouse(); $("house").showModal(); };
    $("erase").onclick = eraseAll;
  }
  $("settings").querySelector("form").onchange = ({ target }) => {
    settings[target.name] = target.type === "checkbox" ? target.checked : target.value;
    saveSettings();
    useSettings();
    if (target.name === "language") { useLanguage(target.value); showSettings(); $("settings").querySelector(`[value="${target.value}"]`).focus(); }
    if (target.name === "voice") say("cat.poked.3"); // an example at once
    showHome();
  };
}
const useSettings = () => { for (const name in allowed) allowed[name] = settings[name]; };

async function eraseAll() {
  if (!await ask(t("settings.eraseAsk"), [["words.yes", true], ["words.no", false]])) return;
  if (!await ask(t("settings.eraseSure"), [["settings.eraseYes", true], ["words.cancel", false]], "awake")) return;
  house = newHouse();
  saveHouse();
  forgetMatch();
  refresh();
}

// Everything is explained here. During a match, the page opens on the game that is being played.
const chapter = (id, body) => `<section id="rules-${id}"><h3>${t(`rules.${id}.title`)}</h3>${body}</section>`;
const point = ({ name, text }) => `<li><b>${safe(name)}</b><p>${withNumbers(text)}</p></li>`;
const withNumbers = text => safe(text).replace(/\d+([.,]\d+)?/g, "<bdi>$&</bdi>");
const GAMES_TOLD = ["mouse", "toy", "hot", "land", "echo", "stay", "paw", "race", "tug", "clock", "prove", "zoo"];

const gameTold = (game, open) => `
  <details name="game" ${open ? "open" : ""}><summary><svg class="sketch" viewBox="0 0 60 92" aria-hidden="true"><use href="#sketch-${game}"/></svg><span><b>${t(`games.${game}`)}</b><small>${withNumbers(textAt(`howToWin.${game}`))}</small></span></summary>
    <dl>${["do", "win", "careful"].map(part => `<dt>${t(`rules.words.${part}`)}</dt><dd>${withNumbers(textAt(`rules.games.${game}.${part}`))}</dd>`).join("")}</dl></details>`;
const cardTold = () => `
  <div class="card-told"><span class="face front">${icon("frog")}<b>${t("games.race")}</b><small>${t("animals.frog")}</small><em>${SCRATCHES}${t("surprises.freeze")}</em></span>
    <ul class="told">${["animal", "game", "surprise"].map(part => `<li>${withNumbers(textAt(`rules.card.${part}`))}</li>`).join("")}</ul></div>`;

function showRules(now) {
  $("rules").innerHTML = `
    ${headOf("rules.title")}
    <div class="scene"></div>
    <ol class="rules">${textAt("rules.list").map(rule => `<li><span>${withNumbers(rule)}</span></li>`).join("")}</ol>
    <nav class="chapters">${["match", "card", "screen", "games", "surprises", "secrets"].map(id => `<button data-go="${id}">${t(`rules.${id}.title`)}</button>`).join("")}<button data-go="animals">${t("rules.animals")}</button></nav>
    ${chapter("match", `<ol class="rules steps">${textAt("rules.match.steps").map(point).join("")}</ol>`)}
    ${chapter("card", cardTold())}
    ${chapter("screen", `<ul class="told">${textAt("rules.screen.items").map(point).join("")}</ul>`)}
    ${chapter("games", `<p class="hint">${t("rules.games.hint")}</p>${GAMES_TOLD.map(game => gameTold(game, game === now?.name)).join("")}`)}
    ${chapter("surprises", `<p>${t("rules.surprises.intro")}</p><ul class="told">${Object.keys(SURPRISES).map(s => `<li><b>${SCRATCHES} ${t(`surprises.${s}`)}</b><p>${withNumbers(textAt(`rules.surprises.${s}`))}</p></li>`).join("")}</ul>`)}
    ${chapter("secrets", `<ul class="told">${textAt("rules.secrets.items").map(point).join("")}<li><b>${t("rules.secrets.missions")}</b><p>${t("rules.secrets.missionsHint")}</p><ul class="missions">${Object.keys(MISSIONS).map(m => `<li>${t(`missions.${m}`)}</li>`).join("")}</ul></li></ul>`)}
    <section id="rules-animals"><h3>${t("rules.animals")}</h3>
      <fieldset class="segments by-three">${Object.keys(FIGURES).map((a, i) => choice("animal", a, t(`animals.${a}`), !i)).join("")}</fieldset>
      <p class="how"></p><div class="three"></div></section>`;
  watchClose($("rules"));
  playDuelScene($("rules").querySelector(".scene"), "frog");
  $("rules").querySelector(".scene").insertAdjacentHTML("beforeend", cat("bored"));
  for (const button of $("rules").querySelectorAll("[data-go]")) button.onclick = () => $(`rules-${button.dataset.go}`).scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  const three = $("rules").querySelector(".three");
  const show = animal => {
    const [, , width, height] = FIGURES[animal].box;
    three.classList.toggle("wide", width > height);
    $("rules").querySelector(".how").innerHTML = `${t(`rules.how.${ANIMALS[animal].type === "hold" ? "stay" : "move"}`)} ${withNumbers(textAt(`rules.how.${animal}`))}`;
    three.innerHTML = FIGURE_STRENGTHS.map(s => `<figure><div></div><figcaption><b>${t(`strengths.${s}`)}</b> ${t(`positions.${animal}.${positionOf(animal, s)}`)}</figcaption></figure>`).join("");
    three.querySelectorAll("div").forEach((box, i) => playFigure(box, animal, figureOf(animal, FIGURE_STRENGTHS[i])));
  };
  $("rules").querySelector("fieldset").onchange = event => show(event.target.value);
  show(now?.animal ?? Object.keys(FIGURES)[0]);
  if (now?.animal) $("rules").querySelector(`[name="animal"][value="${now.animal}"]`).checked = true;
}
// "Quiet for the neighbors": the Beast Frog has no jump.
const isQuietFrog = (animal, strength) => settings.quiet && animal === "frog" && strength === "beast";
const positionOf = (animal, strength) => isQuietFrog(animal, strength) ? "quiet" : strength;
const figureOf = (animal, strength) => isQuietFrog(animal, strength) ? "normal" : strength;

// ---------- The match: time and fingers ----------

const LEFT = Symbol("the players went home");
const arena = $("arena");
let match = null, fingers = [0, 0], onTouch = null, onFingers = null;

const floor = watchFloor(arena, {
  onTouch: (side, point) => { if (match && !match.paused) onTouch?.(side, point); },
  onChange: count => { fingers = count; onFingers?.(); },
});

// Every wait of the match stops when the players go home.
const untilLeft = start => new Promise((done, stop) => {
  match.left.addEventListener("abort", () => stop(LEFT), { once: true });
  start(done);
});
// Calls job(seconds) at each frame, except during a pause, until it returns true.
const frames = job => untilLeft(done => {
  const { left } = match;
  let before = performance.now();
  requestAnimationFrame(function frame(now) {
    if (match?.left !== left || left.aborted) return;
    const seconds = Math.min(0.1, (now - before) / 1000);
    before = now;
    if (!match.paused && job(seconds)) return done();
    requestAnimationFrame(frame);
  });
});
const wait = seconds => frames(passed => (seconds -= passed) <= 0);
// The cat speaks slowly. He says it, and the match goes on only after his last pause. `least` is for a match without his voice.
const tell = (least, ...steps) => wait(Math.max(least, say(...steps)));
const bothTouching = () => frames(() => fingers[0] && fingers[1]);

// ---------- The match: the floor ----------

const HALVES = [0, 1];
const half = side => arena.querySelector(`.half[data-side="${side}"]`);
const inHalf = (side, selector) => half(side).querySelector(selector);

// Each screen of the match draws its two halves, each one turned toward its player.
// Each half keeps the animal of its player in the corner, because the voice calls players by it.
function setStage(name, content, middle = "") {
  arena.className = `arena ${name}`;
  arena.innerHTML = HALVES.map(side => `<section class="half ${side ? "top" : "bottom"}" data-side="${side}" style="--c: var(--${match.sides[side].color})">
      <div class="tide"></div><div class="content">${content(side)}</div><div class="call" aria-live="assertive"></div><span class="emblem">${icon(match.sides[side].player.avatar)}</span></section>`).join("")
    + `<div class="middle">${middle}</div>
       <button class="pause" data-control ${label("match.pause")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg></button>`;
  holdButton(arena.querySelector(".pause"), 0.5, pause);
  onTouch = null;
  onFingers = null;
}

const EYES = `<div class="eyes">${`<i class="eye"><i class="iris"></i><i class="pupil"></i><i class="lid upper"></i><i class="lid lower"></i></i>`.repeat(2)}</div>`;
let looking;
function look(side, seconds = 0) {
  const eyes = arena.querySelector(".eyes");
  if (eyes) eyes.dataset.look = side;
  clearTimeout(looking);
  if (seconds) looking = setTimeout(() => match && look(match.favorite), seconds * 1000);
}
function wakeUp(seconds = 1.2) {
  const eyes = arena.querySelector(".eyes");
  eyes?.classList.add("awake");
  setTimeout(() => eyes?.classList.remove("awake"), seconds * 1000);
}
function tapTail(strong) {
  const tail = arena.querySelector(".middle .tail");
  tail?.animate([{ transform: "rotate(0)" }, { transform: `rotate(${strong ? -34 : -13}deg)`, offset: 0.55, easing: "ease-in" }, { transform: "rotate(0)" }], strong ? 420 : 260);
}

// A soft paw mark on the velvet, in the color of the player.
// Each half has six, used in turn, so wild tapping never adds anything to the page.
const PAWS = `<i class="mark"></i>`.repeat(6);
let paws = 0;
function leaveMark(side, { x, y }) {
  const mark = half(side).querySelectorAll(".mark")[paws++ % 6];
  for (const old of mark.getAnimations()) old.cancel();
  mark.style.translate = `${x}px ${y}px`;
  mark.animate([{ opacity: 0.95, transform: "scale(.92)" }, { opacity: 0, transform: "scale(1.06)" }], { duration: 1100, easing: "ease-out" });
}
const pop = (node, size = 1.18) => node.animate([{ transform: `scale(${size})` }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(.2, .8, .3, 1)" });
const shake = node => node.animate([{ transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 180);

// Very large words on both sides, for a call that nobody may miss.
function call(html, seconds = 1.3) {
  for (const node of arena.querySelectorAll(".call")) {
    node.innerHTML = `<span>${html}</span>`;
    const words = node.firstChild;
    if (seconds) words.animate([{ opacity: 0, transform: "scale(1.25)" }, { opacity: 1, transform: "scale(1)", offset: 0.12 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: seconds * 1000, fill: "forwards" })
      .finished.then(() => words.remove(), () => {});
  }
}
// The same words, called and spoken.
function announce(key, seconds, values, ...lines) {
  call(live(`match.${key}`, values), seconds);
  return say(...(lines.length ? lines : [`say.${key}`]));
}

// ---------- The match: from one duel to the next ----------

const STAYING = Object.keys(ANIMALS).filter(a => ANIMALS[a].type === "hold");
const nameOf = side => match.sides[side].player.name;
// The voice can't know the names, so it calls each player by the animal of the seal: "The Lion wins."
const called = (line, side) => `say.${line}.${match.sides[side].player.avatar}`;
// For the funny fact at the end.
const count = (side, what) => { const { counted } = match.sides[side]; counted[what] = (counted[what] ?? 0) + 1; };

// "Quiet for the neighbors": the Cheetah is off for everyone.
const playersNow = () => match.sides.map(({ player }) => settings.quiet ? { ...player, strength: { ...player.strength, cheetah: "off" } } : player);
const forBoth = animals => animals.filter(a => playersNow().every(p => p.strength[a] !== "off"));
const strengthOf = (side, animal) => match.sides[side].player.strength[animal];
const helpOf = (side, animal) => Math.max(0, edge(match.sides[side].player, match.sides[1 - side].player, animal));
const othersThan = animal => forBoth(STAYING).filter(a => a !== animal);
// The final needs at least one animal: when nobody stays, the ones that move with a free hand replace them.
function zooAnimals() {
  const staying = forBoth(["bear", "hen", "crocodile", "starfish"]);
  return staying.length ? staying : forBoth(["flamingo", "turtle", "frog"]);
}

async function startMatch() {
  if (!navigator.maxTouchPoints) return ask(t("home.computer"), [["words.close"]]);
  const saved = await offerToContinue();
  if (saved === undefined) return;
  const players = tonight();
  if (!saved && !players.every(Boolean)) return ask(t("home.needTwo"), [["home.choose", 1]]).then(yes => yes && openHouse(players.findIndex(p => !p)));
  if (isFirstOfTheEvening() && !await ask(t("match.floor"), [["match.floorDone", true]], "awake")) return;
  enterMatch(saved ? takeBack(saved) : newMatch(players));
}
const fillScreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {}); };
async function enterMatch(beginning) {
  fillScreen();
  const leaving = new AbortController();
  match = { ...beginning, told: new Set(), favorite: 0, paused: false, left: leaving.signal, leave: () => leaving.abort() };
  $("home").hidden = true;
  arena.hidden = false;
  history.pushState({ match: true }, "");
  keepAwake();
  try {
    while (await playMatch()) Object.assign(match, newMatch(match.sides.map(s => s.player))); // as long as they want to play again
  } catch (reason) {
    if (reason !== LEFT) throw reason;
  } finally {
    goHome();
  }
}
function isFirstOfTheEvening() {
  const now = Date.now(), last = settings.lastEvening ?? 0;
  settings.lastEvening = now;
  saveSettings();
  return now - last > 6 * 3600 * 1000;
}

function newMatch(players) {
  const missions = dealMissions(players), colors = colorsOf(players);
  const sides = players.map((player, i) => ({ player, color: colors[i], mission: missions[i], score: 0, revenge: true, counted: {}, xp: { ...player.xp } }));
  return { sides, chooser: pick(sides), history: [], number: 1, total: settings.length, again: null, step: "duels" };
}
// The steps are saved, so a closed match continues where it stopped: the duels, the missions, then the winner.
async function playMatch() {
  saveMatch();
  if (match.step === "duels") {
    await readMissions();
    while (match.number < match.total) await playRound();
    await playFinal();
  }
  await revealMissions();
  if (match.sides[0].score === match.sides[1].score) await playLastPaw();
  const winner = match.sides[0].score > match.sides[1].score ? 0 : 1, belt = finishMatch(match.sides[winner].player, match.sides[1 - winner].player);
  await crown(winner, belt);
  if (settings.forfeits) await payForfeit(winner);
  for (const side of HALVES) await offerHarder(side);
  return showResult(winner);
}
async function playRound() {
  if (!match.again) {
    const card = await chooseCard();
    await getReady(card);
    if (await playAndJudge(card, valueOf(match.number, match.total), true)) match.again = card;
    saveMatch();
  }
  if (match.again) {
    await rest(15);
    await playAndJudge(match.again, 2);
  }
  await rest(RESTS[settings.rest], true);
}
// Resolves with true if the loser asks for a Revenge.
async function playAndJudge(card, points, revenge = false) {
  match.favorite = pick(HALVES);
  const duel = await playDuel(card);
  remember(duel, card, points);
  return showVerdict(duel, points, revenge && match.chooser.revenge);
}
// Everything is saved right after the duel. The loser chooses the next one.
function remember(duel, card, points) {
  const winner = match.sides[duel.result.winner], loser = match.sides[1 - duel.result.winner];
  winner.score += points;
  match.chooser = loser;
  match.history.push({ ...card, winner: winner.player.id });
  if (card.game === "zoo") match.step = "missions";
  else {
    learn(winner.player, loser.player, card.animal);
    for (const [{ player }, xp] of [[winner, 2], [loser, 1]]) player.xp[card.animal] = (player.xp[card.animal] ?? 0) + xp;
    if (match.again) match.again = null; // a Revenge doesn't change the numbering
    else match.number++;
  }
  saveHouse();
  saveMatch();
}
// Moves the belt if it must, and tells what happened to it. There is only one in the House.
function finishMatch(winner, loser) {
  const pair = house.results[pairOf(winner, loser)] ??= {};
  pair[winner.id] = (pair[winner.id] ?? 0) + 1;
  winner.wins++;
  const holder = playerOf(house.belt), taken = !holder || holder === loser;
  if (taken) {
    house.belt = winner.id;
    winner.belts++;
  }
  saveHouse();
  forgetMatch();
  return taken ? "takes" : holder === winner ? "keeps" : null;
}

function saveMatch() {
  const { number, total, history, again, step, sides, chooser } = match;
  write("bestia.match", { number, total, history, again, step, chooser: sides.indexOf(chooser), sides: sides.map(({ player, ...side }) => ({ ...side, id: player.id })) });
}
function takeBack({ sides: saved, chooser, ...more }) {
  const sides = saved.map(({ id, ...side }) => ({ ...side, player: playerOf(id) }));
  return { ...more, sides, chooser: sides[chooser] };
}
// Resolves with the saved match, with null for a new one, or with undefined if nobody answers.
async function offerToContinue() {
  const saved = savedMatch();
  if (!saved) return null;
  const [a, b] = saved.sides, yes = await ask(t("match.waits", { a: playerOf(a.id).name, x: a.score, y: b.score, b: playerOf(b.id).name }), [["match.resume", true], ["match.leave", false]], "asleep");
  if (yes === false) forgetMatch();
  return yes ? saved : yes === false ? null : undefined;
}

async function playFinal() {
  const animals = zooAnimals(), final = { animal: animals[0], animals, game: "zoo" };
  await openFinal();
  await getReady(final);
  await playAndJudge(final, valueOf(match.total, match.total));
}
async function playLastPaw() {
  const last = { animal: zooAnimals()[0], game: "paw", toWin: 1 };
  await getReady(last);
  await playAndJudge(last, 1);
}
// The lights go down, the scratches cross the whole screen, and the cat stands up for the first time in the evening.
async function openFinal() {
  setStage("finale", side => `<h2><bdi>${safe(nameOf(side))}</bdi></h2><p class="tally"><bdi>${match.sides[side].score}</bdi><i></i><bdi>${match.sides[1 - side].score}</bdi></p>`,
    `<svg class="great-scratches" viewBox="0 0 120 80" preserveAspectRatio="none"><use href="#scratches"/></svg><div class="sitting">${cat("standing")}</div>`);
  hush();
  await wait(0.9);
  play("tail");
  arena.classList.add("lit");
  await wait(0.5);
  play("scratch");
  vibrate([60, 60, 60]);
  await tell(4.6, 0.4, "say.final", 0.9, called("call", 0), 0.4, called("against", 1), 0.9);
}

function goHome() {
  match = null;
  forgetMatch();
  hush();
  awake?.release?.().catch(() => {});
  arena.hidden = true;
  arena.innerHTML = "";
  $("home").hidden = false;
  if (history.state?.match) history.back();
  showHome();
}

// ---------- The secret missions ----------

// Two different missions, that the animals of tonight make possible.
function dealMissions(players) {
  const animals = Object.keys(ANIMALS).filter(a => players.every(p => p.strength[a] !== "off") && !(settings.quiet && a === "cheetah"));
  const possible = Object.keys(MISSIONS).filter(m => animals.some(animal => MISSIONS[m](Array(3).fill({ won: true, animal, surprise: "serious" }))) || m === "loseFirst");
  const first = pick(possible);
  return [first, pick(possible.filter(m => m !== first))];
}
const duelsOf = player => match.history.filter(d => d.game !== "zoo" && !d.toWin).map(d => ({ won: d.winner === player.id, animal: d.animal, surprise: d.surprise }));

// One player reads, the other one looks away, and so does the cat.
async function readMissions() {
  for (const side of HALVES) {
    const name = nameOf(side);
    setStage("mission", s => s !== side ? `<p class="who">${live("match.look")}</p>` : `
      <div class="same-place"><h2>${live("match.mission", { name })}</h2><p class="secret">${live(`missions.${match.sides[side].mission}`)}</p></div>
      <div class="actions"><button class="main" data-control>${live("match.hold")}</button><button class="second" data-control disabled>${live("match.known")}</button></div>`,
      `<div class="sitting ${side ? "to-top" : ""}">${cat("offended")}</div>`);
    play("tail");
    say(called("mission", side));
    await untilRead(side);
  }
}
const untilRead = side => untilLeft(done => {
  const [hold, known] = half(side).querySelectorAll("button");
  const show = shown => half(side).classList.toggle("reading", shown);
  hold.addEventListener("pointerdown", () => {
    if (match.paused) return;
    show(true);
    known.disabled = false;
    play("card");
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) hold.addEventListener(name, () => show(false));
  known.addEventListener("pointerdown", () => { if (!match.paused) { play("press"); done(); } });
});

// After the final, one by one. Each mission done gives 1 point.
async function revealMissions() {
  if (match.step !== "missions") return;
  for (const side of HALVES) {
    const { player: { name }, player, mission } = match.sides[side], isDone = MISSIONS[mission](duelsOf(player)), result = isDone ? "missionDone" : "missionFailed";
    setStage(`verdict revealed ${isDone ? "done" : ""}`, s => `
      <h2>${live("match.mission", { name })}</h2>
      <p class="secret">${live(`missions.${mission}`)}</p>
      <p class="stamp">${live(`match.${result}`)}</p>
      <p class="tally"><bdi>${match.sides[s].score + (isDone && s === side ? 1 : 0)}</bdi><i></i><bdi>${match.sides[1 - s].score + (isDone && s !== side ? 1 : 0)}</bdi></p>`,
      `<div class="sitting ${side ? "to-top" : ""}">${cat("awake")}</div>`);
    arena.classList.add("told");
    play("card");
    await tell(3, called("reveal", side), 0.7, `missions.${mission}`, 0.9);
    arena.classList.add("commented");
    if (isDone) match.sides[side].score++;
    play(isDone ? "scratch" : "half");
    tapTail(true);
    await tell(2.6, `match.${result}`, 1);
  }
  match.step = "end";
  saveMatch();
}

// ---------- The choice of the card ----------

function dealTonight() {
  const cards = dealCards(playersNow(), match.history, settings.craziness);
  for (const card of cards) {
    const impossible = card.surprise === "dark" ? !settings.sound : card.surprise === "newAnimal" && !othersThan(card.animal).length;
    if (impossible) card.surprise = null;
  }
  return cards;
}
const SCRATCHES = `<svg class="scratch-mark" viewBox="0 0 120 80" aria-hidden="true"><use href="#scratches"/></svg>`;
const REVERSE = `<svg viewBox="0 0 240 240"><path d="M80 138h28a14 14 0 0 1-28 0zM132 138h28a14 14 0 0 1-28 0z"/></svg>`;

async function chooseCard() {
  const cards = dealTonight(), chooser = match.sides.indexOf(match.chooser);
  const worth = valueOf(match.number, match.total) > 1 ? live("match.worthTwo") : live("match.duelOf", { n: match.number, total: match.total });
  return pickCard(chooser, worth, cards.map(c => ({
    ...c, name: textAt(`animals.${c.animal}`),
    front: `${icon(c.animal)}<b>${live(`games.${c.game}`)}</b><small>${live(`animals.${c.animal}`)}</small>${c.surprise ? `<em>${SCRATCHES}${live(`surprises.${c.surprise}`)}</em>` : ""}`,
  }))).then(chosen => cards[chosen]);
}
// Deals the cards, turned toward the one who chooses. Resolves with the number of the card.
async function pickCard(chooser, news, cards, look = "") {
  const name = nameOf(chooser);
  setStage(`cards ${look} ${chooser ? "for-top" : ""}`,
    side => `<p class="who">${live("match.chooses", { name })}</p><p class="hint">${side === chooser ? live("match.touchCard") : news}</p>`,
    `<div class="deal" data-count="${cards.length}">${cards.map(c => `
      <button class="card" data-control aria-label="${safe(c.name)}"><span class="turning">
        <span class="face reverse">${REVERSE}</span>
        <span class="face front">${c.front}</span>
      </span></button>`).join("")}</div>`);
  say(called("chooses", chooser));
  const buttons = [...arena.querySelectorAll(".card")];
  for (const button of buttons) { button.classList.add("dealt"); play("card"); await wait(0.22); }
  await wait(0.35);
  for (const [i, button] of buttons.entries()) { button.classList.add("open"); play(cards[i].surprise ? "scratch" : "card"); await wait(0.28); }
  const chosen = await untilLeft(done => buttons.forEach((button, i) => button.addEventListener("pointerdown", () => { if (!match.paused) done(i); })));
  play("press");
  vibrate(15);
  // The chosen card comes to the middle. The others turn over again and go out, where they are.
  const { offsetLeft, offsetWidth, offsetParent } = buttons[chosen];
  buttons[chosen].style.setProperty("--to-middle", `${offsetParent.offsetWidth / 2 - offsetLeft - offsetWidth / 2}px`);
  buttons.forEach((button, i) => button.classList.add(i === chosen ? "chosen" : "refused"));
  await wait(0.75);
  return chosen;
}

// ---------- Get ready ----------

// The cat presents the duel one thing at a time, with a pause after each, and each thing appears when he says it:
// the animal, the game, the surprise, and only then the fingers. He explains a game or a surprise once per match.
async function getReady({ animal, game, surprise, toWin }) {
  const goal = side => game === "race" ? live("match.target", { n: raceTarget(animal, strengthOf(side, animal), helpOf(side, animal)) }) : live(toWin ? "match.equal" : `howToWin.${game}`);
  setStage(`ready ${surprise ? "surprising" : ""}`, side => `
    <h2>${live(`animals.${animal}`)}</h2>
    <div class="same-place turns"><p class="game"><b>${live(`games.${game}`)}</b> ${goal(side)}</p>
    ${surprise ? `<p class="surprise">${SCRATCHES}<b>${live(`surprises.${surprise}`)}</b> ${live(`whatHappens.${surprise}`)}</p>` : ""}</div>
    <div class="motion"></div>
    <p class="position">${live(`positions.${animal}.${positionOf(animal, strengthOf(side, animal))}`)}</p>
    <p class="finger"><i></i><span></span></p>`, EYES);
  const [, , width, height] = FIGURES[animal].box;
  for (const side of HALVES) {
    inHalf(side, ".content").classList.toggle("tall", height > width * 0.9);
    playFigure(inHalf(side, ".motion"), animal, figureOf(animal, strengthOf(side, animal)), true);
  }
  look(match.favorite);
  const show = thing => arena.classList.add(`show-${thing}`), isNew = thing => !match.told.has(thing) && match.told.add(thing);
  await wait(stillSaying()); // a card can be chosen before the end of his sentence
  await tell(1.6, 0.3, `animals.${animal}`, 0.9);
  show("game");
  play("card");
  await tell(2.2, 0.3, `games.${game}`, 0.8, ...(isNew(game) ? [toWin ? "match.equal" : `howToWin.${game}`, 1] : []));
  if (surprise) {
    show("surprise");
    play("scratch");
    await tell(3.4, 0.5, "say.surprise", 1.1, `surprises.${surprise}`, 0.9, ...(isNew(surprise) ? [`whatHappens.${surprise}`, 1.1] : []));
  }
  show("finger");
  onFingers = () => HALVES.forEach(side => {
    half(side).classList.toggle("touched", fingers[side] > 0);
    inHalf(side, ".finger span").innerHTML = fingers[side] ? live("match.waiting", { name: nameOf(1 - side) }) : live("match.finger");
  });
  onTouch = () => { play("paw"); vibrate(12); };
  onFingers();
  await Promise.all([bothTouching(), tell(0.6, "say.ready", 0.4)]);
}

// 3, 2, 1. Lifting the finger before the end is a false start, and the cat counts again.
async function countDown() {
  for (;;) {
    if (!(fingers[0] && fingers[1])) call(live("match.finger"), 0);
    await bothTouching();
    if (await countThree()) return;
    const line = lineOf("cat.falseStart");
    wakeUp();
    play("half");
    const seconds = Math.max(2, say(line, 0.6));
    call(live(line), seconds);
    await wait(seconds);
  }
}
async function countThree() {
  for (const n of [3, 2, 1]) {
    call(`<bdi>${n}</bdi>`, 0);
    for (const node of arena.querySelectorAll(".call span")) pop(node, 1.35);
    play("drum", 3 - n);
    say(`say.count.${n}`);
    tapTail();
    let left = 1, lifted = 0;
    await frames(passed => {
      lifted = fingers[0] && fingers[1] ? 0 : lifted + passed;
      return (left -= passed) <= 0 || lifted > 0.2;
    });
    if (lifted > 0.2) return false;
  }
  return true;
}
function shoutGo() {
  play("go");
  vibrate(60);
  announce("go", 0.8);
}

// ---------- The duel: what is on the floor ----------

const MOUSE = `<svg viewBox="0 0 100 100"><use href="#mouse"/></svg>`;
const claws = n => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${Array.from({ length: n }, (_, i) => `M${24 + (i - (n - 1) / 2) * 10 + 3} 8q-1 16-6 32`).join("")}"/></svg>`;
const ON_THE_FLOOR = {
  land: () => `<div class="board tiles">${`<i class="tile"></i>`.repeat(6)}</div>`,
  echo: () => `<div class="board pads">${[1, 2, 3, 4].map(n => `<i class="pad">${claws(n)}</i>`).join("")}</div>`,
  stay: () => `<i class="spot"></i>`,
  prove: () => `<div class="answers">${[1, 2, 0].map(n => `<button data-control data-more="${n}">${n ? `<bdi>+${n}</bdi>` : live("match.prove")}</button>`).join("")}</div>`,
};
const halfOf = game => `
  <b class="score"><bdi></bdi></b>${ON_THE_FLOOR[game]?.() ?? ""}<i class="mouse">${MOUSE}</i>
  ${PAWS}<button class="down" data-control ${label("match.down")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.500l5 5l5-5M5 20h14"/></svg></button>`;
const middleOf = (game, surprise) => `
  <i class="line"><i class="time"></i></i>
  ${game === "tug" ? `<i class="rope"></i><i class="knot"></i>` : ""}${game === "hot" ? `<i class="runner">${MOUSE}</i>` : ""}${EYES}
  ${surprise === "sleepingCat" ? `<svg class="sleeper" viewBox="0 0 300 260" preserveAspectRatio="none"><use href="#sleeping-cat"/></svg>` : ""}<i class="paw-mouse">${MOUSE}</i>`;

async function playDuel({ animal, game, surprise = null, animals, toWin }) {
  setStage("counting", () => "", `<div class="sitting ${match.favorite ? "to-top" : ""}">${cat(game === "zoo" ? "awake" : "bored")}</div>`);
  await countDown();

  setStage(`duel ${game} ${surprise ?? ""}`, () => halfOf(game), middleOf(game, surprise));
  look(match.favorite);
  const sides = HALVES.map(side => ({
    strength: strengthOf(side, animal), help: helpOf(side, animal),
    helps: animals && Object.fromEntries(animals.map(a => [a, helpOf(side, a)])),
  }));
  const duel = createDuel({
    animal, animals, game, surprise, toWin, sides, floor: measureFloor(),
    others: othersThan(animal), first: match.sides.indexOf(match.chooser),
    emit: (name, side, data) => DUEL_SHOW[name]?.(duel, side, data),
  });
  duel.colors = match.sides.map(s => s.color); // a tile keeps the color of its owner when the players change sides
  match.duel = duel;
  match.resuming = false;
  for (const side of HALVES) {
    holdButton(inHalf(side, ".down"), 0.4, () => { if (!match?.paused && !match?.resuming) duel.down(side); });
    for (const button of half(side).querySelectorAll("[data-more]"))
      button.addEventListener("pointerdown", () => { if (!match.paused && !match.resuming) duel.game.answer(duel, side, Number(button.dataset.more)); });
  }
  onTouch = (side, point) => {
    if (!duel.begun || match.resuming || duel.result) return; // before "Go!" a touch does nothing
    leaveMark(side, point);
    count(side, "touches");
    if (game !== "echo") {
      look(side, 0.5);
      play("paw", Math.max(0, Math.min(12, duel.sides[side].score)));
    }
    vibrate(12);
    duel.touch(side, point);
  };
  duel.begin();
  showScores(duel);
  HALVES.forEach(side => paintTiles(duel, side));
  if (game === "clock") {
    await wait(Math.max(2.4, announce("clock", 2.4, { n: duel.goal }, `say.clock.${duel.goal}`, 0.6)));
  }
  if (!["paw", "prove"].includes(game)) { // these two begin with their own words
    await frames(() => !match.resuming && !stillSaying());
    if (!duel.result && !duel.begun) shoutGo(); // after a pause, he has already said it
  }
  duel.begun = true;
  const follow = follower(duel);
  await frames(passed => {
    if (match.resuming) return false;
    for (const side of HALVES) duel.fingers[side] = floor.fingersOf(side);
    duel.tick(passed);
    follow(passed);
    return duel.result;
  });
  match.duel = null;
  onTouch = null;
  return duel;
}

// The game needs the size of one half, the board, and the places where a mouse can't go.
function measureFloor() {
  const box = half(0).getBoundingClientRect(), board = inHalf(0, ".board");
  const size = Math.max(84, Math.min(150, box.width * 0.24, box.height * 0.3));
  arena.style.setProperty("--mouse", `${size}px`);
  const busy = [arena.querySelector(".pause"), inHalf(0, ".down")].map(button => {
    const b = button.getBoundingClientRect();
    return { x: b.left + b.width / 2 - box.left, y: Math.max(0, b.top + b.height / 2 - box.top), r: b.width / 2 + 4 };
  });
  busy.push({ ...busy[0], x: box.width - busy[0].x }); // the Pause button, seen from the other side
  const floor = { width: box.width, height: box.height, mouse: size, edge: 40, busy };
  const sleeper = arena.querySelector(".sleeper"), { long, wide } = catSize(floor);
  if (sleeper) Object.assign(sleeper.style, { width: `${long * 2}px`, height: `${wide * 2}px`, margin: `${-wide}px ${-long}px` });
  if (board) floor.board = { left: board.offsetLeft, top: board.offsetTop, width: board.offsetWidth, height: board.offsetHeight };
  return floor;
}

// The phone shows its own bars again, or it was turned: the places are measured again.
addEventListener("resize", () => {
  if (!match?.duel) return;
  match.duel.resize(measureFloor());
  match.duel.mice?.forEach((mouse, side) => { if (mouse) placeMouse(side, mouse); });
});
const placeMouse = (side, { x, y }) => { inHalf(side, ".mouse").style.translate = `${x}px ${y}px`; };

// Moves at each frame what moves all the time: the thin line, the spots, the hot mouse, the cat who turns over.
function follower(duel) {
  const time = arena.querySelector(".time"), runner = arena.querySelector(".runner"), sleeper = arena.querySelector(".sleeper");
  const spots = HALVES.map(side => inHalf(side, ".spot"));
  let breakShown = 0, tease = 8;
  return passed => {
    time.style.transform = `scaleX(${Math.max(0, duel.timeLeft() ?? 0)})`;
    if (duel.runner && runner) runner.style.translate = `${duel.runner.x}px ${duel.runner.y}px`;
    if (sleeper) sleeper.style.rotate = `${duel.catAngle}rad`;
    if (duel.game.follow) for (const side of HALVES) spots[side].style.translate = `${duel.spots[side].x}px ${duel.spots[side].y}px`;
    // The last three seconds of a break are heard.
    const left = Math.ceil(duel.breakLeft);
    if (left !== breakShown && left > 0 && left <= 3) play("drum", 3 - left);
    breakShown = left;
    // "Don't let go": the cat tries to distract them.
    if (duel.name === "stay" && !duel.breakLeft && (tease -= passed) <= 0) {
      tease = 8 + Math.random() * 4;
      say(lineOf("cat.stay"));
    }
  };
}

// In a race the number goes down to 0 and the color rises toward the middle line. Elsewhere it is the score.
function scoreShown(duel, side) {
  const { score, target } = duel.sides[side], lead = score - duel.sides[1 - side].score;
  if (duel.name === "prove") return duel.proving ? duel.offer - duel.sides[duel.by].score : duel.offer;
  if (duel.name === "tug") return Math.max(0, Math.round(lead));
  return target ? target - score : score;
}
function showScores(duel, side) {
  for (const s of HALVES) {
    const { score, target } = duel.sides[s];
    inHalf(s, ".score bdi").textContent = String(scoreShown(duel, s)).replace("-", "−");
    inHalf(s, ".tide").style.transform = `scaleY(${target ? score / target : 0})`;
  }
  if (side !== undefined) pop(inHalf(side, ".score"));
  const knot = arena.querySelector(".knot");
  if (knot) knot.style.transform = `translateY(${duel.game.lead?.(duel) * 100 / 6}%)`;
}
function paintTiles(duel, side) {
  half(side).querySelectorAll(".tile").forEach((tile, i) => { tile.style.setProperty("--c", `var(--${duel.colors[duel.tiles[side * 6 + i]]})`); });
}
// A new animal arrives in the middle of a duel: its name, and the position of each player.
function showPosition(animal, seconds) {
  call(`<b>${live(`animals.${animal}`)}</b><i class="motion"></i>`, seconds);
  for (const side of HALVES) playFigure(inHalf(side, ".call .motion"), animal, figureOf(animal, strengthOf(side, animal)), true);
}

// ---------- The duel: what the players see and hear ----------

let lastHalf = 0;
const DUEL_SHOW = {
  score(duel, side) {
    showScores(duel, side);
    if (duel.name === "tug") play("rope", Math.abs(duel.game.lead?.(duel) ?? 0));
  },
  mouseCame(duel, side, place) {
    const mouse = inHalf(side, ".mouse");
    mouse.querySelector("use").setAttribute("href", place.toy ? "#clockwork" : "#mouse");
    placeMouse(side, place);
    mouse.style.rotate = `${Math.random() * 360}deg`;
    mouse.classList.add("out");
    if (side === 0) play("came");
  },
  mouseLeft(duel, side) { inHalf(side, ".mouse").classList.remove("out"); },
  mouseCaught(duel, side, { toy }) {
    inHalf(side, ".mouse").classList.remove("out");
    play(toy ? "clockwork" : "caught");
    if (toy) { count(side, "toy"); shake(inHalf(side, ".score")); }
  },
  life(duel, side) {
    showScores(duel, side);
    play("life");
    look(side, 0.8);
  },
  runs(duel, side, { from, to }) {
    const runner = arena.querySelector(".runner");
    runner.classList.add("out");
    runner.style.rotate = `${Math.atan2(to.x - from.x, from.y - to.y)}rad`;
    look(side);
  },
  escaped() {
    arena.querySelector(".runner").classList.remove("out");
    play("life");
  },
  sentBack() { play("caught"); },
  tile(duel, _, i) {
    const side = i < 6 ? 0 : 1;
    paintTiles(duel, side);
    pop(half(side).querySelectorAll(".tile")[i % 6], 1.08);
  },
  turn(duel, side) {
    look(side);
    for (const s of HALVES) half(s).classList.toggle("watching", s !== side);
    if (duel.notes.length) play("turn");
    else say(called("call", side));
  },
  note(duel, side, { note, wrong }) {
    if (wrong) return play("boing");
    play("note", note);
    for (const s of HALVES) inHalf(s, `.pad:nth-child(${note + 1})`).animate([{ opacity: 1, transform: "scale(1.05)" }, { opacity: 1, offset: 0.4 }, { opacity: 0.42, transform: "none" }], 420);
  },
  spot(duel, side, on) { inHalf(side, ".spot").classList.toggle("on", on); },
  stopped(duel, side) {
    half(side).classList.add("stopped");
    play("turn");
  },
  offer(duel, side, n) {
    showScores(duel);
    for (const s of HALVES) half(s).classList.toggle("answering", s === side);
    arena.classList.toggle("no-more", n >= duel.game.most(duel));
    look(side);
    play("press");
    say(`say.offer.${n}`);
  },
  prove(duel, side, n) {
    showScores(duel);
    for (const s of HALVES) half(s).classList.remove("answering");
    half(1 - side).classList.add("watching");
    look(side);
    play("scratch");
    duel.breakFor(announce("proveIt", 3.6, { name: nameOf(side), n }, called("proveIt", side), 0.5, `say.offer.${n}`, 0.6)); // "Go!" waits for the end of the sentence
  },
  tooEarly(duel, side) {
    count(side, "early");
    play("half");
    look(side, 1);
    wakeUp();
    shake(inHalf(side, ".score"));
    if (performance.now() - lastHalf < 5000) return;
    lastHalf = performance.now();
    say(lineOf(duel.animal === "frog" ? "cat.halfFrog" : "cat.half"));
  },
  nextPoint() {
    wakeUp(2);
    announce("nextPoint", 1.6);
    play("drum");
  },
  lastPaw() {
    for (const node of arena.querySelectorAll(".out")) node.classList.remove("out");
    for (const side of HALVES) half(side).classList.remove("watching", "stopped", "answering");
    arena.classList.remove("dark", "sleepingCat");
    arena.classList.add("last-paw");
    announce("firstPaw", 2.2);
    play("scratch");
  },
  notYet(duel) { if (duel.name === "paw") announce("notYet", 1.6); },
  pawMouse() {
    arena.querySelector(".paw-mouse").classList.add("out");
    wakeUp();
    play("caught");
  },
  pawPoint(duel, side, why) {
    arena.querySelector(".paw-mouse").classList.remove("out");
    if (why !== "early") return;
    count(1 - side, "early");
    play("boing");
  },
  down(duel, side) { count(side, "down"); },

  freeze() {
    wakeUp(2);
    play("freeze");
    announce("freeze", 2);
  },
  moved(duel, side) {
    count(side, "frozen");
    play("boing");
    shake(half(side).querySelector(".content"));
  },
  catTouched(duel, side) {
    count(side, "cat");
    play("boing");
    const sleeper = arena.querySelector(".sleeper");
    sleeper?.animate([{ scale: 1.04 }, { scale: 1 }], 300);
  },
  // The players run, and everything that is theirs follows them.
  swap(duel) {
    match.sides.reverse();
    match.favorite = 1 - match.favorite;
    for (const side of HALVES) half(side).style.setProperty("--c", `var(--${match.sides[side].color})`);
    showScores(duel);
    if (duel.tiles) HALVES.forEach(side => paintTiles(duel, side));
    play("scratch");
    announce("swap", 4.4);
  },
  newAnimal(duel, _, animal) {
    play("scratch");
    wakeUp(2);
    showPosition(animal, 3.8);
    say(...(duel.name === "zoo" ? [] : ["say.newAnimal", 0.4]), `animals.${animal}`);
  },
  otherLimb(duel, _, limb) {
    play("scratch");
    announce(limb, 2.4);
  },
  back() { shoutGo(); },
};

// ---------- The verdict, the Revenge and the rest ----------

function whyOf(duel) {
  const { sides, result: { winner, why } } = duel, seconds = side => sides[side].stopped?.toFixed(1);
  const key = why === "points" ? { land: "tiles", tug: "ahead" }[duel.name] ?? why : why === "paw" && duel.toWin === 3 ? "fastest" : why;
  return live(`match.why.${key}`, { x: seconds(winner) ?? scoreShown(duel, winner), y: sides[1 - winner].score, name: nameOf(1 - winner), n: duel.offer ?? duel.goal });
}
function commentOn(duel, card) {
  const { sides, result: { winner, why } } = duel;
  if (winner !== match.favorite && Math.random() < 0.35) return lineOf("cat.offended");
  if (why === "down") return lineOf("cat.down");
  if (why === "early") return lineOf("cat.early");
  const [a, b] = sides.map(s => s.score / (s.target ?? Math.max(1, sides[0].score, sides[1].score)));
  if (["race", "points", "hot", "fastest"].includes(why) && Math.abs(a - b) > 0.5) return lineOf("cat.big");
  if (["race", "points", "lastPoint", "clock"].includes(why) && Math.abs(a - b) < 0.12) return lineOf("cat.close");
  return lineOf(card.game === "zoo" ? "cat.zoo" : Math.random() < 0.7 ? `cat.${card.animal}` : "cat.any");
}

async function showVerdict(duel, points, revenge) {
  const { winner } = duel.result, loser = 1 - winner, name = nameOf(winner);
  const card = match.history.at(-1), line = commentOn(duel, card);
  for (const node of arena.querySelectorAll(".out")) node.classList.remove("out");
  hush();
  await wait(1); // one second of silence
  const marks = card.surprise === "serious" && HALVES.map(() => Math.floor(Math.random() * 11)); // completely random
  const why = `<p class="why">${whyOf(duel)}</p>`, comment = side => `<p class="line">${marks ? live("match.serious", { n: marks[side] }) : live(line)}</p>`;
  const tally = side => `<p class="tally"><bdi>${match.sides[side].score}</bdi><i></i><bdi>${match.sides[1 - side].score}</bdi></p>`;
  // The Revenge button needs its space, so there the cat's line takes the place of the reason.
  setStage(`verdict won-by-${winner}`, side => `
    <h2 class="${side === winner ? "winner" : ""}">${live("match.wins", { name })}</h2>
    ${side === loser && revenge
      ? `<div class="same-place">${why}${comment(side)}</div>${tally(side)}<button class="revenge" data-control><i></i><b>${live("match.revenge")}</b></button>`
      : why + tally(side) + comment(side)}`,
    `<div class="sitting ${winner ? "to-top" : ""}">${cat(winner === match.favorite ? "bored" : "offended")}</div>`);
  addScratches(winner);
  play("tail");
  vibrate([0, 90]);
  tapTail(true);
  await wait(0.45);
  arena.classList.add("told");
  play("scratch");
  play("win");
  await wait(1);
  await tell(1, called(points > 1 ? `wins${points}` : "wins", winner), 0.9);
  arena.classList.add("commented");
  const talk = say(...(marks ? ["say.serious", 0.7, ...HALVES.flatMap(side => [called("call", side), 0.4, `say.number.${marks[side]}`, 0.8])] : [line, 1.2]));
  return revenge ? waitForRevenge(match.sides[loser]) : void await wait(Math.max(3.6, talk));
}

// Six seconds to ask for it, once per match.
async function waitForRevenge(loser) {
  const button = arena.querySelector(".revenge");
  let left = 6, asked = false;
  button.addEventListener("pointerdown", () => { if (!match.paused) asked = true; });
  await frames(passed => {
    left -= passed;
    button.firstElementChild.style.transform = `scaleX(${Math.max(0, left / 6)})`;
    return asked || left <= 0;
  });
  button.disabled = true;
  if (!asked) {
    await wait(stillSaying()); // the marks for a serious face can last longer than the button
    return false;
  }
  loser.revenge = false;
  const line = lineOf("cat.revenge");
  play("scratch");
  vibrate([40, 40, 80]);
  call(live("match.revenge"), 2.6);
  await tell(2.6, 0.5, line, 0.7);
  return true;
}

// `next` tells what comes after: the number of the duel, or the final.
async function rest(seconds, next = false) {
  let left = seconds, shown;
  const n = match.number, coming = !next ? "match.sameDuel" : n === match.total ? "match.nextFinal" : valueOf(n, match.total) > 1 ? "match.nextTwo" : "match.nextDuel";
  setStage("resting", () => `<p class="breathe">${live("match.rest")}</p><b class="seconds"><bdi></bdi></b><p class="next">${live(coming, { n, total: match.total })}</p><p class="hint">${live("match.skip")}</p>`,
    `<div class="sitting">${cat("asleep")}</div>`);
  floor.forget(); // an arm that rests on the screen doesn't skip the rest
  onFingers = () => HALVES.forEach(side => half(side).classList.toggle("touched", fingers[side] > 0));
  await frames(passed => {
    left -= passed;
    if (Math.ceil(left) !== shown) {
      shown = Math.ceil(left);
      if (shown % 2) play("lull", shown); // a slow, sleepy tune
      for (const node of arena.querySelectorAll(".seconds bdi")) node.textContent = Math.max(0, shown);
    }
    return left <= 0 || (fingers[0] && fingers[1]);
  });
  play("press");
}

// ---------- The end ----------

// One funny thing that really happened tonight.
function funnyFact() {
  const facts = match.sides.flatMap(({ player, counted }) =>
    ["down", "early", "frozen", "cat", "toy"].filter(what => counted[what] > 1).map(what => live(`facts.${what}`, { name: player.name, n: counted[what] })));
  const touches = match.sides.reduce((sum, { counted }) => sum + (counted.touches ?? 0), 0);
  return pick(facts.length ? facts : [live("facts.touches", { n: touches })]);
}
// The winner's half fills with color, and the belt falls on the seal.
async function crown(winner, belt) {
  const name = nameOf(winner), { player, color } = match.sides[winner];
  setStage(`verdict crowned ${belt ? "" : "no-belt"} won-by-${winner}`, side => `
    <h2 class="${side === winner ? "winner" : ""}">${live("match.winsMatch", { name })}</h2>
    <p class="line">${belt ? live(`match.belt.${belt}`, { name }) : ""}</p>`,
    `<div class="crown ${winner ? "to-top" : ""}">${seal(player, color)}</div>`);
  addScratches(winner);
  play("tail");
  await wait(0.8);
  arena.classList.add("told");
  play("scratch");
  play("win");
  vibrate([80, 60, 160]);
  await wait(1);
  await tell(1.4, called("beast", winner), 1);
  arena.classList.add("commented");
  if (!belt) return wait(1.6);
  play("caught");
  await tell(3.2, 0.4, called(belt, winner), 1);
}
const addScratches = side => inHalf(side, ".tide").insertAdjacentHTML("afterend", `<svg class="scratches" viewBox="0 0 120 80" preserveAspectRatio="none"><use href="#scratches"/></svg>`);

// The winner chooses what the loser pays.
async function payForfeit(winner) {
  const loser = 1 - winner, deck = Object.keys(textAt("forfeits")).sort(() => Math.random() - 0.5).slice(0, 3).map(i => `forfeits.${i}`);
  const paid = deck[await pickCard(winner, live("match.pays", { name: nameOf(loser) }), deck.map(key => ({ name: textAt(key), front: `<b>${live(key)}</b>` })), "forfeits")];
  setStage("forfeit", side => `
    <h2>${live("match.pays", { name: nameOf(loser) })}</h2>
    <p class="price">${live(paid)}</p>
    ${side === loser ? `<button class="main" data-control>${live("match.fine")}</button>` : ""}`,
    `<div class="sitting ${loser ? "to-top" : ""}">${cat("bored")}</div>`);
  play("scratch");
  say(0.4, called("pays", loser), 0.8, paid);
  await untilLeft(done => inHalf(loser, ".main").addEventListener("pointerdown", () => { if (!match.paused) done(); }));
  play("press");
}

// The animals that have reached a new level since the match began.
const grownOf = ({ player, xp }) => Object.keys(ANIMALS).filter(a => level(player.xp[a] ?? 0) > level(xp[a] ?? 0));

// An animal that reaches level 5 may become harder.
async function offerHarder(side) {
  const { player, xp } = match.sides[side];
  for (const animal of grownOf(match.sides[side])) {
    const harder = { easy: "normal", normal: "beast" }[player.strength[animal]];
    if (!harder || level(xp[animal] ?? 0) >= 5 || level(player.xp[animal]) < 5) continue;
    match.paused = true;
    $("note").classList.toggle("to-top", side === 1);
    say(called("call", side), 0.5, `say.harder.${animal}`);
    if (await ask(t("match.harder", { name: player.name, animal: textAt(`animals.${animal}`) }), [["words.yes", true], ["match.notNow", false]])) {
      player.strength[animal] = harder;
      saveHouse();
    }
    $("note").classList.remove("to-top");
    match.paused = false;
  }
}

// Resolves with true to play again, false to go home.
async function showResult(winner) {
  const players = match.sides.map(s => s.player), holder = playerOf(house.belt), fact = funnyFact(), line = lineOf("cat.end");
  const [x, y] = resultOf(...players);
  const story = `<p>${live("home.score", { a: players[0].name, x, y, b: players[1].name })}<br><svg class="belt" viewBox="0 0 120 40" aria-hidden="true"><use href="#belt"/></svg> ${live("match.belt.on", { name: holder.name })}</p>`;
  const grown = side => {
    const animals = grownOf(match.sides[side]);
    return animals.length ? `<div class="grown">${live("match.grown")}<br>${animals.map(a => `<span aria-label="${safe(textAt(`animals.${a}`))}">${icon(a)}<b><bdi>${level(players[side].xp[a])}</bdi></b></span>`).join("")}</div>` : "";
  };
  setStage(`verdict result won-by-${winner}`, side => `
    <h2 class="${side === winner ? "winner" : ""}">${live("match.winsMatch", { name: nameOf(winner) })}</h2>
    <p class="tally"><bdi>${match.sides[side].score}</bdi><i></i><bdi>${match.sides[1 - side].score}</bdi></p>
    <div class="same-place news">${story}${grown(side)}<p>${fact}</p></div>
    <div class="actions"><button class="main" data-control data-again="1">${live("match.again")}</button><button class="quiet" data-control data-again="">${live("match.home")}</button></div>`,
    `<div class="sitting ${winner ? "to-top" : ""}">${cat("standing")}</div>`);
  addScratches(winner);
  arena.classList.add("told");
  let answered = false;
  wait(1.6).then(() => { if (!answered) say(line); }, () => {});
  return untilLeft(done => {
    for (const button of arena.querySelectorAll("[data-again]")) button.addEventListener("pointerdown", () => {
      if (match.paused) return;
      answered = true;
      play("press");
      done(Boolean(button.dataset.again));
    });
  });
}

// ---------- Pause, and staying awake ----------

async function pause() {
  if (!match || match.paused) return;
  match.paused = true;
  arena.querySelector(".reading")?.classList.remove("reading"); // a mission stays secret
  hush();
  for (;;) {
    const answer = await ask(live("match.paused"), [["match.resume", "go"], ["rules.title", "rules"], ["settings.title", "settings"], ["match.leave", "leave"]], "asleep");
    if (answer === "leave") return match.leave();
    if (answer === "rules") showRules(match.duel);
    else if (answer === "settings") showSettings();
    else break;
    $(answer).showModal();
    if (answer === "rules") $("rules").querySelector("details[open]")?.scrollIntoView();
    await new Promise(done => $(answer).addEventListener("close", done, { once: true }));
  }
  fillScreen();
  match.paused = false;
  if (match.duel) resumeDuel(match.duel);
}
// After a pause both players take their position again before the time goes on.
async function resumeDuel(duel) {
  if (match.resuming) return; // the first pause already waits for them
  match.resuming = true;
  arena.classList.add("resuming");
  try {
    await countDown();
    match.resuming = false;
    arena.classList.remove("resuming");
    duel.goAt = duel.time;
    duel.begun = true;
    shoutGo();
  } catch (reason) {
    if (reason !== LEFT) throw reason;
  }
}

let awake;
async function keepAwake() {
  try { awake = await navigator.wakeLock?.request("screen"); } catch { /* the phone keeps its own habits */ }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pause();
    floor.forget(); // the phone doesn't always say that the fingers have left
    closeSound();
  } else if (match) keepAwake();
});
// The Back button of the phone pauses the match, it doesn't leave it.
addEventListener("popstate", () => {
  if (!match) return;
  history.pushState({ match: true }, "");
  pause();
});

// ---------- Opening ----------

function openCurtain() {
  const opening = $("opening");
  const done = () => { opening.classList.add("gone"); setTimeout(() => opening.remove(), 250); };
  opening.addEventListener("pointerdown", done, { once: true });
  addEventListener("keydown", done, { once: true });
  setTimeout(done, calm() ? 300 : 1250);
}

async function start() {
  await Promise.all(Object.keys(LANGUAGES).map(async code => { texts[code] = await (await fetch(`data/${code}.json`)).json(); }));
  $("home-cat").innerHTML = cat("asleep");
  useSettings();
  useLanguage(settings.language);
  openCurtain();
  // Phones don't agree on which of these is a real touch. The sound must be ready before anything answers it.
  for (const name of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(name, unlock, true);
  for (const button of document.querySelectorAll(".player")) button.addEventListener("click", () => { managing = false; openHouse(Number(button.dataset.slot)); });
  $("home-cat").addEventListener("click", pokeCat);
  $("lengths").addEventListener("change", event => { settings.length = Number(event.target.value); saveSettings(); showHome(); $("lengths").querySelector(":checked").focus(); });
  $("play").addEventListener("click", startMatch);
  document.querySelector('[data-open="rules"]').addEventListener("click", () => { showRules(); $("rules").showModal(); });
  document.querySelector('[data-open="settings"]').addEventListener("click", () => { showSettings(); $("settings").showModal(); });
  // A closed page keeps nothing moving, and a touch outside a sheet closes it.
  for (const dialog of document.querySelectorAll("dialog:not(#note)")) dialog.addEventListener("click", ({ target, clientX: x, clientY: y }) => {
    const box = dialog.getBoundingClientRect(); // an empty place inside the sheet belongs to the dialog too
    if (target === dialog && (x < box.left || x > box.right || y < box.top || y > box.bottom)) dialog.close();
  });
  $("rules").addEventListener("close", () => { $("rules").innerHTML = ""; });
  $("settings").addEventListener("close", () => { managing = false; });
  navigator.serviceWorker?.register("sw.js").catch(() => {});
  if (navigator.maxTouchPoints && savedMatch()) offerToContinue().then(saved => saved && enterMatch(takeBack(saved)));
}
start();
