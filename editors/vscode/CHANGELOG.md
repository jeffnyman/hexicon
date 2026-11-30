# Changelog

All notable changes to the Hexicon extension are recorded here, following the [Keep a Changelog](https://keepachangelog.com/) conventions.

## [Unreleased]

### Added

- The languages: Hexicon (`.hxn`, `.hxh`) and Hexicon's English (`.hxe`), each with its icon and its comments, brackets, and pairs that close themselves.
- Highlighting for Hexicon: objects, classes, and where they are (`+`); actions, verbs, and handlers; what is in a string (`<<...>>` and its forms, tags, message parameters); patterns; the preprocessor and `import`; and the built-in functions and classes by their Hexicon names.
- Highlighting for Hexicon's English: rules, talk, hints, choices, tests, kinds of thing, directions, quoted text, and `[comments]`, which nest; and a block of Hexicon after `In Hexicon:`, highlighted as Hexicon.
- Snippets for Hexad, in Hexicon and in English.
- A schema for `hexicon.toml`, for TOML extensions that read schemas.
- Building and playing: Build, Build for Debugging, and Play, in the editor's title bar and the Explorer's menus; the build's problems in the Problems panel, each on its lines, and what it said in the "Hexicon" output. A problem in a library built into `hexicon` is shown on the game's manifest.
- New Game..., which starts a game with `hexicon new`, played by typing commands or by choosing; and Add Source to Game..., which makes a source and adds it to the manifest.
- Views of what `hexicon` says of a game: the Hexicon its English becomes, made again as its sources are saved; and a game file described and disassembled.
- The `hexicon.path` setting, and Show Program Location. Without the setting, the program is found in a Hexicon repository's build, on the PATH, or where the installers put it.
