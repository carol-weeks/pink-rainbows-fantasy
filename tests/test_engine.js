// Plays the whole game with robot players. Run: node tests/test_engine.js
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
const www = path.join(__dirname, "..", "www");
const ctx = {console, Math, JSON, Date, Object, Array, String, Number, Set, unescape, encodeURIComponent};
vm.createContext(ctx);
vm.runInContext(["content.js", "fairytale.js", "look.js", "activities.js", "engine.js"].map(f => fs.readFileSync(path.join(www, f), "utf8").replace(/if \(typeof module[^\n]*\n/g, "\n")).join("\n;\n") +
  "\n;this.API = {STORY, LOOK, CHARMS, SETTINGS_DEFAULTS, FAIRY_TALE, LEVELS, TRIVIA_LITTLE, TRIVIA_GROWNUP, Game, Rng, FUN_GAMES, CHAPTERS, TRIVIA, TEAM, SONGS, MANUAL, Trivia, Maze, Team, DressUp, UnicornSpa, BerryBakeOff, DanceParty, StickerPairs, TeaParty, sha256hex};", ctx);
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

// The whole story through the scene engine, Thunder Ridge Heroes style, with a perfect player and saving.
const store = {text: null};
const settings = {};
const host = {load: () => store.text, save: t => { store.text = t; }, userSongs: () => ["My Song.mp3"], canPickSongs: true, userSongPlace: "",
  settings, saveSettings: () => { host.savedSettings = JSON.stringify(settings); }, askScreenReader: true};
let g = new A.Game(host, new A.Rng(5));
const pick = label => {
  const i = g.scene.choices.findIndex(c => c.includes(label));
  if (i < 0) throw new Error(`no "${label}" in: ${g.scene.choices.join(" | ")}`);
  return g.choose(i);
};
const looksRight = () => check(g.scene.title && g.scene.art && /^#[0-9a-f]{6}$/.test(g.scene.color), "scene look: " + g.scene.status);
try {
  // First start: the screen reader question, then Who is playing.
  check(g.scene.text.includes("Do you use a screen reader") && g.scene.choices.length === 2, "first run question");
  pick("No. Please read everything aloud");
  check(settings.voice === true && host.savedSettings, "read aloud turned on and saved");
  check(g.scene.title === "Who Is Playing?" && g.scene.choices.some(c => c.includes("Play as a guest")), "who is playing");
  looksRight();
  pick("New player");
  check(g.scene.fields.length === 3, "player form fields");
  g.choose(0, ["Lily", "ab", "ab"]);
  check(g.scene.text.includes("at least"), "short password refused");
  g.choose(0, ["Lily", "pony1", "pony1"]);
  check(g.player === "Lily" && g.scene.title === "Pink Rainbows Fantasy" && g.scene.text.includes("Welcome, Lily"), "player made, menu shown");
  check(!store.text.includes("pony1"), "password stored in the clear");
  // Settings, like Thunder Ridge Heroes.
  pick("Settings");
  check(g.scene.title === "Settings" && g.scene.choices.some(c => c.startsWith("Timer for questions: off")), "settings screen");
  pick("Read aloud (for players"); check(settings.voice === false, "read aloud off");
  pick("Timer for questions"); check(settings.timer === 1, "timer relaxed");
  pick("Change the level"); pick("Grown-up Challenge");
  check(g.level === "grownup" && g.scene.title === "Settings", "level chosen in settings");
  pick("Change the level"); pick("Little Star");
  pick("Back to the menu");
  // Little Star: the fairy tale, the short intro, the charm, the first land.
  pick("Start the story");
  check(g.scene.text === A.FAIRY_TALE.opening.little[0] && g.scene.title === "The Tale of the Rainbow Hearts", "fairy tale opens");
  pick("Next page"); pick("Previous page");
  check(g.scene.text === A.FAIRY_TALE.opening.little[0], "previous page");
  for (let n = 1; n < A.FAIRY_TALE.opening.little.length; n++) pick("Next page");
  check(g.scene.text.includes("the hero is you, Lily."), "player name in the tale");
  pick("Back to the menu"); pick("Continue the story");
  check(g.scene.text.includes("the hero is you, Lily."), "tale page kept");
  pick("Begin the adventure");
  check(g.scene.title === "The Story Begins" && g.scene.text.startsWith("The Rainbow Bridge lost its colors"), "short intro");
  pick("Next");
  check(g.scene.title === "Choose Your Heart Charm" && g.scene.choices.length === 4, "choose a charm");
  pick("Courage");
  check(g.scene.text === A.FAIRY_TALE.chapters.cloud.little && g.scene.text !== "", "tale page before Cloud Meadow");
  pick("Go on to Cloud Meadow");
  check(g.scene.title === "Land 1: Cloud Meadow" && g.scene.text.startsWith("Your Courage charm shines") && g.scene.text.includes("Up on the clouds") && g.scene.color === A.LOOK.lands.cloud.color, "land intro with charm notice");
  pick("Start: Unicorn and Rainbow Trivia");
  check(g.scene.title === "Unicorn and Rainbow Trivia" && g.scene.choices[0].startsWith("Play"), "activity intro");
  pick("Play Unicorn and Rainbow Trivia");
  check(g.act.options().length === 2 && g.scene.kind === "round" && g.scene.timer === 30, "little trivia: two choices and a 30 second timer");
  g.timeout();
  check(g.scene.text.startsWith("Too slow!"), "timer runs out");
  // Escape and Menu go back to the menu; Continue the story returns to the activity.
  g.menu();
  check(g.scene.title === "Pink Rainbows Fantasy", "menu");
  pick("Settings"); pick("Timer for questions"); pick("Timer for questions"); check(settings.timer === 0, "timer off"); pick("Back to the menu");
  pick("Settings"); pick("Change the level"); pick("Explorer"); pick("Back to the menu");
  pick("Start the story over");
  check(g.scene.text === A.FAIRY_TALE.opening.explorer[0], "explorer tale opening");
  pick("Skip the fairy tale");
  check(g.scene.text.startsWith("Welcome to the Rainbow Hearts Kingdom"), "story intro");
  pick("Next"); pick("Kindness");
  pick("Hear The Tale of the Rainbow Hearts so far");
  check(g.scene.text.includes(A.FAIRY_TALE.chapters.cloud.explorer.slice(0, 40)), "tale so far");
  pick("Back"); pick("Go on to Cloud Meadow");
  // Every land: intro, three activities one after another, then Chapter Complete; the last land leads to the ending.
  for (let ci = 0; ci < 5; ci++) {
    check(g.scene.title === `Land ${ci + 1}: ${A.CHAPTERS[ci].land}`, "land " + ci + ": " + g.scene.title);
    looksRight();
    pick("Start:");
    for (let k = 0; k < 3; k++) {
      check(g.scene.title === A.CHAPTERS[ci].activities[k].title, `activity ${ci}/${k} intro`);
      pick("Play ");
      let n = 0;
      while (g.act && !g.act.done && n++ < 500) g.choose(perfect(g.act));
      check(g.scene.kind === "result" && g.scene.title.endsWith("3 stars") && g.scene.art === "⭐⭐⭐", `result ${ci}/${k}: ${g.scene.title}`);
      pick("Go on with the story");
    }
    if (ci < 4) {
      check(g.scene.title === `${A.CHAPTERS[ci].land}: Chapter Complete!` && g.scene.art.startsWith("🏅") && g.progress.gems.length === ci + 1, "chapter complete " + ci);
      pick("Next chapter");
      check(g.scene.text === A.FAIRY_TALE.chapters[A.CHAPTERS[ci + 1].id].explorer, "tale page before land " + (ci + 1));
      pick("Go on to");
    }
  }
  check(g.scene.status.includes("rainbow is back") && g.scene.text.startsWith(A.STORY.ending) && g.scene.music === "song_unicorn", "ending reached");
  for (let n = 0; n < A.FAIRY_TALE.ending.explorer.length; n++) pick("Next");
  check(g.progress.finished && g.scene.title === "The Rainbow Is Back!" && g.scene.text.includes("sixth heart"), "last ending page");
  check(g.progress.gems.length === 5, "five gems");
  pick("Back to the menu");
  check(g.scene.choices[0] === "Play the story again", "play the story again");
  // Play any mini game, closet, songs.
  pick("Play any mini game");
  check(g.scene.choices.length === A.FUN_GAMES.length + 15 + 2, "every game in the list");
  pick("Dress-Up Studio");
  while (!g.act.done) g.choose(perfect(g.act));
  pick("Save this look to my closet");
  check(g.closet.length === 1, "closet saved");
  pick("Back to the game list"); pick("Back to the menu"); pick("Song Room");
  pick("Play Cloud Pony Parade");
  check(g.scene.music === "song_unicorn" && g.scene.text.includes("Chorus"), "song plays with words");
  pick("Back to the Song Room"); pick("Play my song");
  check(g.scene.music && g.scene.music.user === 0, "user song");
  pick("Back to the Song Room"); pick("Add my own song");
  check(g.scene.request === "pickSong", "song picker request");
  pick("Back to the Song Room"); pick("Back to the menu");
  pick("My scores");
  check(g.scene.text.includes("You brought back the rainbow"), "my scores");
  pick("Back to the menu"); pick("How to play");
  check(g.scene.choices.length === A.MANUAL.length + 1, "help contents");
  // Reopen: no screen reader question the second time, and the saved player loads.
  host.askScreenReader = false;
  g = new A.Game(host, new A.Rng(9));
  check(g.player === null && g.scene.title === "Who Is Playing?", "starts at who is playing");
  pick("Lily (password)");
  g.choose(0, ["wrong"]);
  check(g.scene.text.includes("not right"), "wrong password refused");
  g.choose(0, ["pony1"]);
  check(g.player === "Lily" && g.progress.finished && g.closet.length === 1 && g.totalStars() > 30, "saved game loaded");
  check(g.level === "explorer", "level saved with the player");
  // A half-finished story continues at the next activity.
  pick("Play the story again"); pick("Skip the fairy tale"); pick("Next"); pick("Imagination"); pick("Go on to");
  pick("Start:"); pick("Play "); while (!g.act.done) g.choose(perfect(g.act)); pick("Go on with the story");
  g = new A.Game(host, new A.Rng(11));
  pick("Lily"); g.choose(0, ["pony1"]);
  pick("Continue the story");
  check(g.scene.title === "The Cloud Maze" && g.scene.choices[0] === "Play The Cloud Maze", "continue at the next activity: " + g.scene.title);
  // A story saved before this version goes straight back to its land.
  const old = JSON.parse(store.text);
  old.players.Ruby = {created: "2026-12-11T00:00:00", best: {}, closet: [], level: "explorer",
    progress: {chapter: 1, done: {forest: [0]}, gems: ["pink"], started: true, finished: false, seen: {cloud: true, forest: true}}};
  store.text = JSON.stringify(old);
  g = new A.Game(host, new A.Rng(12));
  pick("Ruby"); pick("Continue the story");
  check(g.scene.title === A.CHAPTERS[1].activities[1].title && g.progress.charm === "kindness", "old save continues at its next activity: " + g.scene.title);
  // Guest play.
  g = new A.Game(host, new A.Rng(13));
  pick("Play as a guest");
  check(g.scene.title === "Pink Rainbows Fantasy" && g.scene.status.includes("guest"), "guest menu");
  g.menu(); check(g.scene.title === "Pink Rainbows Fantasy", "guest menu again");
  // A failed activity can be tried again or skipped, like Thunder Ridge Heroes.
  pick("Start the story"); pick("Skip the fairy tale"); pick("Next"); pick("Kindness"); pick("Go on to"); pick("Start:"); pick("Play ");
  let guard = 0;
  while (!g.act.done && guard++ < 50) g.choose(g.act.wrongChoice());
  check(g.scene.choices[0] === "Try again" && g.scene.choices.includes("Go on anyway") && g.scene.title.endsWith("0 stars"), "failed activity choices");
  pick("Go on anyway");
  check(g.scene.title === "The Cloud Maze", "go on anyway");
} catch (e) { fails++; console.log("FAIL:", e.stack); }

console.log(fails ? `${fails} failures` : "all engine tests passed");
process.exit(fails ? 1 : 0);
