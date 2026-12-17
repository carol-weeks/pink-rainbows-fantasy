// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: the story flow, sign-in and saving, as plain "scenes".
// Copyright (C) 2026 Carol and Josh.
// The Linux (GTK3) and web (Windows, Android) apps only draw scenes and pass choices back,
// so all three versions behave exactly the same.
//
// A scene is {title, art, color, status, text, choices: [label...], fields: [[label, secret]...], sound, music,
//   request, timer, kind}. Title, art and color give every screen the Thunder Ridge Heroes look (www/look.js).
//   music: undefined = keep playing, null = stop, "song_unicorn" etc., or {user: index} for the player's own song.
//   request: "pickSong" asks the web app to open a file picker.
// host = {load(): string|null, save(text), userSongs(): [names], canPickSongs: bool, userSongPlace: text,
//         settings: the device settings object, saveSettings(), askScreenReader: bool (first start on Windows and Android)}
"use strict";

/* ---------- SHA-256 (small, for password locks; not for real secrets) ---------- */
function sha256hex(text) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const bytes = Array.from(unescape(encodeURIComponent(text)), ch => ch.charCodeAt(0));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
function hashPassword(password, salt) {
  let x = salt + ":" + password;
  for (let i = 0; i < 2000; i++) x = sha256hex(salt + x);
  return x;
}

const MIN_PASSWORD = 4, MAX_NAME = 24;
const GEM_ORDER = CHAPTERS.map(c => c.gem);
// Device settings, the same on every version, like Thunder Ridge Heroes.
const SETTINGS_DEFAULTS = {sounds: true, effects: 70, musicOn: true, music: 60, voice: false, timer: 0, big: false, contrast: false};
const TIMERS = [["off", 0], ["relaxed, 20 seconds", 20], ["fast, 8 seconds", 8]];
const PRAISE = ["Yes!", "Great!", "Wonderful!", "Sparkly!", "Super!", "Hooray!"];

class Game {
  constructor(host, rng) {
    this.host = host;
    this.rng = rng || new Rng();
    this.settings = host.settings || Object.assign({}, SETTINGS_DEFAULTS);
    for (const [k, v] of Object.entries(SETTINGS_DEFAULTS)) if (typeof this.settings[k] !== typeof v) this.settings[k] = v;
    this.data = {version: 1, last: null, players: {}};
    try {
      const loaded = JSON.parse(host.load() || "null");
      if (loaded && typeof loaded.players === "object") this.data = loaded;
    } catch (e) { /* broken save: start fresh */ }
    this.player = null;
    this.tries = 0;
    this.level = "explorer";
    this.notice = "";
    this.resetStory();
    this.best = {}; this.closet = [];
    if (host.askScreenReader) this.firstRun(); else this.whoIsPlaying();
  }

  /* ----- state ----- */
  resetStory() {
    this.progress = {stage: "new", chapter: 0, step: 0, done: {}, gems: [], started: false, finished: false, seen: {},
      taleOpeningDone: false, talesHeard: [], talePage: 0, charm: null, endPage: 0};
  }
  // Stories saved before this version: carry on in the same land, at the first activity not yet done.
  fixProgress() {
    const p = this.progress;
    if (typeof p.taleOpeningDone !== "boolean") p.taleOpeningDone = Boolean(p.started);
    if (!Array.isArray(p.talesHeard)) p.talesHeard = Object.keys(p.seen || {}).filter(id => FAIRY_TALE.chapters[id]);
    p.talePage = Math.max(0, Number(p.talePage) || 0);
    p.done = p.done || {}; p.gems = Array.isArray(p.gems) ? p.gems : []; p.seen = p.seen || {};
    p.chapter = Math.max(0, Math.min(CHAPTERS.length, Number(p.chapter) || 0));
    if (!["new", "tale", "opening", "charm", "intro", "games", "outro", "ending"].includes(p.stage)) {
      if (p.finished) p.stage = "ending";
      else if (!p.started) p.stage = "new";
      else if (p.chapter >= CHAPTERS.length) p.stage = "ending";
      else {
        const done = p.done[CHAPTERS[p.chapter].id] || [];
        p.step = [0, 1, 2].find(k => !done.includes(k));
        if (p.step === undefined) { p.step = 3; p.stage = "outro"; } else p.stage = done.length ? "games" : "intro";
      }
    }
    if (p.charm === undefined) p.charm = p.started ? "kindness" : null;
    p.step = Math.max(0, Number(p.step) || 0);
    p.endPage = Math.max(0, Number(p.endPage) || 0);
  }
  hasStory() { return this.progress.started; }
  totalStars() { return Object.values(this.best).reduce((a, b) => a + b, 0); }
  starsText(n) { return !n ? "no stars yet" : `${n} star${n === 1 ? "" : "s"}`; }
  charmName() { const c = CHARMS.find(x => x.key === this.progress.charm); return c ? c.name : "Heart"; }
  save() {
    if (!this.player) return;
    const p = this.data.players[this.player];
    if (!p) return;
    p.progress = JSON.parse(JSON.stringify(this.progress));
    p.best = Object.assign({}, this.best);
    p.closet = this.closet.slice(0, 20);
    p.level = this.level;
    p.updated = new Date().toISOString().slice(0, 19);
    this.writeAll();
  }
  writeAll() { try { this.host.save(JSON.stringify(this.data)); } catch (e) { /* storage full or unavailable */ } }
  saveSettings() { if (this.host.saveSettings) this.host.saveSettings(); }

