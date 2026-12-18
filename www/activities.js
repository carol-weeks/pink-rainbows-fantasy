// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy: every activity (trivia, mazes, teamwork, Fun Corner games).
// Copyright (C) 2026 Carol and Josh.
// Each activity offers: prompt(), options(), choose(i) -> {text, sound}, done, stars() (0 to 3).
"use strict";

class Rng {
  constructor(seed) { this.s = seed === undefined ? Math.floor(Math.random() * 4294967296) : seed >>> 0; }
  random() {
    let t = (this.s += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  randint(a, b) { return a + Math.floor(this.random() * (b - a + 1)); }
  randrange(n) { return Math.floor(this.random() * n); }
  choice(list) { return list[this.randrange(list.length)]; }
  shuffle(list) { for (let i = list.length - 1; i > 0; i--) { const j = this.randrange(i + 1); [list[i], list[j]] = [list[j], list[i]]; } return list; }
  sample(list, n) { return this.shuffle(list.slice()).slice(0, n); }
}

const DIRS = ["North", "East", "South", "West"];
const STEP = {North: [-1, 0], East: [0, 1], South: [1, 0], West: [0, -1]};
const said = items => items.length <= 1 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);

class Activity {
  constructor(rng) { this.rng = rng || new Rng(); this.done = false; this.passed = true; this.final = ""; }
  finish(text, sound) { this.done = true; this.final = text; return {text, sound: sound || (this.passed ? "win" : "gentle")}; }
  stars() { return 0; }
}

/* ---------- Trivia: five questions, three right to pass ---------- */
class Trivia extends Activity {
  constructor(rng, bank, title, level) {
    super(rng);
    this.title = title || "Trivia";
    this.rules = "Five questions. Answer at least three correctly to pass. Every right answer earns a star toward your score.";
    const banks = level === "little" ? TRIVIA_LITTLE : level === "grownup" ? TRIVIA_GROWNUP : TRIVIA;
    this.questions = this.rng.sample(banks[bank], 5).map(([q, opts, ans, why]) => {
      const order = this.rng.shuffle(opts.map((_, k) => k));
      return [q, order.map(o => opts[o]), order.indexOf(ans), why];
    });
    this.round = 0; this.score = 0;
  }
  prompt() { return `Question ${this.round + 1} of 5. ${this.questions[this.round][0]}`; }
  options() { return this.questions[this.round][1].slice(); }
  choose(i) {
    const [, opts, ans, why] = this.questions[this.round];
    let text, sound;
    if (i === ans) { this.score++; text = `Correct! ${why}`; sound = "correct"; }
    else { text = `Not quite. The answer is ${opts[ans]}. ${why}`; sound = "wrong"; }
    this.round++;
    if (this.round < 5) return {text, sound};
    this.passed = this.score >= 3;
    return this.finish(`${text} You got ${this.score} of 5 right. ` +
      (this.passed ? "You passed!" : "You need three to pass. Try again with new questions."));
  }
  stars() { return !this.passed ? 0 : this.score === 5 ? 3 : this.score === 4 ? 2 : 1; }
  // For the Thunder Ridge Heroes timer: the answer given when time runs out (a wrong one).
  wrongChoice() { const q = this.questions[this.round]; return (q[2] + 1) % q[1].length; }
}

/* ---------- Mazes ---------- */
class Maze extends Activity {
  constructor(rng, theme, title, level) {
    super(rng);
    const t = Object.assign({}, MAZE_THEMES[theme]);
    t.size = level === "little" ? 3 : level === "grownup" ? 7 : t.size;
    this.title = title || "Maze"; this.theme = t; this.size = t.size;
    this.rules = `You are in ${t.place}. You start in the top left corner, at row 1, column 1. The way out is in the bottom right corner, at row ${t.size}, column ${t.size}. North is up, south is down, east is right and west is left. Each step, you hear which ways are open.`;
    const n = this.size;
    this.open = {};
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) this.open[`${r},${c}`] = new Set();
    const stack = [[0, 0]], seen = new Set(["0,0"]);
    while (stack.length) {
      const [r, c] = stack[stack.length - 1];
      const next = DIRS.map(d => [d, r + STEP[d][0], c + STEP[d][1]]).filter(([, a, b]) => a >= 0 && a < n && b >= 0 && b < n && !seen.has(`${a},${b}`));
      if (!next.length) { stack.pop(); continue; }
      const [d, a, b] = this.rng.choice(next);
      this.open[`${r},${c}`].add(d);
      this.open[`${a},${b}`].add(DIRS[(DIRS.indexOf(d) + 2) % 4]);
      seen.add(`${a},${b}`); stack.push([a, b]);
    }
    this.pos = [0, 0]; this.steps = 0; this.best = this.shortest();
  }
  shortest() {
    const dist = {"0,0": 0}, q = [[0, 0]];
    while (q.length) {
      const [r, c] = q.shift();
      for (const d of this.open[`${r},${c}`]) {
        const k = `${r + STEP[d][0]},${c + STEP[d][1]}`;
        if (!(k in dist)) { dist[k] = dist[`${r},${c}`] + 1; q.push([r + STEP[d][0], c + STEP[d][1]]); }
      }
    }
    return dist[`${this.size - 1},${this.size - 1}`];
  }
  ways() { return DIRS.filter(d => this.open[this.pos.join(",")].has(d)); }
  prompt() { return `Row ${this.pos[0] + 1}, column ${this.pos[1] + 1}. Steps: ${this.steps}. Open ways: ${said(this.ways().map(w => w.toLowerCase()))}.`; }
  options() { return this.ways().map(w => `Go ${w.toLowerCase()}`); }
  choose(i) {
    const d = this.ways()[i];
    this.pos = [this.pos[0] + STEP[d][0], this.pos[1] + STEP[d][1]];
    this.steps++;
    if (this.pos[0] === this.size - 1 && this.pos[1] === this.size - 1)
      return this.finish(`${this.theme.step} ${d.toLowerCase()} and reach ${this.theme.end}! You found the way out in ${this.steps} steps. The shortest way was ${this.best}.`);
    if (this.open[this.pos.join(",")].size === 1) return {text: `${this.theme.step} ${d.toLowerCase()}. Oops, a dead end. Turn back.`, sound: "bump"};
    return {text: `${this.theme.step} ${d.toLowerCase()}.`, sound: "step"};
  }
  stars() { return !this.done ? 0 : this.steps <= this.best + 2 ? 3 : this.steps <= this.best * 2 ? 2 : 1; }
}

