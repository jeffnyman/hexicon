#!/bin/bash
# Build Hexicon for Linux, as packages to hand to others:
#
#   build/linux/hexicon_<version>_<arch>.deb, for Debian, Ubuntu, and the
#   distributions made from them, which apt installs with what the player
#   needs (WebKitGTK, and GStreamer's plugins for the games' sounds);
#
#   build/linux/hexicon-<version>-linux-<machine>.tar.gz, the same files,
#   for any other distribution, with a README of what to install.
#
# Each has the player (hexicon-player) and the compiler (hexicon); the
# player's entry in the desktop's menus, which opens .hxg files; the kind
# of file a game is; and the icon, for both.
#
# This needs what tools/build-app.sh needs, on Linux, and dpkg-deb and
# dpkg-shlibdeps (dpkg-dev), and Python 3, which draws the icon.
#
# The .deb names who maintains it, as Debian's tools do: DEBFULLNAME and
# DEBEMAIL, which the release workflow sets from the repository's
# variables. Without them, it names a placeholder.
#
# usage: build-linux-package.sh

set -e
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

if [ "$(uname)" != Linux ]; then
    echo "build-linux-package.sh: this builds Linux's packages, on Linux" >&2
    exit 1
fi

tools/build-app.sh
cargo build --release -p hexicon-cli
target=${CARGO_TARGET_DIR:-target}

# (A Windows checkout's Cargo.toml has a carriage return at each line's end.)
version=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1 | tr -d '\r')
homepage=$(sed -n 's/^repository = "\(.*\)"/\1/p' Cargo.toml | head -1 | tr -d '\r')
arch=$(dpkg --print-architecture)
machine=$(uname -m)
out=build/linux
rm -rf "$out"
mkdir -p "$out"

# The packages are put together in a folder of the system's, where files
# have the permissions they are given (on a Windows drive, as under WSL,
# every file's are 777, which dpkg-deb refuses), and only the packages are
# written to build/linux.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# What both packages hold, as it is installed under /usr.
stage=$work/stage/usr
install -Dm755 "$target/release/hexicon-player" "$stage/bin/hexicon-player"
install -Dm755 "$target/release/hexicon" "$stage/bin/hexicon"
strip --strip-unneeded "$stage/bin/hexicon-player" "$stage/bin/hexicon"
install -Dm644 tools/linux/hexicon-player.desktop \
    "$stage/share/applications/hexicon-player.desktop"
install -Dm644 tools/linux/hexicon.xml "$stage/share/mime/packages/hexicon.xml"
python3 tools/make-icon.py --hicolor "$stage/share/icons/hicolor"
find "$stage" -type d -exec chmod 755 {} +
find "$stage/share" -type f -exec chmod 644 {} +

# The .deb. What the programs are linked against, dpkg-shlibdeps finds
# (its warnings, that they are not installed yet, are left out); the
# GStreamer plugins it cannot, since the web view loads them as it plays.
deb=$work/deb
mkdir -p "$deb"
cp -a "$work/stage/usr" "$deb/"
install -Dm644 LICENSE "$deb/usr/share/doc/hexicon/copyright"
cat LIBRARY-EXCEPTION >> "$deb/usr/share/doc/hexicon/copyright"
find "$deb/usr/share/doc" -type d -exec chmod 755 {} +
mkdir -p "$work/shlibs/debian"
printf 'Source: hexicon\n' > "$work/shlibs/debian/control"
shlibs=$(cd "$work/shlibs" && dpkg-shlibdeps -O \
    "$deb/usr/bin/hexicon-player" "$deb/usr/bin/hexicon" 2>/dev/null |
    sed -n 's/^shlibs:Depends=//p')
mkdir -m 755 "$deb/DEBIAN"
cat > "$deb/DEBIAN/control" <<EOF
Package: hexicon
Version: $version
Architecture: $arch
Maintainer: ${DEBFULLNAME:-Hexicon} <${DEBEMAIL:-maintainer@example.invalid}>
Installed-Size: $(du -sk "$deb/usr" | cut -f1)
Depends: $shlibs, gstreamer1.0-plugins-good, gstreamer1.0-plugins-bad, gstreamer1.0-libav
Recommends: gstreamer1.0-pulseaudio
Section: games
Priority: optional
Homepage: $homepage
Description: interactive fiction: a player for its games, and a compiler
 Hexicon plays games of interactive fiction made with it, in a window,
 with their pictures and sounds, and builds them from their sources.
 hexicon-player opens a game (a .hxg file), from the desktop's menus or a
 file manager; hexicon builds, runs, and tests one.
EOF
chmod 644 "$deb/DEBIAN/control"
dpkg-deb --build --root-owner-group "$deb" "$out/hexicon_${version}_${arch}.deb"

# The archive: the same files, as bin and share, to put under a prefix.
name=hexicon-$version-linux-$machine
mkdir -p "$work/$name"
cp -a "$work/stage/usr/." "$work/$name/"
install -m644 tools/linux/README.txt LICENSE LIBRARY-EXCEPTION "$work/$name/"
tar -C "$work" --owner=0 --group=0 -czf "$out/$name.tar.gz" "$name"

ls -l "$out"
