// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: the story flow, sign-in and saving, as plain "scenes".
// Copyright (C) 2026 Carol and Josh.
// The Linux (GTK3) and web (Windows, Android) apps only draw scenes and pass choices back,
// so all three versions behave exactly the same.
//
// A scene is {status, text, choices: [label...], fields: [[label, secret]...], sound, music, request}.
//   music: undefined = keep playing, null = stop, "song_unicorn" etc., or {user: index} for the player's own song.
//   request: "pickSong" asks the web app to open a file picker.
// host = {load(): string|null, save(text), userSongs(): [names], canPickSongs: bool, userSongPlace: text}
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

class Game {
  constructor(host, rng) {
    this.host = host;
    this.rng = rng || new Rng();
    this.data = {version: 1, last: null, players: {}};
    try {
      const loaded = JSON.parse(host.load() || "null");
      if (loaded && typeof loaded.players === "object") this.data = loaded;
    } catch (e) { /* broken save: start fresh */ }
    this.player = null;
    this.tries = 0;
    this.level = "explorer";
    this.resetStory();
    this.best = {}; this.closet = [];
    this.title();
  }

  /* ----- state ----- */
  resetStory() { this.progress = {chapter: 0, done: {}, gems: [], started: false, finished: false, seen: {}, taleOpeningDone: false, talesHeard: [], talePage: 0}; }
  // A story saved before the fairy tale existed: the opening counts as heard, and so does every land already visited.
  fixProgress() {
    const p = this.progress;
    if (typeof p.taleOpeningDone !== "boolean") p.taleOpeningDone = Boolean(p.started);
    if (!Array.isArray(p.talesHeard)) p.talesHeard = Object.keys(p.seen || {}).filter(id => FAIRY_TALE.chapters[id]);
    p.talePage = Math.max(0, Number(p.talePage) || 0);
  }
  hasStory() { return this.progress.started; }
  totalStars() { return Object.values(this.best).reduce((a, b) => a + b, 0); }
  starsText(n) { return !n ? "no stars yet" : `${n} star${n === 1 ? "" : "s"}`; }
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

  /* ----- scene building ----- */
  show(status, text, choices, extra) {
    this.actions = choices.map(c => c[1]);
    this.scene = Object.assign({status, text, choices: choices.map(c => c[0]), fields: []}, extra || {});
    this.save();
    return this.scene;
  }
  choose(i, values) {
    const act = this.actions && this.actions[i];
    if (act) act(values || []);
    return this.scene;
  }