/* ---------- Teamwork: each step has one best answer; friends explain and you try again ---------- */
const TEAM = {
  parade: {title: "Teamwork: The Sunrise Parade",
    rules: "The unicorn herd is getting ready for the sunrise parade, and everyone needs a job that suits them. Listen to what each friend is good at. Princess Puffcloud knows every path in the sky. Twinkle is tiny and sneezes sparkles. Marshmallow is the strongest unicorn in the herd. Dewdrop has the sweetest singing voice.",
    steps: [
      ["Who should lead the parade and show the way?", ["Princess Puffcloud", "Twinkle", "Dewdrop"], 0, "Puffcloud knows every path in the sky, so she leads.", "That friend does not know every path. Who knows the way?"],
      ["The big parade banner is very heavy. Who should carry it?", ["Marshmallow", "Twinkle", "Princess Puffcloud"], 0, "Marshmallow is the strongest, so the banner is safe with her.", "The banner is heavy. Who is the strongest?"],
      ["Someone must sing the sunrise song. Who is best?", ["Dewdrop", "Marshmallow", "Twinkle"], 0, "Dewdrop has the sweetest voice. The song is beautiful.", "Think about who has the sweetest singing voice."],
      ["What job would make Twinkle feel proud?", ["Sprinkling sparkles at the end of the parade", "Carrying the heavy banner", "Staying home"], 0, "Twinkle sneezes sparkles all along the parade, and she beams with pride.", "Twinkle is tiny. Which job uses her special sparkles?"],
      ["Two unicorns both want to be at the front. What is the fair idea?", ["Take turns: one leads today, the other tomorrow", "Let them push each other", "Cancel the parade"], 0, "Taking turns is fair, and both unicorns smile.", "Pushing and cancelling make everyone sad. What is fair to both?"]
    ]},
  bridge: {title: "Teamwork: Build the Hug Bridge",
    rules: "The cubs must build a bridge over Wobbly Creek. Hugsley is very strong. Giggles has quick, clever paws that are good at tying knots. Brave Bramble is careful and brave. Dreamy is great at planning and remembers everything.",
    steps: [
      ["What should the team do first?", ["Make a plan together", "Jump in the creek", "Start building without talking"], 0, "Dreamy draws the plan in the sand, and everyone knows what to do.", "Good builders talk first. What helps everyone know what to do?"],
      ["Who should carry the heavy logs?", ["Hugsley", "Giggles", "Dreamy"], 0, "Hugsley lifts the logs as if they were twigs.", "The logs are heavy. Who is the strongest cub?"],
      ["Who should tie the rope railings?", ["Giggles", "Hugsley", "Brave Bramble"], 0, "Giggles ties perfect knots, telling jokes the whole time.", "Which cub has quick, clever paws for knots?"],
      ["Someone must test the bridge first, carefully, with a safety rope. Who?", ["Brave Bramble", "Giggles", "Nobody, just run across"], 0, "Bramble steps out slowly with the safety rope, and the bridge holds.", "Running across untested is not safe. Who is careful and brave?"],
      ["Halfway across, Bramble feels scared. What should the team say?", ["You are doing great, we are right here with you", "Hurry up, scaredy cat", "Say nothing"], 0, "Bramble takes a deep breath and walks all the way across. Hooray!", "Teasing never helps. What would help Bramble feel brave?"]
    ]},
  bakeoff: {title: "Teamwork: The Village Bake Day",
    rules: "The whole village is baking a new cake with Poppy. Help everyone work together and do each step in the right order.",
    steps: [
      ["What is the very first thing every baker should do?", ["Wash their hands", "Turn the oven to the hottest setting", "Eat the frosting"], 0, "Clean hands make safe food. Pudding even washes his little paws.", "Before touching food, what keeps it safe?"],
      ["There are 12 strawberries for 4 friends to slice. How many should each friend get to share fairly?", ["3", "4", "2"], 0, "12 shared by 4 is 3 each. Fair and fast!", "Share 12 into 4 equal groups. How many in each group?"],
      ["Which step comes next after mixing the batter?", ["Pour it into the cake pan", "Decorate it", "Eat it"], 0, "Into the pan it goes, smooth and even.", "The batter is mixed. It needs to get into something before it bakes."],
      ["Who should take the hot cake out of the oven?", ["Poppy, wearing oven mitts", "Pudding the hedgehog", "Whoever is closest, with bare hands"], 0, "Poppy uses her oven mitts. Safety first!", "The oven is hot. Who is the grown-up baker with the right tool?"],
      ["Two friends both want to put the strawberry on top. What is a good idea?", ["They put it on together", "They argue until it falls", "Nobody gets to"], 0, "They place it together, and everyone claps.", "How can both friends share the special job?"]
    ]},
  show: {title: "Teamwork: Backstage at the Moonbeam Show",
    rules: "It is busy backstage before the Grand Moonbeam Show. Stella Starshine sews and fixes clothes. Coco Glitterpin styles hair. You are the helper who keeps everyone calm and ready.",
    steps: [
      ["A model's dress has a torn hem. Who can fix it?", ["Stella", "Coco", "The audience"], 0, "Stella sews it in a flash with a moonbeam thread.", "Who is the designer who sews?"],
      ["A model's hair has come undone. Who can help?", ["Coco", "Stella", "Nobody, it is fine"], 0, "Coco swirls it up with a sparkly clip.", "Who styles hair with sparkly clips?"],
      ["A young model is nervous before her turn. What can you say?", ["Take a deep breath, you look wonderful and we believe in you", "Don't mess up", "Everyone is looking at you"], 0, "She smiles, breathes slowly and walks out with confidence.", "Some words make nerves worse. What would make her feel brave?"],
      ["What order should the show go in?", ["Lights, music, then models walk", "Models walk in the dark, then lights", "Music after everyone has gone home"], 0, "The lights glow, the music plays, and the show begins.", "The audience needs to see and hear. What comes first?"],
      ["A model trips on the runway. What should the team do?", ["Help her up and cheer for her", "Laugh at her", "Stop the show forever"], 0, "The audience cheers louder than ever, and she finishes with a twirl.", "Everyone trips sometimes. What would a good team do?"]
    ]},
  kindness: {title: "Teamwork: The Kindness Circle",
    rules: "Grumble Cloud is hiding in the middle of the bridge, rumbling and sad. Storms cannot be beaten by shouting. Help your friends choose kind words and kind actions.",
    steps: [
      ["How should the friends first talk to Grumble Cloud?", ["Gently, asking why he is sad", "Shouting at him to give back the colors", "Throwing things at him"], 0, "Grumble Cloud peeks out. Nobody has ever asked him that before.", "Shouting makes storms bigger. How could they start?"],
      ["Grumble Cloud says nobody ever invites him to play. What do the friends do?", ["Invite him to join their games", "Say that is because he is grumpy", "Ignore him"], 0, "Grumble Cloud's rumble becomes a tiny giggle.", "How would you feel if nobody invited you? What would help?"],
      ["Grumble Cloud apologizes for taking the colors. What is a kind reply?", ["Thank you for saying sorry. Let's fix it together", "We will never forgive you", "Whatever"], 0, "Grumble Cloud brightens from grey to silver.", "Which reply helps everyone move forward?"],
      ["To bring back the rainbow, the friends must hold hands in a circle. Grumble Cloud is shy. What do they do?", ["Leave a space and hold out a hand for him", "Make the circle without him", "Tell him to go away"], 0, "Grumble Cloud floats into the circle and holds Twinkle's hoof.", "A circle of friends has room for everyone. What do they do?"],
      ["Everyone feels proud. What is the best way to celebrate?", ["A dance party for everyone, including Grumble Cloud", "A party only for the bravest", "No celebration"], 0, "Everyone dances together, and the rainbow shines brightest of all.", "Who should be invited to celebrate?"]
    ]}
};

