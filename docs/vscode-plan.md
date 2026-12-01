# VS Code Extension Plan

Status: draft for discussion, 2026-11-30; stages 1 to 4 done, 2026-11-30

## Goal

Give Hexicon authors an editor that knows their game: highlighting for `.hxn` and `.hxe` sources, the compiler's messages where they belong, an outline, going to a definition, hovering for what a class or property is, building and playing from the editor, the game played in a tab beside its source, and its scenarios in VS Code's Testing view.

The starting point is the TADS 3 extension, vscode-tads3tools (in `F:\Apostle\_tads\vscode-tads3tools-main`), which we have permission to take whatever we like from. The way it is built follows my own Inform extension, inform-ecosystem-vscode (`F:\Apostle\inform-ecosystem-vscode`). The extension lives in this repository, in `editors/vscode/`.

## What the TADS 3 extension is

It is a language client and a language server, about 42,000 lines of TypeScript, in two packages (`client/` and `server/`) with their own `package.json` files. It serves TADS 3 and TADS 2.

- **The server parses TADS itself.** An ANTLR grammar (`Tads3v2.g4`) generates a parser of about 11,000 lines, and TADS 2 has another. Since the grammar cannot see through macros, the server first runs `t3make -P` to preprocess the whole project, maps `#line` markers back to the files, and parses the result in a pool of worker threads (six by default). From the trees it builds symbols, scopes, and a property map, and from those it answers the editor: outline, workspace symbols, definitions, references, implementations, call hierarchy, hover, completion, signature help, document links, code lenses, code actions, and formatting.
- **Diagnostics come from the real compiler.** On save, after a debounce, the client runs `t3make` on the project's chosen makefile (`.t3m`) and parses its output into Problems. Only then does it parse for symbols.
- **The client adds the rest:** a new project from templates; adding a file to the makefile; choosing among several makefiles; a "game scripts" tree for replaying command scripts in a terminal; restarting the interpreter when the image changes; a "tracker" source that remembers the player's room between runs; views of the preprocessed text, with code lenses where it differs from the source; a disassembler and an image-info view; extracting every string; downloading extensions from the IF Archive; an NLP pass that offers decoration objects for the nouns in a room's description; evaluating a selected expression with a TypeScript evaluator; a visual map editor, fed by crawling the parsed rooms; and a debugger that talks the Debug Adapter Protocol to `frobd`, a debugging build of FrobTADS.
- **Its assets:** a TextMate grammar (28 KB), a language configuration that pairs `<<` with `>>` and `<q>` with `</q>`, snippets for adv3 and adv3Lite (about 84 KB each), file icons, and templates.

What it teaches:

- **A second parser is most of the code, and most of the risk.** The ANTLR grammar has to be kept in step with the compiler by hand, it needs the preprocessor to have run first, and where the two disagree the editor is wrong in ways the author cannot see. For Hexicon it would be worse: the grammar knows nothing of `import`, `action Take(dobj): TAction`, `dobj Take { ... }`, `verb Ring 'ring' singleDobj: ...`, or English sources, and would have to learn each as the language changes.
- **Its best features lean on the real tools:** diagnostics from the compiler, scripts from the interpreter, the debugger from a real VM. Those carry over well.
- **Breadth is not the same as use.** Many of its commands are experiments (NLP decorations, the selection evaluator, the AST views for developing the extension itself). A smaller set that works every time is worth more.

## What Hexicon already has

Much of what the TADS extension had to build, Hexicon's own tools already do, or nearly do:

- **The compiler reads from any source of files.** `compile_program` takes a `SourceFiles` (a `read` and an `exists`), so it can be handed the editor's unsaved text as easily as the disk's.
- **Its messages are structured.** A `Diagnostic` has its file, line, severity, message, a note, and the range of lines to show. Only the column is missing.
- **`hexicon_compiler::document()` is a symbol table.** Written for `hexicon doc`, it reads a program as a build does and gives every class and object, named and anonymous, with its superclasses, where it is defined and modified, its comment, and its members, each with its declaring line and comment; the functions, actions and their grammar, messages, macros, templates, enumerations, and source files. It does that for Hexad alone in two and a half seconds, and for a large game with its libraries in three and a half.
- **The command line covers the rest of the loop:** `hexicon new` (with `--choices`), `build`, `run` (with `--script`, `--no-random`, `--clock`), `test` (scenarios and walkthroughs, with exit statuses that mean passed, failed, and could not build), `doc` (the reference as HTML, for a game or for `--library hexad`), `english` (the Hexicon an English source becomes), `preprocess`, `tokens`, `dump`, and `disasm`.
- **The game runs in a page.** `hexicon-wasm` and `web/` play a `.hxg` in a browser, which is all a webview is.
- **The manifest is one file,** `hexicon.toml`, so finding a project is finding that file. There are no makefiles to choose among.

## The stance

