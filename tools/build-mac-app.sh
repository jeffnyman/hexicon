#!/bin/bash
# Build Hexicon's player for macOS as an app: build/mac/Hexicon.app, which
# opens .hxg files from the Finder, and build/mac/Hexicon-<version>.dmg, a
# disk image with the app and a link to Applications, to hand to others.
#
# The app carries the hexicon program too, beside the player, in
# Hexicon.app/Contents/MacOS/hexicon: the VS Code extension finds it there,
# and a link to it puts it on the PATH (see the README).
#
# This needs what tools/build-app.sh needs, on a Mac, with Xcode's command
# line tools. UNIVERSAL=1 builds one program for Apple silicon and for
# Intel Macs both, which needs both targets:
#
#   rustup target add aarch64-apple-darwin x86_64-apple-darwin
#
# With HEXICON_SIGN_IDENTITY set, to a Developer ID Application
# certificate's name or SHA-1 hash in a keychain this user can reach, the
# programs, the app, and the disk image are signed with it: the programs
# and the app with the hardened runtime and a secure timestamp, as Apple's
# notary service requires, and the disk image with a timestamp. A release
# then has Apple notarize the disk image (see .github/workflows/release.yml),
# so that a Mac that downloads it opens it.
#
# Without it, the app is signed for this Mac alone ("ad hoc"), which is
# enough to run it here. A Mac that downloads it won't open it at first,
# until it is allowed with Open Anyway in System Settings > Privacy &
# Security (see the README).
#
# usage: build-mac-app.sh

set -e
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

# Sign a program, the app, or the disk image: with the Developer ID if
# there is one, and ad hoc if not.
sign() {
    if [ -z "${HEXICON_SIGN_IDENTITY:-}" ]; then
        codesign --force --sign - "$1"
    else
        case "$1" in
            *.dmg) codesign --force --timestamp --sign "$HEXICON_SIGN_IDENTITY" "$1" ;;
            *) codesign --force --options runtime --timestamp --sign "$HEXICON_SIGN_IDENTITY" "$1" ;;
        esac
    fi
}

if [ "$(uname)" != Darwin ]; then
    echo "build-mac-app.sh: this builds a Mac app, on a Mac" >&2
    exit 1
fi

tools/build-web.sh
target=${CARGO_TARGET_DIR:-target}
if [ "${UNIVERSAL:-}" = 1 ]; then
    cargo build --release -p hexicon-app -p hexicon --target aarch64-apple-darwin
    cargo build --release -p hexicon-app -p hexicon --target x86_64-apple-darwin
    both=$(mktemp -d)
    program=$both/hexicon-player
    compiler=$both/hexicon
    for name in hexicon-player hexicon; do
        lipo -create -output "$both/$name" \
            "$target/aarch64-apple-darwin/release/$name" \
            "$target/x86_64-apple-darwin/release/$name"
    done
else
    cargo build --release -p hexicon-app -p hexicon
    program=$target/release/hexicon-player
    compiler=$target/release/hexicon
fi

version=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1 | tr -d '\r')
app=build/mac/Hexicon.app
rm -rf "$app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$program" "$app/Contents/MacOS/hexicon-player"
cp "$compiler" "$app/Contents/MacOS/hexicon"
cp crates/hexicon-app/icon/hexicon.icns "$app/Contents/Resources/"
sed "s/@VERSION@/$version/g" tools/mac/Info.plist > "$app/Contents/Info.plist"
printf 'APPL????' > "$app/Contents/PkgInfo"
plutil -lint "$app/Contents/Info.plist"
# What is in the app is signed before the app itself, whose signature
# covers it.
sign "$app/Contents/MacOS/hexicon"
sign "$app/Contents/MacOS/hexicon-player"
sign "$app"
codesign --verify --strict --verbose=2 "$app"

# The disk image: the app, and Applications to drag it to.
staging=$(mktemp -d)
cp -R "$app" "$staging/"
ln -s /Applications "$staging/Applications"
image=build/mac/Hexicon-$version.dmg
rm -f "$image"
hdiutil create -quiet -volname Hexicon -srcfolder "$staging" -format UDZO "$image"
rm -rf "$staging"
# A disk image signed ad hoc is no use to anyone, so only a Developer ID
# signs it.
if [ -n "${HEXICON_SIGN_IDENTITY:-}" ]; then
    sign "$image"
fi

ls -ld "$app" "$image"
lipo -archs "$app/Contents/MacOS/hexicon-player"
lipo -archs "$app/Contents/MacOS/hexicon"
