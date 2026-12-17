# SPDX-License-Identifier: GPL-3.0-or-later
# Pink Rainbows Fantasy. Copyright (C) 2026 Carol and Josh.
{ pkgs ? import <nixpkgs> { } }:
pkgs.stdenv.mkDerivation {
  pname = "pink-rainbows-fantasy";
  version = "1.3.0";
  src = builtins.path {
    path = ./.;
    name = "pink-rainbows-fantasy-src";
    filter = p: t: !(builtins.elem (baseNameOf p) [ "result" ".git" "build" "node_modules" ]);
  };
  nativeBuildInputs = [ pkgs.wrapGAppsHook3 pkgs.gobject-introspection ];
  buildInputs = [ pkgs.gjs pkgs.gtk3 pkgs.gst_all_1.gstreamer pkgs.gst_all_1.gst-plugins-base pkgs.gst_all_1.gst-plugins-good ];
  dontBuild = true;
  installPhase = ''
    runHook preInstall
    d=$out/share/pink-rainbows-fantasy
    mkdir -p $d/www $d/linux $out/bin
    cp www/content.js www/fairytale.js www/look.js www/activities.js www/engine.js www/sounds.js $d/www/
    cp linux/main.js $d/linux/
    cat > $out/bin/pink-rainbows-fantasy <<SH
    #!${pkgs.stdenv.shell}
    exec ${pkgs.gjs}/bin/gjs $d/linux/main.js "\$@"
    SH
    chmod +x $out/bin/pink-rainbows-fantasy
    install -Dm644 data/pink-rainbows-fantasy.svg $out/share/icons/hicolor/scalable/apps/pink-rainbows-fantasy.svg
    runHook postInstall
  '';
  # Speech Dispatcher is only a fallback: the system's spd-say is found first.
  preFixup = ''
    gappsWrapperArgs+=(--suffix PATH : ${pkgs.speechd}/bin)
  '';
  meta = {
    description = "Accessible story game with unicorns, bear cubs, baking, dress-up, songs and mini games";
    license = pkgs.lib.licenses.gpl3Plus;
    mainProgram = "pink-rainbows-fantasy";
  };
}