  /* ----- scene building ----- */
  // look: a key of LOOK, a land id, or an object {title, art, color}.
  show(look, status, text, choices, extra) {
    const base = typeof look === "string" ? (LOOK[look] || (LOOK.lands[look] && Object.assign({title: CHAPTERS.find(c => c.id === look).land}, LOOK.lands[look])) || LOOK.home) : look;
    // A notice (such as what your charm says) waits for the next screen that is not a fairy tale page.
    if (this.notice && !(extra && extra.keepNotice)) { text = this.notice + "\n\n" + text; this.notice = ""; }
    this.actions = choices.map(c => c[1]);
    this.scene = Object.assign({title: base.title, art: base.art, color: base.color, status, text,
      choices: choices.map(c => c[0]), fields: [], timer: 0, kind: "page"}, extra || {});
    this.save();
    return this.scene;
  }
  landLook(ci, title) { const ch = CHAPTERS[ci]; return Object.assign({title: title || `Land ${ci + 1}: ${ch.land}`}, LOOK.lands[ch.id]); }
  choose(i, values) {
    const act = this.actions && this.actions[i];
    if (act) act(values || []);
    return this.scene;
  }
  // The Menu button and Escape, like Thunder Ridge Heroes.
  menu() { return this.player || this.guest ? this.title() : this.whoIsPlaying(); }
  // Time ran out in a timed question (Settings, Timer).
  timeout() {
    if (!this.act || this.act.done || !this.act.wrongChoice || this.scene.kind !== "round") return this.scene;
    this.slow = true;
    return this.answer(this.act.wrongChoice());
  }

  /* ----- first start and who is playing ----- */
  firstRun() {
    return this.show("first", "Welcome to Pink Rainbows Fantasy!", "Welcome to Pink Rainbows Fantasy! Do you use a screen reader, like TalkBack, Narrator or NVDA?", [
      ["Yes, I use a screen reader. The game will not read aloud by itself.", () => { this.settings.voice = false; this.saveSettings(); this.whoIsPlaying(); }],
      ["No. Please read everything aloud.", () => { this.settings.voice = true; this.saveSettings(); this.whoIsPlaying(); }]], {music: null});
  }
  whoIsPlaying() {
    this.guest = false;
    const names = this.names();
    const choices = names.map(n => [`${n}${this.data.players[n].hash ? " (password)" : ""}, ${this.starsText(Object.values(this.data.players[n].best || {}).reduce((a, b) => a + b, 0))}`, () => this.choosePlayer(n)]);
    choices.push(["New player", () => this.newPlayerForm()], ["Play as a guest (not saved)", () => { this.guest = true; this.title(); }]);
    return this.show("who", "Who is playing?", "Welcome to Pink Rainbows Fantasy! Who is playing? " + (names.length ? "Pick your name, make a new player, or play as a guest." : "Make a new player so your story and stars are saved, or play as a guest."), choices, {music: null});
  }

