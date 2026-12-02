#!/usr/bin/env bash
# Publish Hexicon's crates to crates.io, all of the workspace's that are
# published, in the order they need each other: hexicon-image,
# hexicon-decimal, hexicon-bytecode, hexicon-host, hexicon-compiler,
# hexicon-vm, hexicon-lsp, and hexicon, the program, which
# `cargo install hexicon` installs. (The player, the web page's build, and
# the fuzzer are not published.)
#
# The compiler builds the system library and Hexad into itself from the
# repository's lib; a crate on crates.io has only its own folder, so they
# are copied into it, as crates/hexicon-compiler/lib, for as long as this
# runs. Git ignores the copy.
#
# usage: tools/publish-crates.sh [--dry-run] [cargo publish's options]
#
# --dry-run packages and builds each crate as crates.io would, against the
# others as packaged, and uploads nothing. Publishing needs `cargo login`
# first, with a token from crates.io, and a clean working tree. A version
# published cannot be taken back, only yanked.

set -euo pipefail
cd "$(dirname "$0")/.."

# What is published is what is committed. Cargo would count the copy below
# as a change not committed, so the tree is checked here, before it, and
# cargo told to allow it.
if [ -n "$(git status --porcelain)" ]; then
  echo "The working tree has changes not committed; commit them first:" >&2
  git status --short >&2
  exit 1
fi

copy=crates/hexicon-compiler/lib
rm -rf "$copy"
trap 'rm -rf "$copy"' EXIT
mkdir -p "$copy"
cp -R lib/system lib/hexad "$copy"/

cargo publish --workspace --allow-dirty "$@"