  /* ----- title and story ----- */
  title() {
    const who = this.player ? `Signed in as ${this.player}. Your progress saves by itself.` : "Playing as a guest. Choose Sign in and save progress to keep your game.";
    const choices = [];
    if (this.hasStory() && !this.progress.finished) choices.push(["Continue my story", () => this.hub()]);
    choices.push([this.hasStory() ? "Start a new story" : "Begin the adventure", () => { this.resetStory(); this.storyIntro(); }]);
    const lv = LEVELS[this.level];
    choices.push([`Level: ${lv.name}, ${lv.ages}. Change level`, () => this.levelMenu()]);
    choices.push(["Fun Corner", () => this.funCorner()], ["Song Room", () => this.songRoom()],
      [this.player ? `Player: ${this.player}. Switch player or sign out` : "Sign in and save progress", () => this.account()],
      ["My scores", () => this.myScores()], ["Help", () => this.helpContents()]);
    return this.show(`${STORY.title}. ${who}`,
      "Welcome to Pink Rainbows Fantasy! Pink fluffy unicorns, cuddly bear cubs, a strawberry baker and a fashion designer doll need your help to bring back the rainbow. It is for ages 4 and up, and grown-ups too: choose your level. Then choose Begin the adventure to start the story, or visit the Fun Corner for dress-up, dancing and more. Press F1 for help with keys.",
      choices, {music: null});
  }
  levelMenu() {
    const choices = Object.entries(LEVELS).map(([id, lv]) => [`${lv.name}, ${lv.ages}${id === this.level ? " (chosen)" : ""}`, () => {
      this.level = id;
      this.show(`Level: ${lv.name}.`, `You chose ${lv.name}, for ${lv.ages}: ${lv.about} Every activity now uses this level. You can change it at any time.`,
        [["Back to the start", () => this.title()]], {sound: "sparkle"});
    }]);
    choices.push(["Back to the start", () => this.title()]);
    return this.show("Choose a level.", "Choose the level that fits the player. Each player keeps their own level.\n" +
      Object.values(LEVELS).map(lv => `${lv.name}, ${lv.ages}: ${lv.about}`).join("\n"), choices);
  }
  storyIntro() {
    this.progress.started = true;
    if (!this.progress.taleOpeningDone) return this.taleOpening(0);
    return this.show("The story begins.", this.level === "little" ? STORY.shortIntro : STORY.intro, [["Set off for Cloud Meadow", () => this.hub()], ["Back to the start", () => this.title()]], {sound: "sparkle"});
  }
  gemsText() {
    return this.progress.gems.length ? `Heart Gems: ${this.progress.gems.join(", ")}. ` : "No Heart Gems yet. ";
  }
  hub() {
    const ci = this.progress.chapter;
    if (ci >= CHAPTERS.length || this.progress.finished) return this.ending();
    if (!this.progress.taleOpeningDone) return this.taleOpening(this.progress.talePage);
    const ch = CHAPTERS[ci], done = this.progress.done[ch.id] || [];
    if (!this.progress.talesHeard.includes(ch.id) && FAIRY_TALE.chapters[ch.id]) return this.taleChapter();
    const first = !this.progress.seen[ch.id];
    this.progress.seen[ch.id] = true;
    const choices = ch.activities.map((a, k) => {
      const key = storyActivityKey(ci, k);
      const label = done.includes(k) ? `${a.title} (done, best ${this.starsText(this.best[key] || 0)})` : a.title;
      return [label, () => this.startActivity(makeStoryActivity(ci, k, this.rng, this.level), {story: true, chapter: ci, index: k, key})];
    });
    choices.push([`Hear ${FAIRY_TALE.title} so far`, () => this.taleSoFar(() => this.hub())], ["Fun Corner", () => this.funCorner()], ["Back to the start", () => this.title()]);
    const left = ch.activities.length - done.length;
    const text = (first ? (this.level === "little" ? ch.short : ch.intro) + "\n\n" : `You are in ${ch.land}. `) +
      `To win the ${cap(ch.gem)} Heart Gem, finish all three activities. ${left === 3 ? "None are done yet." : `${left} still to do.`}`;
    return this.show(`Land ${ci + 1} of 5: ${ch.land}. ${this.gemsText()}`, text, choices, {sound: first ? "chime" : undefined, music: null});
  }
  winGem(ci) {
    const ch = CHAPTERS[ci];
    if (!this.progress.gems.includes(ch.gem)) this.progress.gems.push(ch.gem);
    this.progress.chapter = ci + 1;
    if (ci === CHAPTERS.length - 1) return this.ending();
    return this.show(`You won the ${cap(ch.gem)} Heart Gem!`, ch.outro + `\n\nNext stop: ${CHAPTERS[ci + 1].land}.`,
      [[`Travel to ${CHAPTERS[ci + 1].land}`, () => this.hub()], ["Fun Corner", () => this.funCorner()], ["Back to the start", () => this.title()]], {sound: "gem"});
  }
  ending(keepMusic) {
    this.progress.finished = true;
    return this.show("The rainbow is back! The end.", STORY.ending + "\n\nThank you for playing Pink Rainbows Fantasy!",
      [[`Hear how ${FAIRY_TALE.title} ends`, () => this.taleEnding(0)], ["Dance Party", () => this.startFun(FUN_GAMES.findIndex(g => g.key === "dance"))], ["Song Room", () => this.songRoom()],
       ["Start a new story", () => { this.resetStory(); this.storyIntro(); }], ["Back to the start", () => this.title()]],
      keepMusic ? {} : {sound: "fanfare", music: "song_unicorn"});
  }