  /* ----- the menu ----- */
  title() {
    const st = this.progress, who = this.player || "friend";
    const choices = [];
    if (st.finished) choices.push(["Play the story again", () => this.startStory()]);
    else choices.push([this.hasStory() ? "Continue the story" : "Start the story", () => this.hasStory() ? this.resumeStory() : this.startStory()]);
    if (this.hasStory() && !st.finished) choices.push(["Start the story over", () => this.startStory()]);
    choices.push(["Play any mini game", () => this.funCorner()], ["Song Room", () => this.songRoom()], ["My scores", () => this.myScores()],
      ["How to play", () => this.helpContents()], ["Settings", () => this.settingsMenu()],
      [this.player ? "Switch player" : "Sign in or make a player", () => { this.signOut(); this.whoIsPlaying(); }]);
    const where = st.finished ? "You brought back the rainbow!" : this.hasStory() && st.chapter < CHAPTERS.length ? `You are in land ${st.chapter + 1} of 5: ${CHAPTERS[st.chapter].land}.` : "A new adventure is waiting.";
    const lv = LEVELS[this.level];
    return this.show("home", this.player ? `Signed in as ${this.player}. Your progress saves by itself.` : "Playing as a guest. Your game is not saved.",
      `Welcome, ${who}! ${where} ${this.gemsText()}You have ${this.starsText(this.totalStars())}. Level: ${lv.name}, ${lv.ages}.`, choices, {music: null});
  }
  levelMenu(back) {
    back = back || (() => this.settingsMenu());
    const choices = Object.entries(LEVELS).map(([id, lv]) => [`${lv.name}, ${lv.ages}${id === this.level ? " (chosen)" : ""}`, () => {
      this.level = id;
      this.notice = `You chose ${lv.name}, for ${lv.ages}: ${lv.about}`;
      back();
      this.scene.sound = "sparkle";
    }]);
    choices.push(["Back", back]);
    return this.show("level", "Choose a level.", "Choose the level that fits the player. Each player keeps their own level.\n" +
      Object.values(LEVELS).map(lv => `${lv.name}, ${lv.ages}: ${lv.about}`).join("\n"), choices);
  }

