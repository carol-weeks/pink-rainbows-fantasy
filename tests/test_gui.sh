#!/usr/bin/env bash
# Plays the built GTK3 app on a hidden screen. Safe for a screen reader user:
# no real DISPLAY, no accessibility bus, private HOME and XDG folders.
# Usage: nix-build && tests/test_gui.sh
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
app=$(readlink -f "$here/result")
work=$(mktemp -d /tmp/prf-gui.XXXX)
chmod 700 "$work"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/bin" "$work/home" "$work/run"
printf '#!/bin/sh\necho "$@" >> %s/spoken\n' "$work" > "$work/bin/spd-say"
chmod +x "$work/bin/spd-say"
xvfb=$(nix-build '<nixpkgs>' -A xvfb-run --no-out-link 2>/dev/null | tail -1)
env -i PATH="$work/bin:$xvfb/bin:/run/current-system/sw/bin" \
  HOME="$work/home" XDG_DATA_HOME="$work/home/data" XDG_CONFIG_HOME="$work/home/config" XDG_CACHE_HOME="$work/home/cache" \
  XDG_RUNTIME_DIR="$work/run" NO_AT_BRIDGE=1 PRF_SELFTEST="$here/tests/selftest.js" \
  dbus-run-session -- xvfb-run -a "$app/bin/pink-rainbows-fantasy"
spoken=0
[ -f "$work/spoken" ] && spoken=$(wc -l < "$work/spoken")
echo "Computer voice lines spoken without being asked: $spoken"
[ "$spoken" -eq 0 ]
