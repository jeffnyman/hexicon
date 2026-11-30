# Writing a Game in English

Status: all its stages done, 2026-11-30: the world, its rules, its characters' talk, its hints, its tests, its moments of choosing, and stories told in choices, in sentences; blocks of Hexicon, `hexicon english`, and its errors. The Lighthouse, The Gorge, and The Locked House (by choices, and by choices alone), written in English alone, play as the guide's do.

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

A block "for" a thing adds to that thing's definition; its lines from the first that starts with `+` are objects in it (a character's topic entries). A block on its own is source as it is. Its lines are the language's, with its checks, its errors at their own lines, and every name the English made usable in it, each from its name's words (`greatLamp`, `smallBrassKey`).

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

1. **The world, for The Lighthouse (done):** layer 1's patterns (kinds, places, exits and ways back, doors from one sentence, names and words, what things are like, descriptions, the player's place, the story's name and beginning), blocks of Hexicon, `hexicon english`, and the errors. The Lighthouse's rules as Hexicon blocks. Exit: it plays as the guide's example does.
2. **Rules:** instead of, before, and after actions, with a bounded set of conditions ("when the lamp is lit", "when the player has the key", "when the keeper is here"), every turn, scores, the ending; The Lighthouse's blocks become sentences. (Done.)
3. **Conversation, choices, hints, and tests:** what characters say, asked about what; choice moments and their choices; hints; scenarios ("Test getting in: …"). In three parts: 3a conversation and hints (done), 3b tests (done), 3c choices.

Each stage is a decision point: if the first does not read and write better than the language, the plan stops there, and what was learned is kept.

## Decided

By the user, 2026-11-30, as recommended:

1. **Stage 1 as a prototype,** with The Lighthouse as its measure, before committing to more.
2. **The file's extension** is `.hxe` (Hexicon English).
3. **A block of Hexicon** is "In Hexicon:" (or "In Hexicon, for the lamp:") and indented lines.
4. **Ways back by default,** as a reader expects ("up from A is B" means down from B is A), with "one way" to say otherwise.
5. **A few phrasings for each pattern,** chosen from how authors write; more as games show they are wanted, each a test.

## Stage 1, as built

