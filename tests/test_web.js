// Runs the Windows and Android app (www/app.js) with a stand-in page. Run: node tests/test_web.js
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
let focused = null, fileClicks = 0, played = 0, lastSpoken = "", spoken = 0, rootColor = "";
function el(tag = "div", id) {
  return {tagName: tag.toUpperCase(), id, textContent: "", value: "", checked: false, hidden: false, children: [], listeners: {}, attrs: {}, className: "",
    classList: {toggle() {}}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; }, focus() { focused = this; },
    click() { if (this.id === "song-file") fileClicks++; (this.listeners.click || []).forEach(f => f()); }};
}
const ids = ["#title", "#art", "#status", "#story", "#timer", "#timer-bar", "#timer-text", "#choices", "#again", "#menu", "#help", "#settings", "#song-file", "#live"];
const nodes = Object.fromEntries(ids.map(q => [q, el(q === "#choices" ? "div" : "div", q.slice(1))]));
const store = {}, docKeys = {};
const intervals = [];
function FakeAudio() { this.volume = 1; this.play = () => { played++; return Promise.resolve(); }; this.pause = () => {}; }
const ctx = {console, Math, JSON, Date, Object, Array, String, Number, Set, Promise, Uint8Array, ArrayBuffer, DataView, Float32Array, Blob: function () {},
  unescape, encodeURIComponent, URL: {createObjectURL: () => "blob:x"}, Audio: FakeAudio,
  setInterval: f => { intervals.push(f); return intervals.length; }, clearInterval: id => { intervals[id - 1] = null; },
  document: {querySelector: q => nodes[q], createElement: t => el(t), addEventListener: (t, f) => { docKeys[t] = f; }, body: el("body"),
    documentElement: {style: {setProperty: (k, v) => { rootColor = v; }}}},
  localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }},
  speechSynthesis: {cancel() {}, speak(u) { spoken++; lastSpoken = u.text; }}, SpeechSynthesisUtterance: function (t) { this.text = t; }};
ctx.window = ctx;
vm.createContext(ctx);
const www = path.join(__dirname, "..", "www");
vm.runInContext(["content.js", "fairytale.js", "look.js", "activities.js", "engine.js", "sounds.js", "app.js"].map(f => fs.readFileSync(path.join(www, f), "utf8").replace(/if \(typeof module[^\n]*\n/g, "\n")).join("\n;\n") +
  "\n;this.G = game; this.inputs = () => inputs; this.S = settings;", ctx);
const errors = [];
const check = (c, m) => { if (!c) errors.push(m); };
const buttons = () => nodes["#choices"].children.filter(c => c.tagName === "BUTTON");
const click = t => { const b = buttons().find(b => b.textContent.includes(t)); if (!b) throw new Error(`no ${t} in ${buttons().map(b => b.textContent).join(" | ")}`); b.click(); };
const key = k => docKeys.keydown({key: k, preventDefault() {}, target: nodes["#story"]});
try {
  // First start: the Thunder Ridge Heroes question about screen readers.
  check(nodes["#story"].textContent.includes("Do you use a screen reader") && buttons().length === 2, "first run question");
  check(spoken === 0, "spoke before the answer");
  click("Yes, I use a screen reader");
  check(JSON.parse(store["pink-rainbows-settings"]).voice === false, "answer saved");
  check(nodes["#title"].textContent === "Who Is Playing?" && rootColor === "#c2185b" && nodes["#art"].textContent.includes("🦄"), "who is playing look");
  check(focused === nodes["#story"], "story focus");
  click("New player");
  check(focused === ctx.inputs()[0], "name box focus");
  ctx.inputs()[0].value = "Zoe";
  click("Make player");
  check(ctx.G.player === "Zoe" && store["pink-rainbows-players"].includes("Zoe"), "player saved");
  check(nodes["#title"].textContent === "Pink Rainbows Fantasy", "menu title");
  click("Start the story"); click("Skip the fairy tale"); click("Set off for Cloud Meadow"); click("Go on to Cloud Meadow");
  check(nodes["#title"].textContent === "Land 1: Cloud Meadow" && rootColor === "#ad1457", "land look");
  click("Start:"); click("Play Unicorn and Rainbow Trivia");
  while (!ctx.G.act.done) buttons()[ctx.G.act.questions[ctx.G.act.round][2]].click();
  check(nodes["#title"].textContent.endsWith("3 stars") && nodes["#art"].textContent === "⭐⭐⭐", "result title and stars");
  click("Go on with the story");
  check(nodes["#title"].textContent === "The Cloud Maze", "next activity");
  // Keys like Thunder Ridge Heroes.
  key("F2");
  check(ctx.S.voice === true, "F2 turns reading aloud on");
  key("1");
  check(ctx.G.act && ctx.G.act.title === "The Cloud Maze", "number key 1");
  check(lastSpoken.includes("1, ") && lastSpoken.includes("Hear the rules again."), "reads words and choices: " + lastSpoken.slice(-80));
  key("F2");
  check(ctx.S.voice === false, "F2 off");
  key("Escape");
  check(nodes["#title"].textContent === "Pink Rainbows Fantasy", "Escape goes to the menu");
  key("F3"); check(ctx.S.sounds === false, "F3 sound effects"); key("F3");
  key("F4"); check(ctx.S.musicOn === false, "F4 music"); key("F4");
  // Settings: timer, then a timed question that runs out.
  nodes["#settings"].click();
  check(nodes["#title"].textContent === "Settings", "settings button");
  click("Timer for questions"); click("Timer for questions");
  check(ctx.S.timer === 2, "fast timer");
  click("High contrast"); check(ctx.S.contrast === true, "contrast"); click("High contrast");
  click("Back to the menu"); click("Play any mini game"); click("Cloud Meadow: Unicorn and Rainbow Trivia");
  check(nodes["#timer"].hidden === false, "timer shown");
  const tick = intervals.filter(Boolean).pop();
  for (let n = 0; n < 80; n++) tick();
  check(nodes["#story"].textContent.startsWith("Too slow!"), "time ran out");
  nodes["#again"].click();
  check(focused === nodes["#story"], "hear again focuses the words");
  nodes["#help"].click();
  check(nodes["#title"].textContent === "How to Play", "help button");
  nodes["#menu"].click(); click("Song Room"); click("Add my own song");
  check(fileClicks === 1, "file picker opened");
  check(played > 0, "sounds played");
} catch (e) { errors.push(String(e.stack || e)); }
console.log(errors.length ? "ERRORS: " + errors.join("\n") : "web app test passed");
process.exit(errors.length ? 1 : 0);