1. **The compiler is the only parser.** The extension has no grammar of its own beyond the one for highlighting. Everything it knows about a program it asks Hexicon for, so the editor and the build can never disagree, and a change to the language reaches the editor with no work in the extension.
2. **The language server is Rust, in the `hexicon` program.** A new crate, `hexicon-lsp`, speaks the Language Server Protocol over standard input and output, and `hexicon lsp` starts it. It uses the compiler as a library, as `doc` and `test` do. It is synchronous, built on the `lsp-server` and `lsp-types` crates (those rust-analyzer uses), with no async runtime. Any editor that speaks the protocol (Neovim, Helix, Zed, Emacs) gets the same features; VS Code is the first.
3. **The extension is a thin client, built as inform-ecosystem-vscode is.** One TypeScript package, bundled by esbuild into `dist/extension.js`; prettier, eslint, and `tsc --noEmit`; tests with `@vscode/test-cli` and mocha; pure functions (parsing output, finding the manifest) kept apart so they can be tested with no VS Code. The `vscode-languageclient` package connects it to `hexicon lsp`.
4. **Rebuilt, not forked.** Of the TADS extension we take its feature list as a checklist, and its assets where they help: the TextMate grammar as the starting point for Hexicon's, the language configuration, and the ideas behind its views. The code is not carried over: nearly all of it is the parser and what rests on it, or TADS 2, or `frobd`. Nothing shipped names where it came from, as with the rest of Hexicon.
5. **Hexicon's names throughout.** The extension is "Hexicon", its settings are `hexicon.*`, its commands are under "Hexicon:", and its language ids are `hexicon` and `hexicon-english`.

## Layout

```
editors/vscode/
  package.json            the manifest: languages, grammars, commands, settings
  esbuild.mjs
  tsconfig.json
  eslint.config.mjs
  .vscode-test.mjs
  .vscodeignore
  README.md               what it does, for the Marketplace
  CHANGELOG.md
  icons/                  file icons for .hxn and .hxh, and .hxe; the extension's icon
  configs/                language configurations, one for each language
  syntaxes/               hexicon.tmLanguage.json, hexicon-english.tmLanguage.json
  snippets/               hexicon.json, hexicon-english.json
  schemas/                hexicon.toml's schema
  player/                 the webview's page and the wasm build, copied in by a script
  scripts/                copying the player in
  src/
    extension.ts          activation: wires the parts below together
    common/               finding the hexicon program and the manifest
    build/                commands, running hexicon, reading its messages
    player/               the custom editor for .hxg
    testing/              the test controller
    views/                the English and preprocessed views, the reference
    test/                 the extension's tests
```

The extension is not part of the Cargo workspace. `hexicon-lsp` is, beside the other crates. There is no folder of samples: the guide's examples are the samples, and `F5` opens a window on them.

## What it does, in stages

Each stage is usable on its own, and is released before the next is begun.

### Stage 1: the languages (done, 2026-11-30)