  /* ----- the fairy tale (www/fairytale.js), told by Grandmother Willowbelle ----- */
  taleLevel() { return FAIRY_TALE.opening[this.level] ? this.level : "explorer"; }
  taleFill(text) { return text.split("{name}").join(this.player || (this.level === "little" ? "little star" : "my friend")); }
  taleOpening(page) {
    const pages = FAIRY_TALE.opening[this.taleLevel()];
    page = Math.min(Math.max(0, page), pages.length - 1);
    this.progress.started = true;
    this.progress.talePage = page;
    const last = page === pages.length - 1;
    const choices = [[last ? "Begin the adventure" : "Next page of the fairy tale", () => last ? this.endTaleOpening() : this.taleOpening(page + 1)]];
    if (page > 0) choices.push(["Previous page", () => this.taleOpening(page - 1)]);
    choices.push(["Skip the fairy tale and begin the adventure", () => this.endTaleOpening()], ["Back to the start", () => this.title()]);
    return this.show(`${FAIRY_TALE.title}, told by ${FAIRY_TALE.teller}. Page ${page + 1} of ${pages.length}.`, this.taleFill(pages[page]), choices,
      {sound: page === 0 ? "sparkle" : "page", music: null});
  }
  endTaleOpening() {
    this.progress.taleOpeningDone = true;
    this.progress.talePage = 0;
    return this.storyIntro();
  }
  taleChapter() {
    const ci = this.progress.chapter, ch = CHAPTERS[ci];
    const goOn = () => { if (!this.progress.talesHeard.includes(ch.id)) this.progress.talesHeard.push(ch.id); this.hub(); };
    return this.show(`${FAIRY_TALE.title}, before land ${ci + 1}: ${ch.land}.`, this.taleFill(FAIRY_TALE.chapters[ch.id][this.taleLevel()]),
      [[`Go on to ${ch.land}`, goOn], [`Hear ${FAIRY_TALE.title} so far`, () => this.taleSoFar(() => this.taleChapter())], ["Back to the start", () => this.title()]],
      {sound: "page", music: null});
  }
  taleSoFar(back) {
    const lvl = this.taleLevel(), parts = FAIRY_TALE.opening[lvl].slice();
    const heard = CHAPTERS.filter((c, i) => FAIRY_TALE.chapters[c.id] && (this.progress.talesHeard.includes(c.id) || i === this.progress.chapter));
    heard.forEach(c => parts.push(FAIRY_TALE.chapters[c.id][lvl]));
    if (this.progress.finished) FAIRY_TALE.ending[lvl].forEach(t => parts.push(t));
    return this.show(`${FAIRY_TALE.title}: the tale so far.`, this.taleFill(parts.join("\n\n")), [["Back", back]]);
  }
  taleEnding(page) {
    const pages = FAIRY_TALE.ending[this.taleLevel()];
    page = Math.min(Math.max(0, page), pages.length - 1);
    const last = page === pages.length - 1;
    const choices = [];
    if (!last) choices.push(["Next page of the fairy tale", () => this.taleEnding(page + 1)]);
    if (page > 0) choices.push(["Previous page", () => this.taleEnding(page - 1)]);
    choices.push(["Back to the ending", () => this.ending(true)], ["Back to the start", () => this.title()]);
    return this.show(`The end of ${FAIRY_TALE.title}. Page ${page + 1} of ${pages.length}.`, this.taleFill(pages[page]), choices,
      {sound: last ? "chime" : "page", music: undefined});
  }

