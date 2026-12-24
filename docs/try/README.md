# Trying Hexicon

Hexicon is new, and you are one of the first people to read its documentation and use it. Thank you for trying it.

What helps most is to hear how the documentation reads to someone coming to it fresh: whether it makes sense, in the order it is written, and whether its examples do what it says they do. You don't have to finish anything, or write a game of your own. A page that confused you, or a step that didn't work, is worth more than a finished game.

## Without installing anything

The guide's examples, and the tutorial's finished game, can be played in a web browser, on [the Play page](https://jeffnyman.github.io/hexicon/play/). That is the quickest way to see what a Hexicon game is like, before reading how one is written.

## Getting Hexicon

[Getting Started](../guide/getting-started.md) says how to get Hexicon: an installer for Windows, macOS, or Linux, from [the releases](https://github.com/jeffnyman/hexicon/releases/latest), or the `hexicon` program alone, with Homebrew (`brew install jeffnyman/tap/hexicon`) or with `cargo install hexicon`.

The installers of the releases after 0.5.0 are signed. Those of 0.5.0 and earlier are not, so Windows and macOS hold them back the first time; Windows may still warn about a signed one for a while. [The README](../../README.md#playing-in-a-window-or-in-a-browser) says what to do, for each.

To write in VS Code, install the extension called Hexicon, from the Extensions view, or from [the Marketplace](https://marketplace.visualstudio.com/items?itemName=jeffnyman.hexicon) or [Open VSX](https://open-vsx.org/extension/jeffnyman/hexicon). Any other editor does as well: a game is text files.

## What to try

1. **Getting Started, from the top.** Follow [Getting Started](../guide/getting-started.md) as it is written: get Hexicon, start a game, then write *The Lighthouse*, step by step, and play it. Does each step do what the page says it will?
2. **The guide's pages.** Read [the guide](../guide/README.md) in whatever order you like. Each page's example is a whole game, in [its own folder](../guide/examples), which you can copy, build with `hexicon build`, and play. Try what the page shows, and then something it doesn't.
3. **The tutorial.** [The tutorial](../tutorial/README.md) writes one game, *Calder Ridge*, a chapter at a time. Each chapter's game, as it stands at the end of the chapter, is in [its steps](../tutorial/steps), so you can compare yours with it, or start a chapter from the one before.
4. **Something of your own**, if you'd like to: change an example, or start a small game with `hexicon new`, and see how far the guide takes you.

The site has a search, at the top of each page, and Hexad's [reference](https://jeffnyman.github.io/hexicon/reference/hexad/) lists every class and object in the library.

## What to look out for

- A step that didn't work, or didn't do what the page said.
- An example whose game does something other than what its page describes.
- A page that uses a word, or an idea, before it says what it is.
- Something you looked for, and couldn't find, or found somewhere you didn't expect it.
- A message from `hexicon build`, or from the extension, that didn't help you fix what it was about.
- Anything that was harder than it should have been.

## If you know TADS 3

Hexicon owes much of its design to TADS 3 and the libraries written for it, so its language, and Hexad, will look familiar to anyone who has written for TADS 3. But it is not a version of TADS, and a TADS 3 game is not a Hexicon game as it stands.

If TADS 3 is what you know, how Hexicon looks from there is especially useful to hear:

- What carried over the way you expected, and what didn't.
- What Hexicon does better, and what it does worse.
- What you missed, from TADS 3 or from adv3 or adv3Lite.
- Where the guide explains something you already knew, or takes for granted something that works differently from TADS 3.

[The Language](../guide/language.md) is where the differences in the language show the most.

## Telling me what you found

Each kind of report has a form, on GitHub's [New issue](https://github.com/jeffnyman/hexicon/issues/new/choose) page:

- [Something was confusing or hard](https://github.com/jeffnyman/hexicon/issues/new?template=confusing.yml): a page, a message, or Hexicon itself.
- [Something went wrong](https://github.com/jeffnyman/hexicon/issues/new?template=bug-report.yml): Hexicon, the player, or the extension did something it shouldn't have.
- [An idea](https://github.com/jeffnyman/hexicon/issues/new?template=idea.yml): something Hexicon could do, or do differently.
- [Coming from TADS 3](https://github.com/jeffnyman/hexicon/issues/new?template=from-tads.yml): how Hexicon compares, from someone who knows TADS 3.

One report for each thing is best, even if they are small. The forms ask for Hexicon's version: `hexicon --version` prints it.