class Team extends Activity {
  constructor(rng, id, level) {
    super(rng);
    const t = TEAM[id];
    this.title = t.title; this.rules = t.rules; this.mistakes = 0; this.round = 0;
    this.steps = t.steps.map(([q, opts, ans, right, hint]) => {
      // Little Stars choose between the right answer and one other.
      let keep = opts.map((_, k) => k);
      if (level === "little") keep = [ans, this.rng.choice(keep.filter(k => k !== ans))];
      const order = this.rng.shuffle(keep);
      return [q, order.map(o => opts[o]), order.indexOf(ans), right, hint];
    });
  }
  prompt() { return `Step ${this.round + 1} of ${this.steps.length}. ${this.steps[this.round][0]}`; }
  options() { return this.steps[this.round][1].slice(); }
  choose(i) {
    const [, , ans, right, hint] = this.steps[this.round];
    if (i !== ans) { this.mistakes++; return {text: `Hmm, your friends are not sure. ${hint} Try again.`, sound: "wrong"}; }
    this.round++;
    if (this.round < this.steps.length) return {text: `Yes! ${right}`, sound: "cheer"};
    return this.finish(`Yes! ${right} The team did it together, with ${plural(this.mistakes, "do-over")}.`);
  }
  stars() { return !this.done ? 0 : this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1; }
  wrongChoice() { const st = this.steps[this.round]; return (st[2] + 1) % st[1].length; }
}