- **Languages:** `hexicon` for `.hxn` and `.hxh`, and `hexicon-english` for `.hxe`. `.h` is left to C and C++ (see the open questions).
- **Highlighting for `.hxn`**, written new, with the TADS grammar as a checklist: `import`, the forms of change 2 (`action`, `dobj`, `iobj`, `aobj`, `verb`, with `for`, `as`, `modify verb`, `replace verb`), `is in` and `not in`, `??`, the built-in functions and classes by their Hexicon names (change 0), templates, `<<...>>` in double-quoted strings with `<<if>>`, `<<one of>>` and the rest, the tags (`<.p>`, `<.reveal key>`, `<q>`), `R'...'` patterns, the `+` that places an object, and the preprocessor's lines. Scopes end in `.hexicon`.
- **Highlighting for `.hxe`:** sentences, with the words that make them (`is a`, `is in`, `north of`, `Instead of`, `After`, `Every turn when`, `scores a point`, `Asked about`, `Greeted`), quoted text (straight or curly quotes), and `[comments]`, which nest. A block of Hexicon (after `In Hexicon:` or `In Hexicon, for the clock:`, indented) is highlighted as Hexicon: the English grammar includes the Hexicon grammar for the block, which ends at the first line that is not indented. A sentence that runs onto the next line is highlighted as far as each line goes, since a TextMate grammar reads a line at a time.
- **Language configurations:** comments (`//` and `/* */` for Hexicon, `[ ]` for English), brackets, the pairs that close themselves (`<<` and `>>`, `<q>` and `</q>`, both kinds of quote), and indentation after `{`.
- **Snippets, written for Hexad:** a room, a thing, a door, a container, an actor and its topics, a handler (`dobj Take { verify() ... }`), an action and its verb, a `ChoiceMoment` and its `Choice`s, a `Scenario` with `Step`s, a `Walkthrough`; and for English, the same in sentences. A short set, written new. The TADS ones are adv3's and adv3Lite's, with the macros Hexicon has replaced.
- **`hexicon.toml`:** a JSON schema of the manifest (`[game]`, `[library]`, `[defines]`, `[build]`), contributed through `tomlValidation`, which the common TOML extension (Even Better TOML) reads, so a misspelled key is marked as the build would mark it. Its keys are those the compiler's manifest reader takes (with `stylesheets`, which a game's `[game]` has too), and a game on Hexad must say its `LANGUAGE`, which the build would otherwise report (see the findings).
- **File icons** for `.hxn` and `.hxh`, and `.hxe`, on the languages, as the Inform extension has them, rather than a whole icon theme as the TADS extension has: Hexicon's three hexagons, with an amber middle for Hexicon and a green one for English. VS Code gives an icon to a language's files alone, and a `.hxg` is not a language's, so it has none until stage 3's player.
- **As built:** the grammars are checked over every source in the repository (Hexad, the system library, the guide's examples, the tutorial's steps, and the compiler's test programs: 782 sources), and each ends with nothing left open but four test programs written to have a string with no end; the snippets were each filled in and built into a game, in Hexicon and in English, whose tests `hexicon test` passed.

### Stage 2: building and running (done, 2026-11-30)

- **Finding the program:** the `hexicon.path` setting; then the build of a Hexicon repository the workspace is in (`target/release`), for those working on Hexicon itself; then the PATH, where the installers put it; then where the installers put it if the PATH does not have it (on Windows, `Programs\Hexicon\bin` in the local application data, as the installer installs for the user alone), and where `cargo install` puts it. **Hexicon: Show Program Location** says which was found, and lists every place it looked in the output. It does not say the program's version: `hexicon` has no `--version` yet (below).
- **Finding the project:** the nearest `hexicon.toml` above the open file, or the one the Explorer's menu was opened on. With no file open, the workspace's game, asking which if it has several.
- **Commands,** in the editor's title bar for a Hexicon file, in the palette, and on a manifest in the Explorer:
  - **Hexicon: New Game...** runs `hexicon new`, asking for the folder to put it in, its name, and whether it is played by choosing (`--choices`), and opens `start.hxn`, offering to open its folder if it is outside the workspace.
  - **Hexicon: Build** saves what is unsaved and runs `hexicon build` in the project's folder. Its messages go to the Problems panel and its output to a "Hexicon" output channel. What it came to is said without waiting for an answer, so that Play does not wait on it.
  - **Hexicon: Build for Debugging** adds `-d`.
  - **Hexicon: Play** builds the game, and plays it in a terminal, with `hexicon run` as the terminal's own program, so nothing is quoted by a shell; a game's terminal is ended when it is played again. On a `.hxg` in the Explorer, it plays that. With stage 3, Play opens the player, and **Hexicon: Play in Terminal** keeps this.
  - **Hexicon: Add Source to Game...** makes a source and adds it to the manifest's `sources`, as the TADS extension adds one to a makefile.
- **Messages:** read from what `hexicon build` writes, in each of its forms: `file(line): error: ...`; the form that shows the source (`error: ...`, `--> file:line`, the lines, and `= note`); a manifest's (`error: hexicon.toml: ...`, and `<hexicon>/hexad/hexicon.toml: ...`); and one in no file. The note goes into the message. The reading is a pure function, tested with captured output. The lines a message shows become its range, from the first character that is not a space, as there is no column. A message in a library built into `hexicon` (`<hexicon>/...`), in no file, or in a file that is not there, is shown on the game's manifest, saying where it is. A source the compiler cannot read to its end gives no warnings of names, since they are found after it is read; they come with the next build that reads it. Stage 5 replaces this with the language server's messages as you type; the build still uses it.
- **Views,** each a read-only document beside the source, refreshed when the source is saved:
  - **Hexicon: Show the Hexicon This English Becomes** shows `hexicon english` of the current `.hxe` file, or of all the game's English read together. This is to English sources what the TADS extension's preprocessed view was to macros, and more useful.
  - **Hexicon: Show Preprocessed Source** is left for later: `hexicon preprocess` reads no manifest, so in every game on Hexad it stops at `import hexad;` (`no library "hexad" in this build`), and the view would show that and little else. It needs `preprocess -f <manifest>` (below), which is there now (2026-12-01).
  - **Hexicon: Describe Game File** and **Hexicon: Disassemble Game File** show `hexicon dump` and `hexicon disasm`, also from the Explorer on a `.hxg`, and are made again when the game is written. A new game's disassembly is 2.8 MB, which VS Code shows without trouble.
- **As built:** the commands take what they would ask for as arguments, so the tests run each on copies of the guide's games with the `hexicon` the repository builds: a build with no problems; a warning on its line and column; an error; both cleared when mended; a manifest's problem and Hexad's on the manifest; playing in a terminal; a new game, parser and choice, that builds; a source added that builds; the English of *The Harbor*, both sources read together, and English that cannot be read; and a game described and disassembled. On GitHub, the extension's job builds `hexicon` first, and these must run there.

### Stage 3: the player (done, 2026-11-30)

A `.hxg` opens in a tab that plays it, as a story file does in the Inform extension:

- **A custom read-only editor for `*.hxg`, whose webview is `web/`'s page, unchanged,** and `hexicon-wasm`'s build, copied into `player/` by `npm run copy-player` when the extension is built or tested (the build needs `tools/build-web.sh` first, as the player app does). The extension is the page's host as Hexicon's player is: a small script of its own, `webview/host.js`, runs before the page, gives it `window.ipc`, and answers through `window.hexiconPlayer`, so the page takes VS Code for the player. The page is made from `web/index.html` with a security policy, a `<base>` in the extension's storage, and the host's script before its own; a test makes it from the real file, so a change to its shape is found there rather than in a blank tab.
- **The game is named in the page's address** (`?game=`), as the player names it; the host sets it before the page reads it. The game is copied beside the page first, so a build writing it while it loads does it no harm.
- **Plays again from its start when the game changes on disk** (`hexicon.player.reloadOnChange`), which is the TADS extension's "restart when the image changes", without a terminal; only for a change, so Play after a build does not start it twice. **Hexicon: Play** opens the player beside the source, or plays it again from the start if it is open; **Hexicon: Play in Terminal** keeps stage 2's.
- **Keeps the game's files where Hexicon's player keeps them,** in the documents folder's `Hexicon`, a folder for each game (or `HEXICON_GAMES_FOLDER`), named as the player names them: the player's rules for names (`file_name_for`, its address encoding) are ported with its tests. So a game saved in VS Code is restored in the player, and the other way about, and the page's "Saved games" button and its words are true. Saving and restoring show VS Code's file dialogs, starting in the game's folder; a file chosen outside it is one the game may then write, and no other, as in the player. The documents folder is where Windows says it is (it can be moved, to OneDrive, say), and on Linux `XDG_DOCUMENTS_DIR`, or the home folder without one, as the player finds it.
- **Plays as it is themed:** the page's own look follows `prefers-color-scheme`, which a webview gives as VS Code's theme (checked: dark in a dark theme), so the player follows VS Code's theme with nothing done, unless its settings say otherwise. That answers the open question of its styles. The page's settings, which a webview forgets when its tab closes, are kept by the extension.
- **Hexicon: Play Again from the Start** and **Hexicon: Replay Commands...**, which plays the game from its start and enters a script's commands: an event script, as `--script` reads, or a command a line. In place of the TADS extension's "game scripts" view.
- **Hexicon: Make a Scenario from This Session...:** the commands played since the game started, written as a `Scenario` with a `Step` for each (`+ Step 'open box';`), for the author to give expectations, in the game's first test source in Hexicon; or in a new `tests.hxn`, which the manifest then names among its `tests`, with Hexad's scenarios extension included. The Inform extension records tests from its player the same way. A command played is known by the page showing it as typed, so a command typed, a choice clicked, and a choice's number all count.
- **As built:** the tests play copies of the guide's games in a tab: *The Lighthouse* opened by Play, commands entered and known, a game saved and restored through the dialogs into a games folder of the tests' own, a scenario made from a session that `hexicon test` then passes, the walkthrough replayed to its end, a game of choices alone played by number, and a game played again when it is built again.

The tracker the TADS extension installs, to bring the player back to the same room after a rebuild, is left out. A scenario's `given()` does that, and does it in the game's own terms.

### Stage 4: tests (done, 2026-11-30)

The game's scenarios and walkthroughs in VS Code's Testing view, as the Inform extension shows its tests:

- **Found where the game's sources declare them:** each game in the workspace with tests is an item (named as its manifest names it), and each scenario and walkthrough an item in it, at its line. The sources read are those the manifest names (`sources` and `tests`); a declaration is `name: Scenario '...'` or `Walkthrough '...'` in Hexicon, and `The test "..." is` or `The walkthrough "..." plays` in English. A game with no tests is not listed. They are found again as sources and manifests change. The language server (stage 5) can find them from `document()` instead.
- **Run with `hexicon test --report`:** a game run whole plays everything, walkthroughs too (`--walkthroughs`); tests run alone are played by name. What `hexicon test` says goes to the run's output. A test the sources' declarations missed, which the report names, is added to the view as it is reported.
- **A failure says where:** the check that failed (an `expect`, a check, an `until`), or else its step, or else the scenario, with what failed, the step and its command, why the step is there, and what the game said; in a walkthrough, the scenario and its step there. A scenario not run because the one it starts after failed is skipped. Places in Hexicon's built-in files (`<hexicon>/...`) have nothing to open, and are not offered; a step of a scenario with no name has no place, and its scenario's is shown.
- **A game that does not build** fails its tests with the first problem, and shows the build's messages in the Problems panel, as Build does.
- **The choices left unplayed** (moments never begun, choices never listed or never chosen), from a run of a whole game, are shown on their declarations as information, "No scenario plays ...", and the problems read in the game's choices as warnings; a partial run does not change them.
- **As built:** the tests read the guide's sources for their declarations, read captured reports, and run the view on copies of *The Gorge* and *The Harbor*: a whole game's tests, walkthroughs too, passed; a failure, and the scenario after it skipped, with the unplayed choices marked; one test alone; and a game that does not build.

### Stage 5: the language server

`hexicon lsp`, in order of what each is worth:

1. **Messages as you type.** On each change, after a pause, the game is compiled with the editor's unsaved text in place of the disk's (through `SourceFiles`), and its messages are published. Nothing is written. A later change cancels a compile still running. Compiling for messages starts as compiling on save, and moves to compiling as you type once it is quick enough (below).
2. **The outline** (`documentSymbol`): a file's classes, objects, functions, actions, verbs, macros, and each object's members, nested as the `+` places them; for `.hxe`, the objects its sentences make.
3. **Go to definition,** of a class, object, property, function, action, or macro, in the game or in a library. A library's file, built into the program, opens as a read-only document the server gives (`hexicon:/hexad/thing.hxn`), so going into Hexad works with no copy of it on the disk. **Go to symbol in workspace** searches the same names.
4. **Hover:** a name's declaration and its comment, what it is built on, and where it is defined and modified, as its page in `hexicon doc` has them, with a link to that page.
5. **Completion:** the names the game and its libraries define, the language's keywords, and inside a definition the properties its classes have. Completion after `obj.` needs to know what `obj` is, which is known only for a name that is an object, and that is where it starts.
6. **References** and **rename**, for a name that is an object, class, or property. Later, since they need every place a name is used, which `document()` does not keep yet.

What it needs from the compiler is listed under [What the Rust side needs](#what-the-rust-side-needs).

**Milestone 1 (done, 2026-11-30): problems, the outline, and built-in files.** `hexicon lsp` is the crate `hexicon-lsp`, on `lsp-server` and `lsp-types`, with no async runtime: the protocol on one thread, and the compiling on another, one game at a time, so a compile never holds up an answer. What the extension builds against:

- **Started as** `hexicon lsp` (or `hexicon lsp --stdio`, as many clients start a server), in any folder. A file is in the game of the nearest `hexicon.toml` above it, as `build` finds one; a library's manifest (one with `[library]`) is not a game, and a source under one is in none. A `.hxn` with no manifest above it is a game of its own, as `hexicon build start.hxn` builds it. A game is built for debugging (`-d`), so its tests are read too.
- **Sync:** open, close, and the whole text on each change; and save, without its text. A manifest made, changed, or deleted (`workspace/didChangeWatchedFiles`, for any `hexicon.toml`) has its game compiled again, and the open sources' games found again: a source may be in a game it was not in before, and a game no open source is in now, whose manifest it was or that was a source on its own, has its problems cleared. A game is compiled when one of its sources is opened (unless it is already, and the text is the disk's), saved, or closed unsaved, with the editor's text of every file it has open in place of the disk's. Nothing is written. A change compiles the game a moment (400 ms) after the last change (milestone 4).
- **Problems** are what `hexicon build` says, as it shows them (each once, and what follows a string with no end counted, in a note on the file): a note after a newline, `source` `hexicon`, warnings unless the manifest turns them off. Each compile publishes for every file of the game with a problem, open in the editor or not, and an empty list for each of its files the editor has open with none; and it clears the files it published for before that have none now. A problem in a built-in library, in no file, in a file that is not there, or in the manifest's reading, is on the manifest's first line, its message starting with where it is (`hexad/extras.hxn, line 356: ...`); one in a built-in file has `relatedInformation` with its `hexicon:` place, which the client can open.
- **Positions** are UTF-16 (`positionEncoding` says so). A problem's range runs from the first character of its first line that is not a space to the end of its last; an outline's selection is the name on its line, or the line's text where the name is not written (an English sentence's object).
- **The outline** (`documentSymbol`, nested): classes (`Class`), objects (`Object`, those with no name called by their class and first quoted value, `Choice 'Grab the root'`), each where it is defined and where it is modified (`modify` in its detail), with what it is built on as the detail; their members written by name (`Property`, `Method`, a handler `dobj Take` a `Method` whose detail is its stages); functions; grammar rules (`Event`, `verb Toll`, the words as detail); macros (`Constant`); templates (`Struct`); and enumerations (`Enum`, their values as children). Objects nest as their `+`s place them. A `.hxe` file's are the objects its sentences make, on their sentences' lines; a built-in file's are those of a game that reads it. An outline asked for while its game compiles is given when it is done; while a syntax error stops the reading, the last whole outline is given.
- **`hexicon/source`:** `{ "uri": "hexicon:/hexad/thing.hxn" }` gives `{ "text": ... }`, or an error (`InvalidParams`) naming the URI for a file that is not built in.
- **`serverInfo`** gives `hexicon` and its version. The server logs each compile and how long it took (`window/logMessage`).

