// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy for Linux: GTK 3, run with GJS. Copyright (C) 2026 Carol and Josh.
// The story, activities, saving and sounds are shared with the Windows and Android app (../www).
imports.gi.versions.Gtk = "3.0";
imports.gi.versions.Gdk = "3.0";
const {Gtk, Gdk, GLib, Gio} = imports.gi;
const System = imports.system;
let Gst = null;
try { imports.gi.versions.Gst = "1.0"; Gst = imports.gi.Gst; Gst.init(null); } catch (e) { Gst = null; }

const VERSION = "1.3.0";
const HERE = GLib.path_get_dirname(System.programPath || System.programInvocationName);
const WWW = GLib.getenv("PRF_WWW") || GLib.build_filenamev([HERE, "..", "www"]);
const readText = path => new TextDecoder().decode(GLib.file_get_contents(path)[1]);
const NS = (0, eval)(["content.js", "fairytale.js", "look.js", "activities.js", "engine.js", "sounds.js"].map(f => readText(GLib.build_filenamev([WWW, f]))).join("\n;\n") +
  "\n;({Game, CHAPTERS, SOUND_NAMES, MUSIC_NAMES, makeSound, makeMusic, wavBytes, SETTINGS_DEFAULTS})");

const DATA_DIR = GLib.build_filenamev([GLib.get_user_data_dir(), "pink-rainbows-fantasy"]);
const PLAYERS = GLib.build_filenamev([DATA_DIR, "players.json"]);
const CONFIG_DIR = GLib.build_filenamev([GLib.get_user_config_dir(), "pink-rainbows-fantasy"]);
const SETTINGS = GLib.build_filenamev([CONFIG_DIR, "settings.json"]);
const MUSIC_DIR = GLib.build_filenamev([GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_MUSIC) || GLib.build_filenamev([GLib.get_home_dir(), "Music"]), "Pink Rainbows Fantasy"]);
const AUDIO_FILE = /\.(mp3|ogg|oga|opus|wav|flac|m4a|aac)$/i;

function writeFile(path, text, mode) {
  GLib.mkdir_with_parents(GLib.path_get_dirname(path), 0o700);
  const tmp = path + ".tmp";
  GLib.file_set_contents(tmp, text);
  if (mode) GLib.chmod(tmp, mode);
  Gio.File.new_for_path(tmp).move(Gio.File.new_for_path(path), Gio.FileCopyFlags.OVERWRITE, null, null);
}

// Read aloud starts on by itself only when no screen reader (Linda or Orca) is running, like Thunder Ridge Heroes.
function screenReaderRunning() {
  try {
    const [, out] = GLib.spawn_command_line_sync("pgrep -f -i -c /linda-|orca");
    return parseInt(new TextDecoder().decode(out), 10) > 0;
  } catch (e) { return false; }
}
const SELFTEST = GLib.getenv("PRF_SELFTEST");
const savedSettings = (() => { try { return JSON.parse(readText(SETTINGS)); } catch (e) { return null; } })();
const settings = Object.assign({}, NS.SETTINGS_DEFAULTS, {voice: !SELFTEST && !screenReaderRunning()}, savedSettings || {});
const saveSettings = () => { try { writeFile(SETTINGS, JSON.stringify(settings)); } catch (e) { /* not saved */ } };

/* ----- sound: WAV files made once, played with GStreamer ----- */
class Sound {
  constructor() {
    this.ok = Gst !== null && Gst.ElementFactory.find("playbin") !== null;
    this.dir = GLib.build_filenamev([GLib.get_user_cache_dir(), "pink-rainbows-fantasy", "sounds-" + VERSION]);
    this.playing = new Set(); this.music = null;
  }
  file(name, maker) {
    const path = GLib.build_filenamev([this.dir, name + ".wav"]);
    if (!GLib.file_test(path, GLib.FileTest.EXISTS)) { GLib.mkdir_with_parents(this.dir, 0o755); GLib.file_set_contents(path, NS.wavBytes(maker())); }
    return path;
  }
  bin(uri, volume) {
    const pb = Gst.ElementFactory.make("playbin", null);
    pb.set_property("uri", uri); pb.set_property("volume", volume);
    return pb;
  }
  play(name) {
    if (!this.ok || SELFTEST || !settings.sounds || !name || !NS.SOUND_NAMES.includes(name) || this.playing.size > 12) return;
    const pb = this.bin(GLib.filename_to_uri(this.file(name, () => NS.makeSound(name)), null), settings.effects / 100);
    const bus = pb.get_bus(); bus.add_signal_watch();
    bus.connect("message", (_b, msg) => {
      if (msg.type === Gst.MessageType.EOS || msg.type === Gst.MessageType.ERROR) { pb.set_state(Gst.State.NULL); bus.remove_signal_watch(); this.playing.delete(pb); }
    });
    this.playing.add(pb); pb.set_state(Gst.State.PLAYING);
  }
  playMusic(music, userSongs) {
    if (music === undefined) return;
    this.stopMusic();
    if (music === null || !this.ok || SELFTEST) return;
    let uri;
    if (typeof music === "object") { const f = userSongs[music.user]; if (!f) return; uri = GLib.filename_to_uri(f, null); }
    else uri = GLib.filename_to_uri(this.file("music_" + music, () => NS.makeMusic(music)), null);
    const pb = this.bin(uri, settings.music / 100), bus = pb.get_bus();
    bus.add_signal_watch();
    bus.connect("message", (_b, msg) => { if (msg.type === Gst.MessageType.EOS) pb.seek_simple(Gst.Format.TIME, Gst.SeekFlags.FLUSH, 0); });
    this.music = {pb, bus}; pb.set_state(Gst.State.PLAYING);
  }
  setMusicVolume() { if (this.music) this.music.pb.set_property("volume", settings.music / 100); }
  stopMusic() { if (this.music) { this.music.pb.set_state(Gst.State.NULL); this.music.bus.remove_signal_watch(); this.music = null; } }
  stopAll() { for (const pb of this.playing) pb.set_state(Gst.State.NULL); this.playing.clear(); this.stopMusic(); }
}

