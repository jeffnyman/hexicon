# Hexicon for VS Code

_Write, build, and play [Hexicon](https://github.com/jeffnyman/hexicon) games in Visual Studio Code._

![Hexicon](icons/hexicon.png)

**Install Hexicon first.** The extension uses the `hexicon` program, which it does not include. Get it from [Hexicon's releases](https://github.com/jeffnyman/hexicon/releases/latest), which have installers for Windows, macOS, and Linux. On a Mac, or on Linux, [Homebrew](https://brew.sh) can install it too: `brew install jeffnyman/tap/hexicon`. If the extension can't find the program, it tells you, and offers **Get Hexicon** (see [Where the program comes from](#where-the-program-comes-from)).

Hexicon is a system for writing interactive fiction: parser games, choice games, or both. You can write a game in Hexicon's own language or in sentences of English, and either way it's all built on Hexicon's library, Hexad. This extension supports both ways of writing.

| Language | File extensions | What you get |
|---|---|---|
| Hexicon | `.hxn`, `.hxh` | Highlighting, including actions, verbs, and handlers (`action Toll(dobj): TAction`, `verb Ring 'ring' singleDobj:`, `dobj Take { ... }`), what's in a string (`<<...>>`, `<<one of>>`, `<q>`, `<.reveal key>`, `{The subj dobj}`), patterns (`R'<digit>+'`), and the preprocessor. Snippets for Hexad. |
| Hexicon's English | `.hxe` | Highlighting of sentences (rules, talk, hints, choices, and tests), kinds of thing, quoted text, and `[comments]`. A block of Hexicon after `In Hexicon:` is highlighted as Hexicon. Snippets for each kind of sentence. |
| The manifest | `hexicon.toml` | Checked as you type. A key the compiler doesn't know, a library given wrongly, or a game on Hexad that doesn't set its `LANGUAGE` is marked, and hovering over a key says what it's for. |

The manifest is checked through a schema that this extension gives to any TOML extension that reads schemas, such as [Even Better TOML](https://marketplace.visualstudio.com/items?itemName=tamasfe.even-better-toml). Install one of those to get the checks.

Hexicon and English sources are indented with four spaces, and long lines wrap on screen at 80 characters, or at the window's edge if that comes first, so a long description stays readable without being broken by hand. Wrapping changes only what you see, never the file. In an English source, suggestions don't pop up as you type sentences; Ctrl+Space shows them, and typing `.` after a name in a block of Hexicon still does. These are defaults: to change them, set `editor.wordWrap`, `editor.wordWrapColumn`, and the others under `"[hexicon]"` or `"[hexicon-english]"` in your settings.

## Snippets

Type a prefix and accept the suggestion.

- **In a Hexicon source:** `story`, `room`, `thing`, `door`, `actor`, `topic`, `dobj`, `action`, `verb`, `moment`, `choice`, `achievement`, `goal`, `scenario`, `step`, `walkthrough`, `modify`, `import`, `foreach`, `for`, and `if`.
- **In an English source:** `story`, `room`, `thing`, `door`, `character`, `rule`, `score`, `hint`, `moment`, `test`, `walkthrough`, and `hexicon` (for a block of Hexicon).

## Building and playing

With a Hexicon source or a game's `hexicon.toml` open, the buttons in the editor's title bar build and play the game. The commands are also in the Command Palette, under "Hexicon:", and in the Explorer's right-click menu for a `hexicon.toml`, a `.hxe`, or a game file (`.hxg`).

| Command | What it does |
|---|---|
| Hexicon: New Game... | Asks for a folder, a name, and whether the game is played by typing commands or by choosing. Then it creates the game with `hexicon new` and opens its first source. |
| Hexicon: Build | Saves any unsaved files and builds the game with `hexicon build`. Problems go to the Problems panel, each on its lines, and the build's full output goes to the "Hexicon" output. |
| Hexicon: Build for Debugging | The same, with `-d`. |
| Hexicon: Play | Builds the game and plays it in a tab beside the source (see below). Given a game file, plays that file. |
| Hexicon: Play in Terminal | Builds the game and plays it in a terminal with `hexicon run`. |
| Hexicon: Add Source to Game... | Creates a source beside the manifest and adds it to the manifest's sources. It's a `.hxn` file, unless you give it a name ending in `.hxe`. |
| Hexicon: Show the Hexicon This English Becomes | Shows what `hexicon english` makes of an English source, read together with the game's other English sources, as a build reads them. It updates each time a source is saved. |
| Hexicon: Describe Game File | Shows what's in a game file, as `hexicon dump` reports it. |
| Hexicon: Disassemble Game File | Lists the byte code of a game's functions, as `hexicon disasm` does. |
| Hexicon: Show Program Location | Shows which `hexicon` is used, and everywhere the extension looked for it. |

A build reports which lines a problem is on, but not the column, so a build's problem is marked from the first character on its line that's not a space. A problem in a library built into `hexicon`, such as Hexad, is shown on the game's manifest, saying where it is.

## The player

A game file (`.hxg`) opens in a tab that plays it, beside the source, just as **Hexicon: Play** opens it. The tab is Hexicon's own web page, the same one a browser and Hexicon's player use, so it shows everything a game can: pictures, sounds, styled text, panes, links, and choices. It also has the player's settings (colors, font, size, and more), which the tab remembers. Its colors follow VS Code's theme, light or dark, unless you change them in its settings.

- **When the game is built again, the tab plays it again from the start** (`hexicon.player.reloadOnChange`).
- **Saved games are kept where Hexicon's player keeps them:** in a `Hexicon` folder in your documents, with a folder for each game. A game saved in VS Code can be restored in the player, and the other way around. Saving and restoring use VS Code's file dialogs, starting in that folder.
- **Hexicon: Play Again from the Start**, **Hexicon: Replay Commands...**, and **Hexicon: Make a Scenario from This Session...** are in the tab's title bar:
  - **Replay Commands** plays the game from the start and enters the commands from a script. That can be an event script, as `hexicon run --script` reads (`walk.txt` in the guide's examples), or a file with one command on each line.
  - **Make a Scenario** writes the commands played since the game started as a scenario for `hexicon test`, with a step for each command. It goes in the game's first test source, or, if there is none, in a new `tests.hxn`, which it adds to the manifest's `tests` along with Hexad's scenarios extension. You can then add to each step what it must show (`mentions = '...'`) or make true (`expect = (...)`).

## The language server

The `hexicon` program is also a language server, `hexicon lsp`, which the extension starts. For Hexicon and English sources, it gives you:

- **Problems** as you type, as a build would report them, in all of a game's sources, whether open or not, each marked where it is on its line. They are checked again when the game's manifest changes. A problem in Hexad or in the manifest is shown on the game's manifest.
- **The outline** (the Outline view, breadcrumbs, and Go to Symbol in Editor): a source's classes; its objects, nested as `+` places them; their properties, methods, and handlers; and its functions, verbs, macros, templates, and enumerations. For an English source, it shows the objects its sentences make. **Go to Symbol in Workspace** finds the same names in the game and its libraries.
- **Go to Definition** for a class, object, property, function, action, verb, or macro, in the game or in Hexad. **Find All References**, and **Rename Symbol** for a name the game defines.
- **Hover**, with a name's declaration, its comment, and what it's built on. **Completion** of the names the game and its libraries define, and of an object's members after a `.`.
- **Hexad's own files,** which are built into `hexicon`, opened read-only when a definition, a reference, or a problem is in one (`hexicon:/hexad/thing.hxn`).

A build shows a problem only if the language server doesn't already show it. So a build adds only what the server can't check, such as preinitialization, and the problems of a game with none of its sources open, which the server hasn't read.

`hexicon.languageServer.enabled` turns the server off, and then a build shows every problem. **Hexicon: Restart Language Server** starts it again, just as changing `hexicon.path` does. The server's activity is in the "Hexicon Language Server" output, and `hexicon.trace.server` shows the messages between it and VS Code.

## The map

**Hexicon: Show Map** (the map icon in the title bar of a Hexicon or English source, or on a manifest in the Explorer) draws the game's world beside its source: its rooms, by their titles, and the ways between them. It comes from the language server, so it shows the game as it is in the editor, and it's redrawn as you type.

- **Laid out by the compass,** like a hand-drawn map, starting from the room the player starts in, which has a heavier border. North is up and east is to the right. If a room's exits would put it where another room already is, it goes to the nearest place its line can reach without crossing a room. A line that would still cross a room bends around it.
- **Floors drawn apart:** rooms joined by compass directions are laid out together. A set of rooms reached only by up or down, or in or out (a basement, a ship's hold), is laid out beside the rest, with a mark at each end, such as "down to Corridor", that takes you to the room it names. A single room up or down from another, such as a lamp room up a stair, is put beside it with a labeled line.
- **What each line means:** a way both rooms give is a plain line, and a way only one room gives is an arrow. A way through a door has a bar across it. A refused exit is a short line ending in ×, and an exit the game decides as it runs is a short line ending in ?. Hover over any line to see what it is.
- **Click a room** to open its source where it's written, or click a line to open its exit. As you move through the source, the room the cursor is in is highlighted. Drag to move the map, use the mouse wheel to zoom, and use **Fit** to see all of it.

## The reference

**Hexicon: Open Reference** (the book icon in the title bar of a Hexicon source) shows the game's reference in a panel beside the source, as `hexicon doc` writes it. It covers every class and object the game and its libraries define, with what each is built on, its properties, methods, and handlers, and the comments above them. It also lists the files, functions, actions, messages, and macros, and has a search.

Links open in the panel. Go back and forward with the buttons in its title bar, with Alt+Left and Alt+Right (Cmd+[ and Cmd+] on a Mac), or with the mouse's back and forward buttons. A link to a line of a source opens that source at the line, whether it's the game's own or one of Hexad's. **Hexicon: Open Hexad's Reference** shows Hexad's reference, with its extensions and the system library.

A reference is written the first time it's opened, and written again if the game has changed since (which takes a few seconds). It's kept in the extension's own storage, not the game's folder, because a game's reference is about 45 MB, mostly for its libraries, and would otherwise be committed and synced along with the game. The references of the five games opened most recently are kept. Hexad's is written once for each build of `hexicon`. To have a game's reference in its own folder, run `hexicon doc` there.

## Tests

A game's scenarios and walkthroughs appear in VS Code's Testing view. Each game that has any is an item, with its scenarios and walkthroughs under it, each at the line that declares it, in Hexicon or in English.

- Running a game plays all of them, walkthroughs included, with `hexicon test`. Running one plays only that one.
- A failure is shown on the check or step that failed, with what the game said. A scenario that starts after one that failed is skipped.
- If the game doesn't build, the reason is shown in the Problems panel.
- Running a whole game also marks, on their declarations, the choices that no scenario played.

**Make a Scenario from This Session...**, in the player, turns a session into a scenario, which then appears here.

## Where the program comes from

The extension does not include the `hexicon` program; it looks for one. It looks in this order:

1. the `hexicon.path` setting;
2. the build of a Hexicon repository the workspace is in (`target/release`), for those working on Hexicon itself;
3. the PATH, where the installers put it;
4. where the installers put it, in case the PATH does not include it yet (on macOS, inside `Hexicon.app` in Applications), and where `cargo install` puts it.

If it finds none, it tells you, and offers three buttons:

- **Get Hexicon** opens the page of Hexicon's latest release, with its installers for Windows, macOS, and Linux.
- **Choose the Program...** lets you say where one is.
- **Open Settings** opens the `hexicon.path` setting, to give the program's location there.

It needs a `hexicon` of the same version as the extension or later, because each release of Hexicon and of the extension are built together. It asks the program it finds for its version (`hexicon --version`) when the language server starts and when it builds. If that program is older, or too old to answer, the extension says so once, with **Get Hexicon**, and carries on using it. **Hexicon: Show Program Location** shows which version it found.

## What's Next?

Possibly, in later releases: editing the world from the map, a map for players drawn as they explore, and a debugger, once Hexicon's virtual machine has one.

## Working on the extension

The extension is in `editors/vscode` of the Hexicon repository, and needs Node 22 or later. Its player is Hexicon's web page, which `npm test` and `npm run package` copy in from `web/`. So build the page first, with `tools/build-web.sh` (see the top of that script for what it needs):

```
npm install
npm test          # builds it, and runs its tests in a copy of VS Code
npm run package   # makes hexicon-<version>.vsix
```

Pressing `F5` in VS Code, with this folder open, starts a window with the extension, opened on the guide's examples.

The tests check:

- the grammars, over every source in the repository (Hexad, the system library, the guide's examples, and the tutorial's steps): that nothing is left open at the end of any, and the scopes of each form
- the schema, against every manifest in the repository, and against manifests it must refuse
- that VS Code gives each kind of source its language, and how the build's messages and a manifest are read
- with the `hexicon` this repository builds (`cargo build --release`), each command, on copies of the guide's games. In the player, a game played, saved, and restored; a scenario made from a session and played by `hexicon test`; a walkthrough replayed; and a game played by choices alone
- the Testing view, on copies of *The Gorge* and *The Harbor*, with a failure and a game that doesn't build
- the language server, on a copy of *The Lighthouse*: its problems, cleared once fixed; its outline; a file of Hexad's opened; and each problem shown once when a build reports it too, whether its source is open or not
- the map: its layout, on worlds made for it (floors, rooms that would land where others are, rooms no exit reaches), and as drawn from the language server on copies of *The Lighthouse* and *The Harbor*: its rooms and doors, redrawn as the source is edited, the room the cursor is in, and a room's source opened
- the reference, on a copy of *The Lighthouse*: written outside the game's folder, its links, Back and Forward, the search, a game's source and one of Hexad's opened at a line, and written again only when the game changes; and Hexad's, written once