  /* ----- running any activity ----- */
  startActivity(act, info) {
    this.act = act; this.info = info;
    return this.turn(act.rules, "page");
  }
  turn(before, sound) {
    const act = this.act;
    const choices = act.options().map((label, i) => [label, () => this.answer(i)]);
    choices.push(["Hear the rules again", () => this.turn(act.rules)], ["Leave this activity", () => this.leave()]);
    const extra = {sound};
    if (this.info.music && this.info.firstTurn !== false) { extra.music = this.rng.choice(SONGS).tune; this.info.firstTurn = false; }
    return this.show(act.title + ".", `${before}\n\n${act.prompt()}`, choices, extra);
  }
  answer(i) {
    const act = this.act, r = act.choose(i);
    if (!act.done) return this.turn(r.text, r.sound);
    const stars = act.stars(), key = this.info.key;
    let record = "";
    if (stars > (this.best[key] || 0)) { this.best[key] = stars; record = " That is your best ever!"; }
    const choices = [];
    let status = `${act.title} finished. ${this.starsText(stars)}.`;
    let text = `${r.text}\n\nYou earned ${this.starsText(stars)} out of 3.${record}`;
    if (this.info.story) {
      const ch = CHAPTERS[this.info.chapter];
      if (act.passed) {
        const done = this.progress.done[ch.id] = this.progress.done[ch.id] || [];
        if (!done.includes(this.info.index)) done.push(this.info.index);
        if (done.length === ch.activities.length && !this.progress.gems.includes(ch.gem) && this.progress.chapter === this.info.chapter) {
          choices.push([`Claim the ${cap(ch.gem)} Heart Gem`, () => this.winGem(this.info.chapter)]);
        } else choices.push([`Back to ${ch.land}`, () => this.hub()]);
      } else choices.push(["Try again", () => this.startActivity(makeStoryActivity(this.info.chapter, this.info.index, this.rng, this.level), this.info)], [`Back to ${ch.land}`, () => this.hub()]);
      if (act.passed) choices.push(["Play it again", () => this.startActivity(makeStoryActivity(this.info.chapter, this.info.index, this.rng, this.level), Object.assign({}, this.info))]);
    } else {
      if (act instanceof DressUp) {
        const look = `${cap(act.themeName)}: ${act.description}`;
        choices.push(["Save this look to my closet", () => {
          this.closet.unshift(look);
          this.closet = this.closet.slice(0, 20);
          this.show("Saved to your closet.", `Your look is in your closet. ${this.player ? "" : "Sign in to keep your closet after you close the game."}`,
            [["Dress up again", () => this.startFun(this.info.fun)], ["Fun Corner", () => this.funCorner()]], {sound: "sparkle"});
        }]);
      }
      choices.push(["Play again", () => this.info.fun !== undefined ? this.startFun(this.info.fun) : this.startActivity(this.info.again(), this.info)],
        ["Fun Corner", () => this.funCorner()]);
    }
    choices.push(["Back to the start", () => this.title()]);
    return this.show(status, text, choices, {sound: r.sound, music: this.info.music ? null : undefined});
  }
  leave() {
    if (this.info.story) return this.hub();
    return this.funCorner();
  }

  /* ----- Fun Corner ----- */
  funCorner() {
    const choices = FUN_GAMES.map((g, i) => [`${g.title}: ${g.about}. Best: ${this.starsText(this.best["fun-" + g.key] || 0)}`, () => this.startFun(i)]);
    choices.push(["Replay a story activity", () => this.replayList()], ["Song Room", () => this.songRoom()],
      ["My closet", () => this.showCloset()], [this.hasStory() && !this.progress.finished ? "Back to my story" : "Back to the start", () => this.hasStory() && !this.progress.finished ? this.hub() : this.title()]);
    return this.show("Fun Corner.", "Welcome to the Fun Corner! Play any of these, as often as you like. Your best stars are saved when you are signed in.", choices, {music: null});
  }
  startFun(i) {
    const g = FUN_GAMES[i];
    return this.startActivity(g.make(this.rng, this.level), {fun: i, key: "fun-" + g.key, music: Boolean(g.music)});
  }
  replayList() {
    const choices = [];
    CHAPTERS.forEach((ch, ci) => ch.activities.forEach((a, k) => {
      const key = storyActivityKey(ci, k);
      choices.push([`${ch.land}: ${a.title}. Best: ${this.starsText(this.best[key] || 0)}`,
        () => this.startActivity(makeStoryActivity(ci, k, this.rng, this.level), {key, again: () => makeStoryActivity(ci, k, this.rng, this.level)})]);
    }));
    choices.push(["Back to the Fun Corner", () => this.funCorner()]);
    return this.show("Replay a story activity.", "Play any trivia, maze or teamwork challenge from the story again, for practice or more stars. Replays do not change your story.", choices);
  }
  showCloset() {
    const text = this.closet.length ? "Your saved looks, newest first.\n" + this.closet.map((l, i) => `${i + 1}. ${l}.`).join("\n")
      : "Your closet is empty. Play the Dress-Up Studio and choose Save this look to my closet.";
    return this.show("My closet.", text, [["Dress-Up Studio", () => this.startFun(0)], ["Back to the Fun Corner", () => this.funCorner()]]);
  }