**The client, for milestone 1 (done, 2026-11-30).** The extension starts `hexicon lsp` with `vscode-languageclient` (12), for `hexicon` and `hexicon-english` documents on disk and in the `hexicon:` scheme, and opens a `hexicon:` document with `hexicon/source`, as a read-only document of the Hexicon language.
- **Started with no transport named:** naming standard input and output makes the client add `--stdio` to the arguments, and `hexicon lsp` took that for a mistake and stopped (found by putting a logging relay between the two). It takes `--stdio` now (2026-11-30), so any client can start it so; this one can name the transport or not.
- **Manifests:** the client watches `**/hexicon.toml` and sends `workspace/didChangeWatchedFiles`, which the server acts on (2026-11-30), as above.
- **Problems shown once** (2026-11-30): the server publishes for every file of a game it has compiled (a game one of whose sources the editor has open) with a problem, open or not; a build shows what only a build does too (preinitialization, the resources, writing the game), and the problems of a game the server has not compiled. So a build keeps its problems, under the source `hexicon build`, and shows each one the server is not showing: not one with the same message, where each says it is left out (`hexad/extras.hxn, line 356: ...` and `<hexicon>/hexad/hexicon.toml: ...`), on the same line of the same file. Whenever the server's problems change, that is worked out again, so each problem is shown once, whichever says it first, and none is lost. (At first a build showed only the files not open in the editor, on the server's notes, which said wrongly that it published for open files alone: so a problem in a source not open was shown twice.) The tests show a problem in a source the editor never opened, once, the server's, after a build.
- **Restarts take turns,** so a change of `hexicon.path` and Restart Language Server at once do not stop a server that is still starting. `hexicon.languageServer.enabled` turns it off; `hexicon.trace.server` traces it.
- **As built:** the extension's tests start the server on a copy of *The Lighthouse*: a warning on its line and from its first character, cleared when mended and saved; the outline, with the objects placed by `+` inside the one they are in, and their members; `hexicon:/hexad/thing.hxn` opened as Hexicon; and a problem shown once when a build shows it too.

