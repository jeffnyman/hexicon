<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hexicon-logo-dark.png">
    <img src="docs/images/hexicon-logo.png" width="440" alt="Hexicon">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/jeffnyman/hexicon/actions/workflows/checks.yml"><img src="https://img.shields.io/github/actions/workflow/status/jeffnyman/hexicon/checks.yml?branch=main&style=for-the-badge&label=checks" alt="Checks"></a>
  <a href="https://crates.io/crates/hexicon"><img src="https://img.shields.io/crates/v/hexicon?style=for-the-badge&label=crates.io" alt="crates.io"></a>
  <a href="https://open-vsx.org/extension/jeffnyman/hexicon"><img src="https://img.shields.io/open-vsx/v/jeffnyman/hexicon?style=for-the-badge&label=open%20vsx" alt="Open VSX"></a>
</p>

Hexicon is a system for writing interactive fiction, focusing on two kinds that authors tend to write.

- **parser games**, played by typing commands such as `open the box` or `go north`
- **choice games**, played by choosing from a list, by a click or a number (think Twine and ChoiceScript)

You can create games that mix the two together: moments of choosing inside a parser game, or a game played by choosing with a whole world model under it, where a choice to take the lamp is a real TAKE, which the world can refuse.

Hexicon is made up of three parts:

- **the language** a game is written in (`.hxn` files)
- **Hexad**, the library every game is built on: rooms, things, doors, characters, the parser and the choices, and the messages a game prints
- **the `hexicon` program**, which builds a game into a single `.hxg` file and plays it in a terminal
- **the player**, which plays the compiled game in a window, with its pictures, sounds, and styled text, just as a web browser displays it

<p align="center">
  <img src="docs/images/hexicon-emblem.png" width="180" alt="Hexicon's emblem: a path between two pillars, toward a star, in a hexagon">
</p>

Hexicon owes much of its design to TADS 3 and the libraries written for it: the shape of its language, its model of a game's world, and the way that world answers what a player does. That being said, Hexicon _is_ its own system, not a version of TADS. It is not bound to be compatible with TADS 3: its games, files, and libraries are Hexicon's own, and it changes as and when I come up with more and (hopefully!) interesting ideas.

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/player-lighthouse.png" alt="The player, playing The Lighthouse: commands typed at a prompt, the score going up as a door is unlocked, and a status line with the room and its exits"></td>
    <td width="50%" valign="top"><img src="docs/images/web-locked-house.png" alt="A browser, playing The Locked House by choosing alone: the hall, its choices dimmed once one is made, and the keeper's conversation as new choices"></td>
  </tr>
  <tr>
    <td>A parser game, <em>The Lighthouse</em>, in the player</td>
    <td>A game told in choices, <em>The Locked House</em>, in a browser</td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/images/web-gallery.png" width="60%" alt="A browser, playing The Gallery: a painting of a harbor at sunset shown in the text, a brass plaque drawn as a styled box, a bell pictured beside the text, and the game's own colors and headings"></td>
  </tr>
  <tr>
    <td colspan="2" align="center">A game with its own pictures and look, <em>The Gallery</em>, in a browser</td>
  </tr>
</table>

## Getting started

Trying Hexicon for the first time? [Trying Hexicon](docs/try/README.md) says what to try first, what to look out for, and how to say what you found.