  /* ----- the story, step by step like Thunder Ridge Heroes ----- */
  startStory() {
    const finishedBefore = this.progress.finished;
    this.resetStory();
    this.progress.started = true;
    this.progress.stage = "tale";
    if (finishedBefore) this.progress.finished = false;
    return this.taleOpening(0);
  }
  resumeStory() {
    const p = this.progress;
    if (p.stage === "new") return this.startStory();
    if (p.stage === "tale") return this.taleOpening(p.talePage);
    if (p.stage === "opening") return this.storyIntro();
    if (p.stage === "charm") return this.chooseCharm();
    if (p.stage === "games") return this.activityIntro();
    if (p.stage === "outro") return this.chapterComplete();
    if (p.stage === "ending") return this.endingPage(p.endPage);
    return this.chapterIntro();
  }
  hub() { return this.resumeStory(); }
  storyIntro() {
    this.progress.stage = "opening";
    return this.show("opening", "The story begins.", this.level === "little" ? STORY.shortIntro : STORY.intro,
      [["Next", () => this.chooseCharm()], ["Back to the menu", () => this.title()]], {sound: "sparkle"});
  }
  chooseCharm() {
    this.progress.stage = "charm";
    return this.show("charm", "Choose your Heart Charm.", "Before you set off, Princess Puffcloud gives you a Heart Charm to wear on your journey. Which charm will you carry?",
      CHARMS.map(c => [c.name, () => {
        this.progress.charm = c.key; this.progress.chapter = 0; this.progress.step = 0;
        this.notice = c.says + " Twinkle sneezes sparkles all over you!";
        this.chapterIntro();
      }]).concat([["Back to the menu", () => this.title()]]), {sound: "chime"});
  }
  gemsText() { return this.progress.gems.length ? `Heart Gems: ${this.progress.gems.join(", ")}. ` : "No Heart Gems yet. "; }
  chapterIntro() {
    const p = this.progress, ci = p.chapter;
    if (ci >= CHAPTERS.length) return this.endingPage(0);
    const ch = CHAPTERS[ci];
    if (!p.talesHeard.includes(ch.id) && FAIRY_TALE.chapters[ch.id]) return this.taleChapter();
    p.stage = "intro"; p.step = 0; p.seen[ch.id] = true;
    const a = ch.activities[0];
    return this.show(this.landLook(ci), `Land ${ci + 1} of 5: ${ch.land}. ${this.gemsText()}`,
      (this.level === "little" ? ch.short : ch.intro) + `\n\nYour ${this.charmName()} charm sparkles. To win the ${cap(ch.gem)} Heart Gem, play three activities, one after another.`,
      [[`Start: ${a.title}`, () => { p.stage = "games"; p.step = 0; this.activityIntro(); }],
       [`Hear ${FAIRY_TALE.title} so far`, () => this.taleSoFar(() => this.chapterIntro())], ["Back to the menu", () => this.title()]],
      {sound: "chime", music: null});
  }
  activityIntro() {
    const p = this.progress, ci = p.chapter, k = p.step, ch = CHAPTERS[ci];
    if (k >= ch.activities.length) return this.chapterComplete();
    const a = ch.activities[k], key = storyActivityKey(ci, k), best = this.best[key] || 0;
    const act = makeStoryActivity(ci, k, this.rng, this.level);
    return this.show(this.landLook(ci, a.title), `${ch.land}, activity ${k + 1} of 3.`,
      act.rules + (best ? ` Your best: ${best} of 3 stars.` : ""),
      [[`Play ${a.title}`, () => this.startActivity(act, {story: true, chapter: ci, index: k, key})], ["Back to the menu", () => this.title()]]);
  }
  nextInStory() {
    const p = this.progress, ch = CHAPTERS[p.chapter];
    p.done[ch.id] = p.done[ch.id] || [];
    if (!p.done[ch.id].includes(p.step)) p.done[ch.id].push(p.step);
    p.step++;
    if (p.step < ch.activities.length) { p.stage = "games"; return this.activityIntro(); }
    return this.chapterComplete();
  }
  chapterComplete() {
    const p = this.progress, ci = p.chapter, ch = CHAPTERS[ci];
    p.stage = "outro";
    if (!p.gems.includes(ch.gem)) p.gems.push(ch.gem);
    const last = ci >= CHAPTERS.length - 1;
    if (last) { p.stage = "ending"; p.endPage = 0; return this.endingPage(0); }
    return this.show(this.landLook(ci, `${ch.land}: Chapter Complete!`), `You won the ${cap(ch.gem)} Heart Gem!`,
      ch.outro + `\n\nNext stop: ${CHAPTERS[ci + 1].land}.`,
      [["Next chapter", () => { p.chapter = ci + 1; p.step = 0; this.chapterIntro(); }], ["Back to the menu", () => this.title()]],
      {sound: "gem", art: "🏅 " + LOOK.lands[ch.id].art});
  }
  winGem(ci) { return this.chapterComplete(); }
  // The ending: the story's own ending, then Grandmother Willowbelle closes the fairy tale.
  endingPages() { return [STORY.ending + "\n\nThank you for playing Pink Rainbows Fantasy!"].concat(FAIRY_TALE.ending[this.taleLevel()].map(t => this.taleFill(t))); }
  endingPage(page) {
    const p = this.progress, pages = this.endingPages();
    page = Math.max(0, Math.min(page, pages.length - 1));
    p.stage = "ending"; p.endPage = page; p.chapter = CHAPTERS.length;
    if (!p.gems.includes("gold")) p.gems.push("gold");
    const last = page === pages.length - 1;
    const choices = last ? [["Back to the menu", () => { p.finished = true; this.title(); }], ["Dance Party", () => { p.finished = true; this.startFun(FUN_GAMES.findIndex(g => g.key === "dance")); }]]
      : [["Next", () => this.endingPage(page + 1)]];
    if (page > 0) choices.push(["Previous page", () => this.endingPage(page - 1)]);
    if (last) p.finished = true;
    return this.show(last ? "finale" : "ending", page === 0 ? "The rainbow is back! The end." : `The end of ${FAIRY_TALE.title}. Page ${page} of ${pages.length - 1}.`,
      pages[page], choices, page === 0 ? {sound: "fanfare", music: this.settings.musicOn ? "song_unicorn" : null} : {sound: last ? "chime" : "page"});
  }
  ending() { return this.endingPage(0); }