**Measured** (release build, this machine): compiling for problems takes about 1.0 s for each of the guide's games and the tutorial's last chapter (*Calder Ridge*, 2,159 lines of its own), and reading for the outline 1.9 s more; the guide's `language` example, which is not on Hexad, takes 28 ms for each. So nearly all of it is Hexad, and a game's own size hardly counts yet. Problems as you type need Hexad's reading kept (milestone 4), not the two readings made one: that would save the second reading's 1.9 s, but not the first's 1.0 s. `cargo test --release -p hexicon-lsp -- --ignored --nocapture` measures again.

**Milestone 2 (done, 2026-12-01): go to definition, and go to symbol in workspace.** The server says it has both (`definitionProvider`, `workspaceSymbolProvider`); the client needs nothing more than `vscode-languageclient` gives.

- **Go to definition** (`textDocument/definition`) gives a list of locations, each the name on its line (or the line's text where the name is not written there, as in an English sentence), in the game's files or a library's, a built-in one's as a `hexicon:` URI. Like an outline, it is answered from the game's last reading, and waits for one if there is none.
- **What the name is:** the word under the cursor, in code: not in a string (but in a string's `<< >>`) or a comment, which give nothing, nor does a keyword (`inherited`, `self`, `local`, ...). After `obj.`, a property of `obj` when it names an object or class (or is `self`), looked for in it and then in what it is built on; otherwise, a class, object (an action is a class), function, macro, or value of an enumeration of its name; failing those, a property of the object it is written in, and on its own line of definition, the one it overrides (`makeLocked(stat)` in a door goes to Hexad's); failing that, every property of its name, the classes' first, at most 100.
- **What it cannot know yet:** where a local or a parameter is declared, nor what an expression other than a name is (`obj.location.desc` gives every `desc`). The compiler keeps neither which name each use resolves to nor columns; references and rename (milestone 5) need the first.
- **Go to symbol in workspace** (`workspace/symbol`) searches the games read so far (those with a source opened): classes, objects, functions, macros, grammar rules, and the properties of each class and object (with it as `containerName`). A name matches if it has the search's letters in order, case aside; the same name comes first, then those that start with it, then those that have it, then the rest, the games' own before the libraries', at most 300. An empty search gives the games' own classes, objects, and functions.

**Milestone 3 (done, 2026-12-01): hover and completion.** The server says it has both (`hoverProvider`; `completionProvider`, with `.` as a trigger and `resolveProvider`). Definitions, hover, and completion are answered from the game's last reading at once, even while a compile runs; only an outline waits for it, as before.

- **Hover** (`textDocument/hover`) finds the name as Go to Definition does, and says, in Markdown: its declaration in a `hexicon` code block (`class Player: Actor`, `ironKey: Key`, a member's line, a function's, `#define ...`, `enum ...;`); the comment above it; and what it is and where, as a reader knows the file (`hexad/thing.hxn`, or from the game's folder on): `A class, defined in hexad/thing.hxn, line 10311.`, with where it is modified; `A method of Achievement, in hexad/score.hxn, line 167.` A name that could be any of many is said as the first, with how many there are. Its range is the name's. A word in a string or comment, or a keyword, gives none (`null`).
- **Completion** (`textDocument/completion`): after `obj.`, the properties and methods of `obj` (or `self`) and of what it is built on, nearest first, each with the class it is of as its detail. Where `obj` cannot be known, every property of the name, once a letter of it is typed (`isIncomplete`, so the editor asks again). Otherwise, the classes, objects, functions, macros, values of enumerations, and keywords; in an object, the properties of its classes first. Items match what is typed as workspace symbols do, at most 2,000 (`isIncomplete` when there are more, or nothing is typed yet); `sortText` orders them. Handlers (`dobj Take`) are not offered, as no name to write. Nothing is offered in a string, a comment, or an English source.
- **`completionItem/resolve`** gives an item its documentation, what hover would say of it, from its `data` (`{ path, what, name, owner? }`), which the client sends back unchanged.
- **What is typed is read against the last reading:** (until milestone 4, below) a property added since the last save is not offered until the file is saved; and a game's first reading, if a syntax error stops it, has nothing to offer until it is mended. With problems as you type (milestone 4), the reading keeps up.

**Milestone 4, first part (done, 2026-12-01): problems as you type, from one reading.** The game is compiled 400 ms after the last change to one of its sources, unsaved, as well as when one is opened or saved; a change during a compile has it compiled again when that one is done, so the last text is always the one compiled. Problems and what the sources define come from one reading (`compile_and_document`), and arrive together.

Measured again, phase by phase, compiling the Well House took about 1.0 s for problems, of which Hexad's two readings were 0.6 s and putting the program together (`link`) 0.31 s; and reading it for symbols 1.9 s more. Three costs in the compiler grew with the number of names the program has, and are gone, with the games it builds the same to the byte (program-check, game-check) and its references the same to the page (doc-check):

- **Linking** sorted every name of the whole program for each of its 59 modules, working out each name's place in the table at every comparison, and then passed most of them by. It now leaves out first the names it would pass by, and works out each place once: 314 ms to 114 ms.
- **The second reading** built, for each module, the table of every name the program's sources make known, the same each time. It is built once and copied (`Program::knowing`): 186 ms to about 25 ms.
- **`document()`** copied a whole file's lines for every object and every property in it (Hexad's `thing.hxn` alone is over 10,000 lines): 1.24 s to about 70 ms. `hexicon doc --library hexad` takes 1.4 s, not 2.9 s.

So: about 0.6 s for problems and symbols together (0.64 s for the Well House, 0.72 s for *Calder Ridge*'s last chapter), against 2.9 s before. The compiler's objects for source files (`sourceTextGroup`) are no longer among what `document()` finds, as no author wrote them.

**Milestone 4, second part (done, 2026-12-01): columns.** A problem found at a token is marked where the token is, not on its whole line: `expected an operand, but found ";"` marks the `;`. The compiler keeps, for each token, the bytes of its line it is (`SrcToken::columns`), and a problem found at the current token takes them (`Diagnostic::columns`). They are worked out against the line as the file has it, kept before its comments are taken out and its macros expanded: the same text at the same place, which is where nothing before it moved it; or else the one place on the line the text is as a whole token, which is where a comment or a macro before it did. Text a macro made, or that is more than once on a line that something moved, has none, and its problem marks the line as before. Carrying each byte's place through the preprocessor's every change to a line, as the plan first said, would make that last case exact too; it is a change to the four routines that expand macros, checked against the reference compiler, for little more than this gives.

- **The server** converts the bytes to UTF-16 against the text the compile read. A problem with no token, found later (an undefined name, `"ironKye"`), is marked at the name it quotes in double quotes, when that name is written on its line once as a whole word. A problem that shows more than one line, and any in an English source (whose columns are those of the Hexicon it becomes), mark their lines as before.
- **The build's output is unchanged:** it says the line, as it did; `hexicon build` and the checks see no difference.
- **Places (`DocPlace`) have no columns,** as the plan asked: definitions, the outline, and hover find a name on its line, which is exact for what a place marks (a definition's line starts with its name, a property's with its own); a column would add nothing they need.

**Milestone 5 (done, 2026-12-01): references and rename.** The server says it has both (`referencesProvider`; `renameProvider`, with `prepareProvider`).

- **What the compiler keeps:** as it reads a game's own sources (not a library's), every name the parser reads past in code that is not a local's or a parameter's, with its file, line, and columns (`Documented::uses`): each place a class, object, property, function, or action is written, its definitions' too, and in a string's `<< >>`. Not in a built-in file, nor in an English source, whose columns are those of the Hexicon it becomes. Only the language server's compiles keep them (`compile_and_document`, and `document()`); a build does not.
- **References** (`textDocument/references`) are the uses of the name under the cursor, found as Go to Definition finds it, in the game's own sources: each marked where it is written. A property is one name wherever it is written, as it is to the compiler: the references of `desc` are every `desc` in the game. A macro's uses are gone by the time the compiler reads the code they become, so they are found in the game's files' text, in code; and so are the names in the preprocessor's lines (`#define`, `#ifdef`), which the compiler does not read as code. With `includeDeclaration`, a definition in a library is among them (a `hexicon:` place for Hexad's).
- **Rename** (`textDocument/prepareRename`, then `textDocument/rename`) changes every reference, as one `WorkspaceEdit` of `changes` by URI, of a name the game defines in a Hexicon source. It says why not, as the request's error, for: a class, object, or function a library defines; a property any library defines (renamed, the game's definitions of it would override nothing); an object an English sentence makes, whose name comes from the English; a new name that is not a name, is a word of the language, or is one the program has. Before it says what to change, it checks that each place still has the name, as the editor has the file, and says to try again if a source has changed since it was read.
- **As built:** renaming the Well House's `ironKey` and the Belfry's action `Toll` (its declaration, its verb rules, `verb Peal for Toll`, its handlers, and `replaceAction(Toll, bell)`), with the files written as renamed, leaves games with no problems; what is not the game's, and new names that cannot be, are refused, each saying why.
- **What it does not do:** rename a local or a parameter, nor find their uses (the compiler keeps neither); find a name written in a string, or in a comment.

