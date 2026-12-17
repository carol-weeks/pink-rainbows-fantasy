// Plays the whole game with robot players. Run: node tests/test_engine.js
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
const www = path.join(__dirname, "..", "www");
const ctx = {console, Math, JSON, Date, Object, Array, String, Number, Set, unescape, encodeURIComponent};
vm.createContext(ctx);
vm.runInContext(["content.js", "fairytale.js", "activities.js", "engine.js"].map(f => fs.readFileSync(path.join(www, f), "utf8").replace(/if \(typeof module[^\n]*\n/g, "\n")).join("\n;\n") +
  "\n;this.API = {FAIRY_TALE, LEVELS, TRIVIA_LITTLE, TRIVIA_GROWNUP, Game, Rng, FUN_GAMES, CHAPTERS, TRIVIA, TEAM, SONGS, MANUAL, Trivia, Maze, Team, DressUp, UnicornSpa, BerryBakeOff, DanceParty, StickerPairs, TeaParty, sha256hex};", ctx);
const A = ctx.API;
let fails = 0;
const check = (c, m) => { if (!c) { fails++; if (fails < 15) console.log("FAIL:", m); } };

// SHA-256 against a known value.
check(A.sha256hex("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "sha256");
check(A.sha256hex("") === "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "sha256 empty");

// Content checks.
check(A.CHAPTERS.length === 5 && A.CHAPTERS.every(c => c.activities.length === 3), "five lands, three activities each");
for (const [bank, qs] of Object.entries(A.TRIVIA)) check(qs.length >= 5 && qs.every(q => q[1].length === 3 && new Set(q[1]).size === 3), "trivia bank " + bank);
// The fairy tale: every level has opening pages, a page for every land and ending pages, with no empty text.
for (const lv of Object.keys(A.LEVELS)) {
  check(A.FAIRY_TALE.opening[lv].length >= 4 && A.FAIRY_TALE.ending[lv].length >= 4, "fairy tale pages for " + lv);
  check(A.CHAPTERS.every(c => typeof A.FAIRY_TALE.chapters[c.id][lv] === "string" && A.FAIRY_TALE.chapters[c.id][lv].length > 40), "fairy tale land pages for " + lv);
  check(A.FAIRY_TALE.opening[lv].concat(A.FAIRY_TALE.ending[lv]).every(t => t.length > 40), "fairy tale page text for " + lv);
}
check(A.SONGS.length === 3 && A.SONGS.every(s => s.words.length >= 8), "three songs with words");

// A perfect player for each activity type.
function perfect(act) {
  if (act instanceof A.Trivia) return act.questions[act.round][2];
  if (act instanceof A.Team) return act.steps[act.round][2];
  if (act instanceof A.Maze) {
    // Walk the shortest path with a breadth-first search from the current cell.
    const goal = `${act.size - 1},${act.size - 1}`, start = act.pos.join(","), prev = {[start]: null}, q = [act.pos.slice()];
    while (q.length) {
      const [r, c] = q.shift();
      for (const d of act.open[`${r},${c}`]) {
        const STEP = {North: [-1, 0], East: [0, 1], South: [1, 0], West: [0, -1]};
        const k = `${r + STEP[d][0]},${c + STEP[d][1]}`;
        if (!(k in prev)) { prev[k] = [`${r},${c}`, d]; q.push([r + STEP[d][0], c + STEP[d][1]]); }
      }
    }
    let k = goal, first;
    while (prev[k]) { first = prev[k][1]; k = prev[k][0]; }
    return act.ways().indexOf(first);
  }
  if (act instanceof A.DanceParty) return act.showing ? 0 : act.moves.indexOf(act.seq[act.pos]);
  if (act instanceof A.UnicornSpa) return act.opts.indexOf(act.answer);
  if (act instanceof A.StickerPairs) { const h = act.hidden(); return act.first === null ? 0 : h.indexOf(h.find(k => act.cards[k] === act.cards[act.first])); }
  if (act instanceof A.TeaParty) return act.free().indexOf(act.answer[act.order[act.k]]);
  if (act instanceof A.DressUp) return act.offers[act.slot].findIndex(it => it[1].includes(act.themeId)) >= 0 ? act.offers[act.slot].findIndex(it => it[1].includes(act.themeId)) : 0;
  if (act instanceof A.BerryBakeOff) {
    const can = (amount, n) => amount === 0 ? n >= 0 : n > 0 && act.scoops.some(s => s <= amount && can(amount - s, n - 1));
    const i = act.scoops.findIndex(s => s <= act.target - act.bowl && can(act.target - act.bowl - s, act.best - act.used - 1));
    return i < 0 ? 0 : i;
  }
  return 0;
}

// Every activity finishes with random play, and perfect play wins.
// Level content checks.
for (const [name, banks, n] of [["little", A.TRIVIA_LITTLE, 2], ["grownup", A.TRIVIA_GROWNUP, 4]])
  for (const [bank, qs] of Object.entries(banks)) check(qs.length >= 5 && qs.every(q => q[1].length === n && new Set(q[1]).size === n && q[2] === 0), `${name} trivia ${bank}`);
check(A.CHAPTERS.every(c => c.short), "short chapter text for Little Stars");
for (const level of ["little", "explorer", "grownup"]) {
  check(new A.Maze(new A.Rng(1), "cloud", "", level).size === {little: 3, explorer: 4, grownup: 7}[level], "maze size " + level);
  check(new A.Trivia(new A.Rng(1), "city", "", level).options().length === {little: 2, explorer: 3, grownup: 4}[level], "trivia choices " + level);
  check(new A.Team(new A.Rng(1), "bridge", level).options().length === (level === "little" ? 2 : 3), "team choices " + level);
  check(new A.StickerPairs(new A.Rng(1), level).cards.length === {little: 6, explorer: 8, grownup: 12}[level], "stickers " + level);
  check(new A.TeaParty(new A.Rng(1), level).seats.length === {little: 2, explorer: 3, grownup: 4}[level], "tea seats " + level);
}
for (let seed = 0; seed < 150; seed++) {
  const r = new A.Rng(seed * 31 + 7);
  const level = ["little", "explorer", "grownup"][seed % 3];
  const makers = [rng => new A.Trivia(rng, "cloud", "", level), rng => new A.Maze(rng, "berry", "", level), ...Object.keys(A.TEAM).map(id => rng => new A.Team(rng, id, level)),
    ...A.FUN_GAMES.map(g => rng => g.make(rng, level))];
  for (const make of makers) {
    const act = make(new A.Rng(seed));
    let n = 0;
    while (!act.done && n++ < 20000) {
      const opts = act.options();
      check(opts.length > 0 && act.prompt(), `${act.title} has no choices`);
      const res = act.choose(r.randrange(opts.length));
      check(res && res.text && !/undefined|NaN/.test(res.text + (act.done ? "" : act.prompt()) + opts.join()), `${act.title} text: ${res && res.text}`);
    }
    check(act.done && [0, 1, 2, 3].includes(act.stars()), `${act.title} finished`);
    const best = make(new A.Rng(seed));
    n = 0;
    while (!best.done && n++ < 500) best.choose(perfect(best));
    check(best.stars() === 3 || best instanceof A.DressUp && best.stars() >= 2, `${best.title} (${level}) perfect play got ${best.stars()} stars`);
  }
}

// The whole story through the scene engine, with a perfect player and saving.
const store = {text: null};
const host = {load: () => store.text, save: t => { store.text = t; }, userSongs: () => ["My Song.mp3"], canPickSongs: true, userSongPlace: ""};
let g = new A.Game(host, new A.Rng(5));
const pick = label => {
  const i = g.scene.choices.findIndex(c => c.includes(label));
  if (i < 0) throw new Error(`no "${label}" in: ${g.scene.choices.join(" | ")}`);
  return g.choose(i);
};
try {
  pick("Sign in and save progress"); pick("Make a new player");
  check(g.scene.fields.length === 3, "player form fields");
  g.choose(0, ["Lily", "ab", "ab"]);
  check(g.scene.text.includes("at least"), "short password refused");
  g.choose(0, ["Lily", "pony1", "pony1"]);
  check(g.player === "Lily", "player made");
  check(!store.text.includes("pony1"), "password stored in the clear");
  pick("Change level"); pick("Grown-up Challenge"); pick("Back to the start");
  check(g.level === "grownup" && g.scene.choices.some(c => c.includes("Grown-up Challenge")), "level chosen");
  pick("Change level"); pick("Little Star"); pick("Back to the start");
  pick("Begin the adventure");
  check(g.scene.status.includes("The Tale of the Rainbow Hearts") && g.scene.text === A.FAIRY_TALE.opening.little[0], "fairy tale opens for Little Stars");
  pick("Next page"); pick("Previous page");
  check(g.scene.text === A.FAIRY_TALE.opening.little[0], "previous page");
  for (let n = 1; n < A.FAIRY_TALE.opening.little.length; n++) pick("Next page");
  check(g.scene.text.includes("the hero is you, Lily.") && !g.scene.text.includes("{name}"), "player name in the tale");
  // Leaving in the middle of the tale and coming back returns to the same page.
  pick("Back to the start"); pick("Continue my story");
  check(g.scene.text.includes("the hero is you, Lily."), "tale page kept");
  pick("Begin the adventure");
  check(g.scene.text.startsWith("The Rainbow Bridge lost its colors"), "short intro for Little Stars");
  pick("Set off for Cloud Meadow");
  check(g.scene.text === A.FAIRY_TALE.chapters.cloud.little, "tale page before Cloud Meadow");
  pick("Go on to Cloud Meadow");
  check(g.scene.text.startsWith("Up on the clouds"), "short land text");
  pick("Unicorn and Rainbow Trivia");
  check(g.act.options().length === 2, "little trivia has two choices");
  pick("Leave this activity"); pick("Back to the start");
  pick("Change level"); pick("Explorer"); pick("Back to the start");
  pick("Start a new story");
  check(g.scene.text === A.FAIRY_TALE.opening.explorer[0], "explorer tale opening");
  pick("Skip the fairy tale");
  check(g.scene.text.startsWith("Welcome to the Rainbow Hearts Kingdom"), "story intro");
  pick("Set off for Cloud Meadow");
  pick("Hear The Tale of the Rainbow Hearts so far");
  check(g.scene.text.includes(A.FAIRY_TALE.opening.explorer[4].slice(0, 60)) && g.scene.text.includes(A.FAIRY_TALE.chapters.cloud.explorer.slice(0, 40)), "tale so far");
  pick("Back"); pick("Go on to Cloud Meadow");
  for (let ci = 0; ci < 5; ci++) {
    check(g.scene.status.includes(A.CHAPTERS[ci].land), "land " + ci);
    for (let k = 0; k < 3; k++) {
      pick(A.CHAPTERS[ci].activities[k].title);
      let n = 0;
      while (g.act && !g.act.done && n++ < 500) g.choose(perfect(g.act));
      if (k < 2) pick("Back to");
    }
    if (ci < 4) { pick("Claim the"); check(g.progress.gems.length === ci + 1, "gem " + ci); pick("Travel to");
      check(g.scene.text === A.FAIRY_TALE.chapters[A.CHAPTERS[ci + 1].id].explorer, "tale page before land " + (ci + 1)); pick("Go on to"); }
    else pick("Claim the");
  }
  check(g.progress.finished && g.scene.status.includes("rainbow is back"), "ending reached");
  check(g.scene.music === "song_unicorn", "ending music");
  pick("Hear how The Tale of the Rainbow Hearts ends");
  check(g.scene.text === A.FAIRY_TALE.ending.explorer[0].replace("{name}", "Lily"), "tale ending first page");
  for (let n = 1; n < A.FAIRY_TALE.ending.explorer.length; n++) pick("Next page");
  check(g.scene.text.includes("sixth heart") && !g.scene.choices.some(c => c.includes("Next page")), "tale ending last page");
  pick("Back to the ending");
  check(g.scene.status.includes("rainbow is back") && g.scene.music === undefined, "back to the ending keeps the music");
  // Fun Corner, closet, songs.
  pick("Back to the start"); pick("Fun Corner"); pick("Dress-Up Studio");
  while (!g.act.done) g.choose(perfect(g.act));
  pick("Save this look to my closet");
  check(g.closet.length === 1, "closet saved");
  pick("Fun Corner"); pick("Song Room");
  pick("Play Cloud Pony Parade");
  check(g.scene.music === "song_unicorn" && g.scene.text.includes("Chorus"), "song plays with words");
  pick("Back to the Song Room"); pick("Play my song");
  check(g.scene.music && g.scene.music.user === 0, "user song");
  pick("Back to the Song Room"); pick("Add my own song");
  check(g.scene.request === "pickSong", "song picker request");
  pick("Back to the Song Room"); pick("Back to the start");
  pick("My scores");
  check(g.scene.text.includes("You brought back the rainbow") && g.scene.text.includes("Dress-Up Studio: 3 stars") || g.scene.text.includes("Dress-Up Studio: 2 stars"), "my scores: " + g.scene.text.slice(0, 200));
  pick("Back to the start"); pick("Help");
  check(g.scene.choices.length === A.MANUAL.length + 1, "help contents");
  // Sign out and back in from a fresh start, as if the app was reopened.
  g = new A.Game(host, new A.Rng(9));
  check(g.player === null, "starts as guest");
  pick("Sign in and save progress"); pick("Sign in as Lily (password)");
  g.choose(0, ["wrong"]);
  check(g.scene.text.includes("not right"), "wrong password refused");
  g.choose(0, ["pony1"]);
  check(g.player === "Lily" && g.progress.finished && g.closet.length === 1 && g.totalStars() > 30, "saved game loaded");
  check(g.level === "explorer", "level saved with the player");
  // A half-finished story continues in the same land.
  pick("Back to the start"); pick("Start a new story"); pick("Skip the fairy tale"); pick("Set off"); pick("Go on to");
  pick("Unicorn and Rainbow Trivia"); while (!g.act.done) g.choose(perfect(g.act)); pick("Back to");
  g = new A.Game(host, new A.Rng(11));
  pick("Sign in and save progress"); pick("Sign in as Lily"); g.choose(0, ["pony1"]);
  pick("Continue my story");
  check(g.scene.status.includes("Cloud Meadow") && g.scene.choices[0].includes("done"), "continue in the same land");
  // A story saved before the fairy tale existed goes straight back to its land, with no tale pages in the way.
  const old = JSON.parse(store.text);
  old.players.Ruby = {created: "2026-12-11T00:00:00", best: {}, closet: [], level: "explorer",
    progress: {chapter: 1, done: {}, gems: ["pink"], started: true, finished: false, seen: {cloud: true, forest: true}}};
  store.text = JSON.stringify(old);
  g = new A.Game(host, new A.Rng(12));
  pick("Sign in and save progress"); pick("Sign in as Ruby"); pick("Continue my story");
  check(g.scene.status.includes("Cuddle Cub Forest") && !g.scene.status.includes("Tale"), "old save continues in its land");
} catch (e) { fails++; console.log("FAIL:", e.stack); }

console.log(fails ? `${fails} failures` : "all engine tests passed");
process.exit(fails ? 1 : 0);