/* ---------- Fun Corner ---------- */
class DressUp extends Activity {
  constructor(rng, theme) {
    super(rng);
    this.themeId = theme || this.rng.choice(Object.keys(DRESS_UP.themes));
    this.themeName = DRESS_UP.themes[this.themeId];
    this.title = "Dress-Up Studio";
    this.rules = `Stella Starshine is dressing you for ${this.themeName}. Choose an outfit, shoes, a hairstyle and an accessory. Pieces that suit the party earn points, and pieces whose colors go together earn a bonus.`;
    this.slot = 0; this.look = [];
    // Each choice list has at least one piece that suits the party.
    this.offers = DRESS_UP.slots.map(s => {
      const fitting = s.items.filter(it => it[1].includes(this.themeId));
      const pick = this.rng.choice(fitting);
      return this.rng.shuffle([pick].concat(this.rng.sample(s.items.filter(it => it !== pick), 3)));
    });
  }
  prompt() { return `Choose your ${DRESS_UP.slots[this.slot].name} for ${this.themeName}.`; }
  options() { return this.offers[this.slot].map(it => cap(it[0])); }
  choose(i) {
    const item = this.offers[this.slot][i];
    this.look.push(item);
    const slotName = DRESS_UP.slots[this.slot].name;
    this.slot++;
    const fits = item[1].includes(this.themeId);
    const note = fits ? "Perfect for the party!" : "Fun, though maybe not quite right for this party.";
    if (this.slot < DRESS_UP.slots.length) return {text: `You chose ${item[0]} for your ${slotName}. ${note}`, sound: "sparkle"};
    this.fit = this.look.filter(it => it[1].includes(this.themeId)).length;
    const neutral = ["white", "silver", "rainbow"];
    const main = this.look[0][2];
    this.match = this.look.slice(1).filter(it => it[2] === main || neutral.includes(it[2])).length;
    this.points = this.fit + (this.match >= 2 ? 1 : 0);
    const desc = `${cap(this.look[0][0])}, ${this.look[1][0]}, ${this.look[2][0]} and ${this.look[3][0]}`;
    this.description = desc;
    return this.finish(`You chose ${item[0]}. Ta-da! Your look for ${this.themeName}: ${desc}. ${plural(this.fit, "piece")} of 4 suit the party` +
      (this.match >= 2 ? ", and your colors go together beautifully." : ".") + " Stella claps her hands.", "camera");
  }
  stars() { return !this.done ? 0 : this.points >= 5 ? 3 : this.points >= 3 ? 2 : 1; }
}