  /* ----- the fairy tale (www/fairytale.js), told by Grandmother Willowbelle ----- */
  taleLevel() { return FAIRY_TALE.opening[this.level] ? this.level : "explorer"; }
  taleFill(text) { return text.split("{name}").join(this.player || (this.level === "little" ? "little star" : "my friend")); }
  taleOpening(page) {
    const pages = FAIRY_TALE.opening[this.taleLevel()];
    page = Math.min(Math.max(0, page), pages.length - 1);
    this.progress.started = true; this.progress.stage = "tale";
    this.progress.talePage = page;
    const last = page === pages.length - 1;
    const choices = [[last ? "Begin the adventure" : "Next page of the fairy tale", () => last ? this.endTaleOpening() : this.taleOpening(page + 1)]];
    if (page > 0) choices.push(["Previous page", () => this.taleOpening(page - 1)]);
    choices.push(["Skip the fairy tale and begin the adventure", () => this.endTaleOpening()], ["Back to the menu", () => this.title()]);
    return this.show("tale", `${FAIRY_TALE.title}, told by ${FAIRY_TALE.teller}. Page ${page + 1} of ${pages.length}.`, this.taleFill(pages[page]), choices,
      {sound: page === 0 ? "sparkle" : "page", music: null});
  }
  endTaleOpening() {
    this.progress.taleOpeningDone = true;
    this.progress.talePage = 0;
    return this.storyIntro();
  }
  taleChapter() {
    const ci = this.progress.chapter, ch = CHAPTERS[ci];
    const goOn = () => { if (!this.progress.talesHeard.includes(ch.id)) this.progress.talesHeard.push(ch.id); this.chapterIntro(); };
    return this.show("tale", `${FAIRY_TALE.title}, before land ${ci + 1}: ${ch.land}.`, this.taleFill(FAIRY_TALE.chapters[ch.id][this.taleLevel()]),
      [[`Go on to ${ch.land}`, goOn], [`Hear ${FAIRY_TALE.title} so far`, () => this.taleSoFar(() => this.taleChapter())], ["Back to the menu", () => this.title()]],
      {sound: "page", music: null, keepNotice: true});
  }
  taleSoFar(back) {
    const lvl = this.taleLevel(), parts = FAIRY_TALE.opening[lvl].slice();
    const heard = CHAPTERS.filter((c, i) => FAIRY_TALE.chapters[c.id] && (this.progress.talesHeard.includes(c.id) || i === this.progress.chapter));
    heard.forEach(c => parts.push(FAIRY_TALE.chapters[c.id][lvl]));
    if (this.progress.finished) FAIRY_TALE.ending[lvl].forEach(t => parts.push(t));
    return this.show("tale", `${FAIRY_TALE.title}: the tale so far.`, this.taleFill(parts.join("\n\n")), [["Back", back]]);
  }

  /* ----- running any activity ----- */
  startActivity(act, info) {
    this.act = act; this.info = info;
    this.info.firstTurn = true;
    return this.turn(act.rules, "page");
  }
  actLook() {
    if (this.info.story) return this.landLook(this.info.chapter, this.act.title);
    return Object.assign({}, LOOK.fun, {title: this.act.title});
  }
  turn(before, sound) {
    const act = this.act;
    const choices = act.options().map((label, i) => [label, () => this.answer(i)]);
    choices.push(["Hear the rules again", () => this.turn(act.rules)]);
    const extra = {sound, kind: "round"};
    if (this.info.music && this.info.firstTurn && this.settings.musicOn) extra.music = this.rng.choice(SONGS).tune;
    this.info.firstTurn = false;
    const secs = act.wrongChoice ? [0, 20, 8][this.settings.timer | 0] || 0 : 0;
    if (secs) extra.timer = Math.round(secs * (this.level === "little" ? 1.5 : 1));
    return this.show(this.actLook(), act.title + ".", `${before}\n\n${act.prompt()}`, choices, extra);
  }
  answer(i) {
    const act = this.act, r = act.choose(i);
    if (this.slow) { r.text = "Too slow! " + r.text; this.slow = false; }
    if (!act.done) return this.turn(r.text, r.sound);
    const stars = act.stars(), key = this.info.key, old = this.best[key] || 0;
    if (stars > old) this.best[key] = stars;
    const words = stars === 3 ? "Amazing! Perfectly sparkly!" : stars === 2 ? "Great job!" : stars === 1 ? "Good try! You earned a star." : "No stars this time. Friends never give up!";
    const choices = [];
    if (this.info.story) {
      const again = () => this.startActivity(makeStoryActivity(this.info.chapter, this.info.index, this.rng, this.level), Object.assign({}, this.info));
      if (act.passed) choices.push(["Go on with the story", () => this.nextInStory()], ["Play again", again]);
      else choices.push(["Try again", again], ["Go on anyway", () => this.nextInStory()]);
    } else {
      if (act instanceof DressUp) {
        const look = `${cap(act.themeName)}: ${act.description}`;
        choices.push(["Save this look to my closet", () => {
          this.closet.unshift(look);
          this.closet = this.closet.slice(0, 20);
          this.show("closet", "Saved to your closet.", `Your look is in your closet. ${this.player ? "" : "Sign in to keep your closet after you close the game."}`,
            [["Dress up again", () => this.startFun(this.info.fun)], ["Back to the game list", () => this.funCorner()]], {sound: "sparkle"});
        }]);
      }
      choices.push(["Play again", () => this.info.fun !== undefined ? this.startFun(this.info.fun) : this.startActivity(this.info.again(), Object.assign({}, this.info))],
        ["Back to the game list", () => this.funCorner()]);
    }
    choices.push(["Back to the menu", () => this.title()]);
    const look = Object.assign({}, this.actLook(), {title: `${act.title}: ${stars} star${stars === 1 ? "" : "s"}`, art: "⭐".repeat(stars) || "💖"});
    return this.show(look, `${act.title} finished. ${this.starsText(stars)}.`,
      `${r.text}\n\n${words} You earned ${stars} of 3 stars.${stars > old && old > 0 ? " That is a new best!" : ""}${this.best[key] ? ` Your best is ${this.best[key]} of 3.` : ""}`,
      choices, {sound: r.sound, music: this.info.music ? null : undefined, kind: "result"});
  }
  leave() { return this.title(); }

