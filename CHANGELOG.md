# Changelog

All notable changes to Hexicon are recorded here, following the [Keep a Changelog](https://keepachangelog.com/) conventions. Hexicon's version is that of the `hexicon` program, the player, Hexad, and the VS Code extension, which are released together. The extension's own changes are told in more detail in [its changelog](editors/vscode/CHANGELOG.md).

Each release's notes on GitHub are its section here.

## [Unreleased]

### Added

- Hexicon's logo, at the top of the README, in light and dark versions to suit GitHub's theme, and its emblem.

## [0.6.0] - 2026-12-24

### Added

- On a Mac, or on Linux, Homebrew installs the `hexicon` program, from [Hexicon's tap](https://github.com/jeffnyman/homebrew-tap): `brew install jeffnyman/tap/hexicon`. The README, the guide's Getting Started, and the VS Code extension's README say how.
- The player as a web page, for an author to put their game on a website, such as itch.io or GitHub Pages: `hexicon-web-<version>.zip`, with each release. A line in the page names the game, which then plays as soon as the page opens. The guide's [Putting a game on the web](docs/guide/program.md#putting-a-game-on-the-web) says how.
- The website's player plays a game from anywhere on the web that lets other sites load it, such as GitHub Pages: a link to the player with `?game=` and the game's address. When a game's site doesn't, the player says so.
- In a browser, the player's **Saved games** button lists what a game has kept there, to download each file, and loads saved games again from files, in that browser or another, to play on. Clearing a site's data no longer has to lose them.
- `hexicon build` puts the game's `GameInfo.txt` in the game too, as a resource, so that what reads a game's file can tell what the game is: its IFID, name, byline, and the rest.

### Changed

- The releases are signed. On Windows, the installer and the programs it installs are signed, so Windows shows who published them; it may still warn for a while, until the signed programs are known to it. On macOS, the app and the `hexicon` program in it are signed with a Developer ID and notarized by Apple, so macOS opens them as it does any other app, with no trip to Privacy & Security.
- In a browser, a game's saved games are kept by its IFID, not its file name, so that two games on one site keep theirs apart, even with the same file name, and a game renamed keeps them. Those kept by its name before are moved over the first time it is played again.

## [0.5.0] - 2026-12-09

### Added

- The guide's examples and the tutorial's finished game can be played in the browser, on the website's [Play](https://jeffnyman.github.io/hexicon/play/) page, with nothing to install. The player's bar there leads back to the games and to the site.
- A search of the guide and the tutorial, on the website: the magnifying glass in the header, or `/` on any page, finds the sections that have the words typed.
- Trying Hexicon, a page for those trying Hexicon for the first time: what to try, what to look out for, and how to say what they found. It is on the website, led to from its home page, and in the README.
- A form on GitHub's New issue page for those who know TADS 3, to say how Hexicon compares.
- A link on every page of the website to report a problem, or something confusing.
- Hexicon's icon, the hexagon, in the browser's tab: on the website's pages, in a reference `hexicon doc` writes, and in the browser's player. The website also has one for a phone's home screen.

### Changed

- The README says what to do when Windows, or Microsoft Edge, holds back the installer the first time.
- The guide's examples spell it "gray", in American English as the rest of Hexicon is.

### Fixed

- In a reference `hexicon doc` writes, a source file's lines are no longer double-spaced, and copying them leaves out the line numbers. What a link leads to is marked, so a link to a member near the end of a page, which the page can't scroll to the top, no longer seems to go nowhere.

## [0.4.0] - 2026-12-08

### Added

- The guide and the tutorial are published as a website, at [jeffnyman.github.io/hexicon](https://jeffnyman.github.io/hexicon/), with each release, and Hexad's reference with them.
- The VS Code extension sets editor defaults for Hexicon and English sources: four spaces to indent, and long lines wrapped on screen at 80 characters. In an English source, suggestions no longer pop up as you type sentences.
- Forms for reporting a problem, something confusing, or an idea, on GitHub's New issue page.
- This changelog, whose sections are the releases' notes on GitHub.

### Changed

- A release publishes the VS Code extension to the Marketplace and to Open VSX by itself.
- `hexicon doc` says more plainly, at the top of a reference's pages, what the reference covers.

## [0.3.0] - 2026-12-06

### Added

- The Mac app carries the `hexicon` program, inside `Hexicon.app`, and the VS Code extension finds it there. The Mac's disk image has no installer to put the program on the PATH.
- The guide has a page on the `hexicon` program and its commands, and covers what it had left out.

### Changed

- What the command line says wins over what the manifest says: `-o` over its `image`, `-D` and `-U` over its `[defines]`, and `--warnings`, which is new, over its `warnings = false`. A `-D` is seen by the libraries too, so `-D LANGUAGE=...` chooses the language Hexad is built in.
- `hexicon help` says what `--script`, `--safety`, and `hexicon new` expect.
- The manifest's schema, in the VS Code extension, says what `name` and `source-text-group` are for.

### Fixed

- Adding 1 to the largest integer gives a Decimal instead of wrapping around to a negative number, however the adding is written (`+ 1`, `++`, on a property or in a list).
- `hexicon doc`, and the VS Code extension's Testing view, work with a game whose folder is reached through a link.

## [0.2.0] - 2026-12-05

### Added

- `hexicon ifid` prints a new IFID, the identifier that tells a game from every other, to give a game's story.
- A build warns of a game with no IFID, or with one that is not an IFID, or is not in capitals.
- The `story` snippets, in the VS Code extension, give the story a new IFID of its own.
- `tools/docs-site` builds the guide and the tutorial as a website.

### Fixed

- The manifest's schema, in the VS Code extension, takes the `ifid` key Hexad's manifest gives.
- The VS Code extension's README shows its links and pictures on the Marketplace.

## [0.1.0] - 2026-12-01

The first release: the language, Hexad, the `hexicon` program, the player for Windows, macOS, and Linux, the page that plays games in a browser, and the VS Code extension. The `hexicon` program can also be installed from crates.io, with `cargo install hexicon`.