class UnicornSpa extends Activity {
  constructor(rng, level) {
    super(rng);
    this.level = level || "explorer";
    this.title = "Unicorn Spa";
    this.rules = "Twinkle is at the Unicorn Spa. Braid ribbons into her mane by finishing each color pattern. Five patterns.";
    this.round = 0; this.score = 0; this.newRound();
  }
  newRound() {
    const colors = ["pink", "purple", "white", "blue", "gold", "mint"];
    const len = this.level === "little" ? 2 : this.level === "grownup" ? this.rng.randint(3, 4) : this.rng.randint(2, 3);
    const unit = this.rng.sample(colors, len);
    const shown = unit.length * 2 + this.rng.randint(0, len - 1);
    this.seq = Array.from({length: shown}, (_, k) => unit[k % len]);
    this.answer = unit[shown % len];
    const other = this.rng.choice(colors.filter(c => !unit.includes(c)));
    this.opts = this.rng.shuffle(unit.concat([other]));
  }
  prompt() { return `Pattern ${this.round + 1} of 5. The ribbons so far: ${this.seq.join(", ")}. Which ribbon comes next?`; }
  options() { return this.opts.map(c => `${cap(c)} ribbon`); }
  choose(i) {
    const ok = this.opts[i] === this.answer;
    if (ok) this.score++;
    const text = ok ? `Lovely! ${cap(this.answer)} is next. Twinkle swishes her mane.` : `Almost. The pattern needs ${this.answer} next.`;
    this.round++;
    if (this.round === 5) return this.finish(`${text} Twinkle's mane is finished with ${this.score} perfect patterns. She sneezes happy sparkles!`);
    this.newRound();
    return {text, sound: ok ? "sparkle" : "wrong"};
  }
  stars() { return !this.done ? 0 : this.score === 5 ? 3 : this.score >= 3 ? 2 : 1; }
}

