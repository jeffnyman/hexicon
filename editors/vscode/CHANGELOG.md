# Changelog

All notable changes to the Hexicon extension are recorded here, following the [Keep a Changelog](https://keepachangelog.com/) conventions.

## [Unreleased]

## [0.6.0] - 2026-12-24

### Changed

- The extension works with `hexicon` 0.6.0 or later.

## [0.5.0] - 2026-12-09

### Changed

- The extension works with `hexicon` 0.5.0 or later.

### Fixed

- In a reference opened in VS Code, written by `hexicon` 0.5.0, a source file's lines are no longer double-spaced, and copying them leaves out the line numbers.

## [0.4.0] - 2026-12-08

### Added

- Editor defaults for Hexicon and English sources: four spaces to indent, and long lines wrapped on screen at 80 characters, or at the window's edge if that comes first, with a wrapped line of Hexicon indented beneath its start. In an English source, suggestions no longer pop up as you type sentences; Ctrl+Space shows them.

### Changed

- The extension works with `hexicon` 0.4.0 or later.
- Each release of Hexicon publishes the extension to the Marketplace and to Open VSX together, so both have it at the same time.

## [0.3.0] - 2026-12-06

### Added

- On a Mac, the extension finds the `hexicon` program inside `Hexicon.app`, in Applications or in your own Applications folder, where Hexicon's disk image now puts it.

### Changed

- The extension works with `hexicon` 0.3.0 or later.
- The manifest's schema says more clearly what `name` and `source-text-group` are for.

### Fixed

- The Testing view shows a scenario's results on its source when the game's folder is reached through a link.

## [0.2.0] - 2026-12-05

### Changed

- The `story` snippets, in Hexicon and in English, give the story a new IFID of its own, not a placeholder.
- The extension works with `hexicon` 0.2.0 or later, which makes a new IFID (`hexicon ifid`) and warns of a game with none, or with one that is not an IFID.
- The README is clearer throughout.

### Fixed

- The manifest's schema takes the `ifid` key a library's manifest gives, as Hexad's does, and no longer marks it as unknown.
- The README's links and pictures work on the Marketplace's page, and it no longer links to a page that isn't there.

## [0.1.0] - 2026-12-01

### Added

- When the `hexicon` program is not found, **Get Hexicon** opens the page of Hexicon's latest release, where its installers are.

- The languages: Hexicon (`.hxn`, `.hxh`) and Hexicon's English (`.hxe`), each with its icon and its comments, brackets, and pairs that close themselves.
- Highlighting for Hexicon: objects, classes, and where they are (`+`); actions, verbs, and handlers; what is in a string (`<<...>>` and its forms, tags, message parameters); patterns; the preprocessor and `import`; and the built-in functions and classes by their Hexicon names.
- Highlighting for Hexicon's English: rules, talk, hints, choices, tests, kinds of thing, directions, quoted text, and `[comments]`, which nest; and a block of Hexicon after `In Hexicon:`, highlighted as Hexicon.
- Snippets for Hexad, in Hexicon and in English.
- A schema for `hexicon.toml`, for TOML extensions that read schemas.
- Building and playing: Build, Build for Debugging, and Play, in the editor's title bar and the Explorer's menus; the build's problems in the Problems panel, each on its lines, and what it said in the "Hexicon" output. A problem in a library built into `hexicon` is shown on the game's manifest.
- New Game..., which starts a game with `hexicon new`, played by typing commands or by choosing; and Add Source to Game..., which makes a source and adds it to the manifest.
- Views of what `hexicon` says of a game: the Hexicon its English becomes, made again as its sources are saved; and a game file described and disassembled.
- The player: a game file plays in a tab, as Hexicon's web page plays it, with its pictures, sounds, styled text, and choices, following VS Code's theme. It plays again from the start when the game is built again, and keeps saved games where Hexicon's player keeps them, so each can restore the other's. Play opens it; Play in Terminal plays in a terminal.
- Play Again from the Start, Replay Commands... (an event script or a command a line), and Make a Scenario from This Session..., which writes the commands played as a scenario in the game's tests.
- Tests: a game's scenarios and walkthroughs in VS Code's Testing view, found where its sources declare them, in Hexicon or in English, and played by `hexicon test`, all together or one at a time. A failure is shown on the check or step that failed, with what the game said; the choices no scenario played are marked on their declarations.
- The language server, `hexicon lsp`: the problems of a game's sources, as one is opened or saved, or its manifest changes, with the unsaved text of the others; their outline; and Hexad's files, built into `hexicon`, opened read-only. A build shows only the problems the server does not, each once. `hexicon.languageServer.enabled`, `hexicon.trace.server`, and Restart Language Server.
- From the language server, as it gained them: problems as you type, each where on its line it is; Go to Definition, Find All References, Rename Symbol, Go to Symbol in Workspace, hover, and completion.
- The reference: Open Reference shows a game's reference, as `hexicon doc` writes it, in a panel, with Back, Forward, and its search, a link to a line of a source opening the source there; Open Hexad's Reference shows Hexad's. Written into the extension's storage, not the game's folder, and again only when the game has changed.
- The map: Show Map draws a game's rooms and the ways between them, from the language server, laid out by the compass from where the player starts, a building's floors apart with marks between them; doors, one-way ways, and refused and decided exits marked; drawn again as the source is edited. A click opens a room's source.
- The `hexicon.path` setting, and Show Program Location, with the version found. Without the setting, the program is found in a Hexicon repository's build, on the PATH, or where the installers put it.
- A warning, with Get Hexicon, when the `hexicon` found is older than the extension.