### Stage 6: the reference

- **Hexicon: Open Reference** runs `hexicon doc` for the game, and shows its pages in a panel, with Back, Forward, and the search, as the Inform extension shows Inform's documentation. A link to a place in a source opens the source at that line.
- **Hexicon: Open Hexad's Reference** does the same for `--library hexad`, written once into the extension's storage for each version of `hexicon`.
- Hover's links (stage 5) open the page for the name.

### Later, and only if wanted

- **A debugger.** The TADS extension's is a front end for `frobd`; Hexicon has no debugger yet (the VM plan deferred the protocol), though `-d` builds already have its records: the line of each statement, the symbols, and the macros. The way to it is the Debug Adapter Protocol spoken by `hexicon debug`, with breakpoints, stepping, the stack, and locals from the VM. That is work in the VM first, and wants a plan of its own.
- **A map:** the rooms and their exits, drawn from `document()`'s values (`north = hall`), as the TADS extension's map editor drew them from its parse. Showing is simple; editing exits by dragging, as the TADS one does, is not, and may not be worth it.
- **Formatting,** once Hexicon has a formatter, which would be the compiler's (`hexicon fmt`), not the extension's.
- **The program in the extension:** VS Code can package a different VSIX for each platform, each with its own `hexicon`. Until then, the extension finds the installed one and says how to get it if there is none.

