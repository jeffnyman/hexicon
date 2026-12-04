# The Hexicon Guide

This guide shows how to write games with Hexicon. Start with Getting Started, then read the other pages as you need them.

The guide is where to look things up. To see those things used together, in one longer game built a chapter at a time, from an empty folder to a finished game, read [the tutorial](../tutorial/README.md).

## Getting started

- [Getting Started](getting-started.md): getting Hexicon, starting a game, and writing a small game, *The Lighthouse*, step by step.

## The Hexad Library

- [Things and Rooms](things-and-rooms.md): what things are, what can be taken, what a room lists, the senses, hidden things, exits, and light and dark.
- [Containers, Surfaces, Doors, and Keys](containers-and-doors.md): what holds what, things with several parts, things hidden under and behind others, locks, keys, and doors.
- [Characters and Conversation](characters.md): characters and their states, topic entries and what they answer, topics, revealing, and responses that change.
- [Actions and Their Handlers](actions.md): how a command is carried out, a thing's own handlers, and new actions and their grammar.
- [Telling the Story](telling.md): telling the story in the first, second, or third person, in the present or the past, and writing a game's own text to match.
- [Pictures, Sounds, and Style](styling.md): the two kinds of display, pictures and sounds, links, a game's look and Hexad's classes for it, what a game may write, and the player's settings.
- [Choices](choices.md): moments of choosing in a parser game, and games told in choices. It covers:
  - a moment, its choices, and where each leads;
  - choosing by number, by click, or in words;
  - typing commands during a moment;
  - testing choices, and a map of them;
  - a game told in choices, with a world under it;
  - choices on things, and in conversations;
  - games of choices alone.
- [Testing a Story](testing.md): scenarios and what each step checks, where a scenario starts, waiting for what happens, the story so far, playing scenarios with `hexicon test`, and walkthroughs, for the author and for players.

## The Language

- [The Language](language.md): programs and files, values and operators, strings and what can go in them, lists, tables, statements, functions, objects and classes, templates, the two ways to write an object, where an object is (`+` and `location`), objects as the values of properties, exceptions, and the preprocessor.

## Writing in English

- [Writing in English](english.md): writing a game in sentences, in `.hxe` sources. It covers:
  - the story and the player;
  - rooms and the ways between them;
  - things, their kinds, what they are like, and their names;
  - doors and keys;
  - rules (instead, before, after, and every turn), with their conditions, scores, and endings;
  - what characters say, and hints;
  - moments of choosing, and stories told in choices;
  - tests;
  - blocks of Hexicon for everything else;
  - what the sentences become, and what you are told about a sentence that cannot be read.

## How the guide is checked

Every folder in [examples](examples) is a game. `python tools/doc-check.py` checks them all, along with the pages that show them:

- **Each example is built and played** from its `walk.txt`, and what it prints must match the transcript recorded in its `walk.out`.
- **Each code block in these pages must come from an example, word for word:**
  - a block marked `hexicon`, `english`, `toml`, or `css` must be part of an example's source;
  - one marked `transcript` must be part of a recorded transcript;
  - one marked `document` must be part of a recorded document (`walk.doc`, what the example gives a rich display, played with `--rich`).
- **An example with scenarios** has them played by `hexicon test`, and they must pass. A block marked `report` must be part of what `hexicon test` reports, and one marked `walkthrough` must be part of a walkthrough it prints.
- **The games written in English must play exactly as their originals do.** *The Lighthouse*, *The Gorge*, and *The Locked House* (both the game with a parser and the one played by choosing alone) are each written a second time in English, in [examples/lighthouse-english](examples/lighthouse-english), [examples/gorge-english](examples/gorge-english), [examples/house-english](examples/house-english), and [examples/house-only-english](examples/house-only-english). Each must print exactly what its original prints.
- **The references are checked too.** doc-check writes three references with `hexicon doc`: the tutorial's finished game's, *The Gorge*'s, and Hexad's own (`hexicon doc --library hexad`). Every link in each must lead to a page, and a place on that page, that exists.

So a page shows only code that builds, and output that a game really gives. When a change to Hexad is meant to change what an example prints, `python tools/doc-check.py --accept` records the new transcripts.