The easiest way to get Hexicon is an installer from [the releases](https://github.com/jeffnyman/hexicon/releases/latest). There are installers for Windows, macOS, and Linux, and each one gives you both the player and the `hexicon` program. The Windows and Linux ones put `hexicon` on your PATH. On macOS, the disk image has the app, `Hexicon.app`, with `hexicon` inside it, in `Hexicon.app/Contents/MacOS/hexicon`. The VS Code extension finds it there. To use it in a terminal, link it onto your PATH once, after dragging the app to Applications:

```
sudo mkdir -p /usr/local/bin
sudo ln -sf /Applications/Hexicon.app/Contents/MacOS/hexicon /usr/local/bin/hexicon
```

On a Mac, or on Linux, [Homebrew](https://brew.sh) can install the `hexicon` program instead, from [Hexicon's tap](https://github.com/jeffnyman/homebrew-tap). It builds the program on your machine, puts it on your PATH, and keeps it up to date with `brew upgrade`, and macOS doesn't hold it back the first time it runs. It gives you the program only, so install the app as well for the player; Homebrew's `hexicon` is the one your terminal and VS Code use.

```
brew install jeffnyman/tap/hexicon
```

If you have Rust installed ([rustup.rs](https://rustup.rs)), you can instead install the `hexicon` program from [crates.io](https://crates.io/crates/hexicon). This gives you the program only, not the player:

```
cargo install hexicon
```

You can also build Hexicon yourself. It is written in Rust and needs Rust 1.98 or later (rustup keeps Rust up to date). From this folder:

```
cargo build --release
```

That builds the `hexicon` program into `target/release`. Hexad, and everything else a game needs, is built into the program. The commands below run it as `hexicon`, so first add `target/release` to your `PATH`, or copy the program to a folder that is on it; otherwise, run it by its full path. Then, to jump start creating a game:

```
hexicon new my-game
cd my-game
hexicon build
hexicon run my-game.hxg
```

## Writing in VS Code

The VS Code extension, **Hexicon** (`jeffnyman.hexicon`), is for writing games in VS Code. It is published in the Marketplace: search for Hexicon in VS Code's Extensions view, or run:

```
code --install-extension jeffnyman.hexicon
```

It colors the language, both in Hexicon sources (`.hxn`, `.hxh`) and in English ones (`.hxe`). Through a language server, which is the `hexicon` program itself (`hexicon lsp`), it also gives you:

- each game's problems as you type, marked where they are on the line
- the outline
- Go to Definition, including into Hexad's own files
- Find All References, and Rename
- hover and completion

It also:

- builds a game, and plays it in a tab, which is Hexicon's player
- runs a game's scenarios in the Testing view
- shows a game's reference, and Hexad's
- draws a game's map

The extension does not include the `hexicon` program. It finds the one you installed or built, and if there is none, it tells you where to get it. [The extension's README](editors/vscode/README.md) describes everything it does, and how to work on it.

## Playing in a window, or in a browser

The player, `hexicon-player`, shows a game using the system's web view (WebView2 on Windows, WebKit on macOS and Linux). The page in `web/` is the same player, for a web browser. On the website, it plays [the guide's examples](https://jeffnyman.github.io/hexicon/play/), with nothing to install.

If you used an installer from [the releases](https://github.com/jeffnyman/hexicon/releases/latest), you already have the player. It is in your system's menus, and it opens a `.hxg` file when you open one from Explorer, the Finder, or a file manager. (`cargo install hexicon` installs only the `hexicon` program, not the player.)

Hexicon 0.6.0 and later are signed: on Windows, the installer and the programs it installs, and on macOS, the app, which Apple has also checked (notarized). macOS opens the app like any other, and Windows shows who published it when the installer runs. Windows may still warn, as below, until enough people have downloaded the newly signed programs for it to trust them.

Hexicon 0.5.0 and earlier are not signed, so the first time you use them:

- **Windows** may stop the installer with "Windows protected your PC". To run it anyway, choose **More info**, then **Run anyway**. Microsoft Edge may hold the download first, as one not commonly downloaded: in its list of downloads, choose **Keep** from the download's **...** menu, then **Show more** and **Keep anyway**. An antivirus program may also hold the player the first time it starts, while it checks it.
- **macOS** will not open the app at first, saying that Apple could not check it. To open it anyway, try opening it once, then go to System Settings > Privacy & Security, where Hexicon is listed with **Open Anyway**. Choose that and confirm. After that, it opens like any other app. (On macOS 14 and earlier, Control-click the app and choose Open instead.) The `hexicon` program inside the app may be refused the same way the first time it runs, from a terminal or from VS Code: allow it with **Open Anyway** too, or take the downloaded mark off the whole app with `xattr -dr com.apple.quarantine /Applications/Hexicon.app`.

To build the player yourself, run this from this folder. It first builds the web page and its WebAssembly build, which needs the tools listed at the top of `tools/build-web.sh`:

```
tools/build-app.sh
target/release/hexicon-player my-game.hxg
```

You can also open a game from the player's window, or drop it onto the window.

The player keeps each game's saved games as files, in a `Hexicon` folder in your documents, with a folder for each game. Its "Saved games" button opens that folder. Saving and restoring use the system's own file dialog, starting in that folder.

| System | Saved games |
|---|---|
| Windows | `Documents\Hexicon`, in your user folder (`C:\Users\<you>\Documents\Hexicon`), or wherever Windows keeps your Documents, such as OneDrive |
| macOS | `~/Documents/Hexicon` |
| Linux | `Hexicon` in your desktop's documents folder, usually `~/Documents/Hexicon` |

If you have no documents folder, the player uses a `Hexicon` folder in your home folder instead. To keep saved games somewhere else, such as beside the player on a USB stick, set `HEXICON_GAMES_FOLDER` to that folder before starting the player.

In a browser, saved games are not files. The page keeps them in the browser's own storage for that site, by each game's IFID, so clearing the site's data deletes them. Its **Saved games** button lists them, to download each one to keep, and loads them again from files, in that browser or another.

To put your own game on a website, [the releases](https://github.com/jeffnyman/hexicon/releases/latest) have the browser's player as `hexicon-web-<version>.zip`. Put your game beside its `index.html`, name the game in the page, and put the folder on any web server, such as itch.io or GitHub Pages. The README in the `.zip`, and [the guide](docs/guide/program.md#putting-a-game-on-the-web), say how. Or put only the game on the web, on a site that lets other sites load it, such as GitHub Pages, and link to the website's player with the game's address: `https://jeffnyman.github.io/hexicon/play/player/index.html?game=<address>`.

To build just the browser's page, into `web/`, run `tools/build-web.sh`. Then `node tools/web-serve.js` serves it at `http://127.0.0.1:8765/web/index.html`.

## Building the installers, and releases

**Windows:** `tools/build-installer.sh` builds an installer, `build/installer/hexicon-<version>-setup.exe`, using [Inno Setup 6](https://jrsoftware.org/isinfo.php). The installer installs for the current user only, and needs no administrator rights. It installs the player, which then opens `.hxg` files from Explorer, and the `hexicon` program, which it adds to your PATH unless you untick that option. To uninstall, use Settings > Apps.

**macOS:** `tools/build-mac-app.sh` builds the player as an app, `build/mac/Hexicon.app`, which opens `.hxg` files from the Finder, and puts the `hexicon` program in it, in `Contents/MacOS`. It also builds a disk image to give to others, `build/mac/Hexicon-<version>.dmg`. Set `UNIVERSAL=1` to build for both Apple silicon and Intel Macs. The app is signed only for the Mac that built it (an "ad hoc" signature), so on any other Mac it has to be opened as described above. With `HEXICON_SIGN_IDENTITY` set to a Developer ID Application certificate, it is signed with that instead, as a release is (see the top of the script).

**Linux:** `tools/build-linux-package.sh` builds the player and the `hexicon` program as packages, in `build/linux`:

- a `.deb`, for Debian, Ubuntu, and distributions based on them. `sudo apt install ./hexicon_<version>_<arch>.deb` installs it, along with what the player needs (WebKitGTK, and GStreamer's plugins for the games' sounds).
- a `.tar.gz` of the same files, for any other distribution, with a README listing what to install.

Either one puts the player in the desktop's menus, opening `.hxg` files from a file manager, and puts the `hexicon` program on your PATH. Building them needs `dpkg-dev`, as well as everything `tools/build-app.sh` needs.

**The web:** `tools/build-web-package.sh` builds the browser's player, for an author to put on a website with a game, as `build/web/hexicon-web-<version>.zip`, with a README (`tools/web/README.txt`) that says how. It needs what `tools/build-web.sh` needs.

**On GitHub,** every push to `main` and every pull request is checked (`.github/workflows/checks.yml`). The checks build and test Hexicon with the newest Rust, and build it with the oldest Rust it supports (1.98).

Pushing a tag that starts with `v`, such as `v0.1.0`, makes a release (`.github/workflows/release.yml`). The release's notes are its version's section of [CHANGELOG.md](CHANGELOG.md), so give it one before tagging: a tag without one makes no release. It builds the Windows installer, the Mac app, the Linux packages, the web player, and the VS Code extension, and attaches them all to the release. The Windows programs and installer are signed with Azure Artifact Signing, and the Mac app with a Developer ID and notarized by Apple; the top of the workflow lists the secrets and variables each needs. Run by hand (Actions > Release > Run workflow), it builds only the Mac app, signed and notarized, to try Apple's side without a release. It then publishes the extension to the VS Code Marketplace and to Open VSX, from the repository's `publish` environment; each registry trusts the workflow to publish it, so no token is kept. A pre-release is not published. The `.deb` takes its maintainer's name and email from the repository's Actions variables `DEBFULLNAME` and `DEBEMAIL`.

The crates are published to crates.io by hand, at the release's version, with `tools/publish-crates.sh` (see the top of the script for how).

## Documentation

[The Hexicon Guide](docs/guide/README.md) takes you from nothing to a small finished game, and covers Hexad and the language. [The tutorial](docs/tutorial/README.md) writes one longer game, *Calder Ridge*, a chapter at a time, from an empty folder to a finished game.

Two of the guide's pages cover the other ways of writing:

- [Choices](docs/guide/choices.md) is about choice games, from a single moment of choosing in a parser game to a game played only by choosing. `hexicon new --choices` starts a new choice game.
- [Writing in English](docs/guide/english.md) is about writing a game in sentences ("The Rocky Shore is a room."), in `.hxe` sources, with blocks of the language for everything else.

The guide and the tutorial are also a website, at [jeffnyman.github.io/hexicon](https://jeffnyman.github.io/hexicon/), with Hexad's reference beside them, the examples to play in the browser, and a search of the guide and the tutorial, published with each release (`.github/workflows/pages.yml`). To build the site yourself, with Node 22 or later: run `npm ci` and then `npm run build` in `tools/docs-site`. The pages are written to `build/site`; open `build/site/index.html`, or put the folder on any web server. Hexad's reference is written by the `hexicon` program in `target/release`, so build that first (`cargo build --release`), or give another with `npm run build -- --hexicon <program>`; without one, the site has no reference. The games to play need that program too, and the browser's player built by `tools/build-web.sh`; without it, the site has no Play page.

## Testing

```
cargo test
python tools/program-check.py
python tools/doc-check.py
```

`cargo test` leaves out the player, because the player needs the web page built first. Once the page is built, `cargo test --workspace` includes it.

[tests/README.md](tests/README.md) explains what each of these checks.

## License

Hexicon is free software: you can redistribute it and modify it under the terms of the GNU General Public License, version 3 or (at your option) any later version. See [LICENSE](LICENSE).

The libraries in `lib` (the system library and Hexad) carry an additional permission, [LIBRARY-EXCEPTION](LIBRARY-EXCEPTION): a game built on them may be distributed under terms of its author's choice.