  /* ----- Play any mini game (the Fun Corner) ----- */
  funCorner() {
    const choices = FUN_GAMES.map((g, i) => [`${g.title}: ${g.about}. ${this.starsLabel(this.best["fun-" + g.key])}`, () => this.startFun(i)]);
    CHAPTERS.forEach((ch, ci) => ch.activities.forEach((a, k) => {
      const key = storyActivityKey(ci, k);
      choices.push([`${ch.land}: ${a.title}. ${this.starsLabel(this.best[key])}`,
        () => this.startActivity(makeStoryActivity(ci, k, this.rng, this.level), {key, again: () => makeStoryActivity(ci, k, this.rng, this.level)})]);
    }));
    choices.push(["My closet", () => this.showCloset()], ["Back to the menu", () => this.title()]);
    const total = FUN_GAMES.length + CHAPTERS.length * 3;
    return this.show("fun", "Play any mini game.", `Pick one of the ${total} games: the Fun Corner games, and every trivia, maze and teamwork game from the story. Playing them here does not change your story. You have ${this.starsText(this.totalStars())}.`, choices, {music: null});
  }
  starsLabel(n) { return n ? `${n} ${n === 1 ? "star" : "stars"}` : "not played yet"; }
  startFun(i) {
    const g = FUN_GAMES[i];
    return this.startActivity(g.make(this.rng, this.level), {fun: i, key: "fun-" + g.key, music: Boolean(g.music)});
  }
  replayList() { return this.funCorner(); }
  showCloset() {
    const text = this.closet.length ? "Your saved looks, newest first.\n" + this.closet.map((l, i) => `${i + 1}. ${l}.`).join("\n")
      : "Your closet is empty. Play the Dress-Up Studio and choose Save this look to my closet.";
    return this.show("closet", "My closet.", text, [["Dress-Up Studio", () => this.startFun(0)], ["Back to the game list", () => this.funCorner()]]);
  }

  /* ----- Song Room ----- */
  songRoom(note) {
    const choices = SONGS.map(s => [`Play ${s.title}`, () => this.playSong(s)]);
    const mine = this.host.userSongs ? this.host.userSongs() : [];
    mine.forEach((name, i) => choices.push([`Play my song: ${name}`, () => this.show("songs", `Playing your song: ${name}.`, `Now playing ${name}. Choose Stop the music when you are done.`,
      [["Stop the music", () => this.songRoom()], ["Dance Party with this song", () => this.startActivity(new DanceParty(this.rng, this.level), {fun: 3, key: "fun-dance"})], ["Back to the Song Room", () => this.songRoom()]], {music: {user: i}})]));
    if (this.host.canPickSongs) choices.push(["Add my own song", () => this.show("songs", "Add my own song.", "Choose a music file from your device. It is played only for you and is not shared.", [["Back to the Song Room", () => this.songRoom()]], {request: "pickSong"})]);
    choices.push(["Back to the menu", () => this.title()]);
    const where = this.host.userSongPlace ? ` ${this.host.userSongPlace}` : "";
    return this.show("songs", "Song Room.", (note ? note + " " : "") + "Choose a song to play. The three Pink Rainbows Fantasy songs were written for this game, and their words appear while they play. You can also play your own songs, such as ones you have bought." + where, choices, {music: null});
  }
  playSong(s) {
    return this.show("songs", `Playing ${s.title}.`, `${s.title}.\n\n` + s.words.join("\n"),
      [["Stop the music", () => this.songRoom()], ["Dance Party with this song", () => this.startActivity(new DanceParty(this.rng, this.level), {fun: 3, key: "fun-dance"})], ["Back to the Song Room", () => this.songRoom()]],
      {music: s.tune});
  }

