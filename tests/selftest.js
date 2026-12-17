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
    // Thunder Ridge Heroes layout: Who is playing first, title, pictures and the button bar.
    check(app.titleLabel.get_text() === "Who Is Playing?" && app.art.get_text().includes("🦄") && app.color === "#c2185b", "who is playing look");
    check(app.win.get_focus() === app.story, "story focus at start");
    check(app.menuBtn.get_visible() && app.helpBtn.get_visible() && app.setBtn.get_visible() && app.againBtn.get_visible(), "button bar");
    check(NS.SETTINGS_DEFAULTS && app.game.settings.voice === false, "read aloud off in tests");
    pick("New player");
    check(app.win.get_focus() === app.entries[0], "name box focus");
    // Number keys must not fire inside a text box.
    const ev = new imports.gi.Gdk.Event(imports.gi.Gdk.EventType.KEY_PRESS);
    ev.key.keyval = imports.gi.Gdk.KEY_1;
    check(app.onKey(ev) === false, "number key fired in a text box");
    app.entries[0].set_text("Mia"); app.entries[1].set_text("star1"); app.entries[2].set_text("star1");
    app.entries[0].activate();
    check(app.game.player === "Mia" && app.titleLabel.get_text() === "Pink Rainbows Fantasy", "player made, menu shown");
    app.setBtn.clicked();
    check(app.titleLabel.get_text() === "Settings" && labels().some(l => l.includes("Read aloud (for players without a screen reader): off")), "settings screen");
    pick("Change the level"); pick("Little Star"); pick("Back to the menu");
    pick("Start the story");
    check(app.titleLabel.get_text() === "The Tale of the Rainbow Hearts" && app.story.get_text().startsWith("Once upon a time"), "fairy tale page");
    check(app.win.get_focus() === app.story, "story focus on the fairy tale");
    pick("Skip the fairy tale");
    check(app.story.get_text().startsWith("The Rainbow Bridge lost its colors"), "short intro");
    pick("Next"); pick("Imagination"); pick("Go on to Cloud Meadow");
    check(app.titleLabel.get_text() === "Land 1: Cloud Meadow" && app.color === "#ad1457" && app.story.get_text().startsWith("Your Imagination charm"), "first land");
    pick("Start:"); pick("Play Unicorn and Rainbow Trivia");
    while (!app.game.act.done) app.buttons[perfect(app.game.act)].clicked();
    check(app.titleLabel.get_text().endsWith("3 stars"), "trivia stars: " + app.titleLabel.get_text());
    pick("Go on with the story");
    check(app.titleLabel.get_text() === "The Cloud Maze", "next activity");
    // Escape goes to the menu; Continue the story comes back.
    const esc = new imports.gi.Gdk.Event(imports.gi.Gdk.EventType.KEY_PRESS);
    esc.key.keyval = imports.gi.Gdk.KEY_Escape;
    app.onKey(esc);
    check(app.titleLabel.get_text() === "Pink Rainbows Fantasy", "Escape to the menu");
    pick("Continue the story");
    check(app.titleLabel.get_text() === "The Cloud Maze", "continue the story");
    app.menuBtn.clicked();
    pick("Play any mini game"); pick("Dress-Up Studio");
    while (!app.game.act.done) app.buttons[0].clicked();
    pick("Save this look to my closet");
    check(app.game.closet.length === 1, "closet");
    pick("Back to the game list"); pick("Back to the menu"); pick("Song Room");
    check(app.story.get_text().includes("put music files in the folder"), "music folder hint");
    pick("Play Jelly Bear Bounce");
    check(app.story.get_text().includes("Chorus"), "song words shown");
    pick("Stop the music"); pick("Back to the menu");
    const players = GLib.build_filenamev([GLib.get_user_data_dir(), "pink-rainbows-fantasy", "players.json"]);
    const saved = new TextDecoder().decode(GLib.file_get_contents(players)[1]);
    check(saved.includes("Mia") && !saved.includes("star1"), "saved without the password in the clear");
    check(players.startsWith("/tmp/"), "players file in the test folder");
    check(app.spoken.includes("1, "), "read aloud text has numbered choices");
  } catch (e) { errors.push(String(e) + "\n" + e.stack); }
  print("ERRORS: " + (errors.length ? errors.join("; ") : "none"));
  app.sound.stopAll();
  imports.system.exit(errors.length ? 1 : 0);
})