/* ----- the computer voice: Read aloud, for players without a screen reader ----- */
// Only stop speech the game started itself, so Escape never cuts off a screen reader.
let voiceUsed = false;
function say(text, force) {
  if (SELFTEST && !force) return;
  if (!force && !settings.voice) return;
  voiceUsed = true;
  try { GLib.spawn_command_line_sync("spd-say -C"); GLib.spawn_async(null, ["spd-say", String(text)], null, GLib.SpawnFlags.SEARCH_PATH, null); } catch (e) { /* no speech */ }
}
function stopVoice() { if (!voiceUsed) return; try { GLib.spawn_command_line_sync("spd-say -C"); } catch (e) { /* ignore */ } }

function listUserSongs() {
  const out = [];
  try {
    const en = Gio.File.new_for_path(MUSIC_DIR).enumerate_children("standard::name", Gio.FileQueryInfoFlags.NONE, null);
    let info;
    while ((info = en.next_file(null))) if (AUDIO_FILE.test(info.get_name())) out.push(GLib.build_filenamev([MUSIC_DIR, info.get_name()]));
  } catch (e) { /* no folder yet */ }
  return out.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
}

// The Thunder Ridge Heroes look: white words on a color for each screen, big white rounded buttons.
const CSS = `
window.pink, window.pink scrolledwindow, window.pink viewport { background-color: @bg; }
window.pink label { color: #ffffff; font-size: 15pt; }
window.pink .title { font-size: 24pt; font-weight: bold; }
window.pink .art { font-size: 40pt; }
window.pink .status { font-weight: bold; }
window.pink .story { font-size: 17pt; }
window.pink button { background-image: none; background-color: #ffffff; border: 2px solid #ffffff; border-radius: 10px; padding: 10px 12px; box-shadow: none; text-shadow: none; }
window.pink button label { color: #111111; font-size: 15pt; }
window.pink button:hover { background-color: #fce4ec; }
window.pink .bar button { background-color: rgba(255, 255, 255, 0.85); }
window.pink button:focus, window.pink label:focus, window.pink entry:focus { outline: 4px solid #ffd600; outline-offset: 2px; }
window.pink entry { background-color: #ffffff; color: #111111; font-size: 15pt; }
window.pink.large label, window.pink.large button label, window.pink.large entry { font-size: 21pt; }
window.pink.large .title { font-size: 30pt; }
window.pink.contrast, window.pink.contrast scrolledwindow, window.pink.contrast viewport { background-color: #000000; }
window.pink.contrast label { color: #ffff00; }
window.pink.contrast button { background-color: #ffff00; }
window.pink.contrast button label { color: #000000; }
window.pink.contrast button:focus { outline-color: #00ffff; }
`;

class App {
  constructor() {
    this.sound = new Sound();
    this.userSongs = listUserSongs();
    const host = {
      load: () => { try { return readText(PLAYERS); } catch (e) { return null; } },
      save: text => { try { writeFile(PLAYERS, text, 0o600); } catch (e) { /* not saved */ } },
      userSongs: () => (this.userSongs = listUserSongs()).map(f => GLib.path_get_basename(f).replace(AUDIO_FILE, "")),
      canPickSongs: false,
      userSongPlace: `To add your own songs, put music files in the folder ${MUSIC_DIR}.`,
      settings, saveSettings: () => { saveSettings(); this.applyLook(); }, askScreenReader: false
    };
    try { GLib.mkdir_with_parents(MUSIC_DIR, 0o755); } catch (e) { /* ignore */ }
    this.game = new NS.Game(host);
    this.buttons = []; this.entries = []; this.timerId = 0;

    this.css = new Gtk.CssProvider();
    Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), this.css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
    this.color = null;
    Gtk.Settings.get_default().gtk_label_select_on_focus = false;

