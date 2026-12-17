// SPDX-License-Identifier: GPL-3.0-or-later
// Pink Rainbows Fantasy for Linux: GTK 3, run with GJS. Copyright (C) 2026 Carol and Josh.
// The story, activities, saving and sounds are shared with the Windows and Android app (../www).
imports.gi.versions.Gtk = "3.0";
imports.gi.versions.Gdk = "3.0";
const {Gtk, Gdk, GLib, Gio} = imports.gi;
const System = imports.system;
let Gst = null;
try { imports.gi.versions.Gst = "1.0"; Gst = imports.gi.Gst; Gst.init(null); } catch (e) { Gst = null; }

const VERSION = "1.2.0";
const HERE = GLib.path_get_dirname(System.programPath || System.programInvocationName);
const WWW = GLib.getenv("PRF_WWW") || GLib.build_filenamev([HERE, "..", "www"]);
const readText = path => new TextDecoder().decode(GLib.file_get_contents(path)[1]);
const NS = (0, eval)(["content.js", "fairytale.js", "activities.js", "engine.js", "sounds.js"].map(f => readText(GLib.build_filenamev([WWW, f]))).join("\n;\n") +
  "\n;({Game, CHAPTERS, SOUND_NAMES, MUSIC_NAMES, makeSound, makeMusic, wavBytes})");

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

const settings = Object.assign({sounds: true, effects: 70, music: 60, voice: false, big: false},
  (() => { try { return JSON.parse(readText(SETTINGS)); } catch (e) { return {}; } })());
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
    if (!this.ok || !settings.sounds || !name || !NS.SOUND_NAMES.includes(name) || this.playing.size > 12) return;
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
    if (music === null || !this.ok) return;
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

/* ----- the computer voice: off unless chosen, so it never talks over Linda or Orca ----- */
function say(text, force) {
  if (!force && !settings.voice) return;
  try { GLib.spawn_command_line_sync("spd-say -C"); GLib.spawn_async(null, ["spd-say", String(text)], null, GLib.SpawnFlags.SEARCH_PATH, null); } catch (e) { /* no speech */ }
}
function stopVoice() { try { GLib.spawn_command_line_sync("spd-say -C"); } catch (e) { /* ignore */ } }

function listUserSongs() {
  const out = [];
  try {
    const en = Gio.File.new_for_path(MUSIC_DIR).enumerate_children("standard::name", Gio.FileQueryInfoFlags.NONE, null);
    let info;
    while ((info = en.next_file(null))) if (AUDIO_FILE.test(info.get_name())) out.push(GLib.build_filenamev([MUSIC_DIR, info.get_name()]));
  } catch (e) { /* no folder yet */ }
  return out.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
}

