# Writing a Game in English

Status: draft for discussion, 2026-11-30

## Goal

Let an author write a Hexicon game, or the parts of one that suit it, in sentences of plain English, as Inform 7's authors do: "The Hall is a room." "The brass lamp is in the Hall." "Up from the Hall is the Landing." Hexicon reads them and makes the same game the language would, on Hexad.

## What Inform 7 is, and what it teaches

Inform 7 does not understand English. It reads a controlled natural language: a fixed set of sentence patterns, each with an exact meaning, parsed as strictly as any programming language, and compiled down (through its intermediate form, Inter, to Inform 6 or to C). "The Kitchen is a room" works because "X is a room" is one of its patterns; "There's a room called the Kitchen" may not.

What it shows, for a design of Hexicon's own:

- **Reading is its great strength.** A world written as sentences can be read by anyone, the author a year later included, and it invites people who would never open a programming language.
- **Writing is its difficulty.** The sentences look free but are not, and authors learn by failing which phrasings it takes ("guess the syntax"). Its long, plain-spoken error messages are what make it usable; a controlled language with poor ones is worse than code.
- **Logic in English is where it strains.** Describing a world in sentences is natural; computing in them ("To decide whether …", phrases with many parts, tables) becomes a programming language written in English, harder to read than code and harder to write. Its way out, Inform 6 written inline, has always been awkward.

## The stance

- **English for the world, Hexicon for the logic.** Sentences describe rooms, things, where they are and how they connect, what they are like, characters and what they say, choices, hints, and tests, and the common rules ("Instead of taking the lamp when it is lit, …"). Anything more is written in Hexicon's language, in a block of it in the same file, as a first-class part of English source, not an escape from it.
- **It becomes Hexicon source an author can read.** The English is translated into `.hxn`, which `hexicon english` shows, so nothing is hidden, and an author who outgrows the sentences has the code to go on from. Every message about it names the sentence it is about.
- **One game, any mix.** An English file is a source like any other in a manifest's `sources`; a game can be all English, all Hexicon, or both, since they make the same objects.
- **Its own grammar, made from Hexad's model.** Where English is English ("is a room"), it will look like Inform; but its patterns are chosen for what Hexad has (its classes, its handlers, its topic entries, its choices, its scenarios), not copied from Inform's.
- **Exact, and saying so.** It is a controlled language, and says what it understood: a sentence it cannot read is an error that says what it expected, with the patterns nearest to what was written, never a guess.

## Three layers

1. **Describing the world** (the first part): what things are, where, how rooms connect, what they are like, and their text. Each sentence becomes an object, a property, or an exit. The most of what makes English source inviting, and the least risk.
2. **Rules** (the second part): what happens instead of, before, or after an action; what happens every turn; what a character says; choices, hints, scores, the ending, tests. Each pattern becomes something Hexad has: a handler, a Doer, a daemon, a topic entry, a `ChoiceMoment`, an `Achievement`, a `Scenario`. Bounded, with care, and the most of the work.
3. **Computing** (not planned): phrases defined by patterns, relations, kinds of value, tables, deciding. This is a programming language in English; Hexicon has a programming language, which a block of Hexicon is.

## The Lighthouse in English

The guide's first game, as it might be written (a sketch, to judge how it reads; the exact patterns are the design's to settle):

```
The story is "The Lighthouse", by the Hexicon guide.
It begins: "The storm has been building all afternoon, and the lighthouse
has not been lit. Somebody has to do it."

The Rocky Shore is a room. "Waves break on the rocks behind you. The
lighthouse rises to the north, its door set into the stone."
The player is on the Rocky Shore.

The heavy wooden door is a door, north of the Rocky Shore and south of
the Foot of the Lighthouse. "A heavy wooden door, studded with iron."
The small brass key unlocks it.

The battered tin box is an openable container on the Rocky Shore.
"A battered tin box, wedged between two rocks."
The small brass key is a key in the tin box. "A small brass key, green
with age."

The Foot of the Lighthouse is a room. "A spiral stair climbs into the
dark. The door leads back out, to the south."
Up from the Foot of the Lighthouse is the Lamp Room.

The old keeper is a man in the Foot of the Lighthouse. He is also called
the grey-bearded keeper. "The keeper is old and grey-bearded, and he is
shivering."
Greeted, the keeper says: "'Thank goodness,' the keeper says. 'My legs
won't take the stairs tonight.'"
Asked about the lamp, the keeper says: "'It's at the top of the stair,'
he says. 'Just switch it on.'"
Asked about the storm, the keeper says: "'Worst I've seen,' he says.
'There'll be ships out there.'"
Asked about anything else: "The keeper only shakes his head."

The Lamp Room is a room. "Glass on every side, and the sea black beyond
it. The stair leads back down."
The great brass lamp is a switchable fixture in the Lamp Room. Everyone
knows of it. "A great brass lamp, cold and dark."

Unlocking the heavy wooden door scores a point: "unlocking the lighthouse".
After switching on the lamp: "The lamp flares, and its beam swings out
over the water." It scores a point: "lighting the lamp". The story ends
in victory.

A hint, until the heavy wooden door is unlocked, once it has been seen:
"How do I get into the lighthouse?"
  "The door is locked. Is there a key nearby?"
  "Look in the tin box on the shore."
```