    this.win = new Gtk.Window({title: "Pink Rainbows Fantasy", default_width: 900, default_height: 760});
    this.win.get_style_context().add_class("pink");
    this.win.connect("destroy", () => { this.stopTimer(); this.sound.stopAll(); stopVoice(); Gtk.main_quit(); });
    this.win.connect("key-press-event", (_w, ev) => this.onKey(ev));
    const outer = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 10, margin: 16});
    this.win.add(outer);
    this.titleLabel = new Gtk.Label({xalign: 0, wrap: true});
    this.titleLabel.get_style_context().add_class("title");
    this.art = new Gtk.Label({justify: Gtk.Justification.CENTER});
    this.art.get_style_context().add_class("art");
    this.art.get_accessible().accessible_name = "Picture";
    this.status = new Gtk.Label({xalign: 0, wrap: true});
    this.status.get_style_context().add_class("status");
    this.story = new Gtk.Label({xalign: 0, yalign: 0, wrap: true, selectable: true, can_focus: true});
    this.story.get_style_context().add_class("story");
    this.story.get_accessible().accessible_name = "Story";
    this.timerBar = new Gtk.ProgressBar({show_text: true, no_show_all: true});
    this.choices = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 6});
    this.choices.get_accessible().accessible_name = "Choices";
    const inner = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 12});
    inner.pack_start(this.story, false, false, 0);
    inner.pack_start(this.timerBar, false, false, 0);
    inner.pack_start(this.choices, false, false, 0);
    this.scroll = new Gtk.ScrolledWindow({hscrollbar_policy: Gtk.PolicyType.NEVER, vexpand: true});
    this.scroll.add(inner);
    // The button bar, like Thunder Ridge Heroes.
    const bar = new Gtk.Box({spacing: 8});
    bar.get_style_context().add_class("bar");
    bar.get_accessible().accessible_name = "Game buttons";
    const barButton = (label, fn) => { const b = Gtk.Button.new_with_mnemonic(label); b.connect("clicked", fn); bar.pack_start(b, false, false, 0); return b; };
    this.againBtn = barButton("Hear _again (R)", () => this.hearAgain());
    this.menuBtn = barButton("_Menu (Escape)", () => this.toMenu());
    this.helpBtn = barButton("_Help (F1)", () => this.draw(this.game.helpContents()));
    this.setBtn = barButton("_Settings", () => this.draw(this.game.settingsMenu()));
    outer.pack_start(this.titleLabel, false, false, 0);
    outer.pack_start(this.art, false, false, 0);
    outer.pack_start(this.status, false, false, 0);
    outer.pack_start(this.scroll, true, true, 0);
    outer.pack_end(bar, false, false, 0);
    this.applyLook();
    this.win.show_all();
    this.draw(this.game.scene);
  }
  applyLook() {
    const c = this.win.get_style_context();
    if (settings.big) c.add_class("large"); else c.remove_class("large");
    if (settings.contrast) c.add_class("contrast"); else c.remove_class("contrast");
  }
  setColor(color) {
    if (!color || color === this.color) return;
    this.color = color;
    this.css.load_from_data(`@define-color bg ${color};\n` + CSS);
  }
  stopTimer() { if (this.timerId) GLib.source_remove(this.timerId); this.timerId = 0; this.timerBar.hide(); }
  startTimer(secs) {
    let left = secs * 10;
    this.timerBar.set_fraction(1); this.timerBar.set_text(`${secs} seconds`); this.timerBar.show();
    this.timerId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 100, () => {
      left--;
      this.timerBar.set_fraction(Math.max(0, left / (secs * 10)));
      if (left % 10 === 0) this.timerBar.set_text(`${left / 10} seconds`);
      if (left <= 0) { this.timerId = 0; this.timerBar.hide(); this.draw(this.game.timeout()); return GLib.SOURCE_REMOVE; }
      return GLib.SOURCE_CONTINUE;
    });
  }
  draw(scene) {
    this.stopTimer();
    this.setColor(scene.color);
    this.titleLabel.set_text(scene.title);
    this.win.set_title(scene.title === "Pink Rainbows Fantasy" ? scene.title : `${scene.title} - Pink Rainbows Fantasy`);
    this.art.set_text(scene.art || "");
    this.status.set_text(scene.status);
    this.story.set_text(scene.text);
    for (const c of this.choices.get_children()) { this.choices.remove(c); c.destroy(); }
    this.entries = (scene.fields || []).map(([label, secret], i) => {
      const e = new Gtk.Entry({visibility: !secret});
      if (secret) e.set_input_purpose(Gtk.InputPurpose.PASSWORD);
      if (scene.values && scene.values[i]) e.set_text(scene.values[i]);
      const l = new Gtk.Label({label, xalign: 0});
      l.set_mnemonic_widget(e);
      e.get_accessible().accessible_name = label;
      e.connect("activate", () => this.pick(0));
      this.choices.pack_start(l, false, false, 0); this.choices.pack_start(e, false, false, 0);
      return e;
    });
    this.buttons = scene.choices.map((label, i) => {
      const b = new Gtk.Button({label: i < 10 ? `${i + 1}. ${label}` : label});
      b.get_child().set_xalign(0); b.get_child().set_line_wrap(true);
      b.connect("clicked", () => this.pick(i));
      this.choices.pack_start(b, false, false, 0);
      return b;
    });
    this.choices.show_all();
    this.scroll.get_vadjustment().set_value(0);
    if (this.entries.length) {
      this.entries[0].get_accessible().accessible_description = `${scene.status} ${scene.text}`;
      this.entries[0].grab_focus();
    } else { this.story.grab_focus(); this.story.select_region(0, 0); }
    this.sound.play(scene.sound);
    this.sound.playMusic(scene.music, this.userSongs);
    if (scene.timer) this.startTimer(scene.timer);
    // Read aloud, like Thunder Ridge Heroes: the words, then every choice with its number.
    this.spoken = `${scene.status} ${scene.text} ` + scene.choices.map((c, i) => `${i + 1}, ${c}.`).join(" ");
    say(this.spoken);
  }
  pick(i) {
    this.sound.play("click");
    this.draw(this.game.choose(i, this.entries.map(e => e.get_text())));
  }
  hearAgain() { this.sound.play(this.game.scene.sound || "page"); this.story.grab_focus(); this.story.select_region(0, 0); say(this.game.scene.text); }
  toMenu() { stopVoice(); this.draw(this.game.menu()); }
  announce(text) { this.status.set_text(text); say(text, true); }
  onKey(ev) {
    const key = ev.get_keyval()[1], state = ev.get_state()[1];
    if (key === Gdk.KEY_F1) { this.draw(this.game.helpContents()); return true; }
    if (key === Gdk.KEY_F2) { settings.voice = !settings.voice; saveSettings(); if (!settings.voice) stopVoice(); this.announce("Reading aloud " + (settings.voice ? "on" : "off")); return true; }
    if (key === Gdk.KEY_F3) { settings.sounds = !settings.sounds; saveSettings(); this.announce("Sound effects " + (settings.sounds ? "on" : "off")); return true; }
    if (key === Gdk.KEY_F4) { settings.musicOn = !settings.musicOn; saveSettings(); if (!settings.musicOn) this.sound.stopMusic(); this.announce("Music " + (settings.musicOn ? "on" : "off")); return true; }
    if (key === Gdk.KEY_Escape) { this.toMenu(); return true; }
    if ((state & Gdk.ModifierType.CONTROL_MASK) && (key === Gdk.KEY_q || key === Gdk.KEY_Q)) { this.win.destroy(); return true; }
    if (state & (Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.MOD1_MASK)) return false;
    const focus = this.win.get_focus();
    if (focus instanceof Gtk.Entry) return false;
    if (key === Gdk.KEY_r || key === Gdk.KEY_R) { this.hearAgain(); return true; }
    const digit = [Gdk.KEY_0, Gdk.KEY_1, Gdk.KEY_2, Gdk.KEY_3, Gdk.KEY_4, Gdk.KEY_5, Gdk.KEY_6, Gdk.KEY_7, Gdk.KEY_8, Gdk.KEY_9].indexOf(key);
    const pad = [Gdk.KEY_KP_0, Gdk.KEY_KP_1, Gdk.KEY_KP_2, Gdk.KEY_KP_3, Gdk.KEY_KP_4, Gdk.KEY_KP_5, Gdk.KEY_KP_6, Gdk.KEY_KP_7, Gdk.KEY_KP_8, Gdk.KEY_KP_9].indexOf(key);
    const d = digit >= 0 ? digit : pad;
    if (d >= 0) { const n = d || 10; if (n <= this.buttons.length) this.pick(n - 1); return true; }
    return false;
  }
}

Gtk.init(null);
const app = new App();
// For automated tests on a hidden screen: PRF_SELFTEST names a script that drives the app.
const selftest = SELFTEST;
if (selftest) GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => { (0, eval)(readText(selftest))(app, NS, Gtk, GLib); return false; });
Gtk.main();
