# The Hexicon Guide

For writing games with Hexicon.

- [Getting Started](getting-started.md): getting Hexicon, starting a game, and writing *The Lighthouse*, a small game, step by step.

Hexad, the library games are built on:

- [Things and Rooms](things-and-rooms.md): what things are, what can be taken, what a room lists, the senses, hidden things, exits, and light and dark.
- [Containers, Surfaces, Doors, and Keys](containers-and-doors.md): what holds what, a thing with several parts, things hidden under and behind, locks, keys, and doors.
- [Characters and Conversation](characters.md): characters and their states, topic entries and what they answer, topics, revealing, and responses that change.
- [Actions and Their Handlers](actions.md): how a command is carried out, a thing's own handlers, and new actions and their grammar.
- [Telling the Story](telling.md): the first, second, or third person, the present or the past, and writing a game's own text to follow them.
- [Pictures, Sounds, and Style](styling.md): the two kinds of display, pictures, sounds, links, a game's look and Hexad's classes, what a game may write, and the player's settings.
- [Choices](choices.md): choice moments in a parser game, a moment's choices and where each leads, choosing by number, click, or words, commands during a moment, testing choices and their map, a game told in choices with a world under it, things' choices and conversations, and games of choices only.
- [Testing a Story](testing.md): scenarios, what a step checks, where a scenario starts, waiting for what happens, the story so far, playing them with `hexicon test`, walkthroughs, and a walkthrough for players.

The language:

- [The Language](language.md): programs and files, values and operators, strings and what can go in them, lists, tables, statements, functions, objects and classes, templates, the two ways to write an object, where an object is (`+` and `location`), objects as properties' values, exceptions, and the preprocessor.

Or in English:

- [Writing in English](english.md): a game written in sentences, in `.hxe` sources: the story and the player, rooms and the ways between them, things, their kinds and what they are like, names, doors and keys, rules (instead, before, after, and every turn, their conditions, scores, and endings), what characters say, hints, moments of choosing and stories told in choices, tests, blocks of Hexicon for the rest, what the sentences become, and what is said of a sentence that cannot be read.

## For the guide's writers

Every example in [examples](examples) is a game, and `python tools/doc-check.py` builds and plays each one, from its `walk.txt`, against the transcript recorded in its `walk.out`. It also checks that each code block marked `hexicon`, `english`, `toml`, or `css` in these pages is part of an example's source, each marked `transcript` part of a recorded transcript, each marked `document` part of a recorded document (`walk.doc`: what an example gives a rich display, played with `--rich`), and, for an example with scenarios, which `hexicon test` plays and which have to pass, each marked `report` part of what it reports and each marked `walkthrough` part of a walkthrough it prints, word for word. So a page shows only code that builds and output a game really gives. An example that is another written again has to play as that one does: *The Lighthouse*, *The Gorge*, and *The Locked House* in English, in [examples/lighthouse-english](examples/lighthouse-english), [examples/gorge-english](examples/gorge-english), [examples/house-english](examples/house-english), and [examples/house-only-english](examples/house-only-english), as the guide's. When a change to Hexad is meant to change what an example prints, `--accept` records the new transcripts. doc-check also writes the reference of the tutorial's last game with `hexicon doc`, and Hexad's own with `hexicon doc --library hexad`, and checks that every link in each leads to a page and a place on it that are there.
