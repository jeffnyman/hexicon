#!/bin/bash
# Build Hexicon's player for the web, for an author to put on a website
# with a game: the page in web/, its WebAssembly build (tools/build-web.sh,
# which needs the tools it lists), and a README that says how, in a .zip:
#
#   build/web/hexicon-web-<version>.zip, with a folder of the same name
#
# The page in the .zip has a line for the author to name their game in, so
# that it plays as soon as the page opens (see tools/web/README.txt).
#
# usage: tools/build-web-package.sh

set -e
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

version=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1 | tr -d '\r')
name=hexicon-web-$version
out=build/web
work=$out/$name

tools/build-web.sh

rm -rf "$work" "$out/$name.zip"
mkdir -p "$work/pkg"
cp web/main.js web/style.css tools/web/README.txt LICENSE LIBRARY-EXCEPTION "$work/"
for file in web/pkg/*; do
  case "$file" in
    *.d.ts) ;;
    *) cp "$file" "$work/pkg/" ;;
  esac
done

# The page, with the line that names the game, after the viewport's.
line='<meta name="viewport" content="width=device-width, initial-scale=1" />'
grep -qF "$line" web/index.html || {
  echo "web/index.html has no viewport line to put the game's after." >&2
  exit 1
}
awk -v line="$line" '
  { print }
  index($0, line) {
    print "    <!-- Your game, in this folder beside the page: content=\"my-game.hxg\". -->"
    print "    <meta name=\"hexicon-game\" content=\"\" />"
  }
' web/index.html > "$work/index.html"

# The .zip, with zip where there is one, and Python's otherwise (Windows).
if command -v zip > /dev/null; then
  (cd "$out" && zip -qr "$name.zip" "$name")
else
  python=$(command -v python3 || command -v python)
  (cd "$out" && "$python" -m zipfile -c "$name.zip" "$name")
fi
rm -rf "$work"
ls -l "$out"