- **The reader** is `crates/hexicon-compiler/src/english.rs`. The compiler's files are read through it: a `.hxe` file is read as the Hexicon source it means, with a `#line` before each line written that came from a sentence other than the line before's, so that a message about it names the sentence. A sentence that cannot be read becomes an `#error` at its line, as the reader says it, and nothing else is written, so that one mistake does not bring others after it.
- **What it reads:** the story ("The story is …, by …", its IFID, version, headline, genre, description, and author's email, and "It begins: …"); the player's place; things by kind (room, thing, container, surface or supporter, door, key, man, woman, person, fixture, decoration, topic) and what they are like (openable, open, closed, locked, unlocked, lit, unlit, dark, switchable, wearable, edible, fixed, portable, transparent, enterable, climbable, familiar, and "Everyone knows of it."); where they are; ways between rooms, said either way round or as a room is made, with ways back unless "one way"; doors from one sentence; keys; other names ("also called"); descriptions, as quoted text after a sentence; comments in square brackets; and blocks of Hexicon.
- **Names:** a thing is named by its name, or by any of its words that name it alone; of several, the one whose noun is the phrase's last word ("the lamp" is the great lamp, not the Lamp Room). "It", "he", and "she" are what the sentence before was about. A name that names nothing is an error with the name nearest it; one that names several, an error listing them.
- **Text:** single quotation marks become `<q>` and `</q>` (one between two letters, or a possessive's after an "s", is an apostrophe); a blank line, `<.p>`; `<<`, not an expression; a description ends with a space, as the language's do.
- **Tests:** the reader's own (the patterns, what each becomes, and what each problem says); The Lighthouse in English (`docs/guide/examples/lighthouse-english`), which doc-check plays and has to print what the guide's does, word for word; and the guide's page, [Writing in English](guide/english.md), whose blocks are checked against it.

What stage 1 showed: the world reads as the sketch did, and the errors are exact; the rules, the keeper's talk, scoring, and the hints are still blocks of Hexicon, about half of the English Lighthouse, which is what stages 2 and 3 are for.

## Stage 2, as built

Decided by the user, 2026-11-30, as recommended: go ahead, and a rule's body is a colon, then quoted text and short sentences.

- **The reader** is `crates/hexicon-compiler/src/english/rules.rs`.
- **Rules:** "Instead of", "Before", and "After" an action on a thing, and "Every turn", each with conditions after "when", joined by "and", and "for the first time". An action that scores and does nothing else is one sentence: "Unlocking the door scores a point: "…"."
- **The actions:** 41 phrasings ("taking", "switching on", "looking under") of Hexad's actions on one thing; "unlocking" and "locking" are both the action with a key and the one without.
- **Conditions:** what a thing is (anything it can be made, and switched on or off, visited, seen, known), what the player has, what is here, and where something is, each with "not".
- **What a rule does:** quoted text; a score, an `Achievement` named from what it is for and awarded once; an ending (victory, defeat, death, or simply ending); and changes with "now" (what a thing is, through Hexad's `make…` methods where it has one, and where it is, or nowhere).
- **What each becomes:** "instead" and "after" are the thing's `action()`: the rules instead of the action, or else the inherited action and then the rules after it (Hexad shows no report for an action whose `action()` showed something, so a rule's text replaces it, and the rule happens in an implicit action too). An "instead" also has a `verify()` and a `check()` that let the action through when it applies, and has to show text. (It was first the `check()`, ending the action with `exit`; but Hexad captures what a `check()` shows, as the message that refuses the action, so a rule there that ended the story lost its text. Stage 3a's example found it.) "before" is its `beforeAction()`, testing `now.action` and `now.dobj`. A door's rules are on both its sides. Of an action's rules, those with conditions come first, in order, and the first that applies happens; two that always apply are an error. Every turn is an `InitObject` that starts a `Daemon` at once, so it first runs at the end of the first turn.
- **Two gaps of stage 1 closed:** a thing's name in Hexicon can be chosen ("It is called lamp in Hexicon."), and a door's side its own description ("Seen from the Foot of the Lighthouse, the door is "…"").
- **Errors** as before: an unknown action lists the actions, an unknown state the states; what a rule does, said where no rule is, says so; and what follows a rule that could not be read is not reported again.
- **Known limit:** in an action with two objects (UNLOCK DOOR WITH KEY), Hexad acts on the direct object before the indirect, so an "after" rule on the door happens before the key unlocks it. Its text and scores are as they should be; a condition on the door's new state is not yet true.

The Lighthouse in English now has its scoring and its ending as sentences; its blocks are the keeper's talk and the hints, which are stage 3's.

## Stage 3a, as built

Decided by the user, 2026-11-30, as recommended: stage 3 in three parts, each a point to stop at (3a conversation and hints, 3b tests, 3c choices); a hint's steps said as "It says "…", then "…"".

- **The reader** is `crates/hexicon-compiler/src/english/talk.rs`.
- **What characters say:** "Greeted, the keeper says: "…"" (a `HelloTopic`); "Asked about", "Told about", "Asked or told about", "Shown", "Given", and "Shown or given" a thing or a topic, or several (`AskTopic`, `TellTopic`, `AskTellTopic`, `ShowTopic`, `GiveTopic`, `GiveShowTopic`), and each about "anything else" (their `Default…Topic`); and "Otherwise" (`DefaultAnyTopic`). Each is a topic entry in the character, which has to be a man, a woman, or a person.
- **Hints:** "The hint "…" opens when …, and closes when …. It says "…", "…", then "…"." Each is a `Goal` in one `TopHintMenu`, with `openWhenTrue` and `closeWhenTrue` from the conditions of rules; with no "opens when", it is open from the start.
- **A sentence ends at a quotation's end:** quoted text whose last mark is a full stop, a question mark, or an exclamation mark ends its sentence even when a closing single quotation mark comes after it ("…tonight.'").
- **Tests:** the reader's own; The Lighthouse in English, now with no Hexicon in it, plays as the guide's (and its hints, played by hand, as the guide's do); and a second example, *The Harbor* (`docs/guide/examples/harbor`), written to use what the Lighthouse does not: rules instead of and before actions, conditions, "for the first time", every turn, talk to a character about things, a hint, a name chosen in Hexicon, and blocks of Hexicon for a thing and on their own.

What stage 3a showed: a small game is now written in English from end to end, and reads as the sketch did. The Harbor's blocks are what sentences don't yet say: how a character is shown in a room (`specialDesc`), and a new verb.

## Stage 3b, as built

Decided by the user, 2026-11-30, as recommended: tests next, with the listing sentence that 3a showed was wanted.

- **The reader** is `crates/hexicon-compiler/src/english/scenarios.rs`.
- **Tests:** "The test "…" is "…"." is a `Scenario` (its name and what it is for); "It starts after "…".", "It starts in the Office.", and "It starts with the player holding …." are its `after`, `startAt`, and `holding`. "Type "…" to …: …" is a `Step`, its command, its reason (the words before the colon), and what it checks; "Wait up to 2 turns for …: …" is an `Await`. "The walkthrough "…" plays "…", then "…"." is a `Walkthrough`.
- **What a step checks:** the conditions of rules; "it says "…"" and "it does not say "…"" (`mentions`, `avoids`); ""…" is scored" (the achievement a rule scores, `achieved`); and "the story has ended (in victory)" (`scenarioMemory.ending`); joined by "and".
- **A build's English sources are read together**, as one story: a test source names what the game's sources make, and a rule in one source about a thing in another is written in that thing. The compiler's file reader (`builtin.rs`) is given the build's sources, and translates the English ones together the first time one is read. Each line written carries its source's number (in its line number's top bits), so a line written in one source's Hexicon from a sentence in another is still reported at that sentence; a message that names a line in another source names the source. `hexicon english` takes several sources, read together.
- **"X is listed as "…"."**, how a thing is shown in a room's description (its `specialDesc`): the Harbor's harbor master is listed so, and its block for him is gone.
- **Tests:** the reader's own; and *The Harbor* has a test source, `tests.hxe`, with three tests and a walkthrough, which doc-check plays with `hexicon test` (it now looks for English tests, `The test "`, as well as `name: Scenario`).

What stage 3b showed: tests read well in English, and their failures point at their sentences. That sources had to be read together was found by the first test source, which named the game's things and knew none of them.

## Stage 3c, as sketched

Choices, the last part, as they were sketched for discussion (2026-11-30) before being built; what was built is in [Stage 3c-1, as built](#stage-3c-1-as-built). Its measure would be the guide's *The Gorge*, written in English, playing as `examples/gorge` does, word for word, with its tests passing.

### The Gorge in English

```
The story is "The Gorge".
The story's byline is "An example for the Hexicon guide".
The story's IFID is "5B0E7C2A-91D4-4F38-A6E2-7D3C9B1F0A64".

The Top of the Gorge is a room. "A rope bridge crosses the gorge to the
north, over the river far below."
The player is in the Top of the Gorge.
The leather satchel is a thing. "An old leather satchel, with everything
you own in it." It is also called the old satchel and the bag.
The player carries the leather satchel.

The Rope Bridge is a room north of the Top of the Gorge. "Planks and old
rope, swaying over the river. The far side is north, and the top of the
gorge south."
The Far Side is a room north of the Rope Bridge. "The path climbs on into
the hills. The bridge is south."

The moment "the plank snaps" is "A plank snaps under your foot. You drop
to your knees, clinging to the ropes, and your satchel slides toward the
gap."
It begins the first time the player comes to the Rope Bridge.
The choice "Grab the satchel" leads to "swaying": "You lunge, and catch
the satchel by its strap."
The choice "Hold on to the ropes" ends the moment: "You hold on, and the
satchel tumbles into the river far below. The bridge stops swaying." Now
the satchel is nowhere.
The choice "Shout for help" stays in the moment: "Your voice is lost in
the roar of the river."

The moment "swaying" is "The satchel is safe, but the bridge sways harder."
Its prompt is "Which way? >".
The choice "Crawl on" ends the moment: "You crawl on, plank by plank,
until the bridge holds steady again."
The choice "Crawl back" ends the moment: "You crawl back until the bridge
holds steady again."

The moment "the cheese" is "A boy with a goat is sitting by the path.
'Cheese?' he asks."
It begins the first time the player comes to the Far Side.
It allows commands, and when it ends: "The boy shrugs, and leads the goat
away."
The choice "Buy some cheese" ends the moment: "You buy a lump of cheese,
and the boy grins."
```

About 40 lines, against the language's 92. And its tests:

```
The test "keeping the satchel" is "The plank snaps on the bridge, and the
satchel is saved."
Type "n" to reach the bridge, where the plank snaps: the moment "the plank
snaps" is current.
Type "look" to find nothing but a choice is taken: it says "moment for
choosing".
Type "grab the satchel" to save it: the player has the satchel and the
moment "swaying" is current.
Type "1" to crawl on, which ends it: no moment is current and the player
is in the Rope Bridge.
Type "n" to reach the far side: the player is in the Far Side and the
player has the satchel.
```

### What each becomes

| English | Hexad |
| --- | --- |
| The moment "…" is "…". | a `ChoiceMoment`, named from its name, with its text |
| It begins the first time the player comes to the Rope Bridge. | the room's `afterTravel`, beginning it once (`timesBegun == 0`) |
| (in a rule) the moment "…" begins | `begin()`, as something a rule does: "After pushing the button: the moment "…" begins." |
| Its prompt is "…". | `choicePrompt` |
| It allows commands. | `allowCommands = true` |
| When it ends: "…" | `onEnd()` |
| The choice "…" leads to "…": "…" | a `Choice` in the moment before it, `->` the other moment, and its response |
| … ends the moment: "…" | `->nil` |
| … stays in the moment: "…" | no destination: the moment is shown again |
| What follows the response ("Now the satchel is nowhere.", a score, an ending) | its `effect()`, as a rule's effects are written |
| The choice "…" is offered when …. | `isAvailable`, from the conditions of rules |
| It can be chosen again. | `isOnce = nil` (a choice is offered once by default) |
| It is also chosen by "help". | `words` |
| (in a test) the moment "…" is current; no moment is current | `choiceManager.current` |

A choice belongs to the moment the sentences before it are about, as a test's steps do to their test.

### Small things it needs from the stages before

- "The player carries the leather satchel.": a thing the player starts with (stage 1 has where the player is, not what the player has).
- "The story's byline is "…".": a byline that is not "by" someone, as the Gorge's is.

### What would come after

The rest of the choices extension, a part of its own: a thing's own choices, as actions ("Taking the lamp is a choice: "Take the lamp"." for an `ActionChoice`); choices in a conversation, from what a character is asked about; a room's moment, listing its exits and its things' choices; and games told in choices ("The story is told in choices." for `choiceGame`, "… in choices alone." for `choicesOnly`).

### Questions for the user

1. **Build it in two parts?** Recommended: 3c-1 is moments and their choices, beginning a moment, and testing them, measured on The Gorge; 3c-2 is the rest above, a decision point of its own.
2. **Where a choice goes:** "leads to "…"", "ends the moment", or "stays in the moment", one of them always said (recommended, so that what a choice does is never a default the author has to know), or staying when neither of the others is said, as the language does.
3. **How a moment begins:** "It begins the first time the player comes to …", and "the moment "…" begins" as something any rule does (recommended); or rules alone ("After going to the Rope Bridge for the first time: the moment "…" begins."), which would need rules about going first.

## Stage 3c-1, as built

Decided by the user, 2026-11-30, as recommended: two parts, 3c-1 moments and their choices, measured on The Gorge, and 3c-2 the rest; a choice always says where it goes; a moment begins the first time the player comes to a room, or when a rule says so.

- **The reader** is `crates/hexicon-compiler/src/english/choices.rs`, and it is as sketched: moments, their prompt, commands allowed, what is shown when one ends, and where one begins; choices, where each goes, their response, what each does (a rule's effects), when each is offered, choosing again, and other words. A moment's name in Hexicon is made from its name without an article ("the plank snaps" is `plankSnaps`), which is also what `hexicon test` calls it.
- **From the stages before:** "The player carries the leather satchel.", "The story's byline is "…".", "the moment "…" begins" as what a rule does, and "the moment "…" is current" and "no moment is current" as what a test checks.
- **Tests:** the reader's own; and The Gorge in English (`docs/guide/examples/gorge-english`), with its test in English, which plays as the guide's Gorge does, word for word (doc-check checks it), and whose test passes, with the same report of what the scenarios did not choose.

What stage 3c-1 showed: a choice game's moments read in English as the sketch did, and the language's 92 lines are 47. What is left is 3c-2: things' choices as actions, choices in a conversation, a room's moment, and games told in choices.

## Stage 3c-2, as built

Decided by the user, 2026-11-30: go ahead.

- **A story told in choices:** "The story is told in choices." (`choiceGame`) and "… in choices alone." (`choicesOnly`), as details of the story, which another source can say: the English Locked House by choices alone is the English Locked House's source and one more, of that one sentence, read together from two folders.
- **A room's moment:** "The choice "Listen at the stairs" is in the Hall: "…"." makes the room's `RoomMoment` (named for the room: `hallMoment`) the first time one is said, and a choice in it that stays, written and added to as a moment's are.
- **Commands offered as choices:** "Taking the lamp is a choice in the Hall: "Take the lamp"." is an `ActionChoice` in the room's moment, its action and its objects; and without a room ("Lighting the lamp is a choice: "Light the lamp".") it is the thing's own, in the thing, offered wherever it can be acted on. The actions are those of rules, and for two things unlocking and locking with, putting in and on, and giving and showing to.
- **From the stages before:** "Said goodbye to, the keeper says: "…"" (a `ByeTopic`), and a thing can be `lightable`.
- **Tests:** the reader's own; and The Locked House in English (`docs/guide/examples/house-english`), with its test in English, which plays as the guide's does, word for word, with the same report of what its test did not choose; and The Locked House by choices alone (`house-only-english`), as the guide's, in plain text and in the document a rich display makes.

What stage 3c-2 showed: a game told in choices, with a world under it, reads in English, and the parts of the choices extension that Hexad does for itself (a room's ways out, a conversation's topics) need no sentences at all. What is not in English: a choice's `autoName` (whether a topic is suggested) and a moment's choices made while the game is played; both need the language (a topic entry written in Hexicon, with its `autoName`).