  /* ----- Song Room ----- */
  songRoom(note) {
    const choices = SONGS.map(s => [`Play ${s.title}`, () => this.playSong(s)]);
    const mine = this.host.userSongs ? this.host.userSongs() : [];
    mine.forEach((name, i) => choices.push([`Play my song: ${name}`, () => this.show(`Playing your song: ${name}.`, `Now playing ${name}. Choose Stop the music when you are done.`,
      [["Stop the music", () => this.songRoom()], ["Dance Party with this song", () => this.startActivity(new DanceParty(this.rng, this.level), {fun: 3, key: "fun-dance"})], ["Back to the Song Room", () => this.songRoom()]], {music: {user: i}})]));
    if (this.host.canPickSongs) choices.push(["Add my own song", () => this.show("Add my own song.", "Choose a music file from your device. It is played only for you and is not shared.", [["Back to the Song Room", () => this.songRoom()]], {request: "pickSong"})]);
    choices.push(["Back to the start", () => this.title()]);
    const where = this.host.userSongPlace ? ` ${this.host.userSongPlace}` : "";
    return this.show("Song Room.", (note ? note + " " : "") + "Choose a song to play. The three Pink Rainbows Fantasy songs were written for this game, and their words appear while they play. You can also play your own songs, such as ones you have bought." + where, choices, {music: null});
  }
  playSong(s) {
    return this.show(`Playing ${s.title}.`, `${s.title}.\n\n` + s.words.join("\n"),
      [["Stop the music", () => this.songRoom()], ["Dance Party with this song", () => this.startActivity(new DanceParty(this.rng, this.level), {fun: 3, key: "fun-dance"})], ["Back to the Song Room", () => this.songRoom()]],
      {music: s.tune});
  }