### Left out

TADS 2; makefiles, and choosing among them; the IF Archive downloader (Hexad's extensions are built in, and named in the manifest); the NLP decorations; the selection evaluator; the AST and scope views; the call hierarchy; and the tracker.

## What the Rust side needs

In the order the stages need them:

- **Stage 2, small: `hexicon --version`,** so Show Program Location can say which version it found. Done (2026-12-01): it writes `hexicon 0.1.0`.
- **Stage 2, small: `hexicon preprocess -f <manifest>`,** reading a game's manifest as `build` does, so its imports and macros are those of the build, for the preprocessed view. Done (2026-12-01), for `tokens` too: `-f` takes a manifest or a folder with one, and the source is read with the macros, include paths, character set, and libraries the build gives it (`import hexad;` works); `-I`, `-D`, `-U`, and `--charset` with it mean what they mean to `build`, and `-d` reads it as a build for debugging (`__DEBUG` defined), as the language server builds. An English source comes out as the Hexicon it means, read with the game's other English sources, as the build reads it. The compiler's `with_preprocessor` sets the preprocessor up as a build does.
- **Stage 4: `hexicon test --report <file>`:** a report for programs, in JSON: each scenario and walkthrough, its outcome, its steps, and for a failure the step, what was expected, and what the game said; and the choices left unplayed. The text report is unchanged. Done (2026-11-30), with more than asked: where each scenario, failing step, failing check, unplayed choice, and choice problem is written; the kind of check that failed; a walkthrough's failing scenario and its step there; and a report for a game that could not be built, with the build's messages. Its format is described at `json_report` in `crates/hexicon-cli/src/test.rs`.
- **Stage 5: the crate `hexicon-lsp`,** and `hexicon lsp` in the command line. Milestone 1 done (2026-11-30), as above; the build's choice of which messages to show is the compiler's now (`hexicon_compiler::shown`), so that the server shows what `build` does.
- **Stage 5: columns.** A `Diagnostic` has a line and no column, and so does a `DocPlace`. Line-only works to begin with: a message marks its whole line (or the lines it shows), and a definition is found by looking for the name on its line. A column in each, from the token the compiler was at, makes both exact. That is real work: the parser's tokens know their file and line but not their column, and the lexer's offsets are into the preprocessed line, where a macro's expansion has moved things. Carrying the column through the preprocessor, as the line is carried, is the way. Done another way (2026-12-01), for problems: see milestone 4.
- **Stage 5: one reading for messages and symbols.** `document()` and `compile_program` each read the program. The server wants both from one reading, so `document()` should be able to return what it finds and the messages together. Done (2026-12-01): `compile_and_document` gathers what `document()` finds as the compile's second reading parses each source, and a test holds the two to saying the same of five of the guide's games, and the compile to the build's.
- **Stage 5: speed.** Hexad is most of every game's reading, and it does not change while an author works. Measure first: how long a build of the guide's games and of the tutorial's last chapter takes, with messages and with symbols (measured: about 1.0 s and 1.9 s for each, nearly all Hexad; see milestone 1). If it is too slow to run as you type, keep what Hexad's reading leaves (its exports and its symbols) and read only the game's own sources again. Until then, the server compiles on save and on opening a file. Done another way (2026-12-01): measured more closely, most of the time was not reading Hexad but three costs in the compiler that grew with the number of names, which are gone (milestone 4); a compile for problems and symbols together is now about 0.65 s, and the server compiles as you type. Keeping Hexad's first reading would save about 0.2 s more; its second reading depends on what the game defines, so keeping it is not safe without more.
- **Stage 5: where names are used,** for references and rename: a list of every use of every name, which the compiler sees as it resolves them and does not keep. Done (2026-12-01): the parser keeps the names it reads in a game's own sources, with their columns (`Documented::uses`); see milestone 5.

## Testing

- **The extension:** unit tests for the pure parts (reading `hexicon build`'s two forms of message, the `test` report, finding the manifest and the program), with captured output; and tests in VS Code with `@vscode/test-cli`, which open the guide's examples, build, and check the Problems, the outline, and the Testing view. As the Inform extension does.
- **The grammars:** the extension's mocha tests read text with `vscode-textmate`, as VS Code does, and check the scopes of each form at chosen places; and they read every source under `lib` and `docs`, each of which must end with nothing left open, which is how a string, comment, or block that never closes shows itself. (Done, stage 1.)
- **The manifest's schema:** every `hexicon.toml` in the repository must pass it, and manifests with a key the compiler does not know, a game on Hexad without `LANGUAGE`, or `modules` beside `sources` must not. (Done, stage 1.)
- **The language server:** Rust tests in `hexicon-lsp` that send the protocol's messages and check the replies, over the guide's examples: the messages for a broken source, the outline of a known file, a definition in Hexad, a hover's comment.
- **On GitHub:** `checks.yml` has a job for `editors/vscode` (install, types, format, lint, the tests under `xvfb-run`, and packaging; done, stage 1), and `release.yml` will attach the `.vsix` to a release.

## Findings

- **A game on Hexad without `LANGUAGE` overflowed the compiler's stack** (2026-11-30; fixed the same day). A manifest that named `hexad` with no `[defines]` `LANGUAGE` made `hexicon build` and `hexicon test` crash with "thread 'main' has overflowed its stack": Hexad's library, `$(LANGUAGE)`, came to an empty name, which is Hexad's own folder, so Hexad was read inside itself without end. Now the build says what Hexad's `[needs]` says, first, and fails; a library name made of an undefined macro is not followed; and a library that leads back to itself is an error. The schema still marks such a manifest, as it is typed.
- **A game whose file's name has a space got a folder of saved games with `%25` in its name** (2026-11-30; fixed the same day). The extension's host gave the page the game's address escaped (`The%20Lighthouse.hxg`) and escaped again in `?game=`, and the page took the game's name from the address as it was, still escaped, so the folder was `Documents/Hexicon/The%2520Lighthouse`. The player was right only because it gave the page the address unescaped, which broke instead for a name with `#` or `?`, or with a `%` escape in it. Now `?game=` is always an address, escaped as a value: the player escapes it as VS Code does, and the page takes the game's name from the address's path, its escapes undone. So both name the folder `The Lighthouse`, and share it. The extension needed a change of its own too: it listed a game's files, and found their folder, by the name escaped, as the page had named the game, so a game whose name has a space was given back none of the files it had kept. Now it names the game as the page does, its escapes undone, everywhere but in the game's address, and its tests play such a game.

## Open questions

1. **Publishing.** To the Marketplace and Open VSX as `jeffnyman.hexicon`, or only as a `.vsix` with each release, until Hexicon itself is released?
2. **`.h` files.** Settled, 2026-11-30: Hexicon's headers are `.hxh` (`hexicon.hxh`, `hexad.hxh`), so the extension claims `.hxh` and leaves `.h` to C.
3. **The player's styles.** Settled, 2026-11-30: the page's own look follows the color scheme, which a webview gives as VS Code's theme, so the tab follows VS Code's theme as the player app follows the system's, and the page's settings can say otherwise.
4. **Bundling the program.** Leave `hexicon` to the installers, or ship it in the extension from the start?
5. **The reference.** Generate a game's reference into the game's folder (where `hexicon doc` writes it, and `.gitignore` already has it), or into the extension's storage, so the game's folder is left alone?

## Milestones

1. Stage 1, the languages, and the extension's skeleton, tests, and CI. Version 0.1.
2. Stage 2, building and running, and the views. Version 0.2.
3. Stage 3, the player. Version 0.3.
4. `hexicon test --report`, and stage 4, tests. Version 0.4.
5. `hexicon lsp`, its messages, outline, and definitions, with the measurements above. Version 0.5.
6. Hover, completion, and stage 6, the reference. Version 0.6.
7. References and rename; then whatever "Later" earns its place.