class BerryBakeOff extends Activity {
  constructor(rng, level) {
    super(rng);
    this.level = level || "explorer";
    this.title = "Berry Bake-Off";
    this.rules = "Poppy's recipes need an exact number of strawberries. You have three scoops of different sizes. Fill the bowl to exactly the right number, using as few scoops as you can. Too many and the bowl overflows! Three recipes.";
    this.recipe = 0; this.points = 0; this.newRecipe();
  }
  newRecipe() {
    if (this.level === "little") { this.scoops = [1, 2, 3]; this.target = this.rng.randint(4, 8); }
    else if (this.level === "grownup") { this.scoops = this.rng.choice([[3, 5, 7], [4, 6, 9], [5, 7, 8], [2, 7, 9]]); this.target = this.rng.randint(16, 29); }
    else { this.scoops = this.rng.choice([[1, 3, 4], [1, 4, 5], [2, 3, 5], [1, 2, 5]]); this.target = this.rng.randint(7, 14); }
    this.bowl = 0; this.used = 0;
    const best = [0];
    for (let t = 1; t <= this.target; t++) { best[t] = 99; for (const s of this.scoops) if (s <= t) best[t] = Math.min(best[t], best[t - s] + 1); }
    if (best[this.target] >= 99) return this.newRecipe();
    this.best = best[this.target];
    this.dish = ["strawberry tarts", "berry muffins", "a jam roll", "a berry trifle", "strawberry pancakes"][this.rng.randrange(5)];
  }
  prompt() { return `Recipe ${this.recipe + 1} of 3: ${this.dish}. It needs exactly ${this.target} strawberries. The bowl has ${this.bowl}. Scoops used: ${this.used}.`; }
  options() { return this.scoops.map(s => `Add a scoop of ${plural(s, "strawberry").replace("strawberrys", "strawberries")}`); }
  next(text) {
    this.recipe++;
    if (this.recipe === 3) return this.finish(`${text} All three recipes are done! Points: ${this.points} of 6. Pudding rolls into a ball when the oven dings.`, "ding");
    this.newRecipe();
    return {text, sound: "ding"};
  }
  choose(i) {
    this.bowl += this.scoops[i]; this.used++;
    if (this.bowl > this.target) return this.next(`Oh no, ${this.bowl} is too many! The bowl overflows, so Poppy starts a new batch.`);
    if (this.bowl === this.target) {
      if (this.used <= this.best) { this.points += 2; return this.next(`Exactly ${this.target} in only ${this.used} scoops. Perfect! 2 points.`); }
      this.points += 1;
      return this.next(`Exactly ${this.target}, in ${this.used} scoops. 1 point. It could be done in ${this.best}.`);
    }
    return {text: `The bowl now has ${this.bowl} strawberries.`, sound: "pop"};
  }
  stars() { return !this.done ? 0 : this.points === 6 ? 3 : this.points >= 4 ? 2 : 1; }
}

