// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy for Windows (browser) and Android: draws the engine's scenes,
// in the layout of Thunder Ridge Heroes. Copyright (C) 2026 Carol and Josh.
"use strict";

const $ = q => document.querySelector(q);
const titleEl = $("#title"), artEl = $("#art"), statusEl = $("#status"), story = $("#story"), choicesEl = $("#choices");
const SETTINGS_KEY = "pink-rainbows-settings", PLAYERS_KEY = "pink-rainbows-players";
let savedSettings = {};
try { savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; } catch (e) { savedSettings = {}; }
// Like Thunder Ridge Heroes: the first start asks whether you use a screen reader.
const firstStart = typeof savedSettings.voice !== "boolean";
const settings = Object.assign({}, SETTINGS_DEFAULTS, savedSettings);
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } applyLook(); };

/* ----- sound: WAV files made in memory, played with Audio elements ----- */
const soundUrls = {};
function urlFor(name, maker) {
  if (!soundUrls[name]) soundUrls[name] = URL.createObjectURL(new Blob([wavBytes(maker(name))], {type: "audio/wav"}));
  return soundUrls[name];
}
function playSound(name) {
  if (!settings.sounds || !name || !SOUND_DEFS[name] || typeof Audio !== "function") return;
  try { const a = new Audio(urlFor(name, makeSound)); a.volume = settings.effects / 100; a.play().catch(() => {}); } catch (e) { /* no audio */ }
}
let musicEl = null;
const userSongs = [];
function stopMusic() { if (musicEl) { musicEl.pause(); musicEl = null; } }
function playMusic(music) {
  if (music === undefined) return;
  stopMusic();
  if (music === null || typeof Audio !== "function") return;
  let src;
  if (typeof music === "object") { const s = userSongs[music.user]; if (!s) return; src = s.url; }
  else src = urlFor("music_" + music, () => makeMusic(music));
  try { musicEl = new Audio(src); musicEl.loop = true; musicEl.volume = settings.music / 100; musicEl.play().catch(() => {}); } catch (e) { musicEl = null; }
}

/* ----- the computer voice: Read aloud reads every screen, for players without a screen reader ----- */
function say(text, force) {
  if (!force && !settings.voice) return;
  if (window.AppNative && AppNative.speak) AppNative.speak(text, 1, true);
  else if ("speechSynthesis" in window) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function stopVoice() {
  if (window.AppNative && AppNative.stop) AppNative.stop();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}
function announce(text) { $("#live").textContent = text; say(text, true); }

/* ----- the game ----- */
const host = {
  load: () => { try { return localStorage.getItem(PLAYERS_KEY); } catch (e) { return null; } },
  save: text => { try { localStorage.setItem(PLAYERS_KEY, text); } catch (e) { /* storage full */ } },
  userSongs: () => userSongs.map(s => s.name),
  canPickSongs: true,
  userSongPlace: "Songs you add are kept only until you close the game.",
  settings, saveSettings, askScreenReader: firstStart
};
const game = new Game(host);
let inputs = [], timerId = 0;

function applyLook(color) {
  document.body.classList.toggle("large", !!settings.big);
  document.body.classList.toggle("contrast", !!settings.contrast);
  if (color && document.documentElement && document.documentElement.style) document.documentElement.style.setProperty("--bg", color);
}
function stopTimer() { if (timerId) clearInterval(timerId); timerId = 0; $("#timer").hidden = true; }
function startTimer(secs) {
  let left = secs * 10;
  $("#timer").hidden = false;
  $("#timer-text").textContent = secs + " seconds";
  timerId = setInterval(() => {
    left--;
    $("#timer-bar").value = Math.max(0, (left / (secs * 10)) * 100);
    if (left % 10 === 0) $("#timer-text").textContent = left / 10 + " seconds";
    if (left <= 0) { stopTimer(); draw(game.timeout()); }
  }, 100);
}
function draw(scene) {
  stopTimer();
  titleEl.textContent = scene.title;
  document.title = scene.title === "Pink Rainbows Fantasy" ? scene.title : scene.title + " - Pink Rainbows Fantasy";
  artEl.textContent = scene.art || "";
  applyLook(scene.color);
  statusEl.textContent = scene.status;
  story.textContent = scene.text;
  choicesEl.replaceChildren();
  inputs = (scene.fields || []).map(([label, secret], i) => {
    const input = document.createElement("input");
    input.id = `field-${i}`;
    input.type = secret ? "password" : "text";
    input.autocomplete = secret ? "current-password" : "nickname";
    input.setAttribute("aria-describedby", "story");
    if (scene.values && scene.values[i]) input.value = scene.values[i];
    const l = document.createElement("label");
    l.htmlFor = input.id; l.textContent = label;
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); pick(0); } });
    choicesEl.append(l, input);
    return input;
  });
  scene.choices.forEach((label, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = i < 10 ? `${i + 1}. ${label}` : label;
    b.addEventListener("click", () => pick(i));
    choicesEl.append(b);
  });
  if (inputs.length) inputs[0].focus(); else story.focus();
  if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  playSound(scene.sound);
  playMusic(scene.music);
  if (scene.timer) startTimer(scene.timer);
  // Read aloud, like Thunder Ridge Heroes: the words, then every choice with its number.
  say(`${scene.status} ${scene.text} ` + scene.choices.map((c, i) => `${i + 1}, ${c}.`).join(" "));
  if (scene.request === "pickSong") $("#song-file").click();
}
function pick(i) {
  playSound("click");
  draw(game.choose(i, inputs.map(x => x.value)));
}
function hearAgain() { playSound(game.scene.sound || "page"); story.focus(); say(`${game.scene.text}`); }
function toMenu() { stopVoice(); draw(game.menu()); }

$("#song-file").addEventListener("change", e => {
  const f = e.target.files && e.target.files[0];
  if (f) userSongs.push({name: f.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(f)});
  e.target.value = "";
  draw(game.songRoom(f ? `Added ${f.name}.` : ""));
});
$("#again").addEventListener("click", hearAgain);
$("#menu").addEventListener("click", toMenu);
$("#help").addEventListener("click", () => draw(game.helpContents()));
$("#settings").addEventListener("click", () => draw(game.settingsMenu()));
document.addEventListener("keydown", e => {
  if (e.key === "F1") { e.preventDefault(); draw(game.helpContents()); return; }
  if (e.key === "F2") { e.preventDefault(); settings.voice = !settings.voice; saveSettings(); if (!settings.voice) stopVoice(); announce("Reading aloud " + (settings.voice ? "on" : "off")); return; }
  if (e.key === "F3") { e.preventDefault(); settings.sounds = !settings.sounds; saveSettings(); announce("Sound effects " + (settings.sounds ? "on" : "off")); return; }
  if (e.key === "F4") { e.preventDefault(); settings.musicOn = !settings.musicOn; saveSettings(); if (!settings.musicOn) stopMusic(); announce("Music " + (settings.musicOn ? "on" : "off")); return; }
  if (e.key === "Escape") { e.preventDefault(); toMenu(); return; }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const t = e.target;
  if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
  if (e.key === "r" || e.key === "R") { e.preventDefault(); hearAgain(); return; }
  if (/^[0-9]$/.test(e.key)) {
    const n = Number(e.key) || 10;
    if (n <= game.scene.choices.length) { e.preventDefault(); pick(n - 1); }
  }
});
window.pauseGameAudio = () => { if (musicEl) musicEl.pause(); };
window.resumeGameAudio = () => { if (musicEl) musicEl.play().catch(() => {}); };
draw(game.scene);