  /* ----- players ----- */
  names() { return Object.keys(this.data.players).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())); }
  account() {
    if (this.player) {
      return this.show(`Signed in as ${this.player}.`, `You are signed in as ${this.player}. The game saves by itself after every step. ${this.gemsText()}Stars: ${this.totalStars()}.`,
        [["Switch to another player", () => { this.signOut(); this.account(); }], ["Sign out", () => { this.signOut(); this.title(); }], ["Back to the start", () => this.title()]]);
    }
    const names = this.names();
    const choices = names.map(n => [`Sign in as ${n}${this.data.players[n].hash ? " (password)" : ""}`, () => this.choosePlayer(n)]);
    choices.push(["Make a new player", () => this.newPlayerForm()], ["Back to the start", () => this.title()]);
    return this.show("Sign in and save progress.", (names.length ? "Choose your name, or make a new player. " : "Nobody has signed in here yet. Choose Make a new player. ") +
      "Your story, stars and closet are saved on this device.", choices);
  }
  choosePlayer(name, error) {
    if (!this.data.players[name].hash) return this.finishSignIn(name, false);
    return this.show(`Sign in as ${name}.`, `${error || ""}Type the password for ${name}, then press Enter or choose Sign in.`,
      [["Sign in", v => this.checkPassword(name, v[0] || "")], ["Back", () => this.account()]], {fields: [["Password", true]]});
  }
  checkPassword(name, password) {
    const p = this.data.players[name];
    if (hashPassword(password, p.salt) === p.hash) { this.tries = 0; return this.finishSignIn(name, false); }
    this.tries++;
    if (this.tries >= 5) { this.tries = 0; this.account(); this.scene.status = "That password was wrong five times. Please ask the player to sign in."; return this.scene; }
    return this.choosePlayer(name, "That password is not right. Please try again. ");
  }
  newPlayerForm(error, name) {
    return this.show("Make a new player.", `${error || ""}Type your name. A password is optional: leave both password boxes empty, or use at least ${MIN_PASSWORD} characters. Then choose Make player.`,
      [["Make player", v => this.createPlayer(v[0] || "", v[1] || "", v[2] || "")], ["Back", () => this.account()]],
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
    this.player = name; this.data.last = name;
    if (p.level && LEVELS[p.level]) this.level = p.level;
    let note;
    if (p.progress && p.progress.started) { this.progress = p.progress; this.fixProgress(); note = "Your saved story is loaded."; }
    else note = this.hasStory() ? "The story you were playing will now be saved for you." : "";
    if (!isNew) this.best = {};
    for (const [k, v] of Object.entries(p.best || {})) this.best[k] = Math.max(v, this.best[k] || 0);
    this.closet = isNew ? this.closet.concat(p.closet || []) : (p.closet || []).slice();
    const choices = [];
    if (this.hasStory() && !this.progress.finished) choices.push(["Continue my story", () => this.hub()]);
    else choices.push(["Begin the adventure", () => { this.resetStory(); this.storyIntro(); }]);
    choices.push([`Level: ${LEVELS[this.level].name}, ${LEVELS[this.level].ages}. Change level`, () => this.levelMenu()],
      ["Fun Corner", () => this.funCorner()], ["Back to the start", () => this.title()]);
    return this.show(`Signed in as ${name}.`, `${isNew ? `Welcome, ${name}! Your player is ready.` : `Welcome back, ${name}!`} ${note} ${this.gemsText()}Stars: ${this.totalStars()}.`,
      choices, {sound: "chime"});
  }
  signOut() {
    this.save();
    this.player = null; this.best = {}; this.closet = [];
    this.level = "explorer";
    this.resetStory();
  }

  /* ----- scores and help ----- */
  myScores() {
    const lines = [];
    CHAPTERS.forEach((ch, ci) => ch.activities.forEach((a, k) => lines.push(`${ch.land}, ${a.title}: ${this.starsText(this.best[storyActivityKey(ci, k)] || 0)}.`)));
    FUN_GAMES.forEach(g => lines.push(`${g.title}: ${this.starsText(this.best["fun-" + g.key] || 0)}.`));
    const who = this.player || "Guest";
    const story = this.progress.finished ? "You brought back the rainbow!" : this.hasStory() ? `You are in ${CHAPTERS[this.progress.chapter].land}.` : "The story has not started yet.";
    return this.show(`My scores: ${who}. ${this.starsText(this.totalStars())}.`,
      `${story} ${this.gemsText()}Looks in your closet: ${this.closet.length}.\n` + lines.join("\n") +
      (this.player ? "" : "\n\nYou are playing as a guest, so these scores are lost when you close the game. Sign in to keep them."),
      [["Back to the start", () => this.title()]]);
  }
  helpContents() {
    const choices = MANUAL.map(([t], i) => [t, () => this.helpPage(i)]);
    choices.push(["Back to the start", () => this.title()]);
    return this.show("Help.", "Choose a help page.", choices);
  }
  helpPage(i) {
    const n = MANUAL.length;
    return this.show(`Help, page ${i + 1} of ${n}: ${MANUAL[i][0]}.`, MANUAL[i][1],
      [["Next page", () => this.helpPage((i + 1) % n)], ["Previous page", () => this.helpPage((i + n - 1) % n)], ["Help contents", () => this.helpContents()], ["Back to the start", () => this.title()]]);
  }
}

if (typeof module !== "undefined") module.exports = {Game, sha256hex, hashPassword};