  /* ----- Settings, like Thunder Ridge Heroes ----- */
  settingsMenu(note) {
    const st = this.settings, on = v => (v ? "on" : "off");
    const flip = (key, name) => { st[key] = !st[key]; this.saveSettings(); this.settingsMenu(`${name} is now ${on(st[key])}.`); };
    const vol = (key, name, step) => { st[key] = Math.max(0, Math.min(100, st[key] + step)); this.saveSettings(); this.settingsMenu(`${name} is now ${st[key]} percent.`); };
    const lv = LEVELS[this.level];
    return this.show("settings", "Settings.", `${note ? note + " " : ""}Choose a setting to change it. Your level is saved with your player; the other settings are remembered on this device. F2 turns reading aloud on or off, F3 sound effects and F4 music, at any time.`, [
      [`Level: ${lv.name}, ${lv.ages}. Change the level`, () => this.levelMenu()],
      [`Read aloud (for players without a screen reader): ${on(st.voice)}. Turn it ${on(!st.voice)}`, () => flip("voice", "Read aloud")],
      [`Sound effects: ${on(st.sounds)}. Turn them ${on(!st.sounds)}`, () => flip("sounds", "Sound effects")],
      [`Sound effects louder (now ${st.effects} percent)`, () => vol("effects", "Sound effects volume", 10)],
      [`Sound effects softer (now ${st.effects} percent)`, () => vol("effects", "Sound effects volume", -10)],
      [`Music: ${on(st.musicOn)}. Turn it ${on(!st.musicOn)}`, () => flip("musicOn", "Music")],
      [`Music louder (now ${st.music} percent)`, () => vol("music", "Music volume", 10)],
      [`Music softer (now ${st.music} percent)`, () => vol("music", "Music volume", -10)],
      [`Timer for questions: ${TIMERS[st.timer | 0][0]}. Change it`, () => { st.timer = ((st.timer | 0) + 1) % TIMERS.length; this.saveSettings(); this.settingsMenu(`Timer is now ${TIMERS[st.timer][0]}.`); }],
      [`Large text: ${on(st.big)}. Turn it ${on(!st.big)}`, () => flip("big", "Large text")],
      [`High contrast colors: ${on(st.contrast)}. Turn them ${on(!st.contrast)}`, () => flip("contrast", "High contrast")],
      ["Back to the menu", () => this.title()]]);
  }