class DanceParty extends Activity {
  constructor(rng, level) {
    super(rng);
    this.start = level === "little" ? 2 : level === "grownup" ? 4 : 3;
    this.grow = level === "grownup" ? 2 : 1;
    this.title = "Dance Party";
    this.rules = "The music is playing! Giggles shows you a dance. Remember the moves, choose I am ready, then do the moves in the same order. The dance gets longer each level.";
    this.moves = ["Spin", "Clap", "Jump", "Wiggle"];
    this.level = 0; this.score = 0; this.newLevel();
  }
  newLevel() { this.seq = Array.from({length: this.start + this.grow * this.level}, () => this.rng.choice(this.moves)); this.showing = true; this.pos = 0; }
  prompt() {
    if (this.showing) return `Level ${this.level + 1} of 3. Giggles dances: ${this.seq.map(m => m.toLowerCase()).join(", ")}. Choose I am ready when you remember.`;
    return `Your turn! Move ${this.pos + 1} of ${this.seq.length}?`;
  }
  options() { return this.showing ? ["I am ready"] : this.moves.slice(); }
  choose(i) {
    if (this.showing) { this.showing = false; return {text: "Giggles stops. Now you dance!", sound: "pop"}; }
    let text;
    if (this.moves[i] === this.seq[this.pos]) {
      this.pos++;
      if (this.pos < this.seq.length) return {text: `${this.moves[i]}!`, sound: "step"};
      this.score++; text = "You did the whole dance! Everyone cheers.";
    } else text = `Oops, move ${this.pos + 1} was ${this.seq[this.pos].toLowerCase()}. The dance was ${this.seq.map(m => m.toLowerCase()).join(", ")}.`;
    this.level++;
    if (this.level === 3) return this.finish(`${text} The party is over. You danced ${this.score} of 3 dances perfectly.`);
    this.newLevel();
    return {text, sound: text.startsWith("You did") ? "cheer" : "wrong"};
  }
  stars() { return this.score; }
}

class StickerPairs extends Activity {
  constructor(rng, level) {
    super(rng);
    this.pairs = level === "little" ? 3 : level === "grownup" ? 6 : 4;
    const n = this.pairs * 2;
    this.title = "Sticker Pairs";
    this.rules = `${n} stickers lie face down, numbered 1 to ${n}. Turn over two each turn. Matching stickers stay face up. Find all ${this.pairs} pairs in as few turns as you can.`;
    const pics = this.rng.sample(["unicorn", "heart", "cupcake", "star", "rainbow", "crown", "teddy bear", "strawberry"], this.pairs);
    this.cards = this.rng.shuffle(pics.concat(pics)); this.matched = new Set(); this.first = null; this.turns = 0;
  }
  hidden() { const h = []; for (let k = 0; k < this.cards.length; k++) if (!this.matched.has(k) && k !== this.first) h.push(k); return h; }
  prompt() {
    return this.first === null ? `Turn ${this.turns + 1}. Pairs found: ${this.matched.size / 2} of ${this.pairs}. Choose the first sticker.`
      : `Sticker ${this.first + 1} is a ${this.cards[this.first]}. Choose the second sticker.`;
  }
  options() { return this.hidden().map(k => `Sticker ${k + 1}`); }
  choose(i) {
    const k = this.hidden()[i];
    if (this.first === null) { this.first = k; return {text: `Sticker ${k + 1} is a ${this.cards[k]}.`, sound: "pop"}; }
    const a = this.first; this.first = null; this.turns++;
    if (this.cards[a] === this.cards[k]) {
      this.matched.add(a); this.matched.add(k);
      const text = `Sticker ${k + 1} is a ${this.cards[k]} too. A match!`;
      if (this.matched.size === this.cards.length) return this.finish(`${text} All pairs found in ${this.turns} turns!`);
      return {text, sound: "correct"};
    }
    return {text: `Sticker ${k + 1} is a ${this.cards[k]}. No match. Sticker ${a + 1} was a ${this.cards[a]}.`, sound: "wrong"};
  }
  stars() { return !this.done ? 0 : this.turns <= this.pairs * 1.5 ? 3 : this.turns <= this.pairs * 2.25 ? 2 : 1; }
}

