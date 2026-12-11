// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy for Windows (browser) and Android: draws the engine's scenes.
// Copyright (C) 2026 Carol and Josh.
"use strict";

const $ = q => document.querySelector(q);
const statusEl = $("#status"), story = $("#story"), choicesEl = $("#choices"), rainbowEl = $("#rainbow");
const SETTINGS_KEY = "pink-rainbows-settings", PLAYERS_KEY = "pink-rainbows-players";
const settings = Object.assign({sounds: true, effects: 70, music: 60, voice: false, big: false},
  (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); } catch (e) { return {}; } })());
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } };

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

/* ----- the computer voice: only when asked, so it never talks over a screen reader ----- */
function say(text, force) {
  if (!force && !settings.voice) return;
  if (window.AppNative && AppNative.speak) AppNative.speak(text, 1, true);
  else if ("speechSynthesis" in window) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); }
}
function stopVoice() {
  if (window.AppNative && AppNative.stop) AppNative.stop();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/* ----- the game ----- */
const host = {
  load: () => { try { return localStorage.getItem(PLAYERS_KEY); } catch (e) { return null; } },
  save: text => { try { localStorage.setItem(PLAYERS_KEY, text); } catch (e) { /* storage full */ } },
  userSongs: () => userSongs.map(s => s.name),
  canPickSongs: true,
  userSongPlace: "Songs you add are kept only until you close the game."
};
const game = new Game(host);
let inputs = [];

function draw(scene) {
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
  rainbowEl.replaceChildren(...CHAPTERS.map(ch => {
    const s = document.createElement("span");
    s.className = ch.gem + (game.progress.gems.includes(ch.gem) ? " on" : "");
    return s;
  }));
  if (inputs.length) inputs[0].focus(); else story.focus();
  if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  playSound(scene.sound);
  playMusic(scene.music);
  say(`${scene.status} ${scene.text}`);
  if (scene.request === "pickSong") $("#song-file").click();
}
function pick(i) {
  playSound("click");
  draw(game.choose(i, inputs.map(x => x.value)));
}

$("#song-file").addEventListener("change", e => {
  const f = e.target.files && e.target.files[0];
  if (f) userSongs.push({name: f.name.replace(/\.[^.]+$/, ""), url: URL.createObjectURL(f)});
  e.target.value = "";
  draw(game.songRoom(f ? `Added ${f.name}.` : ""));
});

/* ----- settings ----- */
function bindSettings() {
  const b = (id, key, prop) => {
    const el = $(id);
    el[prop] = settings[key];
    el.addEventListener(prop === "checked" ? "change" : "input", () => {
      settings[key] = prop === "checked" ? el.checked : Number(el.value);
      if (key === "music" && musicEl) musicEl.volume = settings.music / 100;
      if (key === "big") document.body.classList.toggle("big", settings.big);
      saveSettings();
    });
  };
  b("#sounds", "sounds", "checked"); b("#effects-volume", "effects", "value"); b("#music-volume", "music", "value");
  b("#voice", "voice", "checked"); b("#big", "big", "checked");
  document.body.classList.toggle("big", settings.big);
}
bindSettings();
$("#read-aloud").addEventListener("click", () => say(`${statusEl.textContent} ${story.textContent}`, true));
$("#stop").addEventListener("click", () => { stopVoice(); stopMusic(); });
document.addEventListener("keydown", e => {
  if (e.key === "F1") { e.preventDefault(); draw(game.helpContents()); return; }
  if (e.key === "F2") { e.preventDefault(); story.focus(); return; }
  if (e.key === "Escape") { stopVoice(); stopMusic(); return; }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const t = e.target;
  if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
  if (/^[0-9]$/.test(e.key)) {
    const n = Number(e.key) || 10;
    if (n <= game.scene.choices.length) { e.preventDefault(); pick(n - 1); }
  }
});
draw(game.scene);
