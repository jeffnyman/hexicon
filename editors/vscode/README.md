# Hexicon for VS Code

_Write, build, and play [Hexicon](https://github.com/jeffnyman/hexicon) games in Visual Studio Code._

![Hexicon](icons/hexicon.png)

Hexicon is a system for writing interactive fiction, parser games and choice games both, in its own language or in sentences of English, on its library, Hexad. This extension knows both ways of writing a game:

| Language | File extensions | What you get |
|---|---|---|
| Hexicon | `.hxn`, `.hxh` | Highlighting, including actions, verbs, and handlers (`action Toll(dobj): TAction`, `verb Ring 'ring' singleDobj:`, `dobj Take { ... }`), what is in a string (`<<...>>`, `<<one of>>`, `<q>`, `<.reveal key>`, `{The subj dobj}`), patterns (`R'<digit>+'`), and the preprocessor; snippets for Hexad |
| Hexicon's English | `.hxe` | Highlighting of sentences (rules, talk, hints, choices, and tests), kinds of thing, quoted text, and `[comments]`; a block of Hexicon after `In Hexicon:` is highlighted as Hexicon; snippets for each kind of sentence |
| The manifest | `hexicon.toml` | Checked as you type: a key the compiler does not know, a library given wrongly, or a game on Hexad that does not say its `LANGUAGE` is marked, with what each key is for on hover |

The manifest is checked through the schema this extension gives to TOML extensions that read schemas, such as [Even Better TOML](https://marketplace.visualstudio.com/items?itemName=tamasfe.even-better-toml); install one to have it.

## Snippets

Type a prefix and accept the suggestion. In a Hexicon source: `story`, `room`, `thing`, `door`, `actor`, `topic`, `dobj`, `action`, `verb`, `moment`, `choice`, `achievement`, `goal`, `scenario`, `step`, `walkthrough`, `modify`, `import`, and `foreach`, `for`, and `if`. In an English source: `story`, `room`, `thing`, `door`, `character`, `rule`, `score`, `hint`, `moment`, `test`, `walkthrough`, and `hexicon`, for a block of Hexicon.

## Building and playing

With a Hexicon source or a game's `hexicon.toml` open, the buttons in the editor's title bar build the game and play it. The commands are also in the palette, under "Hexicon:", and in the Explorer's menu of a `hexicon.toml`, a `.hxe`, or a game file (`.hxg`).

| Command | What it does |
|---|---|
| Hexicon: New Game... | Asks for a folder, a name, and whether the game is played by typing commands or by choosing, starts it with `hexicon new`, and opens its first source |
| Hexicon: Build | Saves what is unsaved and builds the game with `hexicon build`; its problems go to the Problems panel, each on its lines, and everything the build said to the "Hexicon" output |
| Hexicon: Build for Debugging | The same, with `-d` |
| Hexicon: Play | Builds the game, and plays it in a terminal with `hexicon run`; given a game file, plays that |
| Hexicon: Add Source to Game... | Makes a source beside the manifest, and adds it to the manifest's sources: a `.hxn`, unless its name ends `.hxe` |
| Hexicon: Show the Hexicon This English Becomes | Shows what `hexicon english` makes of an English source, read with the game's other English sources as a build reads them; it is made again each time a source is saved |
| Hexicon: Describe Game File | What is in a game file, as `hexicon dump` says |
| Hexicon: Disassemble Game File | The byte code of a game's functions, as `hexicon disasm` lists it |
| Hexicon: Show Program Location | Which `hexicon` is used, and everywhere it was looked for |

The build gives each problem its lines but not its column, so a problem marks its lines from their first character that is not a space. A problem in a library built into `hexicon`, such as Hexad, is shown on the game's manifest, saying where it is.

### Where the program comes from

The extension does not bring the `hexicon` program with it; it finds it. It looks, in order, at the `hexicon.path` setting; at the build of a Hexicon repository the workspace is in (`target/release`), for those working on Hexicon itself; at the PATH, where the installers put it; and where the installers put it, if the PATH does not have it yet, and where `cargo install` puts it.

## What is coming

A game played in a tab beside its source, its scenarios in the Testing view, and a language server in the `hexicon` program itself, for problems as you type, the outline, going to a definition, and hovering. The plan is in [docs/vscode-plan.md](../../docs/vscode-plan.md).

## Working on the extension

The extension is in `editors/vscode` of the Hexicon repository, with Node 22 or later:

```
npm install
npm test          # builds it, and runs its tests in a copy of VS Code
npm run package   # makes hexicon-<version>.vsix
```

`F5` in VS Code, with this folder open, starts a window with the extension, opened on the guide's examples.

The tests check the grammars over every source in the repository (Hexad, the system library, the guide's examples, and the tutorial's steps), that nothing is left open at the end of any, and the scopes of each form; the schema against every manifest in the repository, and against manifests it must refuse; that VS Code gives each kind of source its language; how the build's messages and a manifest are read; and, with the `hexicon` this repository builds (`cargo build --release`), each command, on copies of the guide's games.