Some 50 lines, against the language's 137, and readable by someone who has never seen Hexicon. What it would make is the game the guide's example is: its acceptance test is that it plays word for word as `examples/lighthouse` does.

What the sketch shows the translator must do for itself, which Hexad leaves to the author:

- **A door from one sentence.** Hexad's doors are two objects, one on each side, each the other's `otherSide`; "a door, north of X and south of Y" makes both, and the key's `keyList` on the one that locks.
- **Ways back.** "Up from the Foot is the Lamp Room" makes `down` back from the Lamp Room as well, unless the sentence says the way is one way only.
- **Names and words.** "The small brass key" is the object `smallBrassKey`, its vocabulary `'small brass key'` (the last word its noun), and "the key", "the brass key" refer to it after; "He is also called …" adds words.
- **Kinds as classes:** a room, a thing, a container (an openable one), a surface, a door, a key, a man or a woman or a person (an `Actor` with the pronoun), a fixture, a topic; and what something is like as its properties: openable, locked, lit, switchable, wearable, edible, "everyone knows of it" (`familiar`).

## A block of Hexicon

Where the sentences end, the language begins, in the same file:

```
The great brass lamp is a switchable fixture in the Lamp Room.

In Hexicon, for the lamp:
    makeOn(stat)
    {
        inherited(stat);
        if (stat)
            "The lamp flares, and its beam swings out over the water. ";
    }
```

A block "for" a thing adds to that thing's definition (as `modify` would); a block on its own is source as it is. Its lines are the language's, with its checks, its errors at their own lines, and every name the English made usable in it (`lamp`, `smallBrassKey`).

## How it is made

- **A front end of the compiler:** a reader of English sources, of its own, in the compiler's crate, that writes Hexicon source, with a map from each line written to the sentence it came from. The compiler then builds it as it builds any source, and turns any message about the written source back into one about the sentence.
- **Sources:** an English file is `.hxe` (proposed), named in a manifest's `sources` with the rest.
- **`hexicon english <file>`** prints the Hexicon source a file becomes, so an author can see what was understood, and learn the language from it.
- **Errors:** the sentence, what was understood of it, and what was expected, with the nearest patterns and, for a name not known, the names nearest it (as the language's checked names suggest). Written for someone who has never read a grammar.
- **English only, at first:** the grammar is English's, as Hexad's English module is; another language would be a grammar of its own.

## How it is tested

- **The Lighthouse, in English,** plays word for word as the guide's example does (doc-check's walkthrough, unchanged).
- **A corpus of sentences** and the source each becomes, and of sentences that are errors and what each error says, checked as the compiler's tests are.
- **The guide:** a page, "Writing in English", whose examples doc-check builds and plays, as it does the guide's others.

## Stages

1. **The world, for The Lighthouse:** layer 1's patterns (kinds, places, exits and ways back, doors from one sentence, names and words, what things are like, descriptions, the player's place, the story's name and beginning), blocks of Hexicon, `hexicon english`, and the errors. The Lighthouse's rules as Hexicon blocks. Exit: it plays as the guide's example does.
2. **Rules:** instead of, before, and after actions, with a bounded set of conditions ("when the lamp is lit", "when the player has the key", "when the keeper is here"), every turn, scores, the ending; The Lighthouse's blocks become sentences.
3. **Conversation, choices, hints, and tests:** what characters say, asked about what; choice moments and their choices; hints; scenarios ("Test getting in: …").

Each stage is a decision point: if the first does not read and write better than the language, the plan stops there, and what was learned is kept.

## Questions for the user

1. **Go ahead with stage 1 as a prototype?** Recommended: yes, as above, with The Lighthouse as its measure, before committing to more.
2. **The file's extension:** `.hxe` (Hexicon English) recommended; or `.hxs` (story), or `.txt`.
3. **A block of Hexicon:** "In Hexicon:" and indented lines (recommended, since English has no braces to give), or a fenced block (three backquotes), as Markdown has.
4. **Ways back by default:** recommended, as a reader expects ("up from A is B" means down from B is A), with "one way" to say otherwise.
5. **How free the sentences are:** recommended, a few phrasings for each pattern, chosen from how authors write ("X is in Y", "X is a thing in Y"), not many; more can be added as games show they are wanted, and each is a test.
