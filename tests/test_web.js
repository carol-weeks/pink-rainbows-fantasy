// Runs the Windows and Android app (www/app.js) with a stand-in page. Run: node tests/test_web.js
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
let focused = null, fileClicks = 0, spoken = 0, played = 0;
function el(tag = "div", id) {
  return {tagName: tag.toUpperCase(), id, textContent: "", value: "", checked: false, children: [], listeners: {}, attrs: {}, className: "",
    classList: {toggle() {}}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; }, focus() { focused = this; },
    click() { if (this.id === "song-file") fileClicks++; (this.listeners.click || []).forEach(f => f()); }};
}
const ids = ["#status", "#story", "#choices", "#rainbow", "#sounds", "#effects-volume", "#music-volume", "#voice", "#big", "#read-aloud", "#stop", "#song-file"];
const nodes = Object.fromEntries(ids.map(q => [q, el(q === "#choices" ? "nav" : "div", q.slice(1))]));
nodes["#sounds"].checked = true;
const store = {}, docKeys = {};
function FakeAudio() { this.volume = 1; this.play = () => { played++; return Promise.resolve(); }; this.pause = () => {}; }
const ctx = {console, Math, JSON, Date, Object, Array, String, Number, Set, Promise, Uint8Array, ArrayBuffer, DataView, Float32Array, Blob: function () {},
  unescape, encodeURIComponent, URL: {createObjectURL: () => "blob:x"}, Audio: FakeAudio,
  document: {querySelector: q => nodes[q], createElement: t => el(t), addEventListener: (t, f) => { docKeys[t] = f; }, body: el("body")},
  localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }},
  speechSynthesis: {cancel() {}, speak() { spoken++; }}, SpeechSynthesisUtterance: function () {}};
ctx.window = ctx;
vm.createContext(ctx);
const www = path.join(__dirname, "..", "www");
vm.runInContext(["content.js", "fairytale.js", "activities.js", "engine.js", "sounds.js", "app.js"].map(f => fs.readFileSync(path.join(www, f), "utf8").replace(/if \(typeof module[^\n]*\n/g, "\n")).join("\n;\n") +
  "\n;this.G = game; this.inputs = () => inputs;", ctx);
const errors = [];
const check = (c, m) => { if (!c) errors.push(m); };
const buttons = () => nodes["#choices"].children.filter(c => c.tagName === "BUTTON");
const click = t => { const b = buttons().find(b => b.textContent.includes(t)); if (!b) throw new Error(`no ${t} in ${buttons().map(b => b.textContent).join(" | ")}`); b.click(); };
try {
  check(nodes["#story"].textContent.startsWith("Welcome to Pink Rainbows Fantasy"), "title");
  check(focused === nodes["#story"], "story focus");
  check(nodes["#rainbow"].children.length === 5, "rainbow strip");
  click("Sign in and save progress"); click("Make a new player");
  check(focused === ctx.inputs()[0], "name box focus");
  ctx.inputs()[0].value = "Zoe";
  click("Make player");
  check(ctx.G.player === "Zoe" && store["pink-rainbows-players"].includes("Zoe"), "player saved");
  click("Begin the adventure");
  check(nodes["#story"].textContent.startsWith("Once upon a time"), "fairy tale page");
  click("Skip the fairy tale"); click("Set off"); click("Go on to Cloud Meadow");
  click("Unicorn and Rainbow Trivia");
  while (!ctx.G.act.done) buttons()[ctx.G.act.questions[ctx.G.act.round][2]].click();
  check(nodes["#status"].textContent.includes("3 stars"), "trivia");
  click("Back to Cloud Meadow");
  docKeys.keydown({key: "1", preventDefault() {}, target: nodes["#story"]});
  check(ctx.G.act && ctx.G.act.title.includes("Trivia"), "number key 1");
  click("Leave this activity"); click("Back to the start"); click("Song Room"); click("Add my own song");
  check(fileClicks === 1, "file picker opened");
  check(played > 0, "sounds played");
  check(spoken === 0, "the game spoke without being asked");
} catch (e) { errors.push(String(e.stack || e)); }
console.log(errors.length ? "ERRORS: " + errors.join("\n") : "web app test passed");
process.exit(errors.length ? 1 : 0);
