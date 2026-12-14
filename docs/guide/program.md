# The `hexicon` Program

`hexicon` is the one program a game is written with: it starts games, builds them, plays them in a terminal, tests them, and writes their reference. This page lists what it does, what each command's options say, and what a game's manifest, `hexicon.toml`, can hold. `hexicon help` lists the same commands, more briefly.

The examples use *The Well House*, the game of [Testing a Story](testing.md), whose source is in [examples/wellhouse](examples/wellhouse).

## The commands

| Command | What it is for |
|---|---|
| `hexicon new <folder>` | Starts a game in a new folder. |
| `hexicon build` | Builds the game a manifest describes into a `.hxg` file. |
| `hexicon run <game>` | Plays a game in the terminal. |
| `hexicon test` | Builds a game for debugging, and plays its scenarios and walkthroughs. See [Testing a Story](testing.md). |
| `hexicon doc` | Writes the game's reference, as pages of HTML. |
| `hexicon ifid` | Prints a new IFID, the identifier that tells a game from every other. |
| `hexicon english <source>...` | Shows the Hexicon source that English sources (`.hxe`) become. |
| `hexicon lsp` | The language server that editors use, such as the VS Code extension. An author does not run it. |
| `hexicon --version` | Says which version of `hexicon` this is. |
| `hexicon help` | Lists the commands and their options. |

## Starting a game

`hexicon new` makes a folder with a manifest and a first source, on Hexad, that build and play as they are:

```
hexicon new my-game
```

```
Started My Game in my-game: hexicon.toml and start.hxn.
To build it and play it:

    cd my-game
    hexicon build
    hexicon run my-game.hxg
```

The game's name comes from the folder's: `my-game` is "My Game". The source gives the story a new IFID of its own. The folder must be new, or empty.

`hexicon new --choices <folder>` starts a game played by choosing, built on Hexad's choices extension. [Choices](choices.md) says how such a game works.

## Building

`hexicon build`, in a game's folder, reads its manifest, `hexicon.toml`, and writes the game:

```
hexicon build
```

```
Built wellhouse.hxg.
```

Its options say the same things a manifest can, and a few more. The ones an author is likely to want:

| Option | What it does |
|---|---|
| `-d` | Builds for debugging: see [A build for debugging](#a-build-for-debugging). |
| `-f <manifest>` | Reads another manifest, or the one in another folder, instead of `hexicon.toml` here. |
| `-o <game>` | Where to write the game, in place of the manifest's `image`. |
| `-D <name>=<text>` | Defines a macro, as the manifest's `[defines]` does. `-D <name>` alone defines it as nothing. |
| `-U <name>` | Undefines a macro. |
| `-I <dir>` | A folder to look for files named by `#include` in. |
| `--library-path <dir>` | A folder to look for libraries in, as below. |
| `--warnings-as-errors` | A warning stops the build: no game is written, and the exit status is 1. |
| `--no-warnings`, `--warnings` | Builds without showing warnings, or with them, as a build does by default. |
| `-v` | Lists the sources as they are compiled, and the steps after. |
| `--preinit`, `--no-preinit` | Whether the game is run once before it is written, to set itself up: by default, yes, unless `-d`. |
| `--charset <name>` | The character set of sources that do not say what they are in. The default is UTF-8. |
| `--source-text-groups` | Each object records the source it is in, and that source's place in the build, as its `sourceTextGroup`. A game on Hexad has this already, since Hexad's header turns it on. |
| `--no-system` | Builds without the system library, for a program that is not a game on Hexad. |

What the command line says wins over what the manifest says: `-o` over its `image`, `-D` and `-U` over its `[defines]`, and `--warnings` over its `warnings = false`. A `-D` is seen by the libraries too, so `-D LANGUAGE=...` chooses the language Hexad is built in.

A library is looked for, by name, in the folders `--library-path` names, then in the folders of the `HEXICON_LIB` environment variable (separated by `:`, or `;` on Windows), and last among the libraries built into `hexicon`: the system library and Hexad. A library is a folder with a `hexicon.toml` of its own, or a `.toml` file of its name. `hexicon test` and `hexicon doc` take `--library-path` too.

### A build for debugging

`hexicon build -d` builds the game as an author tests it, not as players get it:

- the macro `__DEBUG` is defined, so code in `#ifdef __DEBUG` is built in;
- the manifest's `tests`, such as its scenarios, are built in, with the commands that play them;
- the game is not run before it is written (preinitialization), unless `--preinit` says to, so no `GameInfo.txt` is written;
- resources are linked to their files rather than copied into the game, so the game has to stay where it can find them;
- the debugging commands are there to type.

The debugging commands, typed as commands in the game:

| Command | What it does |
|---|---|
| `purloin <thing>` | Gives you the thing, wherever it is. |
| `gonear <thing>` | Takes you to the thing, or the room. |
| `fiat lux` | Makes you glow, so that a dark room is lit; again, and you stop. |
| `eval <expression>` | Shows the value of an expression, such as `eval me.location`. |
| `debug status` | Lists the debugging displays, and whether each is on. |

`scenarios`, `scenario <name>`, and `walkthroughs` play a game's scenarios and walkthroughs: see [Testing a Story](testing.md#playing-them).

## Playing in a terminal

`hexicon run <game>` plays a game in the terminal. What follows the game's file is given to the game as its arguments. The options come before the game's file:

| Option | What it does |
|---|---|
| `--script <file>` | Reads commands from a file before asking for any. |
| `--no-random` | Makes the same random choices on every run. |
| `--clock <time>` | Starts the clock at a time, in UTC, such as `2000-01-01T09:15:00`, and moves it on a millisecond each time the game reads it. |
| `--plain` | Treats the terminal as plain input and output: 80 columns, no pauses, and keys read as lines. |
| `--no-pause` | Does not pause when a screenful has gone by. |
| `--rich` | Plays as a rich display would, and writes what that display is given, as text. See [Pictures, Sounds, and Style](styling.md). |
| `--sandbox <dir>` | The folder the game's own file access is confined to. The default is the folder the game's file is in. |
| `--safety <read><write>` | How far file access is confined, as below. The default is `22`. |

### Playing from a script

`--script` plays a game from a file of commands, which saves typing the same commands after every change. Each guide example has one, `walk.txt`, with the commands its page shows, and `walk.out`, what the game says to them. In the Well House's folder:

```
hexicon run --plain --no-pause --no-random --script walk.txt wellhouse.hxg
```

writes what `walk.out` holds. A script is a file of command lines, each starting with `>`:

```
>x tree
>look in nest
```

A line that does not start with `>` is skipped. Or it is an event script, as the examples' `walk.txt` are, whose first line is `<eventscript>` and each line after it an event, a command being `<line>` and the command:

```
<eventscript>
<line>x tree
<line>look in nest
```

The commands from a script are shown after the prompt, as if typed. When the script runs out, the game goes on asking for commands.

### The same run every time

A game that makes random choices, or reads the clock, plays differently from one run to the next. `--no-random` makes the same random choices every time, and `--clock` starts the clock at the same moment every time, so that a script's run can be compared with the last.

### Saved games and other files

In a terminal, SAVE asks for the name of a file. A name alone is a file in the game's folder, wherever `hexicon run` was started from; a name with a folder is that folder, since the player chose it. RESTORE is the same.

What a game reads and writes by its own choice, rather than a file the player names, is confined. By default it is confined to the game's folder, its **sandbox**: a game that writes `notes.txt` writes it there, and one that writes `../notes.txt` is refused. `--sandbox <dir>` names another folder. `--safety` says how far each is confined, the first digit for reading and the second for writing:

| Level | Reading | Writing |
|---|---|---|
| `0` | anywhere | anywhere |
| `1` | anywhere | in the sandbox only |
| `2` | in the sandbox only | in the sandbox only |
| `3` | in the sandbox only | nowhere |
| `4` | nowhere | nowhere |

`--safety 00` lets the game read and write anywhere; the default, `22`, only in its sandbox.

The player is different: it keeps each game's saved games in a `Hexicon` folder in your documents, such as `~/Documents/Hexicon`, as the [README](../../README.md#playing-in-a-window-or-in-a-browser) says.

## Putting a game on the web

A game can be played on a website, in a browser, with nothing for its players to install. [The releases](https://github.com/jeffnyman/hexicon/releases/latest) have the player as a web page, `hexicon-web-<version>.zip`: the same player the website plays [the guide's examples](https://jeffnyman.github.io/hexicon/play/) with. Unzip it, put your game's `.hxg` in the folder beside `index.html`, and name it in this line, near the top of `index.html`:

```
<meta name="hexicon-game" content="my-game.hxg" />
```

The page then plays your game as soon as it opens. With no game named, it asks for one to be chosen. Put the folder's files on any web server: itch.io (as a game of the kind HTML, from a `.zip` of the files), GitHub Pages, or your own site. The page has to come from a server: opened straight from a file, the browser won't load it. The README in the `.zip` says more.

Or put only the game on the web, and give a link to the website's player, with the game's address after `?game=`:

```
https://jeffnyman.github.io/hexicon/play/player/index.html?game=https://you.github.io/my-game/my-game.hxg
```

The game's site has to let pages on other sites load its files. GitHub Pages does, and so do GitHub's raw files (`raw.githubusercontent.com`), so a game in a GitHub repository can be played from a link. Many file-sharing sites don't; the player says so when it can't load a game. The website's player is updated with each release of Hexicon.

In a browser, saved games are kept in the browser's own storage for that site, one set for each game, by its [IFID](getting-started.md#the-games-ifid). So two games on one site keep theirs apart, even with the same file name, and players keep their saved games from one version of your game to the next, even if its file is renamed. The page's **Saved games** button lists them, for players to download, and to load again, in that browser or another, to play on.

## Writing the reference

`hexicon doc`, in a game's folder, writes the game's reference, as pages of HTML, in a folder called `reference`: every class and object, the game's and Hexad's, its source files, functions, actions, messages, extensions, macros, and enumerations, with a search on every page. Open `reference/index.html` in a browser. The pages are titled with the manifest's `name`:

```
hexicon doc
```

```
Wrote the reference, 1115 pages, in reference.
```

`-o <folder>` writes it in another folder, and `-f <manifest>`, `--library-path`, and `-D` are as for `hexicon build`. `hexicon doc --library hexad`, anywhere, writes Hexad's own reference, with no game: Hexad, every one of its extensions, and the system library it is built on.

## The other commands

`hexicon ifid` prints a new IFID, for a game started other than with `hexicon new`. [The game's IFID](getting-started.md#the-games-ifid) says what it is for.

`hexicon english start.hxe` shows the Hexicon source an English source becomes, read together with the other English sources named, as a build reads them, or what in them could not be read. See [Writing in English](english.md#what-it-becomes).

For the curious, the commands that show what the compiler and the game's file are made of:

- `hexicon preprocess <source>`: a source after the preprocessor, with `-f <manifest>` as the game's build reads it.
- `hexicon tokens <source>`: a source's tokens, as the compiler reads them.
- `hexicon preinit <game> <new-game>`: runs a game as a build does before writing it, and writes the game it leaves.
- `hexicon dump <game>`: what is in a game's file.
- `hexicon disasm <game>`: the byte code of every function; `--summary` says how much of it was accounted for.

## The manifest

A game's manifest, `hexicon.toml`, says what the game is built from. A name it does not know is an error, so a misspelling is not passed over. The Well House's:

```toml
[game]
name = "The Well House"
libraries = ["system", { name = "hexad", include = ["extensions/scenarios"] }]
sources = ["start"]
tests = ["tests"]
image = "wellhouse.hxg"

[defines]
LANGUAGE = "english"
```

### [game]

| Key | What it says |
|---|---|
| `name` | The project's name. `hexicon doc` titles its pages with it, and the VS Code extension names the game by it. It is not the title players see, which is the story's `name`, in the source. |
| `sources` | The game's own sources, in the order they are read. A source is named without its `.hxn`: `"start"` is `start.hxn`. An English source is named with its `.hxe`. |
| `libraries` | What the game is built on: `"system"`, and `"hexad"`. A library given as a table, `{ name = "hexad", include = [...], exclude = [...] }`, adds sources from its folder, such as its extensions (`"extensions/scenarios"`), or leaves out sources of its own, by their names in it. |
| `modules` | Sources and libraries in one list, for when their order matters: a source is a string, and a library a table with `library` in place of `name`. A manifest with `modules` has no `sources` or `libraries`. |
| `tests` | Sources built only for debugging, such as the game's scenarios: in a build with `-d` and in `hexicon test`, and left out of a build for players. |
| `image` | The game's file to write. Without it, the first source's name, as a `.hxg`. |
| `resources` | Files and folders to put in the game's file, such as pictures and sounds. A file is named in the game by its path: `"pictures/bell.svg"` is `pictures/bell.svg`. `"art/bell-final.svg=bell.svg"` puts the file `art/bell-final.svg` in under the name `bell.svg`. A folder puts in every file in it, and in the folders in it. |
| `stylesheets` | Style sheets, in CSS, which a rich display applies in order; they are put in the game's file with its resources. See [A game's look](styling.md#a-games-look). |

The paths a manifest gives are from its own folder.

### [defines]

Macros, as `-D` defines them, each a name and a value. A string or a number is the macro's value: `CHAPTERS = 3` is `-D CHAPTERS=3`. `true` defines the macro as nothing, for `#ifdef` to find, and `false` undefines it.

A game on Hexad has to say `LANGUAGE`, the language of its messages and its parser. For English, it is `"english"`; without it, the build stops, saying so.

### [build]

How the game is built, as the command line's options say it. Each is optional:

| Key | Value | As the option |
|---|---|---|
| `debug` | `true` builds for debugging | `-d` |
| `preinit` | `true` or `false`: whether the game is run once before it is written (by default, unless `debug`) | `--preinit`, `--no-preinit` |
| `warnings` | `false` shows no warnings | `--no-warnings` |
| `warnings-as-errors` | `true`: a warning stops the build | `--warnings-as-errors` |
| `verbose` | `true` lists the sources as they are compiled | `-v` |
| `charset` | the character set of sources that do not say | `--charset` |
| `include-paths` | a list of folders for `#include` | `-I` |
| `library-paths` | a list of folders to look for libraries in | `--library-path` |
| `source-text-group` | `true`: each object records the source it is in | `--source-text-groups` |
| `system` | `false` builds without the system library | `--no-system` |

A library has a manifest too, with `[library]` and `[needs]` in place of `[game]`; Hexad's, `lib/hexad/hexicon.toml` in Hexicon's source folder, shows one.
