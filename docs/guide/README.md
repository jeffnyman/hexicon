# The Hexicon Guide

How to write games with Hexicon. Start with Getting Started, then read the other pages as you need them.

For a longer game built a chapter at a time, from an empty folder to a finished game, see [the tutorial](../tutorial/README.md). This guide is where to look things up; the tutorial shows them used together.

## Getting started

- [Getting Started](getting-started.md): getting Hexicon, starting a game, and writing *The Lighthouse*, a small game, step by step.

## Hexad, the library games are built on

- [Things and Rooms](things-and-rooms.md): what things are, what can be taken, what a room lists, the senses, hidden things, exits, and light and dark.
- [Containers, Surfaces, Doors, and Keys](containers-and-doors.md): what holds what, things with several parts, things hidden under and behind others, locks, keys, and doors.
- [Characters and Conversation](characters.md): characters and their states, topic entries and what they answer, topics, revealing, and responses that change.
- [Actions and Their Handlers](actions.md): how a command is carried out, a thing's own handlers, and new actions and their grammar.
- [Telling the Story](telling.md): telling the story in the first, second, or third person, in the present or the past, and writing a game's own text to match.
- [Pictures, Sounds, and Style](styling.md): the two kinds of display; pictures, sounds, and links; a game's look and Hexad's classes for it; what a game may write; and the player's settings.
- [Choices](choices.md): moments of choosing in a parser game, and games told in choices. It covers a moment's choices and where each leads; choosing by number, click, or words; commands during a moment; testing choices, and their map; a game told in choices with a world under it; choices on things, and in conversations; and games of choices only.
- [Testing a Story](testing.md): scenarios and what each step checks, where a scenario starts, waiting for what happens, the story so far, playing them with `hexicon test`, walkthroughs, and a walkthrough for players.

## The language

- [The Language](language.md): programs and files, values and operators, strings and what can go in them, lists, tables, statements, functions, objects and classes, templates, the two ways to write an object, where an object is (`+` and `location`), objects as the values of properties, exceptions, and the preprocessor.

## Writing in English

- [Writing in English](english.md): writing a game in sentences, in `.hxe` sources. It covers the story and the player; rooms and the ways between them; things, their kinds, and what they are like; names; doors and keys; rules (instead, before, after, and every turn, with their conditions, scores, and endings); what characters say; hints; moments of choosing, and stories told in choices; tests; blocks of Hexicon for everything else; what the sentences become; and what you are told about a sentence that cannot be read.

## For the guide's writers

Every folder in [examples](examples) is a game, and `python tools/doc-check.py` checks them all, along with the pages that show them:

- **Each example is built and played** from its `walk.txt`, and what it prints must match the transcript recorded in its `walk.out`.
- **Each code block in these pages must come from an example, word for word:**
  - a block marked `hexicon`, `english`, `toml`, or `css` must be part of an example's source;
  - one marked `transcript` must be part of a recorded transcript;
  - one marked `document` must be part of a recorded document (`walk.doc`, what an example gives a rich display, played with `--rich`).
- **An example with scenarios** has them played by `hexicon test`, and they must pass. A block marked `report` must be part of what that reports, and one marked `walkthrough` part of a walkthrough it prints.
- **An example that is another written again must play exactly as the original does.** These are *The Lighthouse*, *The Gorge*, and *The Locked House*, written in English, in [examples/lighthouse-english](examples/lighthouse-english), [examples/gorge-english](examples/gorge-english), [examples/house-english](examples/house-english), and [examples/house-only-english](examples/house-only-english).
- **The references are checked too.** doc-check writes the reference of the tutorial's last game with `hexicon doc`, and Hexad's own with `hexicon doc --library hexad`, and checks that every link in each leads to a page, and a place on it, that exist.

So a page shows only code that builds, and output that a game really gives. When a change to Hexad is meant to change what an example prints, `python tools/doc-check.py --accept` records the new transcripts.
