// Drives the GTK3 window on a hidden screen (see tests/test_gui.sh).
(function (app, NS, Gtk, GLib) {
  const errors = [];
  const check = (c, m) => { if (!c) errors.push(m); };
  const labels = () => app.buttons.map(b => b.get_label());
  const pick = text => {
    const i = labels().findIndex(l => l.includes(text));
    if (i < 0) throw new Error(`no "${text}" in ${labels().join(" | ")}`);
    app.buttons[i].clicked();
  };
  const perfect = act => {
    if (act.questions) return act.questions[act.round][2];
    if (act.steps && act.steps.length && act.round !== undefined && Array.isArray(act.steps[0])) return act.steps[act.round][2];
    return 0;
  };
  try {
    check(GLib.get_home_dir().startsWith("/tmp/"), "not using a private home folder");
    check(app.story.get_text().startsWith("Welcome to Pink Rainbows Fantasy"), "title text");
    check(app.win.get_focus() === app.story, "story focus at start");
    pick("Sign in and save progress"); pick("Make a new player");
    check(app.win.get_focus() === app.entries[0], "name box focus");
    app.entries[0].set_text("Mia"); app.entries[1].set_text("star1"); app.entries[2].set_text("star1");
    app.entries[0].activate();
    check(app.game.player === "Mia", "player made");
    pick("Change level"); pick("Little Star"); pick("Back to the start");
    check(labels().some(l => l.includes("Little Star")), "little star level chosen");
    pick("Begin the adventure");
    check(app.story.get_text().startsWith("Once upon a time"), "fairy tale page");
    check(app.win.get_focus() === app.story, "story focus on the fairy tale");
    pick("Skip the fairy tale");
    check(app.story.get_text().startsWith("The Rainbow Bridge lost its colors"), "short intro");
    pick("Back to the start"); pick("Change level"); pick("Explorer"); pick("Back to the start");
    pick("Start a new story"); pick("Skip the fairy tale"); pick("Set off for Cloud Meadow"); pick("Go on to Cloud Meadow");
    check(app.status.get_text().includes("Cloud Meadow"), "first land");
    pick("Unicorn and Rainbow Trivia");
    while (!app.game.act.done) app.buttons[perfect(app.game.act)].clicked();
    check(app.status.get_text().includes("3 stars"), "trivia stars: " + app.status.get_text());
    pick("Back to Cloud Meadow");
    pick("Teamwork: The Sunrise Parade");
    while (!app.game.act.done) app.buttons[perfect(app.game.act)].clicked();
    pick("Back to Cloud Meadow");
    check(labels()[0].includes("done"), "trivia marked done");
    pick("Fun Corner"); pick("Dress-Up Studio");
    while (!app.game.act.done) app.buttons[0].clicked();
    pick("Save this look to my closet");
    check(app.game.closet.length === 1, "closet");
    pick("Fun Corner"); pick("Song Room");
    check(app.story.get_text().includes("put music files in the folder"), "music folder hint");
    pick("Play Jelly Bear Bounce");
    check(app.story.get_text().includes("Chorus"), "song words shown");
    pick("Stop the music"); pick("Back to the start");
    const players = GLib.build_filenamev([GLib.get_user_data_dir(), "pink-rainbows-fantasy", "players.json"]);
    const saved = new TextDecoder().decode(GLib.file_get_contents(players)[1]);
    check(saved.includes("Mia") && !saved.includes("star1"), "saved without the password in the clear");
    check(players.startsWith("/tmp/"), "players file in the test folder");
    // Number keys must not fire inside a text box.
    pick("Player: Mia"); pick("Sign out"); pick("Sign in and save progress"); pick("Make a new player");
    app.win.set_focus(app.entries[0]);
    const ev = new imports.gi.Gdk.Event(imports.gi.Gdk.EventType.KEY_PRESS);
    ev.key.keyval = imports.gi.Gdk.KEY_1;
    check(app.onKey(ev) === false, "number key fired in a text box");
  } catch (e) { errors.push(String(e) + "\n" + e.stack); }
  print("ERRORS: " + (errors.length ? errors.join("; ") : "none"));
  app.sound.stopAll();
  imports.system.exit(errors.length ? 1 : 0);
})