class TeaParty extends Activity {
  constructor(rng, level) {
    super(rng);
    this.guestsPerTable = level === "little" ? 2 : level === "grownup" ? 4 : 3;
    this.title = "Tea Party Planner";
    this.rules = "Plan the seats at Princess Puffcloud's tea party. Listen to the clues, then choose a seat for each guest. Three tables to set.";
    this.table = 0; this.mistakes = 0; this.newTable();
  }
  newTable() {
    const n = this.guestsPerTable;
    const guests = this.rng.sample(["Hugsley", "Twinkle", "Poppy", "Stella", "Giggles", "Coco", "Dreamy", "Pudding"], n);
    this.seats = n === 2 ? ["left seat", "right seat"] : n === 3 ? ["left seat", "middle seat", "right seat"]
      : ["far left seat", "middle left seat", "middle right seat", "far right seat"];
    const perm = this.rng.shuffle(this.seats.map((_, k) => k));
    this.answer = {};
    guests.forEach((g, k) => { this.answer[g] = perm[k]; });
    // One clue places the first guest; each later clue rules out the seats of the guests after it.
    this.clues = [`${guests[0]} sits in the ${this.seats[this.answer[guests[0]]]}.`];
    for (let k = 1; k < n - 1; k++) {
      const later = guests.slice(k + 1).map(g => `the ${this.seats[this.answer[g]]}`);
      this.clues.push(`${guests[k]} does not sit in ${later.join(" or ")}.`);
    }
    this.order = guests; this.k = 0; this.taken = {};
  }
  free() { return this.seats.map((_, s) => s).filter(s => !Object.values(this.taken).includes(s)); }
  prompt() { return `Table ${this.table + 1} of 3. Clues: ${this.clues.join(" ")} Where does ${this.order[this.k]} sit?`; }
  options() { return this.free().map(s => cap(this.seats[s])); }
  choose(i) {
    const seat = this.free()[i], guest = this.order[this.k];
    if (seat !== this.answer[guest]) { this.mistakes++; return {text: `Hmm, that does not fit the clues for ${guest}. Try another seat.`, sound: "wrong"}; }
    this.taken[guest] = seat; this.k++;
    if (this.k < this.order.length) return {text: `${guest} sits in the ${this.seats[seat]}.`, sound: "pop"};
    this.table++;
    const text = `${guest} sits in the ${this.seats[seat]}. The table is set! Tea is served.`;
    if (this.table === 3) return this.finish(`${text} All three tables are ready, with ${plural(this.mistakes, "mix-up")}.`);
    this.newTable();
    return {text, sound: "ding"};
  }
  stars() { return !this.done ? 0 : this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1; }
}

// The Fun Corner list; keys are used for saved best stars.
const FUN_GAMES = [
  {key: "dressup", title: "Dress-Up Studio", about: "choose a party look with Stella", make: (rng, level) => new DressUp(rng)},
  {key: "spa", title: "Unicorn Spa", about: "braid ribbon patterns into Twinkle's mane", make: (rng, level) => new UnicornSpa(rng, level)},
  {key: "bake", title: "Berry Bake-Off", about: "measure strawberries for Poppy's recipes", make: (rng, level) => new BerryBakeOff(rng, level)},
  {key: "dance", title: "Dance Party", about: "remember the dance moves while the music plays", make: (rng, level) => new DanceParty(rng, level), music: true},
  {key: "stickers", title: "Sticker Pairs", about: "a matching memory game", make: (rng, level) => new StickerPairs(rng, level)},
  {key: "tea", title: "Tea Party Planner", about: "seat the guests using clues", make: (rng, level) => new TeaParty(rng, level)}
];

// Every story activity, also playable from the Fun Corner.
function storyActivityKey(chapterIndex, activityIndex) { return `${CHAPTERS[chapterIndex].id}-${CHAPTERS[chapterIndex].activities[activityIndex].kind}`; }
function makeStoryActivity(chapterIndex, activityIndex, rng, level) {
  const a = CHAPTERS[chapterIndex].activities[activityIndex];
  if (a.kind === "trivia") return new Trivia(rng, a.bank, a.title, level);
  if (a.kind === "maze") return new Maze(rng, a.theme, a.title, level);
  return new Team(rng, a.id, level);
}

if (typeof module !== "undefined") module.exports = {Rng, Trivia, Maze, Team, DressUp, UnicornSpa, BerryBakeOff, DanceParty, StickerPairs, TeaParty, FUN_GAMES, TEAM, makeStoryActivity, storyActivityKey};
