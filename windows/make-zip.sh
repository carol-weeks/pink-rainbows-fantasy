#!/usr/bin/env bash
# Builds build/PinkRainbowsFantasy-Windows.zip: runs offline in Edge, Chrome or Firefox.
set -euo pipefail
cd "$(dirname "$0")/.."
out=build/PinkRainbowsFantasy-Windows
rm -rf "$out" "$out.zip"
mkdir -p "$out"
cp -r www "$out/"
printf '@echo off\r\nstart "" "%%~dp0www\\index.html"\r\n' > "$out/Start Pink Rainbows Fantasy.bat"
cp LICENSE "$out/LICENSE.txt"
sed 's/$/\r/' windows/README.md > "$out/README.txt"
(cd build && zip -qr -X PinkRainbowsFantasy-Windows.zip PinkRainbowsFantasy-Windows)
echo "Built $out.zip"