  /* ----- players ----- */
  names() { return Object.keys(this.data.players).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())); }
  account() { return this.whoIsPlaying(); }
  choosePlayer(name, error) {
    if (!this.data.players[name].hash) return this.finishSignIn(name, false);
    return this.show("account", `Sign in as ${name}.`, `${error || ""}Type the password for ${name}, then press Enter or choose Sign in.`,
      [["Sign in", v => this.checkPassword(name, v[0] || "")], ["Back", () => this.whoIsPlaying()]], {fields: [["Password", true]]});
  }
  checkPassword(name, password) {
    const p = this.data.players[name];
    if (hashPassword(password, p.salt) === p.hash) { this.tries = 0; return this.finishSignIn(name, false); }
    this.tries++;
    if (this.tries >= 5) { this.tries = 0; this.whoIsPlaying(); this.scene.status = "That password was wrong five times. Please ask the player to sign in."; return this.scene; }
    return this.choosePlayer(name, "That password is not right. Please try again. ");
  }
  newPlayerForm(error, name) {
    return this.show("account", "Make a new player.", `${error || ""}Type your name. A password is optional: leave both password boxes empty, or use at least ${MIN_PASSWORD} characters. Then choose Make player.`,
      [["Make player", v => this.createPlayer(v[0] || "", v[1] || "", v[2] || "")], ["Back", () => this.whoIsPlaying()]],
      {fields: [["Your name", false], ["Password (optional)", true], ["Password again", true]], values: [name || ""]});
  }
  createPlayer(name, password, again) {
    name = name.trim().replace(/\s+/g, " ");
    let error = null;
    if (!name) error = "Please type a name.";
    else if (name.length > MAX_NAME) error = `A name can have at most ${MAX_NAME} characters.`;
    else if (this.names().some(n => n.toLowerCase() === name.toLowerCase())) error = `There is already a player called ${name}. Choose it in the list, or pick another name.`;
    else if ((password || again) && password.length < MIN_PASSWORD) error = `A password needs at least ${MIN_PASSWORD} characters, or leave both boxes empty.`;
    else if (password !== again) error = "The two passwords are not the same. Please type them again.";
    if (error) return this.newPlayerForm(error + " ", name);
    const player = {created: new Date().toISOString().slice(0, 19), progress: null, best: {}, closet: []};
    if (password) { player.salt = sha256hex(String(Math.random()) + Date.now()).slice(0, 32); player.hash = hashPassword(password, player.salt); }
    this.data.players[name] = player;
    return this.finishSignIn(name, true);
  }
  finishSignIn(name, isNew) {
    const p = this.data.players[name];
    this.player = name; this.data.last = name; this.guest = false;
    if (p.level && LEVELS[p.level]) this.level = p.level;
    if (p.progress && p.progress.started) { this.progress = p.progress; this.fixProgress(); this.notice = "Your saved story is loaded."; }
    else if (this.hasStory()) this.notice = "The story you were playing will now be saved for you.";
    if (!isNew) this.best = {};
    for (const [k, v] of Object.entries(p.best || {})) this.best[k] = Math.max(v, this.best[k] || 0);
    this.closet = isNew ? this.closet.concat(p.closet || []) : (p.closet || []).slice();
    this.notice = `${isNew ? `Welcome, ${name}! Your player is ready.` : `Welcome back, ${name}!`} ${this.notice}`.trim();
    this.title();
    this.scene.sound = "chime";
    return this.scene;
  }
  signOut() {
    this.save();
    this.player = null; this.guest = false; this.best = {}; this.closet = [];
    this.level = "explorer";
    this.resetStory();
  }

  /* ----- scores and help ----- */
  myScores() {
    const lines = [];
    CHAPTERS.forEach((ch, ci) => ch.activities.forEach((a, k) => lines.push(`${ch.land}, ${a.title}: ${this.starsText(this.best[storyActivityKey(ci, k)] || 0)}.`)));
    FUN_GAMES.forEach(g => lines.push(`${g.title}: ${this.starsText(this.best["fun-" + g.key] || 0)}.`));
    const who = this.player || "Guest";
    const story = this.progress.finished ? "You brought back the rainbow!" : this.hasStory() && this.progress.chapter < CHAPTERS.length ? `You are in ${CHAPTERS[this.progress.chapter].land}.` : "The story has not started yet.";
    return this.show("scores", `My scores: ${who}. ${this.starsText(this.totalStars())}.`,
      `${story} ${this.gemsText()}Looks in your closet: ${this.closet.length}.\n` + lines.join("\n") +
      (this.player ? "" : "\n\nYou are playing as a guest, so these scores are lost when you close the game. Sign in to keep them."),
      [["Back to the menu", () => this.title()]]);
  }
  helpContents() {
    const choices = MANUAL.map(([t], i) => [t, () => this.helpPage(i)]);
    choices.push(["Back to the menu", () => this.title()]);
    return this.show("help", "How to play.", "Choose a help page.", choices);
  }
  helpPage(i) {
    const n = MANUAL.length;
    return this.show(Object.assign({}, LOOK.help, {title: MANUAL[i][0]}), `Help, page ${i + 1} of ${n}: ${MANUAL[i][0]}.`, MANUAL[i][1],
      [["Next page", () => this.helpPage((i + 1) % n)], ["Previous page", () => this.helpPage((i + n - 1) % n)], ["Help contents", () => this.helpContents()], ["Back to the menu", () => this.title()]]);
  }
}

if (typeof module !== "undefined") module.exports = {Game, sha256hex, hashPassword, SETTINGS_DEFAULTS};
