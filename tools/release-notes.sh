#!/bin/sh
# Print a release's notes: its section of CHANGELOG.md, without the
# heading. A pre-release (0.4.0-test1) takes its release's section, or the
# Unreleased one if that has none yet. Fails if there is no section, or it
# is empty, so a release is not made without its notes.
#
# usage: tools/release-notes.sh <version>     (0.4.0, or v0.4.0)

set -e
cd "$(dirname "$0")/.."

version=${1#v}
if [ -z "$version" ]; then
    echo "usage: tools/release-notes.sh <version>" >&2
    exit 2
fi
release=${version%%-*}

section() {
    tr -d '\r' < CHANGELOG.md | awk -v heading="## [$1]" '
        index($0, heading) == 1 { inside = 1; next }
        inside && /^## \[/ { exit }
        inside { print }
    ' | sed -e '/./,$!d' | sed -e ':a' -e '/^\n*$/{$d;N;ba' -e '}'
}

notes=$(section "$release")
if [ -z "$notes" ] && [ "$release" != "$version" ]; then
    notes=$(section Unreleased)
fi
if [ -z "$notes" ]; then
    echo "CHANGELOG.md has no notes for $release: give it a \"## [$release]\" section." >&2
    exit 1
fi
printf '%s\n' "$notes"
