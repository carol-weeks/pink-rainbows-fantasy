// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: the look of every screen, in the style of Thunder Ridge Heroes.
// Each screen has a big title, a row of pictures and its own background color. White text on these
// colors is easy to read. The pictures are decoration only; screen readers skip them.
// Copyright (C) 2026 Carol and Josh.
"use strict";

var LOOK = {
  home: {title: "Pink Rainbows Fantasy", art: "🦄 🧸 🍓 👗 🌈 💖", color: "#c2185b"},
  first: {title: "Welcome", art: "🦄 🌈 💖", color: "#c2185b"},
  who: {title: "Who Is Playing?", art: "🦄 🧸 🍓 👗 🌈 💖", color: "#c2185b"},
  account: {title: "Players", art: "👤 🔑 💾", color: "#c2185b"},
  level: {title: "Choose a Level", art: "⭐ 🌟 👑", color: "#7b1fa2"},
  tale: {title: "The Tale of the Rainbow Hearts", art: "🌳 📖 🌙", color: "#5d4037"},
  opening: {title: "The Story Begins", art: "🌈 ☁️ 💔", color: "#7b1fa2"},
  charm: {title: "Choose Your Heart Charm", art: "💖 🦁 ✨", color: "#7b1fa2"},
  ending: {title: "The End of the Story", art: "🌈 ☁️ 💖", color: "#ad1457"},
  finale: {title: "The Rainbow Is Back!", art: "🎉 🌈 🦄 🧸 🎆", color: "#ad1457"},
  fun: {title: "Play Any Mini Game", art: "🎮 🎀 ⭐", color: "#1565c0"},
  songs: {title: "Song Room", art: "🎵 🎤 💃", color: "#4a148c"},
  closet: {title: "My Closet", art: "👗 👠 🎀", color: "#880e4f"},
  scores: {title: "My Scores", art: "🏆 ⭐", color: "#4e342e"},
  help: {title: "How to Play", art: "❓ 🎧 ⭐", color: "#37474f"},
  settings: {title: "Settings", art: "⚙️ 🔊 🎵", color: "#37474f"},
  lands: {
    cloud: {art: "☁️ 🦄 🌈", color: "#ad1457"},
    forest: {art: "🌲 🧸 🍯", color: "#2e7d32"},
    berry: {art: "🍓 🎂 🦔", color: "#c62828"},
    city: {art: "👗 ✨ 🌙", color: "#6a1b9a"},
    bridge: {art: "🌈 ☁️ 💛", color: "#7b5800"}
  }
};

// The Heart Charm the player chooses, like the power in Thunder Ridge Heroes.
var CHARMS = [
  {key: "kindness", name: "Kindness", says: "Your Kindness charm glows soft pink. Princess Puffcloud smiles: a kind heart can melt any storm."},
  {key: "courage", name: "Courage", says: "Your Courage charm shines bright gold. Brave Bramble stands up tall: together we can be brave."},
  {key: "imagination", name: "Imagination", says: "Your Imagination charm sparkles violet. Stella Starshine claps: you will think of something wonderful."}
];