const CSS = `
window { background-color: #fff3f9; }
label, button, entry, checkbutton { font-size: 15pt; color: #2b1236; }
.big label, .big button, .big entry, .big checkbutton { font-size: 20pt; }
.title { font-size: 24pt; font-weight: bold; color: #7a2e8c; }
.status { font-weight: bold; }
.story { background-color: #ffffff; border: 3px solid #e0479e; border-radius: 12px; padding: 12px; }
button { padding: 8px 14px; border-radius: 10px; border: 3px solid #7a2e8c; background-image: none; background-color: #ffffff; }
button:hover { background-color: #fbe3f3; }
button:focus, label:focus, entry:focus, scale:focus, checkbutton:focus { outline: 4px solid #0050c8; outline-offset: 2px; }
.gem { padding: 2px 12px; border-radius: 8px; background-color: #d0d0d0; color: #2b1236; }
.gem.on.pink { background-color: #ff6fb5; } .gem.on.green { background-color: #4cc46a; } .gem.on.red { background-color: #ef4b4b; color: #fff; }
.gem.on.violet { background-color: #9b59d0; color: #fff; } .gem.on.gold { background-color: #f2b01e; }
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
      userSongPlace: `To add your own songs, put music files in the folder ${MUSIC_DIR}.`
    };
    try { GLib.mkdir_with_parents(MUSIC_DIR, 0o755); } catch (e) { /* ignore */ }
    this.game = new NS.Game(host);
    this.buttons = []; this.entries = [];

    const css = new Gtk.CssProvider();
    css.load_from_data(CSS);
    Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
    Gtk.Settings.get_default().gtk_label_select_on_focus = false;

    this.win = new Gtk.Window({title: "Pink Rainbows Fantasy", default_width: 860, default_height: 760, border_width: 16});
    this.win.connect("destroy", () => { this.sound.stopAll(); Gtk.main_quit(); });
    this.win.connect("key-press-event", (_w, ev) => this.onKey(ev));
    const box = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 10});
    this.win.add(box);
    const title = new Gtk.Label({label: "Pink Rainbows Fantasy", xalign: 0});
    title.get_style_context().add_class("title");
    box.pack_start(title, false, false, 0);
    this.gems = new Gtk.Box({spacing: 6});
    this.gemLabels = NS.CHAPTERS.map(ch => { const l = new Gtk.Label({label: ch.gem}); l.get_style_context().add_class("gem"); l.get_style_context().add_class(ch.gem); this.gems.pack_start(l, false, false, 0); return l; });
    box.pack_start(this.gems, false, false, 0);
    this.status = new Gtk.Label({xalign: 0, wrap: true});
    this.status.get_style_context().add_class("status");
    box.pack_start(this.status, false, false, 0);
    this.story = new Gtk.Label({xalign: 0, yalign: 0, wrap: true, selectable: true, can_focus: true});
    this.story.get_style_context().add_class("story");
    this.story.get_accessible().accessible_name = "Story";
    const storyScroll = new Gtk.ScrolledWindow({hscrollbar_policy: Gtk.PolicyType.NEVER, min_content_height: 200});
    storyScroll.add(this.story);
    box.pack_start(storyScroll, true, true, 0);
    this.choices = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL, spacing: 6});
    this.choices.get_accessible().accessible_name = "Choices";
    this.choiceScroll = new Gtk.ScrolledWindow({hscrollbar_policy: Gtk.PolicyType.NEVER, min_content_height: 240});
    this.choiceScroll.add(this.choices);
    box.pack_start(this.choiceScroll, true, true, 0);

    const row1 = new Gtk.Box({spacing: 10}), row2 = new Gtk.Box({spacing: 10});
    const read = new Gtk.Button({label: "Read aloud"});
    read.connect("clicked", () => say(`${this.status.get_text()} ${this.story.get_text()}`, true));
    const stop = new Gtk.Button({label: "Stop voice and music"});
    stop.connect("clicked", () => { stopVoice(); this.sound.stopMusic(); });
    row1.pack_start(read, false, false, 0); row1.pack_start(stop, false, false, 0);
    const check = (label, key, after) => {
      const c = new Gtk.CheckButton({label, active: settings[key]});
      c.connect("toggled", () => { settings[key] = c.get_active(); saveSettings(); if (after) after(); });
      return c;
    };
    row1.pack_start(check("Sound effects", "sounds"), false, false, 0);
    row1.pack_start(check("Extra large text", "big", () => this.applyBig()), false, false, 0);
    row2.pack_start(check("Game reads every new scene (for play without a screen reader)", "voice"), false, false, 0);
    box.pack_start(row1, false, false, 0); box.pack_start(row2, false, false, 0);
    const slider = (label, key, after) => {
      const r = new Gtk.Box({spacing: 8}), l = new Gtk.Label({label, xalign: 0});
      const s = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 0, 100, 5);
      s.set_value(settings[key]); s.set_hexpand(true); s.get_accessible().accessible_name = label; l.set_mnemonic_widget(s);
      s.connect("value-changed", () => { settings[key] = Math.round(s.get_value()); saveSettings(); if (after) after(); });
      r.pack_start(l, false, false, 0); r.pack_start(s, true, true, 0);
      return r;
    };
    box.pack_start(slider("Sound effects volume", "effects"), false, false, 0);
    box.pack_start(slider("Music volume", "music", () => this.sound.setMusicVolume()), false, false, 0);
    this.applyBig();
    this.win.show_all();
    this.draw(this.game.scene);
  }
  applyBig() { const c = this.win.get_style_context(); if (settings.big) c.add_class("big"); else c.remove_class("big"); }
  draw(scene) {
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
    NS.CHAPTERS.forEach((ch, k) => {
      const on = this.game.progress.gems.includes(ch.gem), c = this.gemLabels[k].get_style_context();
      if (on) c.add_class("on"); else c.remove_class("on");
      this.gemLabels[k].set_text(on ? `${ch.gem} gem` : ch.gem);
    });
    this.choices.show_all();
    this.choiceScroll.get_vadjustment().set_value(0);
    if (this.entries.length) {
      this.entries[0].get_accessible().accessible_description = `${scene.status} ${scene.text}`;
      this.entries[0].grab_focus();
    } else { this.story.grab_focus(); this.story.select_region(0, 0); }
    this.sound.play(scene.sound);
    this.sound.playMusic(scene.music, this.userSongs);
    say(`${scene.status} ${scene.text}`);
  }
  pick(i) {
    this.sound.play("click");
    this.draw(this.game.choose(i, this.entries.map(e => e.get_text())));
  }
  onKey(ev) {
    const key = ev.get_keyval()[1], state = ev.get_state()[1];
    if (key === Gdk.KEY_F1) { this.draw(this.game.helpContents()); return true; }
    if (key === Gdk.KEY_F2) { this.story.grab_focus(); this.story.select_region(0, 0); return true; }
    if (key === Gdk.KEY_Escape) { stopVoice(); this.sound.stopMusic(); return true; }
    if (state & (Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.MOD1_MASK)) return false;
    const focus = this.win.get_focus();
    if (focus instanceof Gtk.Entry || focus instanceof Gtk.Scale) return false;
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
const selftest = GLib.getenv("PRF_SELFTEST");
if (selftest) GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => { (0, eval)(readText(selftest))(app, NS, Gtk, GLib); return false; });
Gtk.main();
