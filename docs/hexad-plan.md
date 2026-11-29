# Hexad Library Plan

Status: draft for discussion, 2026-11-23; brought up to date after the break, 2026-11-25

## Goal

Hexad is the library for Hexicon games. It takes what adv3 and adv3Lite each do best, and it is written in Hexicon's own language as that language arrives ([language-plan.md](language-plan.md)).

Hexad is Hexicon's one library. It began as a fork of adv3Lite (milestone 1), and since the break with TADS 3 (language plan, "Retiring TADS 3") it is changed freely: no TADS 3 game builds on Hexicon, so there is no compatibility to keep. Games for Hexicon are written, or rewritten, on Hexad.

## Where it came from

The two libraries Hexad was drawn from, as a reference for what to bring from each.

| | adv3 | adv3Lite |
|---|---|---|
| Version in the corpus | 3.1.3 | 2.2.3.2 |
| Size, library and English | about 98,500 lines | about 83,700 lines, plus 30 extensions |
| How it is included | All of it | 41 core modules, any of which can be left out, and cut-down sets (`adv3Liter`, `adv3Litest`) |

What each does better:

| Area | adv3 | adv3Lite |
|---|---|---|
| Senses | A full model: sight, sound, smell, and touch through containers, materials, and connectors, with distance and light for each sense | Sight and light. `senseRegion` lets one room see or hear another, and the `sensory` extension makes sounds and smells into objects |
| Containment | Nesting of any depth, nested rooms, and postures | One object can be in, on, under, and behind at once (`contType`, `remapIn` and the rest). Postures are an extension |
| Doing an action | verify, check, action, and report, with ranked verify results | The same, plus `Doer`s, which replace or redirect a command by rules, and the `rules` extension |
| Conversation | `ActorState`, `ConvNode`, `TopicEntry`, and `AgendaItem` | Those, carried over and extended, plus facts, beliefs, and thoughts |
| Story structure | Events and daemons | Those, plus `Scene`s and `Region`s, and the `relations` extension |
| Messages | Message objects (`playerActionMessages`, `libMessages`) | A message for each id (`DMsg`, `BMsg`), which a game overrides by id (`CustomMessages`). This suits translation |

In short, adv3 simulates more deeply, and adv3Lite is easier to write for and more modular. A library that combines them wants adv3Lite's shape, with adv3's depth available where a game asks for it.

## Approach

**Decided: start from adv3Lite, and bring adv3's depth back as optional modules.** The reasons, as they were weighed:

- adv3Lite is already a combination, built from adv3 and Mercury. It kept adv3's way of doing actions and conversation and made the world model simpler.
- It is modular already, so adding modules extends a design that exists rather than imposing one.
- It can be used as Hexad's start: permission is given for this project.
- It has a test corpus from the first day. Hexad begins as adv3Lite, so Airport and the ten exercises in adv3Lite's manual play the same on it, and every later change is checked by their still playing the same.

The alternatives:

- **Start from adv3 and make it smaller.** adv3's sense model runs through `Thing`, `Actor`, travel, the lister, and the resolver. It cannot be made optional without rewriting all of them, which is option three with a worse starting point.
- **Write a new library in Hexicon's language.** It could be cleaner, but there would be no games to check it against for a long time. Better for later parts than for the base.

The hard part is adv3's sense model. Making sound, smell, and touch pass through containers and connectors means changing how scope is computed, and adv3Lite computes scope its own way. That module needs its own design when the time comes. Nested rooms and postures are simpler, because adv3Lite's `postures` extension is a start on them.

## Compatibility

None is owed (2026-11-24). Hexicon builds no TADS 3 game, and the converter is gone. Hexad's tests are its own: the games in the playground's `game-tests`, played by `tools/game-check.py`, which began as adv3Lite's manual exercises and now move with Hexad. A change to Hexad that a game uses updates the game in the same change, and a change meant to alter what a game shows is accepted by recording its new transcript.

## Decided (2026-11-23)

- **Hexad starts from adv3Lite.**
- **Hexad lives in this repository, in `lib/hexad`, as the built-in library.** The language and the library change together: a language change and Hexad's adoption of it go in one commit and are tested together, much as Rust ships its standard library. `lib/hexad` has its own `hexicon.toml`, so that it could move to a repository of its own later if that is ever wanted.
- **Hexad uses no TADS names.** As Hexicon names for the built-in functions arrive (language plan, change 0), Hexad moves to them.
- **Hexicon has one library (2026-11-24).** TADS had two, adv3 and adv3Lite, and authors having to choose between them (adv3Lite being not much lighter) cost TADS a great deal of momentum. So Hexad is the only library Hexicon ships or documents. adv3 is never offered as a second choice, even converted. A converted adv3 may be kept outside the repository, to build adv3 games as tests and to read when porting a feature. What Hexad takes from adv3 becomes Hexad's own, with the same classes and the same guide, switched on by an author at most, and never a second tier. Hexad's design decisions come first and say what to take.

## Hexad's words

Decided, 2026-11-25: all of the below, `now` included. [vocabulary.md](vocabulary.md) renamed what is built into Hexicon; these are the library's own. The same cost applies (vocabulary.md, section 3): a name a library defines is taken for the whole program, so a short noun is a poor name for anything Hexad defines globally, and a macro is worse, because it replaces the word everywhere, a property or local of that name included.

### The current turn's values: the `g` macros

`gActor`, `gDobj`, `gIobj`, `gAction`, `gCommand`, `gPlayerChar`, `gLocation`, `gRoom`, `gTopic`, and about 50 more (962 uses of the commonest four). Each is a macro for a property of `libGlobal` or of the current action: `gActor` is `libGlobal.curActor`, `gDobj` is `gAction.curDobj`.

They cannot become plain words. `actor` is used 1,480 times in Hexad as a property and a local, `player` 994, `action` 1,690, `dobj` 854; a macro called `actor` would rewrite all of them. The choices:

| | Looks like | Takes |
|---|---|---|
| **A. Keep the `g` names** | `gActor`, `gDobj` | nothing new; `g` is a convention to explain once ("g for the current turn's") |
| **B. One object for the current turn** | `now.actor`, `now.dobj`, `now.room` | one name: `now`, `turn`, or `current`. None is used in Hexad or the game tests outside strings, but a game could want `current` (Exercise 23 has a river with one) |
| **C. Both, for a while** | either | against "no aliases" (vocabulary.md) |

Decided: **B**, named `now`, with its properties forwarding to where the values live now. It reads as English, it is how other languages expose such state, and it takes one name instead of fifty. The cost is the 962 and more uses, mechanical, and a property call where a macro expanded inline, which the VM's lookup cache makes cheap.

Done (2026-11-25). `now` is an object in `misc.hxn`, after `libGlobal`, and the 60 macro definitions are gone from `hexad.h`:

- **Values** are properties: `now.actor`, `now.action`, `now.command`, `now.dobj`, `now.iobj`, `now.aobj` (also for `gAcc`), `now.literal`, `now.number`, `now.player`, `now.location`, `now.room`, `now.actorRoom`, `now.turns`, `now.topic`, `now.topicText`, `now.topicMatch`, `now.lastAction`, `now.lastCommand`, `now.lastTopic`, `now.lastFact`, `now.verifyDobj`, `now.verifyIobj`, `now.tentativeDobj`, `now.tentativeIobj`, `now.verifyList`, `now.actionList`, `now.actionListStr`, `now.actionListObj`, `now.verbWord`, `now.verbPhrase`, `now.commandTokens` (was `gCommandToks`), and `now.outputStream` (was `gOutStream`).
- **Macros with arguments** are methods: `now.actionIs(Take)`, `now.actionIn(Take, Drop)`, `now.travelActionIs(northDir)`, `now.tentativeDobjIn(lst)`, `now.tokensInclude(tok)`, `now.revealed(key)`, `now.reveal(key)`, `now.unreveal(key)`, `now.known(obj)`, `now.setKnown(obj)`, `now.setSeen(obj)`, `now.fact(tag)`, and `now.factDesc(tag)`. `gTravelActionIs(north)` pasted `Dir` onto its argument, which a method cannot, so `now.travelActionIs` takes the direction itself.
- **What the library assigns** it assigns where the value lives: `gAction = cmd.action` is now `libGlobal.curAction = cmd.action`, and `gDobj = obj` is `now.action.curDobj = obj`.
- **Not turn values, so not on `now`:** `gLibMessages`, `gExitLister`, `gHintManager`, and `gExtraHintManager` pointed at library objects that may be left out; code reads `libGlobal.libMessageObj` and the rest. (`exitLister` and the hint managers are already the objects' own names.) `gInformed`, `gStance`, and `gMood` called `getActor`, which is a method of the object they were used in (a topic entry, an agenda item), not a global, so they could not move to `now`; their uses are written out (`getActor.informedAbout(key)`, `getActor().stance`). `gStanceIs`, `gStanceIn`, `gMoodIs`, `gMoodIn`, `gSetStance`, and `gSetMood` did the same and pasted words, and nothing used them; they are gone, and `aStanceIs` and the other macros that name their actor remain.
- **`gMessageParams` stays a macro**, as `messageParams(obj, cont)`, because it makes the parameters' names from its arguments' names.
- **Templates take `@now.player`** (language change, 2026-11-25): after a template value's operator (`@`, `+`, `->`), a value's properties can follow it by name without parentheses, as a macro in parentheses could before. Nothing else can follow, so a list after it is a template value of its own. `tests/programs/hand/templates.hxn` has a case; Airport's `TellTopic @now.player` is another.

Every game plays the same.

### Messages: `DMsg` and `BMsg`

`DMsg(take, 'Taken. ')` shows a message by its id, and `BMsg(...)` gives it as a string; a game replaces a message by its id (802 uses). The macro gives the bare id (`take`, not `'take'`), so the form is worth keeping, under clearer names. Done (2026-11-25): `showMsg(id, text)` and `msgText(id, text)`.

### `Doer`

A rule that replaces or redirects a command (`Doer 'take Thing'`, 69 uses). `Rule` is taken by the `rules` extension's class. Done (2026-11-25): `CommandRule`, with its family (`CommandRuleCmd`, `CommandRuleParser`, `execCommandRule`, `findCommandRules`, and the rest) and its source, `commandRule.hxn`. The debugging option that shows which rule ran is `DEBUG RULES`, was `DEBUG DOERS`; a game's own debug output says "[Executing CommandRule; ...]".

### Kept

- `dobj`, `iobj`, `aobj`: the parser's words for a command's objects, and now the language's for handlers (`dobj Take { ... }`). The guide teaches them.
- `verify`, `check`, `action`, `report`: the four stages of an action, already plain.
- `Thing`, `Room`, `Door`, `Actor` and the rest of the world model.

### Later

- Hexad's own `get` methods (`getOutermostRoom`, `getPlayerChar`), by section 3's rule and the namespace check. Decided (2026-11-25): **they keep `get`.** Hexad defines 109 of them, used 801 times. Without `get`, 46 would take a name already in use, mostly with another meaning: `getActor` would be `actor`, used 809 times as a property and a local; `getDestination` would be `destination`; `getText`, `text`; `getKey`, `key`. Class by class, as section 3 of vocabulary.md does it, every class an author works with keeps `get` because one of its names is taken: `Thing` (11 methods, `getOutermostRoom` among them), `Room`, `Action`, the travel connectors, and the topic and conversation classes. The 33 classes that could drop it hold the library's own plumbing (`getResErr`, `getOutOfNested`, `getRemoteSmellList`, `getXML`), which authors do not call; renaming those alone would leave `outOfNested()` beside `getOutermostRoom()`, a library in two styles for no gain to authors. The `now` object covers the values authors read most.
- The banner classes as panes, to match `paneCreate`. Done (2026-11-25): `BannerWindow` is `Pane`, and `BannerUIWindow`, `BannerOutputStream`, `CustomBannerWindow` (the `customPane` extension), and `WebBannerWin` are `PaneUI`, `PaneOutputStream`, `CustomPane`, and `WebPane`; `statuslineBanner` is `statuslinePane`, and the methods follow (`showPane`, `removePane`, `writeToPane`, `paneArgs`). The sources are `pane.hxn` and `extensions/customPane.hxn`, and the system's `SysInfoBanners` is `SysInfoPanes`. The `<banner>` tags in the text a game prints are markup, and keep their name, as does `vmBanner`, which is the VM's start-up line, not a window. The VM, the host interface (`PaneSpec`, `PaneInfo`, `pane_create`), the terminal, the WebAssembly crate, and the web page (`game.panes()`, `.pane`) followed the same day.

## Writing games on Hexad

Games written for Hexicon from the start show what an author meets, which the converted exercises cannot. Each goes in the playground's `game-tests`, with a script, so that `tools/game-check.py` plays it from then on. The plan, decided 2026-11-25: Cloak of Darkness first, as a check of the authoring experience; then Ruins (2,233 lines, written for adv3), the first port from adv3, to list concretely what Hexad lacks; then Square Circle (16,620 lines, adv3), as the real probe.

### Cloak of Darkness (2026-11-25)

The standard small game, written fresh in about 150 lines: three rooms, a cloak that darkens the bar, a hook, and a message in the sawdust that blundering in the dark tramples. It uses `import hexad;`, a `verb ... for` rule (HANG), `dobj` handlers, `now`, two `Achievement`s, and a room's `roomBeforeAction` and `cannotGoThatWayInDark`. Its script plays to the losing end, restarts, and plays to the winning one. What it found:

- **A game could not have an object called `message`.** Hexad's function `message()`, which `showMsg` calls, took the name, and in this game it is the obvious one. Fixed the same day (below): the function is `showMessage`, beside `buildMessage`, and the game's object is `message`.
- **A `verb ... for` rule reports in the other action's words.** HANG CLOAK ON HOOK says "You put the cloak on the small brass hook." The rule's `verbPhrase` is used where the parser asks a question, but the report is `PutOn`'s. A game that cares gives the hook its own report.
- **Refusing to leave something belongs in `verify()`, not `check()`.** Refused in `check()`, DROP CLOAK first took the cloak off ("first taking off the cloak") and then refused. This is how Hexad works, and the guide should say so where it introduces the stages.
- **In the dark, a command that names an object fails before the room hears of it** ("You see no sawdust here"), because nothing is in scope; only commands without objects (JUMP) reach `roomBeforeAction`. That is right for Hexad, but a game whose darkness punishes every action has to know it.
- What worked without trouble: the templates, `now.actionIn(Travel, Look, Inventory)`, a double-quoted string as an exit (`north = "..."`), the room's `isLit` as an expression, `Achievement`s adding up the maximum score themselves, and `endStory` with a string.

### Exercise 23 (2026-11-25)

The last exercise of adv3Lite's manual, *An Eventful Walk* (1,531 lines), and the only game test that reaches Hexad's scenes, hint system, and menus, its kinds of event list (`StopEventList`, `SyncEventList`, `ShuffledEventList`, `RandomEventList`, `CyclicEventList`, `ExternalEventList`), `CommandRule`s, and `State`s. It had never run since it was converted: its build lost the define its menu needs (see the runtime errors, above). Its script is now 60 entries: it explores, opens the hints at the start and again once the dark cave has opened a new goal, finds the branch, lights it at the bonfire, fetches the bucket, brings down the rockfall (which starts the second scene and changes the man's state, and his complaints cycle), fills the bucket, puts out the fire, and wins with 10 of 10. All of that works on Hexad as it is. What it found:

- **A connector with no destination is now taken as no exit at all.** adv3Lite added `nilBlocksTravel`, true by default, after the manual's exercises were written; this one has three connectors that exist only to play an event list or end the game (the fallen tree to the west, the river to the north, the way back to the car), and each said "You can't go that way" until it was given `nilBlocksTravel = nil`. That is the exercise's to change, since a connector whose destination is worked out and comes to nothing should block; but nothing tells an author who meets it, and the guide should say so where it shows a connector with an event list. Done (2026-11-25): "Things and Rooms" shows one, the attic's window, with `nilBlocksTravel = nil` and why.
- **The menus work in a plain terminal**, as numbered lists that take typed answers. A script for `game-check` gives their answers as key events (`<key>1`, `<key>[space]`, `<key>q`), since a menu reads keys, not lines.
- **Two things with the same name are offered as they are named:** "Which do you mean, (1) the cave entrance or (2) the cave entrance?", for the room outside the cave, whose name in the exercise is "the cave entrance", and the cave mouth. The exercise's naming, but a room and a thing in it should not tie. Done (2026-11-25): a `Room` starts with a `vocabLikelihood` of -10, so the parser picks the thing. Three other transcripts had the same question and now pick the thing too: Airport's ticket counter and security guard (not the ticket area or the security gate), Exercise 11's trunk (not the top of the tree), and Exercise 19's front door (not the front drive).
- The exercise's own slips are left as they are: `missinqQ` for `missingQ` (which the compiler reports), and a description that ends without a space before what follows it ("full of water.In the bucket").

### Square Circle (begun 2026-11-25)

Eric Eve's 2004 game, written for adv3: 16,620 lines in eleven files, the prison and the fields (7,520), five characters (about 5,000), a file of verbs of its own (2,475), the hints, the books, and `DupDobj.t`. It is the third rung, and the real probe of what Hexad lacks. **Its licence allows changing the source for one's own use but not distributing a changed version**, so the port lives in the private playground (`game-tests/squarecircle`) and never in this repository; only what it finds is recorded here.

It uses 148 of adv3's classes. Hexad has 96 of them by name (seven in extensions: `roomparts`, `postures`, `sensory`, `footnote`). Of the other 52, most do the same thing another way, as Ruins found (`Readable`, `Openable`, `LockableWithKey`, `DarkRoom`, `TravelPushable`, the connectors, `Person`, the conversation states and suggested topics). The rest are the gaps to weigh: senses across rooms (`DistanceConnector`, `Occluder`), `MultiInstance`, `PresentLater`, a character who goes with the player (`AccompanyingState`), containers of several parts (`ComplexContainer`, `ComplexComponent`), `PushTravelBarrier`, `RestrictedContainer`, `StretchyContainer`, `AutoClosingDoor`, `PermanentAttachment`, and `FakeConnector`. The code is mostly mechanical now: 300 `dobjFor` handlers, 56 `VerbRule`s, and about 200 uses of the `g` macros.

**The standard is the original.** The playground keeps the image Eric Eve released (`games/SquareCircle.t3`, version 1.2) and the `hexicon` built before the break with TADS 3, which plays it. His walkthrough (`SCWalkThru.txt`), made an event script of 179 entries, plays the original to a win with 19 of 20 points, repeatably (`--norand`; the game reads no clock), and its transcript, `reference.out`, is what the port is compared with. The walkthrough was written for an earlier release: this one's hermit asks who you are before he will talk about anything else, so the script answers "no idea". The point it misses is for reading the statement the man in the white coat wants signed, and he appears only when the player is caught; a second script, in which the player is caught, will cover him and the rest of the routes that fail. The comparison is of the story's text: where adv3 and Hexad word a library message differently ("Obvious exits lead..." against "From here you could go..."), the difference is the library's and is noted as such.

The chunks: (1) the reference, done; (2) the world, the prison and the fields with the books, the verbs, and `DupDobj`, playable without the characters, done; (3) the five characters and their conversation; (4) the hints, the second script, and the comparison with the reference; (5) the findings, and with them the answer to what Hexad should take from adv3.

**The world (chunk 2, 2026-11-25).** The prison, the fields and the books (8,300 lines of adv3) are made by a converter for what is mechanical (vocabulary, handlers, the `g` macros, message parameters, adv3's names for Hexad's properties, room parts, `MultiInstance`) and then about 210 changes by hand, kept as patches, so that the port can be rebuilt from the original as the converter learns; the verbs (2,500 lines, mostly adv3's grammar machinery) are rewritten by hand. A file of adv3's classes built on Hexad's (`Hidden`, `Readable`, `OutOfReach`, `PresentLater`, `AutoClosingDoor`, `NoTravelMessage`, and the rest) covers what the game uses of adv3 that Hexad does another way, and empty stand-ins take the characters' places. The walkthrough plays through the world to the guardian, where every difference from the reference is Hexad's wording or order ("In the small bookcase you see..." for "The small bookcase contains...", "Unlocked." against "You unlock the drawer with the small brass key."); past him, without the characters, it plays on through the courtyard, the alley, the fields and the forest with no runtime error and 8 of the world's points. What it found:

- **A stack overflow said only "VM Error: stack overflow"**, not where: reporting it built a stack trace of thousands of levels, which overflowed again. The trace of an overflow now keeps the 40 innermost and 40 outermost levels, the error is reported like any other (`--> file:line`), and a run of levels on one line is shown once, as "(the same, again and again)". `HEXICON_TRACE_ERRORS` also gives the source line now.
- **An object defined on a MultiLoc object was in all of that object's rooms.** adv3 makes a room's own floor so (`alleyGround: defaultGround`); on Hexad it took `defaultGround`'s worked-out list of rooms for its own. Two floors in a room made the room's contents contain themselves (a floor's contents are its room's), and the sensory extension, which gathers a room's contents every turn, overflowed in a third of the rooms. Hexad now notes every MultiLoc's declared locations before it works any out.
- **Opening something said so twice** when the thing's own `makeOpen` described the opening: the opening lister added "You open the large steel panel." when nothing in it was worth listing. It now leaves that to Open's report, which says the same when nothing else has been said.
- **Hexad's macro `stop`** (for its rules) takes the name from any method, as `exit` does: the game's siren had a `stop()`.
- **A TravelBarrier's `canTravelerPass` is called with two arguments**, and adv3's took one; `explainTravelBarrier` was made to fit its declaration (Ruins), but `canTravelerPass` was not.
- **Weak words work** in Hexad's vocabulary, written `(word)` as in adv3; Ruins said Hexad had none.
- **adv3 shows a sound or smell only when listened for**, unless it says otherwise; Hexad's sensory extension announces each on the first turn. And a room's description says "You are on the bed." where adv3 says it only in the heading (`pcListedInLook`). The port sets both as adv3 has them.
- Still to do: senses across rooms (adv3's `DistanceConnector` and `Occluder`, seeing the courtyard from the roofs), marked in the port; Hexad's `SenseRegion` is the candidate.

**The characters (chunk 3, 2026-11-25).** The guardian, the hermit, the receptionist, the man in the white coat, and the pig (4,900 lines of adv3) go through the same converter and patches as the world, and adv3's conversation is built on Hexad's in a file of its own (about 360 lines): the ready and in-conversation states, `SpecialTopic` (as a `SayTopic` that its keywords turn into), the suggested topics, `HermitActorState`, a character who goes with the player (`AccompanyingState`), and a conversation a character starts at a node. adv3's senses across rooms are ported too: each `DistanceConnector` is a `SenseRegion` of its two rooms, and an `Occluder`'s `occludeObj` is asked by `isVisibleFrom`. The walkthrough now plays to the win, 19 of 20 points as on the original, with no runtime error; 130 of its 181 responses are the reference's word for word, and the other 51 differ only in Hexad's wording or order. What it found:

- **Suggested topics came out in a scrambled order** ("You could refuse to answer or tell him you don't know"). The lister sorts by `listOrder`, the same for all of them, and the sort, which is the reference VM's quicksort on purpose, does not keep the order among equals. The suggestion lister now keeps the order the topics were defined in among equals. Hexad's contents listers sort the same way (eleven places), so "a dark blue book, a green book, and a red book" where adv3 lists them as defined; fixing them reorders every game's transcript, and is left for chunk 5.
- **From afar, a character's things were listed** ("In the black holster is a machine-pistol."): after a remote thing's special description, Hexad listed the contents of its contents, which skipped the check that keeps an actor's inventory out. It now lists the thing itself, as the local listing does.
- **"Okay, You're no longer wearing..."**: Hexad's message had `{I}` mid-sentence.
- **A verb ending after an embedded expression loses its subject.** `"{I} <<stat ? nil : 'un'>>screw{s/d}"` gave "You unscrews": the string reaches the output in pieces, and Hexad works out each piece's parameters on their own, so the ending has no subject and takes the third person. adv3's message builder remembers the last subject across pieces. (A tag split the same way, `"<.convnode <<key>>>"`, failed too, but that string was the port's own: adv3 also filters output piece by piece, and the game never splits a tag.)
- **Where adv3's characters behave differently**, the port follows adv3, and each is a question for chunk 5: a state's topics come before the character's in Hexad (so a state's default answer beat the hermit's own topics), where adv3 weighs them together; Hexad skips a character's agenda and script on a turn it is talked to, and runs a state's script only where the player can see it, where adv3 runs both (the pig finishes his meal out of sight); Hexad says goodbye whenever the player walks off, adv3 only for a character in conversation; in adv3 a character's entering an in-conversation state is being in conversation, while Hexad goes by the player's interlocutor; and a character told to go through a door goes without a word, since only `Actor.travelVia` says it leaves.
- **Smaller differences**: Hexad's `{s}` and `{es}` are a noun's plural endings, adv3's a verb's; `isOpen` is true in Hexad for anything that cannot be opened, in adv3 only for a container; adv3 marks a thing described when it is read and its text is its description; and a `location` given by an expression (`trough.remapIn`) is not added to that thing's contents, where Hexad's way is `subLocation`.
- **The wording that differs** is listed in the port's notes: chiefly the contents ("In the trough you see..." for "The trough contains..."), an implicit take that does not say where from, a closed container's examination that does not say it is closed, "You put the document in the envelope." for "Done.", and the punctuation of suggestions.

**The hints, the failing routes, and the comparison (chunk 4, 2026-11-25).** The hints (30 goals) go onto Hexad's hint system as they are, but for the name of one condition (adv3's `openWhenDescribed` is Hexad's `openWhenExamined`), and the menu opens the same goals at the same moments as the original's. Three more scripts, each recorded from the original, cover what the walkthrough does not: walking out of the gates once released, being caught by the man in the white coat, reading his statement (the point the walkthrough misses), refusing, and waking in the cell; opening the blue door with the alarm on and answering no; and signing, which ends the game. `tools/game-check.py` now plays every script a game has (`walk-NAME.txt` beside `walk.txt`, checked as `game/NAME`). With the library's known phrasings put into one form on both sides, every remaining difference in the four scripts is the library's, none the story's: 166 of the walkthrough's 181 responses match, and the rest are paragraph order, several objects reported together, travel seen from afar, and the like. The turn count is one more in each, from one command: adv3 counted no time for the turn on which it made the guardian walk off. What it found:

- **An implicit action carried out by an action's notifications was never announced** when the action shows its result as it acts. The cell stands the player up first for READ NOTE (`tryImplicitAction(Stand)` in its `roomBeforeAction`): adv3 said "(first standing up)", Hexad nothing, since it shows implicit actions with an action's report and Read and Examine have none. They are now shown once the notifications are done.
- **A topic could only be something already seen or known.** The man in the white coat comes out of his hut holding the statement after the room was described, so it had never been seen: asking him for it got his default answer, and the topic was not suggested. Anything the player can see now can be a topic, and suggested.
- `hexad-fixes` checks both.
- **To weigh**: Hexad does not show an implicit IAction's own text (it is how the default "Okay, you're now standing." is hidden), so a game's own message for one is lost; `discover` stores `isHidden`, so a hidden thing's own rule for being hidden stops working once it is found; and a suggestion list with a topic that has no name says "Among other things", where adv3 counted only its suggested topics.

**What Hexad should take from adv3 (chunk 5, 2026-11-25).** The answer the port gives is: little of adv3's machinery, and a short list of its behavior. The port is 13,650 lines on Hexad from 17,260 of adv3, made by a converter of 51 rules and 238 changes by hand, with two files of adv3's ways on Hexad's: 311 lines for the world (`Hidden`, `Readable`, `PresentLater`, `AutoClosingDoor`, the Occluder) and 368 for the conversation (the ready and in-conversation states, `SpecialTopic`, the suggested topics, `AccompanyingState`). Every one of adv3's 148 classes the game uses was met with Hexad's own or a few lines on them; nothing needed a new mechanism in Hexad, and the senses across rooms, the gap Ruins and chunk 2 feared, are Hexad's `SenseRegion` taken two rooms at a time. Those two files stay in the port: Hexad is the only library, and adv3's classes are not offered to authors. What adv3 does better is in the behavior of things Hexad already has, and each of those below is a change to Hexad that every game would see.

Fixed as the port went (chunks 2 to 4): a stack overflow reported where it happened; a floor defined on a MultiLoc in its own room only; opening not reported twice; suggested topics in the order they were defined; a remote character's belongings not listed; the doff message's capital; implicit actions done by notifications announced; and anything in view a possible topic.

Proposed, for a decision each (they change transcripts, so each would be made with its games re-recorded):

| | What adv3 does | What Hexad does now | Proposal |
|---|---|---|---|
| 1 | Lists things with the same `listOrder` in a steady order, that of its contents lists (the order the objects are numbered in, which is not quite the order of the source) | Lists them in the order its unstable sort leaves them ("a dark blue book, a green book, and a red book") | **Take it**, and go one better: break ties by order of definition in the contents listers and the suggestion lister |
| 2 | Says that a character it moves by a command (`nestedActorAction(npc, GoThrough, door)`) leaves, as for any travel | Says so only for `Actor.travelVia`; a commanded GoThrough or Go moves the character without a word | **Take it**: announce the travel of a character the player can see, however it was started |
| 3 | A topic's default answer yields to a real topic, wherever each is defined | A state's topics come first, so a state's `DefaultAskTopic` answers a question the character's own `AskTopic` matches | **Take it**: compare the state's best match and the character's, and let a default win only when nothing else matches |
| 4 | Remembers the last subject across the pieces of a string, so a verb ending after an embedded expression agrees with it | Each piece starts afresh: "You unscrews" | **Take it, carefully**: keep the subject of the last piece while one double-quoted string is being shown (the compiler knows where a string's pieces begin and end) |
| 5 | Examining a closed container says "It's closed." | Says nothing of it | **Take it**: the player otherwise cannot tell |
| 6 | "(You could say yes or no.)" | "(You could say yes; or say no)": yes and no are sections of their own | **Take it**: list yes and no as one section |
| 7 | An implicit take says where from: "(first taking the document from the envelope)" | "(first taking the document)" | Worth having when the thing was not directly in the room; a smaller change |
| 8 | Runs a character's agenda and its state's script on a turn it is talked to, and out of the player's sight (silently) | Skips both on a turn it is talked to, and runs a state's script only where the player can see | **Keep Hexad's**, and say so in the guide: a script that changes the world (the pig finishing his meal) belongs in a daemon or an agenda item, not a fidget list |
| 9 | Says goodbye on walking off only for a character in an in-conversation state | Says goodbye whenever the player walks off from the current interlocutor | **Keep Hexad's**: it has no separate in-conversation states |
| 10 | Shows an implicit action's own text | Shows only its announcement (how "Okay, you're now standing." is hidden) | **Keep Hexad's**; a game says its own text for an implicit action where it calls it, as the port's cell does |
| 11 | `isOpen` only for containers; `{s}` a verb ending; `described` for examined; `location = x.subContainer` | `isOpen` for anything that cannot be opened; `{s}` a plural ending; `examined`; `subLocation = &remapIn` | **Keep Hexad's**: these are its names and ways, and a port meets them once |

The library's wording otherwise ("In the trough you see..." for "The trough contains...", "Done." against "You put the document in the envelope.", the score's sentence) is Hexad's choice, and stays.

**Done, 2026-11-25: proposals 2 and 3.** Travel started by a command (GO THROUGH, CLIMB, ENTER, GO BACK, and the rest) now goes through `travelOnCommand(conn, actor)`, which sends a character other than the player by `Actor.travelVia`, so that its leaving and arriving are reported where the player can see them, as travel by a direction already was. And when an actor's state has only a default answer, a topic of the actor's own that matches is used instead. The port's two workarounds are gone and it plays as before; `hexad-fixes` checks both (the courier sent off through an archway, and his own topic about the letter against his state's default). A Passage still reports a character's leaving as "leaves the area", where a Door says "leaves through the door": a smaller matter, not changed.

**Done, 2026-11-26: proposals 1, 5 and 6, and the Passage.** The listers sort through `sortInOrder`, which keeps things with the same `listOrder` in the order the source defines them (their `sourceTextOrder`, counted within each file), and anything not defined in the source in the order it already had: "a sprig of lavender, an apple, a scarf, and a candle", as the attic's source has them, where the sort had left "a candle, a sprig of lavender, an apple, and a scarf". This is not quite adv3's order, which is that of the objects' numbers: Square Circle's round room now describes its globe before its table, as its source does, and adv3 the other way round; but the walkthrough matches the reference in three more places. Examining something openable and closed says so ("It's closed."), unless its `closedStatusReportable` is nil; Exercise 21's window, whose description says it, sets that. Yes and no are suggested together ("say yes or no"), except when suggestions are numbered or links. And a Passage reports a character leaving through it as a Door does. Every changed response in the 18 transcripts and the guide's examples was checked to be one of these and nothing else, and the guide says what the order and the closed status are.

**Done, 2026-11-26: proposals 4 and 7.** A verb ending just after an embedded expression agrees with the subject before it: "{I} <<stat ? '' : 'un'>>screw{s/d}" gives "You unscrew", not "You unscrews". Each piece of such a string is worked out on its own, so the message processor now remembers the last subject a piece named, until a sentence ends within the same command, and gives it to a piece that starts in the middle of a word (`screw{s/d}`) or with a verb ending (`{s/d}` after `<<gVerbName>>`); a piece that starts anything else starts with no subject, as before, so "{I} see that <<box.theName>> {is} broken" is not made "am". On the way it found that a piece starting with a verb ending, as in "{I} <<verb>>{s/d}", hung the game: the rewriting of `verb{s/d}` looked for a verb before the start of the text and never moved on. It now gives the ending alone, and no longer drops the first letter of a verb at the very start. And an implicit take of something the player already carries inside something else says where from, as adv3 does: "(first taking the document from the square white envelope)". The port's three workarounds for the verb endings are gone; Square Circle's walkthrough matches the reference in 141 of its 181 responses. `hexad-fixes` checks all three (AWAKEN, YAWN, and the glove in the satchel).

**Done, 2026-11-26: two leftovers.** Things from two files in one place are listed in the order of the build's files, then of their definitions in each: every file that imports Hexad has its objects' `sourceTextGroup` (Hexad's header turns the groups on), and `sortInOrder` now compares that first, as Hexad's command rules already did. Before, a thing defined early in a later file came before one defined late in an earlier file. `hexad-fixes` checks it with a second source. And a list of suggestions after a response ends with a full stop, as adv3's did: "(You could say yes or no.)". What still differs from adv3's is its comma before the last "or", even between two ("tell him you don't know, or refuse to answer"), which Hexad leaves out.

### The names a game cannot have (2026-11-25)

Cloak's `message` led to a survey: a game on Hexad defining an object for each of 288 common nouns of interactive fiction (`key`, `door`, `lamp`, `sign`, `rope`, `room`, `table`, and the rest), each in a build of its own. 21 were refused, because a name belongs to one thing in the whole program, its libraries included, and a property's name counts:

| What has the name | Names | |
|---|---|---|
| A Hexad function | `message` | freed: the function is now `showMessage` |
| `now`'s properties | `room`, `player`, `topic`, `fact` | kept. They were free before `now` (checked by building against Hexad as it was), and are its plainest names; a game's player is `me` by custom, and its rooms have names of their own |
| A Hexad macro | `exit` (as in `exit;`) | kept: the idiom is common. An object named `exit` expands the macro, and the message is about `throw`, which is confusing. (Since 2026-11-26 the message says that `exit` is a macro, and what it stands for.) |
| Built-in methods | `match` (`String`), `car` (`List`) | kept |
| Hexad's properties for long | `actor`, `person`, `score`, `count`, `title`, `direction`, `matches` | kept: renaming them is not worth it. (Of these, `count` and `matches` were renamed after all on 2026-11-26, as `suggestionCount` and `npMatches`: see the survey of every name, under Hollin Cutting.) |
| Directions | `north`, `south`, `east`, `west`, `up`, `down` | kept: they are how exits are written |

(A source file's name, as opposed to an object's, is a game's own since 2026-11-28: a game can have a `status.hxn` though Hexad has one; see the language plan, "Source files as they are".) The other 267 are free. And the message now says what has the name, with a note on why: `"room" is already the name of a property, so it cannot also name an object`, where before it said "something else". Only a change to the language, in which an object's name and a property's do not share one namespace, would free the rest (vocabulary.md, section 3).

### The Tide Mill (2026-11-26)

The first game written for Hexad rather than ported to it, from the guide alone, to find what writing one is like: what the guide leaves out, what players type that Hexad does not understand, and what Hexad does that it should not. Ada, who keeps a tide mill, has broken her leg, and the bakery needs its flour by morning: find the key to her cottage, the crank handle, and the oil; free the wheel, fill the hopper, open the sluice, set the stones going, and bring her the flour. Eight rooms, one character, seven points, 700 lines. It is ours, so it could go anywhere, but for now it is in the playground's `game-tests/tidemill`, with two scripts: the walkthrough (49 commands, to the full score) and `walk-phrasings`, about 70 commands in the words a player might use instead.

Written first from the guide, it won, and then a player's commands found most of what follows. Where a thing was the game's own slip (a topic left out, a noun in a description with no object), it was put right in the game and is not listed.

**Fixed in Hexad: an answer to "What do you want to look that up in?" vanished.** LOOK UP LANTERN asks what to look it up in, and whatever the player typed next, a book or a new command such as JUMP, did nothing and said nothing. The rule for LOOK UP ... IN had its two answer forms the wrong way round, so the answer was read as a topic, which anything is. Both are now right; `hexad-fixes` checks a book given as the answer and a new command given instead.

**What the guide does not say**, and the game needed (each found by reading Hexad's sources):

| Needed | What Hexad has |
|---|---|
| A handler naming the other object: is the thing being fitted the crank handle? | `now.dobj`, `now.iobj` |
| A timed event: the flour comes three turns after the stones start | `new Fuse(obj, &method, turns)`; the guide names `Fuse` and `Daemon` but not how to make one |
| A ladder to climb, as well as UP | `StairwayUp` and `StairwayDown`, with a `destination`; `goInstead(dir)` for a thing that sends the player a way |
| A handle fitted to a windlass | `SimpleAttachable`, `allowableAttachments`, `attachedTo` |
| Oil poured on the windlass | `isPourable`, `fluidName`, `allowPourOntoMe`, and the handler's `action()`, since Hexad's own pouring does nothing |
| A character mentions the wheel; ASK ABOUT WHEEL gets the default, since the player has not seen it | `familiar = true`, or `<.known obj>` in what she says |
| A greeting that is not the first one | `HelloTopic` with a `StopEventList`: every conversation starts with a greeting, so the first one's words came back |
| Fidgets one turn in three, not every turn | `eventPercent` |
| OPEN DRAWER, for a desk's part | the guide says players never name a part; they do, so the part's noun goes in the thing's vocabulary |
| A name such as Ada | a capitalized name is proper ("Ada won't let you pick her up"), which works, and is not said |

And one surprise: a misspelled name in an expression (`gDobj`, adv3's name) is a warning, and the game builds, though the guide shows an undefined name as an error. Here the undefined name became a property of the object, nil at run time.

**What players type that Hexad does not understand.** The game added two actions and five rules for Hexad's own: KNOCK ON, RAISE or LIFT, FIT ... TO, WIND, EMPTY ... INTO, OIL ... WITH, and PULL or HOOK ... WITH. Still not understood: LOOK OUT OF THE WINDOW (read as examining "out window"), CONSULT LEDGER without a topic, FILL, and HOOK DRIFTWOOD on its own. Most are on Ditch Day's list too (below). USE is refused with a reason, which is the right answer.

**What Hexad does that it should not:**

- **It corrects a verb into another verb.** WIND WINDLASS became "(find windlass)" and asked what to look it up in; HOOK DRIFTWOOD became "(look driftwood)" and examined it. A misspelled noun is worth correcting; a word the game does not know as a verb is more often a verb it lacks, and turning it into another action misleads the player.
- **EXAMINE ME says "You see nothing special about you."**, where it means yourself.
- **HELP offers what the game does not have**: HINT and EXTRA ON in a game with neither, which then say so.
- **Scenery is one object for each noun.** The game has ten decorations, each four lines, for the hedges, the range, the quilts and the rest. A room's scenery as one list of names and descriptions would save most of that.

Recommended (2026-11-26): put the guide's gaps right first, since each cost a search of the library; then the verbs, with Ditch Day's list; then the spelling of verbs, EXAMINE ME, and HELP; and scenery as a list as a design of its own.

**Done, 2026-11-26: the guide's gaps.** Each is now in the guide, in the example of the page it belongs to, so doc-check keeps it true: `now.dobj` and `now.iobj`, that both objects of a two-object action must accept, fuses and daemons (the Belfry's bell hums for two turns after it is rung), and pouring, in Actions; stairs and ladders (`StairwayUp`, `StairwayDown`) and `goInstead`, in Things and Rooms (the Attic's ladder); attaching (`SimpleAttachable`), and a part's noun among its thing's (OPEN DRAWER), in Containers (the Study); `<.known>`, a greeting that is not the first, `eventPercent`, and proper names, in Characters (the Ferry); and the warning for an undefined name, in Getting Started. Writing that last one found that the compiler's "did you mean" looked only at the whole program's names, so `stats` was taken for `State` rather than the method's own `stat`: a slip for a local or a parameter in scope is now the one suggested, with a test. Two small things seen on the way, left for later: an undefined object named inside a string's `<< >>` is reported at the end of its object, not the line it is on; and examining a thing with another attached says "You see a small picture attached to the brass hook", where "The small picture is attached to it" would read better.

**Done, 2026-11-26: the verbs.** First, what made adding them safe: a game that defined an action Hexad also defined failed to build ("the name "Jump" redefined"), so each verb Hexad gained could break the games that had written their own, four of the playground's among them (`KnockOn`, `FillWith`, `Empty`, `Lift`). Now a game's own action, or verb rule, of the same name as a built-in library's takes its place, with a warning at its line ("the action "KnockOn" takes the place of the built-in library's"); anything else of the same name is still an error. A compiler test checks both. Then the verbs (recommended set, 2026-11-26):

- **New actions**, each refused by default with a message of its own, for a game to give a handler where it makes sense: KNOCK ON (or AT, or RAP, TAP; KNOCK alone asks on what; a door is the likeliest thing meant, and nobody answers), RAISE or LIFT, LOWER, FILL and FILL ... WITH (`isFillable`, `canFillWithMe`; FILL alone asks with what), REPAIR, FIX, or MEND, PLAY, BUY or PURCHASE ("The crate isn't for sale."), and CONSULT on its own, which asks what about.
- **EMPTY does something by itself**: a container has what can be taken out of it tipped out where the player is ("You empty a pebble and a shell out of the crate."), opening it first; EMPTY ... INTO puts it all in another, if there is room and it is not inside the first; and a thing that pours is poured. And POUR, which printed nothing at all for a pourable thing with no handler, now says it was done.
- **New words for actions Hexad has**: FIT or FIX ... TO (attach), WIND (turn), GRAB and SNATCH (take), SLIDE and ROLL (push, and push a way), POWER ON and OFF, ACCOMPANY and GO WITH (follow), SWAT (attack), CROSS (go through), LOOK OUT OF (look through), and EMPTY ... ONTO (pour onto).

`hexad-fixes` checks each in a new shed. The Tide Mill now uses Hexad's KNOCK, RAISE, FIT, WIND, and EMPTY instead of its own, and plays the same; its LOOK OUT OF THE WINDOW now works. Seen on the way: LIFT for a thing that can be taken is refused as RAISE is, where a player may mean TAKE or LOOK UNDER; and the error for a name defined twice is still the old one's words, with no file or line.

**Done, 2026-11-26: the three small things.**

- **EXAMINE ME says "You see nothing special about yourself."** Hexad had the reflexive (the actor named as an object in a sentence it is the subject of), but checked for it only where a message marks a noun as an object, and `{the 1}` and its kind are not marked; it now counts too when the sentence already has its subject. Every change in the games' transcripts is of that kind: "about you" and "behind you" and "under you" became "yourself". (Hexad's note of having passed the sentence's verb, which the reflexive could have used, is never made: `noteVerb` is never called.)
- **HELP offers HINT and EXTRA ON only in a game that has them**: hints when the game has a hint menu, extra hints when it has any. It asked only whether the systems that show them were there, which they always are.
- **A command's first word is corrected only to a word with the same first letter.** WIND and HOOK are words the Tide Mill did not know as verbs, and were taken for FIND and LOOK; a word in a verb's place that the game does not know is more often a verb it lacks than a misspelling, and the first letter is the one least often mistyped. TKAE is still TAKE, and EXMAINE EXAMINE. The exercises' transcripts show what else it changes, all for the better: READ SORT is no longer "(head port)", SHOW FLIES TO SINCE no longer "(how lips to mine)", and OOPS with nothing to correct no longer "(tops)", examining a work surface.

`hexad-fixes` checks each.

**Proposal, 2026-11-26: scenery as a list.** The Tide Mill has ten decorations, each its own object of three or four lines, for the nouns its descriptions mention. Hexad already has a way to write them together, adv3Lite's `Scenery` (in `scenery.hxn`), which the guide never mentions:

```
+ Scenery
    scenList = [
        ['range; cold black; stove fire', 'A black iron range, gone cold. '],
        ['plates; blue willow; plate; them', 'Blue willow-pattern plates. '],
        ['gears; wooden; cogs', {: "Wooden cogs<<if mill.running>>, turning<<end>>. " }]
    ]
;
```

Put into a copy of the Tide Mill, it plays both scripts word for word as before. But it is a list of lists of strings: a description that changes must be wrapped as a function (`{: "..." }`), a third element gives each item its own "not important" message by one of four kinds of value, and the items are made while the game starts, as objects of a class of their own (`ScenItem`), so nothing else about them can be said. Two ways on:

1. **Put `Scenery` in the guide as it is**, on the page of things and rooms. Nothing new to build.
2. **A form of Hexicon's own**, as `action` and `verb` are, that the compiler turns into one `Decoration` for each line:

   ```
   + scenery
       'range; cold black; stove fire': "A black iron range, gone cold. "
       'plates; blue willow; plate; them': "Blue willow-pattern plates. "
       'gears; wooden; cogs': "Wooden cogs<<if mill.running>>, turning<<end>>. "
   ;
   ```

   Each is an ordinary decoration, where it would have been, with its description written as any other is, changing or not; one that needs more (its own `notImportantMsg`, a smell) is written as a `Decoration` in full instead. Nothing is made at run time. The cost is the compiler's: reading the form, with its errors, and a test.

Recommended: 2, with the guide showing it; `Scenery` stays for games that have it. And found on the way, for the guide whichever is chosen: a plural noun needs `them` among its pronouns, or Hexad says "The plates is not important."; the guide's vocabulary paragraph does not say so.

**Done, 2026-11-26: `scenery` (2, as recommended).** The compiler reads `+ scenery`, with as many `+` signs as any object, and then pairs of vocabulary and description up to a `;`, and turns each pair into `+ Decoration 'vocabulary' "description";` where the form is; a description is any string in double quotes, embedded code and all. It says what is wrong with a pair that has no colon, a description not in double quotes, or something that is neither a pair nor the end (a compiler test each), and a program case (`tests/programs/hand/scenery`) builds one on a `Decoration` of its own and shows each piece in its place, its description changing with the room. The guide has it on the page of things and rooms, in the Attic (its dust, boards, and roof), with the note on plurals there, and among Hexicon's own forms on the language page. The Tide Mill's nine plain decorations are now `scenery`, and it plays both its scripts as before; its rooms have one or two pieces each, so it is no shorter, and the saving is in a room with many, and in not naming each. Its plural nouns now have `them`.

**Done, 2026-11-26: Ditch Day's parser hooks and missing classes.** Its two hooks, `GenericObject` and `DisambigDeferrer`, are each a few lines on one adv3 method, `filterResolveList`, which lets an object take itself out of what the player's words matched. Hexad has the same method on every `Thing` (`Unthing` uses it to give way to anything real), so what it lacked was a way to say so without knowing of the method:

- **`yieldsToOthers`**: a thing gives way to any other the words match, as a thing that stands for many does (BOX means the one hatbox, not the boxes under the eaves). **`yieldsTo`**: the things, or classes, it gives way to. Neither applies when the player asks for all (ALL, or a plural, so X BOXES shows both), and a thing gives way only to things the words fit as well as they fit it: Hexad keeps only the best matches before it asks any to step aside, so a painting called "painting of a lamp" still beats a desk lamp for LAMP. `vocabLikelihood` weighs a thing up or down without ruling it out.
- **`Keyring`** (Ditch Day's `Keyring`): only keys go on it; a key on a keyring the player holds is at hand to lock and unlock with, both when UNLOCK finds a key and for the key's own precondition (`keyAtHand`); and a key taken while holding a ring goes on it ("Taken. You put it on the keyring."), unless `collectsKeys` is nil, while one taken off it stays off.
- **`Vaporous`** (smoke, mist, steam): a decoration that answers EXAMINE, SMELL, LISTEN TO, LOOK THROUGH, LOOK IN, and SEARCH, and is too insubstantial for anything else. Square Circle's port had an empty one of its own, now gone; its four scripts play the same on Hexad's.
- **`PermanentAttachment` and `MultiFaceted`** needed nothing new: Hexad's `AttachableComponent` is attached to its location from the start and cannot be detached or taken, and `MultiLoc` (one thing in several rooms) and `getFacets` (several objects for one thing, sharing pronouns, as a door's sides do) cover the other.

`hexad-fixes` checks each in a new workroom. The guide has them: giving way, `vocabLikelihood`, `MultiLoc` and `getFacets`, and `Vaporous`, `Odor`, and `Noise` on the page of things and rooms (the Attic's boxes and hatbox); the keyring and `AttachableComponent` on the page of containers (the Study's keyring, which locks the cabinet from the ring).

Open question, for the next time Hexad gains a class: Square Circle did not build until its own `Vaporous` went, since a game's own definition takes the place of the library's only for actions and verb rules. The same rule could cover classes, with the same warning.

**Settled, 2026-11-26: a name taken already is an error that says where.** Not the action rule for classes, since Hexad builds on its own classes (its subclasses, its objects of them, its `ofKind` tests), and a game's class taking their place unseen could change what they do; an error at build time is what a game upgraded onto a newer Hexad should get. But the error was the old one's, with no line: `the name "Vaporous" (type: object) redefined in source file "compat.hxn"`. Now a game's source is told what the sources before it define, and a class, object, or function defined again is reported at its own line, saying whose it was: `"Vaporous" is already a class of the built-in library's`, with the note `rename yours, or write "replace class Vaporous" to use it in place of the library's`, or, for one of the game's own sources, `"o" is already an object, in "a.hxn"`. What only putting the sources together finds, such as a `modify` that comes before the definition, says `"later" is already taken when "b.hxn" defines an object of that name`. Compiler tests check each, and that the `replace` the note suggests is accepted; four program cases record the new words; Getting Started shows the error.

### Twice Over (2026-11-26)

The third original game, from two ideas of the user's put together: a time machine that sends its traveller back to meet her earlier self, and narration that the player can turn to any person and either tense. Dr Mara Quill's notes are in a vault whose two releases, in two rooms, must be pulled in the same minute, and she is alone: so she pulls one, takes the machine back ten minutes, and pulls the other in that minute, while her earlier self pulls the first again. Six rooms, five points, 550 lines, in the playground's `game-tests/twice`, with six scripts: the solution, being seen, changing what the earlier self needs, hiding in a locker to watch her pass, a tour of the persons and tenses, and a player's words.

**How the earlier self works** (the replay was chosen over a fixed script, 2026-11-26). The first time round, everything the player does to a thing is written down, with the minute and how the thing was beforehand (where it was, open or not, locked or not), from the player's `actorAction()` and `afterAction()`; looking, listening, and the like are left out, as is what she does to herself. Where she is at the end of each minute is written down too. The jump puts every thing back where it was at eleven, from a snapshot made at the start. After it, a daemon makes the earlier self, an `Actor`, do each minute's actions again with `nestedActorAction`, its output hidden by `mainOutputStream.captureOutput` unless the player is watching, and move where the player went. The timeline comes apart (an ending of the game's own, a `StoryEnding`) if the earlier self finds a thing not as it was ("Your earlier self reaches for the locker, and finds it not as she remembers it."), or if she and the player are in one room, unless the player is in the locker with its door shut, from where she is watched coming and going. Whatever the player did the first time is what has to be fitted round: the solution is not written into the game.

**How the telling works.** FIRST, SECOND, and THIRD PERSON set the player's `person` and `name` together ("I", "you", "Mara": Hexad takes every other form of the name from it), and PAST and PRESENT TENSE set `story.usePastTense`; none takes a turn. The earlier self's name follows ("my earlier self", "your earlier self", "Mara's earlier self"). Hexad's own messages follow both, everywhere the scripts went ("Mara got out of the chamber", "On the desk you saw a keycard"); the game's own text follows them only where it is written with message parameters, and in this game all of it is.

**What it found, which the guide does not say:**

| Needed | What Hexad has |
|---|---|
| The player in another person, or the story in the past | `person` (with `name`, changed together) and `story.usePastTense`: the guide does not mention either |
| A game's own text in any person and tense | `{I}`, `{me}`, `{my}`, `{myself}`; `{dummy}{is}` and `{plural}{are}` for a verb with no character as its subject; `{s/ed}`, `{es/ed}`, `{ies/ied}`, `{s/d}` for a regular verb's endings; an irregular verb by name (`{says}`, `{comes}`, `{holds}`, `{springs}`); `{the subj 1}`, `{he 1}`, `{him 1}` with `dmsg` and `bmsg` and the objects given. The guide shows `{The subj dobj}` and `{is}`, and nothing else |
| A door that opens for a keycard | a `TravelConnector` with `canTravelerPass`, `explainTravelBarrier`, and `travelDesc` |
| A character who carries out an action, out of sight | `nestedActorAction`, and `mainOutputStream.captureOutput` |
| Seeing every action the player takes | an actor's `actorAction()` (before) and `afterAction()` (after, only if it succeeded) |
| A daemon from the first turn | an interval of 0 |
| Things of a kind, and what an actor can see | `forEachInstance`, `canSee`, `isIn` |

**What cost time:**

- **Writing a game's text for any person and tense is a great deal of bracketing.** Every verb of every room's description: "The lab `{dummy}{is}` to the north", "The machine `{dummy}fill{s/ed}` the room". Written plainly, a description stays in the present when the story turns to the past, with nothing to say so. Which verbs are irregular has to be known (SLIDE is: `slide{s/d}` gave "slided").
- **A parameter Hexad does not know is printed as it stands**: `{pull}` (PULL is regular, so it wants `pull{s/ed}`) and `{it 2}` came out on the screen as written. Neither the build nor the game said anything.
- **A class cannot give its description by the template** (`class VaultRelease: Fixture "..."`): Hexad's templates begin with the vocabulary, so a class writes `desc = "..."`. The message says what is wrong.
- **A door's lock written as an expression** (`isLocked = (!keycard.isIn(now.actor))`) is worked out once, when the game starts and there is no actor, and copied to the door's other side as a value; the door stayed locked with the keycard in hand.
- **Lines of scenery answer only EXAMINE**, so READ PLATE got "The plate is not important."; a plate or a label to be read has to be a `Decoration` in full, with `Read` among its `decorationActions`.

**What players type that Hexad does not understand:** HIDE and HIDE IN (on Ditch Day's list too), and TIME. The game adds both, and GO BACK IN TIME.

Recommended (2026-11-26): a page of the guide on telling the story (person, tense, and the parameters a game's own text needs, with a table of the irregular verbs), built from this game's pieces in an example of its own; a warning for a parameter Hexad does not know; HIDE IN for Hexad; and READ for a line of scenery. A form that writes a whole description in any tense with less bracketing (the verbs of a room's description following the story's tense without each being marked) would be a design of its own, worth a proposal after the page shows how much marking is needed.

**Done, 2026-11-26: Twice Over's recommendations.**

- **The guide has a page on telling the story** (`telling.md`, with its example, *The Sitting Room*): the player's `person` and `name`, changed together, and `story.usePastTense`; the parameters a game's own text needs, `{I}` and its forms, verbs by name, verbs with their endings, `{dummy}` and `{plural}`; `dmsg` and `bmsg` with the objects named, and `{the 1}`, `{he 1}`, `{him 1}`, `{his 1}`; and what happens to a parameter Hexad does not know. The example shows a room, the player, and a cat in each person and in the past ("A bell cord hung by the fireplace", "Ada stroked the cat, and he opened one eye at Ada"), and that a `specialDesc` needs its braces as much as a description does.
- **A regular verb can be named, as an irregular one is.** `{pull}` (or `{pulls}`) was shown as written; a word on its own in braces that is not a parameter is now taken for a regular verb, its forms made by rule (pull, pulls, pulled; reach, reaches; carry, carries, carried; stop, stopped, with the consonant doubled in a word of one syllable; visit, visited, without), and conjugated as the irregular ones are. `{it 1}` is the same as `{him 1}`. A parameter of more than one word that Hexad does not know (`{yours 1}`) is still shown as written, so that it can be found; the cost is that a misspelled one-word parameter is taken for a verb. This was the warning recommended, done another way: Hexad's table of parameters and verbs is not the compiler's to read, and what most needed one was a regular verb named, which now works.
- **HIDE and HIDE IN.** HIDE IN, or INSIDE, is getting in; HIDE on its own gets into the one thing in reach with `isHidingPlace`, asks which if there are several, and says there is nowhere obvious if there is none. Twice Over's locker is a hiding place now, and its own HIDE is gone.
- **A line of scenery can be read**: `'plate; brass': "A brass plate. " read "TWO-PERSON RULE ..."` gives the piece a `readDesc`, and a decoration with a `readDesc` answers READ, whatever its `decorationActions`. Twice Over's plate and label are lines of scenery again.
- **Found on the way:** a `verb` rule whose action is defined nowhere made the game's start fail ("nil object reference", deep in the grammar). It is now an error at the rule, saying so, with how to declare the action or name another with `for`. A compiler test checks it; the program case `hand/scenery` checks a line that reads; `hexad-fixes` checks HIDE, HIDE IN, READ, and regular verbs by name.

**Proposal, 2026-11-26: descriptions that follow the tense with less marking.** Twice Over's text, and the guide's page, mark every verb: "The window `{dummy}{is}` to the east, and the curtains `{plural}{are}` drawn." Tried on Hexad as it is: a verb in braces with no subject before it in its sentence is taken already as having a singular one, so `{dummy}` can be left out of "the window `{is}` east"; but `{are}` with no subject comes out singular ("The curtains was drawn"), and a verb after the player in the same sentence takes the player for its subject ("`{I}` `{see}` a door, which `{is}` shut" gives "which were shut"). The ways on:

1. **A verb's number from how it is written, where nothing before it in the sentence says.** `{is}`, `{was}`, `{has}`, `{hangs}` are a thing's; `{are}`, `{were}`, `{have}`, `{hang}` are things'. "The curtains `{are}` drawn" is then right, and `{dummy}` and `{plural}` are needed only where the verb's form does not tell (`{can}`, `{must}`).
2. **And a verb written in a thing's form after the player is a thing's.** "`{I}` `{see}` a door, which `{is}` shut" is then "which is shut" in the second person and "which was shut" in the past. No message of Hexad's writes a thing's form after `{I}` meaning the player (the one that comes near, `'{I} {can\'t} do that while {he actor} {is}...'`, names its subject), so its messages are unchanged. The player in the third person (Mara) is a thing's form already, and stays right.
3. **A mark of one character** (`~is`, `~hangs`), lighter than braces, and taking its number as 1 does. A new mark in every string a game shows, which a game could mean as itself; braces are what everything else uses.
4. **No marking at all**, the text written in the present and turned to the past by Hexad. Not sound: a word cannot be told for a verb without knowing the sentence ("rings", "lies", "leads" are nouns as often), and a wrong guess would be printed without a word of warning.

Recommended: 1 and 2, which make the braces the only mark a verb needs, and the guide's page simpler (`{is}`, `{are}`, `{hangs}`); not 3 or 4.

**Done, 2026-11-26: 1 and 2 (decided 2026-11-26).** A verb in braces is conjugated, as before, for the subject before it in the sentence; where the sentence has none of its own (only the stand-in Hexad gives a verb with none), its written form says whether it is a thing's (`{is}`, `{was}`, `{has}`, `{hangs}`, a regular `{pulls}`) or things' (`{are}`, `{were}`, `{have}`, `{hang}`); and after `{I}`, in the first or second person, a verb written as a thing's is a thing's. A verb whose form says neither (`{can}`, `{put}`) keeps the sentence's subject, and an explicit `{dummy}`, `{plural}`, or `{the subj 1}` is always kept: Hexad's own `'{plural} {is}'`, in its listing of what is in things, and `{The subj dobj} {is}` where the object is the player, both first came out wrong in a rule that did not keep them, and showed that the stand-in has to be told apart from a subject the sentence gives. Every game's transcripts are unchanged. The guide's example now writes "The window `{is}` to the east, and the curtains `{are}` drawn" and "`{I}` `{am}` in a dressing gown, which `{is}` too big", and its transcripts, in each person and in the past, check both rules ("Ada was in a dressing gown, which was too big"); the page says whose a verb is, and leaves `{dummy}` and `{plural}` for a verb whose form does not tell.

**Done, 2026-11-26: housekeeping and tidying.** Twice Over's 44 markers are gone: `{dummy}{is}` is `{is}`, `{plural}{are}` is `{are}`, and a verb written with its endings is named instead (`{dummy}click{s/ed}` is `{clicks}`, `{plural}close{s/d}` is `{close}`), and its six scripts, the tour of persons and tenses among them, play word for word as before. The table of names from 2026-11-25 says which of its "kept" names were renamed after all, and that `exit` as an object's name is now explained. The playground's four survey scripts (`adv3-classes.py`, `adv3-calls.py`, `gamenames.py`, `taken.py`) find Hexicon and the TADS sources beside the playground and keep their work in its `build` folder, where they had pointed into one session's scratch folder; the first three give the same counts as before.

### Hollin Cutting (2026-11-26)

The second original game, written from the guide as the Tide Mill left it, and meant to use what the first did not: a character who walks in with news and talks, a clock, a book to look things up in, a code tapped out on a bell, keys on a keyring, a lamp set to red, hints, two ways to win and one to lose. A relief signalman learns from the platelayer that the side of the cutting has come down across the line, with the express due at twenty to twelve: tap the bell code for an obstruction to Ashby, the box in rear, which holds the train; or, failing that, fetch the detonators from the hut, clip them to the rail in the cutting, and show a red lamp. Six rooms, one character, six points, about 600 lines, in the playground's `game-tests/hollin`, with four scripts: the Ashby route, the detonator route, doing nothing (the express runs into the slip), and about fifty commands in a player's words.

**Fixed in Hexad:**

- **TURN ... TO said "Okay, You turn the hand lamp to red"**, with a capital after the comma and no full stop.
- **CONSULT, with one thing to consult in reach, guessed a topic** ("(in the rule book)") and said the book had nothing to say, instead of asking what to look up. It now always asks.
- **Every action's report could carry a listing's state**: "You light the hand lamp (providing light)", and in the exercises "Pushing the general store (providing light) has no effect", "Turning your bedsit (providing light) achieves nothing", when the room is lit. The list in a report (`actionListStr`) now leaves the state out.

`hexad-fixes` checks each.

**What the guide does not say**, which the game needed:

| Needed | What Hexad has |
|---|---|
| A character who comes in and speaks first, so that what the player asks next is not met with a greeting | `initiateConversation(state, text)` |
| A character who does something on a given turn | `AgendaItem`, with `initiallyActive`, `isReady`, `invokeItem()`, and `isDone`; the guide names it only |
| A lamp whose glass turns to red, white, or green | `canTurnMeTo`, `canSetMeTo`, `checkSetting()`, `makeSetting()`, `curSetting` |
| TAP 6: a command with words of the player's own | `LiteralAction` with `literalDobj`, and `cmd.dobj.name` for the words |
| TURN ON for a lamp that is lit, not switched | `dobj SwitchOn as Light` |
| Hints | `TopHintMenu`, and `Goal ->achievement 'title' [hints]` with `openWhenTrue` and the other `openWhen...` |
| A room whose name is proper, for the ways out ("up to the hollin cutting box") | `vocab`, or `proper`: a room's name is its title in lower case otherwise |
| Strings: replacing by a pattern, and a number in words | `regexReplace` (adv3's `rexReplace`), `spellNumber`; the language page has almost nothing of the system's functions |
| When a daemon made at the start first runs | the turn after: the game's clock ran a turn behind what it meant |

**What the compiler and Hexad do that cost time:**

- **A description written after a property, in a class** (`isPulled = nil` and then `"Lever..."`), is nine errors about the string's pieces, none saying that a template's values come before the properties.
- **Hexad has properties named `ruleBook` and `register`**, ordinary words a game wants for its objects. The message says so clearly; but a library that takes such names costs every author who meets them.
- **`dobj Push as Ring`, with no action Ring** (Hexad has none: the guide's Belfry makes its own), gives four warnings about `preCondDobjRing` and the rest, where one, that there is no action Ring, would do.

**What players type that Hexad does not understand:** RING THE BELL (no RING), WAVE or SWING THE LAMP (no WAVE), LAY THE DETONATORS (no LAY), WAIT FOR THE TRAIN (no WAIT FOR), and TIME.

**And:**

- **After the game ends, S restarts it.** R is RESTORE and S RESTART, as in adv3, and the prompt in plain text shows neither; a player typing a direction after the end starts again.
- **A thing with a plural name is taken in the long form**, "You take the detonators.", since a plural is read as "all of them"; right for a heap of apples, odd for one string of detonators.

Recommended (2026-11-26): the guide's gaps in one pass, as after the Tide Mill (characters who act and speak first, settings, literal commands, hints, room names, and a page or a section on the system's functions); then the compiler's two messages; then the verbs (RING, WAVE, LAY, WAIT FOR); and a decision on the ending's S, and on Hexad's own names that are ordinary words.

**Done, 2026-11-26: the guide's gaps from Hollin Cutting.** Each in the example of its page, so doc-check keeps it true: an `AgendaItem`, and a character who speaks first with `initiateConversation` (the Ferry's ferryman, once paid, calls the player aboard), and `addToAgenda` and `travelVia`, in Characters; things with settings (the Belfry's chime dial: `canTurnMeTo`, `canSetMeTo`, `checkSetting`, `makeSetting`, `curSetting`), a `LiteralAction` (SHOUT HELLO, with `literalDobj` and `cmd.dobj.name`), and when a fuse or daemon first runs, in Actions; hints (the Lighthouse's one goal: `TopHintMenu`, `Goal ->achievement`, and the `openWhen...` conditions), in Getting Started; a room's name for the ways out, and TURN ON for a lamp that is lit, in Things and Rooms; and patterns (`regexMatch`, `regexSearch`, `regexReplace`), where the rest of the system's functions are, and Hexad's `spellNumber`, on the language page. Writing the note on daemons found that `events.hxn` says a daemon of interval 1 made now runs on the next turn, while its code (the line before it left in a comment) makes it a turn later; the guide says what the code does.

**Done, 2026-11-26: the end of a game takes whole words** (decided 2026-11-26). After the end, R was RESTORE and S RESTART, as in adv3, and the prompt in plain text showed neither, so a player who typed S to go south, or U to go up, restarted or undid. Each option now answers only to its word (RESTART, UNDO, FULL SCORE, ...), and the bold letters that suggested otherwise are gone; a game can still give an option a `responseChar`. Hollin Cutting's phrasings had a U meant as UP taken for UNDO; Exercise 15's script answered U and S meaning UNDO and RESTART, and now says them in full.

**Surveyed, 2026-11-26: the names a game cannot use.** Every word in Hexad's sources (12,036) was tried as an object's name in a game, a few hundred to a build, each batch built again without what it reported until it built, since an error in one stage of a build hides those of the next (the playground's `tools/` has the script, `taken.py`, with `gamenames.py` below). 3,308 are taken: 2,766 as properties, 306 as objects of the library, 133 as its functions, 112 as other objects, 57 as built-in functions, and 46 as values of enumerations. 84 more cannot name anything: the language's keywords, the grammar's own words (`singleDobj`), and Hexad's macros.

**How often games meet them.** The object names in the game sources at hand, 3,003 in 31 folders (the playground's ports and exercises, the guide's examples, and seven original games: Return to Ditch Day, All Hope, I Am Prey, Mrs Pepper, Gold, Ruins, and Square Circle), meet them almost never: Ruins's `steps`, besides Hollin Cutting's `ruleBook` and `register`. (The other matches were exits and parts written in place, `south: ...`, which are properties as they should be.) So the risk is in the words a game will choose, not in many it has chosen.

**The words a game will want**, among the 261 single words and the two-word names that are taken:

| Kind | Names | What can be done |
|---|---|---|
| The system's own methods, of strings and lists | `match`, `car`, `cdr`, `insert` (and `find`, `length`, `split`, `sort`...) | nothing: they belong to the built-in classes |
| Hexad's for authors, used in games | `location`, `desc`, `name`, `room`, `player`, `actor`, `owner`, `familiar`, `title`, `points`, `score`, `person`, `destination`, the directions (`north` ... `port`, `starboard`) | nothing: renaming them would break every game |
| Hexad's own, internal | `matches` (the parser's), `register` and `block` (characters'), `steps` (the path finder's), `thinker` (thoughts'), `ruleBook` (THINK's), `count` (the suggestion lister's), `element`, `scriptFile`, `upperEnd` and `lowerEnd` (stairways'), `display` (menus'), `headline` (module IDs') | renamed, the names are a game's |
| Hexad's macros of ordinary words | `exit`, `stop`, `more`, `skip`, `abort` | a game's `stop: Fixture 'bus stop'` is told `expected ':' after object name ... but found "stopValue"`: the compiler could say that `stop` is a macro, and of which header |

Recommended (2026-11-26): rename the internal ones a game is likeliest to want (`matches`, `register`, `block`, `steps`, `thinker`, `ruleBook`, `count`, `element`), each to a name that says whose it is, after checking each is not used by games (Hexad's own extensions and the playground's); leave `display`, `headline`, and the stairway's ends, which authors of menus, credits, and stairways set; and have the compiler name the macro when what it reports came from one.

**Done, 2026-11-26: seven names given up, and macros named.** Hexad's internal names a game would want are now its own: `matches` is the parser's `npMatches` (the one change an author could meet, in a `filterResolveList`, whose comment now says so), `register` a conversation node's `registerNode`, `block` an actor's `handleBlock` (and the hook it calls on an object of the game's, `blockResponse`), `steps` the path finder's `pathSteps`, `ruleBook` THINK's `thinkRuleBook`, `count` the suggestion lister's `suggestionCount`, and `element` a list's `elementAt`. Only code was changed, never a string or a comment, by a script that reads Hexad's sources as tokens. `thinker` stays, with `display`, `headline`, and the stairway's ends: Hexad's own comment tells authors to set it. A game can now have a box of `matches`, a cash `register`, a wooden `block`, stone `steps`, a `ruleBook`, a `count`, and an `element`; Hollin Cutting has its `ruleBook` and `register` back, and `hexad-fixes` a box of matches and a till. And an object named with a macro's name is told so: `+ stop: Fixture 'bus stop'` gets, with its error, `"stop" is a macro, which stands for "return stopValue;", so it cannot be an object's name: give the object a name of its own`; only where the name stands as an object's, with nothing but `+` signs before it and a colon after it, so that a macro used as one in code is said nothing of. A compiler test checks both.

**Done, 2026-11-26: Hollin Cutting's two messages, and its verbs.**

- **A description written after the properties, on a line of its own**, is one error, with what to do: `a description in double quotes after the properties`, noted `the values a template gives, such as the description, come before the properties: move it up, or write it as desc = "..."` (and the same for a string in single quotes). The whole string, and the code it embeds, is passed over, so the nine errors about its pieces are gone. A string on a property's own line is still taken as a slip in that property's value, as two of the program cases (`e_dict1`) show.
- **A handler `as` an action nothing defines** (`dobj Push as Ring`, before Hexad had RING) is one warning at its line, `"Ring" is not defined anywhere`, with "did you mean" for a slip (`as Pussh`) or else a note that the handler does nothing; and nothing is made for it, so the four warnings about `preCondDobjRing` and the rest are gone. A compiler test checks each.
- **RING** (refused unless a thing says otherwise: "The cash register isn't something you can ring."), **WAVE**, SWING, or BRANDISH (anything that can be held, to no effect: "You wave the red file, but nothing happens."), **LAY** for PUT ON, PUT IN, and DROP, and **WAIT FOR** or UNTIL, which waits a turn whatever follows. `hexad-fixes` checks each. Since Hexad now has RING, the guide's Belfry, whose new action was RING, makes TOLL instead (and PEAL for its second rule), and answers Hexad's RING with `dobj Ring as Toll`: the page now shows a game's own action and one of Hexad's side by side. Hollin Cutting's bell answers RING, and WAVE THE LAMP works there.

**Done, 2026-11-26: the three small things left.**

- **LIFT** is now an action of its own: TAKE for a thing that can be taken ("lift lantern", "Taken."), and RAISE for anything else, or for a thing that can be taken but has a RAISE of its own (a flag), so that the Tide Mill's sluice gate still raises as it did. Its `verify()` is the one of the action it will be. Finding whether a thing has its own RAISE found that `Thing` is the name of the last `modify` of the class, not of the class that defines its handlers, so a thing's handler is compared with `Thing.hasProp(..., PropDefGetClass)`, not with `Thing`.
- **A plural that matches one thing is answered as if the thing were named**: "Taken." for TAKE DETONATORS, one string of them, and for Square Circle's acorns and Exercise 19's case, where the long form had been used ("You take the acorns."). A plural that matches several (TAKE COINS) still says which.
- **The comment on `Daemon`** now says what its code does, the first run `interval` turns on, as a fuse's (at the end of the next turn, for an interval of 1), and the line its earlier timing was left in is gone.

`hexad-fixes` checks LIFT, both plurals, and a flag with a RAISE of its own.

### Return to Ditch Day (surveyed 2026-11-26)

Michael Roberts's 2004 game, written to show adv3 at its fullest: 36,160 lines in 21 files, twice Square Circle. Before deciding on a port, a survey of what it uses (the playground's `tools/adv3-classes.py` and `tools/adv3-calls.py`, which compare a game's adv3 classes and calls with Hexad's). **Its licence, like Square Circle's, forbids distributing a changed version**, so a port would live in the private playground.

- **Classes.** It builds on 125 of adv3's classes (Square Circle, counted the same way: 111). Hexad has 72 by name. Of the 53 it lacks, most are the ones Square Circle met and the port covers with a few lines on Hexad's: `PresentLater` (50 uses), `NoTravelMessage`, `Readable`, `Person`, the conversation states, `ComplexContainer`, `Lockable`. The travel classes (`TravelWithMessage`, `ThroughPassage`, `FakeConnector`) are Hexad's connectors with a `travelDesc`; the tour guide (`TourGuide`, `GuidedTourState`) is Hexad's `FollowAgendaItem`; `Vehicle` is `isVehicle`; `OnOffControl` is a Switch. Four have nothing like them in Hexad: `PermanentAttachment` (a thing fixed to another for good), `MultiFaceted` (one thing seen as separate objects in several places), `Vaporous` (smoke or fog: seen and smelled, not touched), and `Keyring`.
- **adv3's machinery.** It calls 43 of adv3's methods that Hexad never mentions, 75 times in all (Square Circle: 22, 48 times). Most have Hexad names (`makePresentByKey`, `setIt`, `spellInt`, `travelTo`). Two groups are new: adv3's reports (`addReport`, `forEachReport`, `defaultDescReport`), which Hexad does not have, and the parser's (`getOrigText`, `getWordMatches`, `intersectNounLists`).
- **What its author added to adv3** (`mods.t`, 1,310 lines) is the most telling part: about twenty verbs adv3 lacked and Hexad lacks too (USE, KNOCK, REPAIR, PLAY, RAISE and LOWER, BUY and PAY, SLIDE and ROLL, HIDE IN, CROSS, HANG ON, TEST WITH, ACCOMPANY, HOLD); preconditions (hands empty, switched on or off, not worn); worn things (always worn, worn from the start, on the hands); and help for the parser: a generic object standing for many unimplemented ones (the books on a shelf) that gives way to a real one, objects that step aside in disambiguation by a rule, "the door to X" as a noun phrase, chairs for several, and keypads.
- **Its own modules** Hexad has already: `subtime.t` is Hexad's `subtime` extension, and Hexad has a path finder of its own (Ditch Day wrote one because adv3 had none), footnotes, hints, and the system's `reflect`.

**Done, 2026-11-28: the rest of `mods.t`'s list** (the verbs, generic objects, rule-based disambiguation, the keyring, and vapor went in on 2026-11-26). A game of the playground's tried each of its commands on Hexad first; USE (refused with a reason), BUY, LOOK UP ... ON, SLIDE in a direction, HIDE, and TYPE ON (`canTypeOnMe`, Ditch Day's `Keypad`) were there already. Agreed and added:

- **New actions**, refused by default with a message of their own: SCRATCH (which does nothing, as KNOCK does), TEST or PROBE and TEST ... WITH (the actions `Probe` and `ProbeWith`, since `Test` is the class of test scripts; renamed the same day), HANG ... ON (HANG alone asks on what; on a surface with `canHangOnMe`, such as a hook, it is PUT ... ON), PAY, PAY FOR (BUY), PAY ... FOR and BUY ... FROM, and HOLD, HOLD ON TO, GRIP, and TAKE HOLD OF, which are TAKE for a thing that can be taken.
- **New words for actions Hexad has**: PUSH DOWN ON, THROW ... INTO (throw at), CLIMB or CRAWL THROUGH (go through), SLIDE or ROLL ... THROUGH (push through), and CLIMB UP and CLIMB DOWN on their own, which go that way where the room has an exit, and otherwise ask what to climb.
- **Preconditions**: `handsEmpty` (everything put down, with `mustPutDown(obj)` for what may stay in hand; nothing is put down for the player), `objSwitchedOn` and `objSwitchedOff` (switching the thing as needed), and `NotWearing`, whose `objList` must come off first, for layers of clothing.
- **Clothes**: `InitiallyWorn`, worn from the start by the character it is in and left out of ALL while worn, and `AlwaysWorn`, which cannot be taken off. On the way: a thing that could not be taken off said "The coat can't be worn"; it now says it can't be taken off.
- **The door to a room**: a door answers to the name of the room it leads to, as THE STUDY DOOR, and THE DOOR TO THE STUDY is read as that before parsing, when STUDY is a word of such a room (`namedByDestination = nil` to leave a door out). Making "to" one of the door's words instead changed how other commands with "to" were read: Exercise 20's SHOW FOOT TO GENERAL answered "You see no to general here".
- **A verb's spelling** is corrected only for two letters swapped or one wrong, never the first: TKAE is TAKE and EXMAINE EXAMINE, but PAY is no longer PLAY, nor SCRATCH SNATCH (which took the box), nor EXAMIN EXAMINE.
- **A game's own `VerbRule`** of a name Hexad now has takes the library's place with a warning, as one written with `verb` did: Exercise 13's HANG ON, which is its PUT ON, no longer stops it building. A compiler test checks both forms.

Left out, as Ditch Day's own: PUSH ... BACK, `MultiChair`, its special noun phrases, `trackAndDisappear`, its tokenizer rules, extra credit, `noteMultiPutIn`, and "person" and "people" for every character. `hexad-fixes` checks the rest in a cloakroom north of the strongroom, whose new door makes CLOSE DOOR there name the strong door it closes. The guide has the preconditions (Actions), the clothes (Things and Rooms), and hanging and the door's names (Containers and Doors).

So a port would find little new in Hexad's mechanisms: four small classes, the report machinery, and some parser hooks, at the cost of twice Square Circle's work. What it shows best is in `mods.t`: what the author of adv3 found missing while writing its showcase. That list is the input to an improvement pass (a fuller set of verbs, generic objects, rule-based disambiguation, the common preconditions, a keyring, vapor), and the parser hooks are worth a port of their own pieces later, as a probe of how far Hexad's parser can be extended. Recommended (2026-11-26): no full port for now.

### The Golden Skull (2026-11-27)

The HTML-TADS demonstration game (N. K. Guy, 1998, from the gold skull of the TADS 2 manual), ported from TADS 2 to Hexad in about 520 lines, to find out what a game with pictures and sounds needs. Two rooms, a skull on a pedestal that kills whoever takes it without leaving the rock in its place, a sign, a list, a parchment, a clock that shows the real time in pictures of its digits, and a compass whose picture lights the ways out of the room and can be clicked. Almost every description has markup in it: pictures, sounds in three layers, links, an image map, tables, fonts, the page's colors, a title, and an about box. Its script plays to the win, through the death and an UNDO; game-check plays it under a fixed clock. Its pictures and sounds are bundled into the image from the manifest's `resources`, and stay in the playground: their licence lets them be used only with this game.

On today's displays, which are text, the game plays as the reference's plain console would show it: a picture and a sound show nothing, a table's text runs on, and a list is one line ("To Do Today Plunder ancient civilization. Avoid gruesome death. Buy milk."). That is the display's part, for later (below).

**What it found wrong in Hexad, and fixed:**

- **A tag with an expression in it swallowed the rest of the game's output.** `<img src='clock/<<digit>>.jpg'>` reaches the output filters in pieces, and the first piece, `<img src='clock/`, has no `>`. The curly-quote filter did not take it for a tag, and made its `'` a curly quote, so the console's tag was left with a quoted value that never closed, and it read on as the tag until some later text had a `'` in it: after X CLOCK, three commands showed nothing at all. The filter now notes a tag begun and not finished in one piece, and leaves it alone until it ends.
- **A paragraph after a sentence was indented**: "surprise!<p> Shucks." showed "  Shucks.". The typographical filter puts an en space after a sentence's end, and allowed any tag between the two; the space after `<p>` became an en space at the start of a line, which the console does not drop as it drops a space. Its pattern now allows only closing tags (`</b>`, `</q>`), as its comment said.
- **A sound was taken for an action's report.** Taking the skull plays a scrape, and Hexad, seeing output, left out "Taken.". A `<sound>` or `<body>` tag shows nothing on any display, and is no longer counted as output.

`hexad-fixes` checks all three, and none changed any other game.

**What an author meets:**

- **Nothing says whether a room has a way out in a direction**, as the exit lister shows it: the compass works it out with the lister's own test (`isConnectorVisible`, `isConnectorListed`). A method on Room for it would serve the compass, a map, and the exit lister alike.
- **A make of thing with a capital is taken for a proper name**: "DirectionMaster 2000" had no article until `proper = nil`.
- **Pictures and sounds are written as tags**, in strings, with no help from Hexad: which layer a sound is in, stopping a room's sounds on leaving (`travelerLeaving`), showing a picture only the first time. A small set of Hexad objects for them (a room's ambient sounds, a thing's picture) would do what this game does by hand in every room.
- **ABOUT is Hexad's**, and a game gives its text in `story.showAbout()`; the warning for replacing the library's action said so.
- TADS 2's `\H+` and `\H-`, which the game's HTML command used to turn markup off, have no equivalent; the command is left out.

**Done, 2026-11-27: the two additions.**

- **`Room.isExitListed(dir)`**: whether the exit list shows a way out in that direction. The exit lister's test is now a method of its own (`exitInfo`), which the list and the room both use, so a compass or a map agrees with the list. The guide's page of things and rooms has it.
- **`Picture` and `Sound`, in `media.hxn`.** `Picture 'cave.jpg'`, with `pictureAlt`, `pictureAlign` (centered, or `'right'` or `'left'` with the text beside it), and `showsOnce`; its `show()` shows it. `Sound 'drip.wav'`, with `soundLayer` (`'foreground'`, `'ambient'`, `'bgambient'`, `'background'`), `soundRepeat` (a number, or `'loop'`), `soundChance` (how likely, as a percentage, each time the display considers it), and `interrupts`; its `play()` plays it, and `stopSoundLayer(layer)` stops a layer. A room's `roomSounds` play while the player is there: before each prompt, Hexad stops the last room's layers and plays the new room's sounds when the player's room has changed, however they got there. The markup is written only when `systemInfo` says the display can show or play the file's kind and the player has not turned pictures or sounds off; otherwise a picture shows its `pictureAlt`, if it has one, and a sound nothing.
- **RESTART clears the screen** (2026-11-27), as the game first started, where it began again below what was there. It is `Restart.doRestartGame`, so the restart a game offers when it ends does the same. A transcript is as it was: a display without a screen has nothing to clear.
- **The Golden Skull uses them**: four pictures and seven sounds as objects, its rooms' sounds as `roomSounds` (its own `travelerEntering` and `travelerLeaving` keep only the page's colors), and the compass asks `isExitListed`. Its transcript lost only the blank lines that its pictures had left on a text display. A copy that took the display to show and play everything gave each tag as written, at the moment the original gives it.
- The guide does not have the media classes yet: on a display of text there is nothing to show of them but a picture's `pictureAlt`, and the guide's examples have no pictures of their own. They go in with the display. (Done with it, 2026-11-27: [Pictures, Sounds, and Style](guide/styling.md), with *The Gallery*.)

**What a display that shows HTML would need**, from this game: pictures inline, aligned at the right with the text around them, and centered; the page's colors and a background picture; links, and an image map's areas as links; sounds in the background, ambient (at random intervals), and foreground layers, looping, cancelled, and interrupting; tables with borders, padding, widths, and colored cells; fonts by face, size, and color; centered text, lists, block quotes, a rule drawn with a picture; a window title; an about box; pictures and sounds read from the image's resources; and `systemInfo` saying what the display can do. Whether that is the page alone, or a renderer of Hexicon's own drawn by each host (HTML TADS's design: a portable parser and formatter, and a small system interface for each platform), is the decision this waits for. Settled (2026-11-27): the page alone, on the system's web engine, in the browser and in the player; see "The rich display" in [the VM plan](vm-plan.md).

### The story (2026-11-28)

A game described itself in two objects named for the plumbing, `versionInfo: GameID` (its IFID, name, byline, and version) and `gameMain: GameMainDef` (its player character, its score, its introduction, and the settings that hold while it is played), and its player character was `initialPlayerChar`. The user wanted names that say what the author is writing, as a step away from TADS (2026-11-28). Now a game has one object, `story: Story`, its identity first and how it begins after it, and the player character it begins with is its `protagonist`:

```
story: Story
    IFID = '...'
    name = 'The Lighthouse'
    byline = 'by the Hexicon guide'
    version = '1'

    protagonist = me
    maxScore = 2
    showIntro() { ... }
;
```

- **`Story` is a `GameID`**, so the story is listed in the credits and written to GameInfo as the game, as `versionInfo` was; its settings and how it starts are its own, as `gameMain`'s were. The names do not overlap. `GameID` stays, as `Story`'s base class; a game does not define one.
- **Renamed in one chunk, with no aliases** (vocabulary.md): Hexad and its extensions, the guide and its examples, the 36 games of the playground, and `hexicon new`'s first source; each game's two objects merged into one by a script, which stops at anything not in the usual form (nothing did). Getting Started explains the one object.
- **Games play the same.** A stack trace of Hexad Fixes' RECURSE names lines two earlier in its source, where its two objects are one.

### The tags in a game's text, checked (2026-11-28)

Hexad's dot tags are of three kinds: the paragraph breaks (`<.p>`, `<.p0>`); the style tags, semantic markup that a rich display makes elements of a class (`<.parser>`, `<.notification>`, `<.roomname>`, ...); and the conversation's, which are not markup but commands, carried out as the text is shown (`<.reveal key>`, used 180 times in the playground's games, `<.convstay>` 84, `<.topics>` 70, `<.convnode name>` 64, and others). A tag nothing reads is dropped from the text with nothing said, and so was one of Hexad's own: SCORE NOTIFY's message closed `<./notifcation>`, so the notification's style was never closed, and on a rich display the rest of the text took it. It is mended, with three misspellings of tags in comments.

- **The build warns of a tag nothing defines** in a game's own source: `"<.reveel>" is not a tag: nothing defines it, so it is dropped from the text`, with `did you mean "<.reveal>"?`. What is defined is what the libraries' manifests list (Hexad's new `text-tags`: the paragraph breaks, the markers between the output of several commands, and the conversation's tags), every style tag a source makes (`HtmlStyleTag 'roomname'`, `tagName = '...'`), and what a source adds to a filter (`customTags`). The scan reads strings and leaves comments, and reads the strings inside a string's `<<...>>`. A program on no library that lists tags is not scanned.
- **Hexad is held to it** by a test of the compiler's, which found the `notifcation` (taken back out to see it fail, and put right). No game of the playground's, nor any of the guide's examples, has a tag nothing defines.
- **Next, the conversation's keys and nodes**, done below.

### Conversation keys and nodes are objects (2026-11-28)

What a conversation reveals, and the node it goes to, were strings: `<.reveal new-enlightenment>`, `now.revealed('new-enlightenment')`, `+ ConvNode 'troubles'` and `<.convnode troubles>`. A misspelled one was no error; it was a key nothing revealed, or a node never reached. They are objects now, named in the tags by their names in the source, as `<.known chapel>`, `<.agenda>` and `<.state>` already named theirs, and the build checks the names. The inline tags stay: half of Square Circle's sit in one response of an event list, each response revealing something else, which a property of the whole topic could not say. The user chose a Fact for what is learned, and no strings at all.

- **A key is an object.** What is learned and is no thing or topic is a `Fact` (`newEnlightenment: Fact;`), Hexad's class for an item of knowledge, which is now its own key. Its template is `Fact template 'desc' [topics]? [initiallyKnownBy]?;`. Its `name` is only words, for SAY and the debugging commands. `now.revealed(newEnlightenment)`, `getActor.informedAbout(newEnlightenment)`, `openWhenRevealed = newEnlightenment` and `<.reveal newEnlightenment>` all name the object. Anything named can be revealed: a fact, a thing, a topic. `<.known x>` makes a Fact informed and a thing or topic familiar. The Facts module is keyed by Fact objects throughout, and so is factrel.
- **A node is an object, and is its own key**: `+ troublesNode: ConvNode`, `<.convnode troublesNode>`, `setConvNode(troublesNode)`, and `convKeys = troublesNode` on a topic outside it. A `ConvNode` takes no string.
- **The build checks them** in a game's own sources, from two new keys of a library's manifest:
  - `object-tags`, the tags whose argument is an object's name. `"islnd" in <.reveal islnd> is no object's name` is an error, with `did you mean "island"?`, or with what to declare.
  - `object-keys`, where a string is wrong: `the key 'island' is a string, and a key is an object`, and `a conversation node is named as an object, not by the string 'dock'`.
  - A tag built while the game runs (`'<.convnode ' + name + '>'`) is not checked. Hexad is held to having no string keys by a compiler test.
- **The games were converted by a script.** Seven used keys:
  - Square Circle: 62 facts and 20 nodes;
  - Airport: 6 and 4;
  - Exercise 20: 2 and 6;
  - Exercises 21 and 23, Hollin, and the guide's ferry: the rest.

  A key's name is its string in camel case (`blue door open` is `blueDoorOpen`), with `Fact` after it where that name was taken (`codeFact`, `passFact`). The facts are declared beside each game's story. Square Circle's own conversation code names its nodes through `conversationManager.tagName(node)`. All 45 games play as they did.
- **A slip of the original's came to light.** Square Circle's hermit thanks the player warmly only `if(now.revealed('old-clothes'))`, but what he says reveals `oldClothes`, so the warm thanks could never be given. It is one key now; no walkthrough thanks him.
- **The grouping keys stay strings.** These are the `convKeys` that gather topics for `<.topics>`, `<.suggest>`, `<.arouse>` and `<.activate>` (Airport's `'angela'`), which are names of no one thing. No game misspells one, and they could be objects later.

### Writing a game's text (2026-11-28)

A review of what a game writes in its text, before the long-form tutorial teaches it, since a convention changed after a tutorial is written means rewriting its explanations chapter by chapter. What there is: the string escapes (`\b`, a blank line; `\^` and `\v`, the next letter in capitals or not; `\ `, a space that is not collapsed; and `\n`, `\t`, `\"`, `\u`); HTML's tags that the displays understand (`<q>`, `<b>`, `<i>`, `<br>`, `<p>`, `<a>`, and the rest); Hexad's own tags, with a dot (`<.p>`, `<.p0>`, `<.parser>`, `<.roomname>`, ...); the embedded expressions (`<<expression>>`, `<<one of>>...<<or>>...<<stopping>>`, `<<if>>...<<end>>`, `<<first time>>`); the message parameters (`{I}`, `{the dobj}`, `{he 1}`); and the typography filter, which makes `--` an en dash and `---` an em dash.

- **Kept, and taught as they are:** `<q>`, the parameters, the embedded expressions, the dashes. `\^`, `\v`, and `\ ` are rare (the guide never uses them), for a reference page.
- **One space after a sentence** (the user, 2026-11-28). The typography filter put an en space after each, which the terminal shows as two: a typewriter's convention, from adv3Lite, and the most visible thing in every transcript. `sentenceSpacer` is now an ordinary space by default; a game can give it `'\u2002'` for the old spacing. Every recorded transcript changed: the 44 of game-check and the guide's examples, each checked to be the same words in the same order, whitespace aside, before it was recorded again; and the guide's 22 quoted blocks, each replaced by the lines of the new transcript that say the same.
- **`<.p>` is the paragraph break the tutorial teaches** (the user, 2026-11-28), and `\b` only for a blank line meant as one. Tried: `\b\b` makes two blank lines, and so does `<p><p>`; `<.p><.p>` makes one, and one beside a break that is coming anyway makes none more. `<.p>` is the library's, not the display's: Hexad's paragraph manager reads it before anything is shown, and writes at most one break however many pieces of a turn ask for one (a room's description, an action's report, a fuse, a character's remark), none at the start, and `<.p0>` cancels one. The dot marks it as Hexad's, as `<.parser>` and the other tags are, apart from HTML's. (Possible later: Hexad could read a plain `<p>` the same way, so that authors write the tag they know; `<p>` would then not mean quite what HTML means, and Hexad's own `<.p>`s would be converted, with no aliases. Not now.)
- **The real characters, typed** (the user, 2026-11-28): a source is UTF-8, so the tutorial has authors type ’ and — (or `--` and `---`), and a plain `'` where it will do. Hexad's own messages keep their entities (`&rsquo;`), which work and which no reader sees.

### Hexad's own state: `libGlobal` (2026-11-28)

A survey of `libGlobal`, TADS's object of the library's globals, before renaming it, as `now` replaced the `g` macros: its 51 members, and how many times each is used by Hexad, by the guide's examples, and by the playground's games.

- **Games did not use it.** One member was read by a game, `totalTurns`, five times (Twice Over's clock, Wasteland's status line, the hypothetical test game); the guide's pages and examples never named it. `now` is its public face already (`now.actor`, `now.action`, `now.dobj`, `now.player`, `now.lastCommand` read from it), and `libMessageObj` and `mainGlobal` were not named by any game; `libScore` was, three times, for its `totalScore`. So the decision (the user's, 2026-11-28) was not to rename it: its 345 uses are Hexad's own, and its comment now says so (a game reads `now` and `story`).
- **`now.turn` and `now.score`**, the two things games reached past `now` for. The eight uses in the games read them now.
- **Three settings moved to the story**, where a game's settings are: `story.enumerateDisambigOptions` (whether "Which coin do you mean?" numbers its choices, which DISAMBIGUATION ENUMERATION turns on and off), and `story.revealedTrueOrFalseOnly` and `story.informedTrueOrFalseOnly`. No game set them.
- **Four members nothing read went:** `curIssuingActor`, `lastActorForUndo`, `objectNameTab`, and `parserDebugMode`. And the grammar rule `ToggleDiaambigEnum` is `ToggleDisambigEnum`.
- Games play the same.

### How a story ends (2026-11-28)

The endings followed the story: the user's names, `storyVictory`, `storyDeath`, `storyFailure`, and `storyOver`, for `ftVictory` and the rest, and with them the words around them, so that a game's ending reads `endStory(storyVictory, [endOptionUndo, endOptionFullScore]);` where it read `finishGameMsg(ftVictory, [finishOptionUndo, finishOptionFullScore]);`.

- **`endStory(ending, options)`** is the one function, where `finishGameMsg` and `finishGame` were two; nil is no ending. **`StoryEnding`** is the endings' class, with its text in `endMsg`; a game makes its own as before (Twice Over's `storyParadox`, Square Circle's `storyCapture`). **`EndOption`** and `endOptionUndo`, `endOptionFullScore`, `endOptionCredits`, `endOptionAmusing`, `endOptionRestart`, `endOptionRestore`, `endOptionQuit`, `endOptionScore`, and the retry extension's `endOptionRetry` are what the player is offered.
- **`storyOver` shows THE END**, where `ftGameOver` showed GAME OVER (the user, 2026-11-28). No game's walkthrough reached that ending; a copy of The Well House ended with it showed `*** THE END ***` and the options after it.
- The message ids (`finish death`, `show finish msg`) are not renamed: they are how a game replaces Hexad's text, and are not words it writes otherwise.

### Scenarios (2026-11-28)

Tests of a story, played: `extensions/scenarios`, with `hexicon test` to play them. A scenario is a name, its purpose, and steps, each a command with why it is there and what must hold after it; it starts at the start of the game, where another ends (`after`), or from given conditions; an `Await` waits for what happens on its own; a walkthrough is scenarios in order, from the start, and prints as a commented walkthrough; and `storyEvent`, `happened`, and `happenedBefore` check the order of the story. Proposed, tried on The Tide Mill in the playground, and built in five steps the same day, as [story-testing.md](story-testing.md) records; the guide's page is [Testing a Story](guide/testing.md), with *The Well House*, whose first scenario, as first written, caught its own author's mistake. The templates are in `hexad.h`, as the relations extension's are. The Tide Mill now names the extension, where it had the trial's files of its own.

### Relative directions (2026-11-28)

The last of the user's Inform 7 extensions, Relative Placement and Direction, brought into Hexad as `extensions/relativeDirections`.

- **Facing**: `thing.facing` (a compass direction) and `facingDirection` (it, or north). The player character faces the starting room's `arrivalFacing` or north at the start; the way they walk, for a compass direction; a room's `arrivalFacing` on arriving any other way (up, down, in, out, carried); and toward a thing that faces a compass point, on examining it (a statue facing east, from the east). The facing changes in the room's `execTravel()`, as the player arrives and before the room is described, so a description can use it, and goes back if the move didn't happen.
- **Commands**: FORWARD, AHEAD, F, BACK, B, LEFT, RIGHT, R (with GO or WALK if the player likes); TURN LEFT, RIGHT, AROUND, or BACK; FACE NORTH, TURN EAST, TURN TO FACE SOUTHWEST. Left and right are a quarter turn from any of the eight points; L is still LOOK. With the extension, FORWARD and F are no longer the shipboard FORE, and BACK and GO BACK no longer go back to the last room (RETURN still does); its rules come before Hexad's (priority 70), and FACE a direction below TURN, so that TURN FORWARD is a turn.
- **Descriptions**: `relativeTo(dir)`, "in front of you" round to "ahead of you and to your left", "above you" and "below you", in the player character's person (`{me}`, `{my}`); `relativeDirection(rel, thing)` for `forward`, `rightward`, `backward`, and `leftward`.
- **The compass rose**: `story.compassRoseStatus` shows the room's name and a rose of the exits around an arrow for the facing (up and down at the left, in and out on the middle row, only the arrow in the dark); `compassRoseLines()` gives its three lines. On a display of HTML it is a table at the right of the status line (one right tab per line floated each line on its own, out of line with the others); elsewhere each line is tabbed right. Seen on the page; the terminal's has not been looked at.

`game-tests/relative` plays the original's stroll through Kensington Gardens with its walk, the statue that turns the player, the tent and the sinkhole that set the facing, and the rose. Found on the way, not Hexicon's: a tool that writes files for me turned the `\u` escapes I wrote into the characters themselves, which a source marked `#charset "us-ascii"` reads as unknown; the escapes are now in the file as written.

### World Knowledge, compared (2026-11-28)

The user's World Knowledge, checked against what Hexad already has rather than ported, with its example ("Becoming Aware") rebuilt as a probe. Hexad has its four words (`seen`, `examined`, `familiar`, and `known`, which is seen or familiar), its knowledge subjects (`Topic`, familiar from the start), and more than its scale of belief: each actor's informed tags take a degree of belief (true, likely, dubious, unlikely, untrue), with facts and the `beliefcalcs` extension to reason with them, where World Knowledge has unaware, supposed, and established. A thing set down during play is unseen until the next LOOK, in both. Two gaps, both put right in Hexad's core, with no program or game changed:

- **EXAMINE handled by the game's own `action()` didn't count as examined**: Hexad's own handler set `examined`, so a game's replaced it. The Examine action now records it when it reaches its object, whatever the handler, after the handler (so text for a first examination still shows) and even if the handler ends with `exit`; not when the object is seen only dimly, in the dark, as before.
- **Opening a container marked only what it revealed as seen**: a key in an open basket in the cupboard stayed unseen. The player character now sees everything in view after OPEN, through `noteAllInViewSeen()`, which a game can also call when things come into view some other way.

World Knowledge's testing command, KSTATE, is among Hexad's debugging commands (built with `-d`).

**Found on the way: debug builds of every game failed.** Ditch Day's TEST verb (2026-11-28) was the action `Test`, which is also the class of Hexad's test scripts (`Test 'foo' ['x me', 'i'];`), defined only in debug builds, which none of the checks made. The action is now `Probe` (and `ProbeWith`), with the same words; the hypothetical test game's own PROBE became `ProbeAll`. game-check now builds every game for debugging too, as part of its run. Also seen: a `TAction` declared without `(dobj)` failed only at run time, with "property reference required" deep in Hexad. **Done, 2026-11-28:** the compiler now warns of an action made directly on `TAction` without `(dobj)`, or on `TIAction` without `(dobj, iobj)`, saying how to write it; one made on another action, which has its objects already, is not warned of. A compiler test checks both, and that neither Hexad nor any game is warned of.

### Contextual descriptions (2026-11-28)

The user's Contextual Descriptions and Description Decay, brought into Hexad as one extension, `extensions/contextualDescriptions`, with the decay a choice of the game's (`story.descriptionsDecay`).

- **Arrivals**: `room.arrivals`, counted when a room is described after the player character has been somewhere else, however they arrived; not for looking where they are, not for IMPRESSIONS, and not in the dark or inside something closed, so a cellar entered in the dark has its first arrival when the light goes on. `isNewlyArrived` and `isRevisited`.
- **Summaries**: `unvisitedSummary` and `visitedSummary` (by default the room's `aName` and `theName`), and `summarize(room)` for whichever applies, to mention a room from another's description.
- **IMPRESSIONS** (or FIRST IMPRESSIONS): the room as on its first visit, with its `roomFirstDesc` and text that depends on `visited`; no time passes and no arrival is counted.
- **Decay**: the full description on the first arrival, `summaryDesc` (or the full description, for a room without one) on later arrivals and for LOOK, and nothing on arrival from `story.decayThreshold` (3) on, while the contents are still listed; BRIEF and VERBOSE say why they change nothing.

**In Hexad's core**, the one line of `lookAroundWithin` that chose whether to show a room's description is now a method, `showInteriorDesc(descObj)`, which the extension overrides; Hexad's own behavior (always in VERBOSE, otherwise on the first visit and for LOOK) is unchanged, and no game changed.

`game-tests/descriptions` checks it on the original's Kensington Gardens, with the walk of its example and the cellar in the dark, and with decay turned off at the end.

### Imagining (2026-11-28)

The user's Counterfactuals, brought into the hypothetical extension, which already had its trials: what would happen if something were done, for an action or for several turns, asked of the imagined world afterwards.

- **`imagine(specs, turns, freshDice)`**: carry out one action (`[actor, action, objects...]`) or several, then the end of the turn (daemons, fuses, the turn count, through `turnSequence()` and `advanceTime()`) and further turns of the player waiting. **`imagineDoing(func, ...)`** runs any code instead. **`imagineBackAt(bp, specs, ...)`** imagines at a branch point of the reversion extension, by visiting it, with the score measured from there; `BranchPoint.visit()` now takes a function to call there.
- **`imagined`** says what the imagined world was like: `ran`, `ended` and `ending` (what `endStory` was given), `scoreChange`, `location`, `turns`, `carried` and `wasCarried(obj)`, `output` and `outputIncludes(text)`. An `ImaginedOutcome`'s `record()` is called at the end of each, in the imagined world, for anything else.
- **Endings, in Hexad's core**: `endStory` reached during a trial throws `HypotheticalEnding` (with `libGlobal.hypotheticalDepth`, now the core's) instead of showing the ending and asking what next, which would have waited for the player inside the trial. An imagining notes the ending, and `wouldSucceed` counts the action that ended the game as succeeding; until now, the extension could only say that a trial must not end the game.
- **The dice**: every trial now reads the random number generator's state before (`randomize(nil)`) and puts it back after, so what an imagining saw is what happens if the same is done next. Fresh dice reseed for the imagining alone and leave the story's dice as they were. Glulx could only set its generator, so the original shared new dice between the imagining and the story; Hexicon can do better.

`game-tests/hypothetical` checks each: the poison that ends it, the gem's points, a fuse that goes off within four turns and not one, a move to the porch, the die (rolled 5 imagined, then 5 for real, with a fresh-dice imagining between), `wouldSucceed` of the poison, the gem back at noon, and nothing changed afterwards.

### Reversion (2026-11-28)

The first of the user's own Inform 7 extensions brought into Hexad (agreed 2026-11-28, with Counterfactuals, Contextual Descriptions and Description Decay, a look at World Knowledge, and perhaps Relative Placement and Direction to follow): `extensions/reversion`, time turned back as part of the story, from the user's Reversion. Its foundation, Protected Memory, is not needed in Hexicon: it shares out Glulx's one protected range of memory, where Hexicon has `transient` objects, as many as a game likes, which UNDO, RESTORE, and RESTART all leave alone (tried in the VM first, with locals and what they point to surviving a restore too).

- **Snapshots, in Hexad's core** (`snapshot.hxn`): `snapshotGame()` keeps the game as the bytes of a saved game, through a `TemporaryFile`, and `restoreSnapshot(bytes)` puts it back. The retry extension's safe points now use them, and play as before.
- **Branch points**: `dawn: BranchPoint;`, `dawn.mark()` (taken before the next prompt, so reverting returns to a prompt), `dawn.revert()` (with `reversionDesc()` and a look around, or `arrive()` replaced), `dawn.visit()` (go there, call `whenVisited()`, come back), and the counts (`reversion.count`, `dawn.reversions`, `dawn.isLastRevertedTo`). Snapshots are kept in transient memory, so a reversion does not take back the branch points themselves. Nothing turns time back during a hypothetical test or a visit.
- **Recollections**: `vaultCode: Recollection;`, `remember()`, `forget()`, `isRemembered`, through reversions, RESTART, RESTORE, and UNDO.
- **UNDO**: a restore leaves nothing for UNDO before it, so the original's guard against undoing into the abandoned timeline is not needed; UNDO there says "You can't undo past the moment time turned back." `story.undoPermitted()` refuses UNDO, saying why, and `story.undoAllowance` limits it, counted in `reversion.undosUsed`.
- **Saved games**: the memory is copied into each SAVE (not into snapshots, which would nest it), and on RESTORE the copy is taken if this session remembers nothing, or if the save came from another session and nothing has been restored, restarted, or reverted in this one, as the original's default reconciling did. Tried by hand: a game saved after reading the note, restored in a new session, remembers the code, and its watch winds back to dawn.

**A limit, for later:** a visit restores twice, and a restore clears UNDO's history, so a visit cost the player UNDO of the turns before it, as a RESTORE does. The original kept it, through Glulx's own undo states. **Done, 2026-11-28, with the VM's help** (see the VM plan, `restoreGame`'s mode): a visit now sets the player's savepoints aside going (`restoreSnapshot(past, 1)`) and brings them back returning (`restoreSnapshot(present, 2)`), so UNDO goes back through the turns before it as if the visit had not been made; should the VM not find every object as it was, it forgets them as a RESTORE does, which is no worse than before. The reversion test game's second script, `walk-visit.txt`, strikes the gong (a visit) and then undoes the gong, the reading of the note, and the walk back into the courtyard.

`game-tests/reversion` checks it with a pocket watch: the code remembered through a reversion while the note forgets, the gong that visits dawn to find where the guard stood, the counts, UNDO stopped at the reversion, refused in the burning room, and run out after four.

### Safe points and RETRY (2026-11-28)

A new extension of Hexad's own, `extensions/retry`, from the idea of Michel Nizette's AutoSave extension for adv3 (2004-2008), written anew: a way back to the last point the game knows can still be won, for a game that can be lost in a dangerous stretch (a chase, a fight, a collapsing cave) without making the player guess which saved game or how many UNDOs would do.

- **The game says where danger begins and ends**: `safePoint.dangerBegins()` in the action or event that starts it, and `safePoint.dangerEnds()`. At the end of the turn the danger begins, before the prompt, Hexad saves the game as the safe point. While the danger lasts, RETRY goes back there (asking first), and `endOptionRetry`, among the options when the game ends, does too (without asking), even when the player died on the very next turn. A new danger replaces the old safe point.
- **The safe point is part of the game's state**, as the bytes of a saved game in a `ByteArray`, written through a `TemporaryFile`, which every host has (the page keeps them in memory). So a SAVE made in danger keeps its safe point through RESTORE, and UNDO before the danger began takes it away. The old safe point is let go before the new one is saved, or each would hold every one before it.
- **After a RETRY** the player is shown where they are, as after UNDO; `dangerBegins('The path ahead is crumbling. ')` adds a reminder after the room, and a function in its place is called instead.
- **Each change is announced** at the prompt ("This is a dangerous moment. If things go wrong, RETRY returns you here."), the first time with how to stop it: RETRY HIDE, and RETRY SHOW. `dangerBegins(recap, nil)` and `dangerEnds(nil)` say nothing. The player's choice outlasts a RETRY, which restores a game saved before it was made. `story.startsInDanger` saves the safe point before the first prompt.

`game-tests/retry` checks it on a cliff path: RETRY with no danger, at the safe point, cancelled, and carried out (a coin dropped since is back in hand), a fall that offers RETRY at the end, the end of danger, the notes turned off and on, and UNDO before the danger began. A SAVE and RESTORE in danger, then RETRY, was tried by hand (it writes a file, which a walk would leave in the folder).

### The cartographer (2026-11-28)

Tomas Öberg's Tads3 Cartographer library (version 0.7, 2021, CC0), ported to Hexad in the playground (`game-tests/cartographer`) with its first example: a house, its basement and upstairs, a garden, and a shore. A room crawler gives each room coordinates from its exits (with longer distances, regions, and overrides a room can give), and renderers draw the rooms the player has seen: MAP, a scaled map in text with a legend; MAP TEXT, a compact one; MAP TABLE, an HTML table with pictures for the ways; MAP MENU, the scaled map in a pane over the screen, moved with W, A, S, and D; and MAP FILES, the map written beside the game as SVG and as a Graphviz graph. The scope was the user's (2026-11-28): the text and table maps shown in the game, and SVG and Graphviz as files, since the page drops a game's inline `<svg>`; showing SVG on the page would be a change to the agreed display profile, and its own decision. Not now (2026-11-28): it waits for a game that needs it, and the way, a written `<svg>` shown as a picture, is in the VM plan's "The rich display".

It ported by renaming, about 3,000 lines of it: Hexicon's `StringBuilder`, `Map`, `entryCount`, `typeOf`, `TypePrintString`, `hasProp`, and panes for banners, and Hexad's `now.player`. A game's action cannot be called `Map`, which is Hexicon's built-in class, nor an object `mapRegions`, a property of the library's.

**What it found wrong in Hexad, and fixed:** printing text with a bar (`|`) in it from an action without a report list (any `IAction`) stopped the game with a nil object reference, in `Command.terseOK()`: the bar marks a message's terse and verbose forms, and the test of which to use read the action's report list without checking that there was one. It now takes a missing list as empty. A map still should not go through the messages at all, since everything after its first bar would be lost; the port prints it as a `StringBuilder`, which `say()` shows as it is.

**What the port put right in the library:** the scaled map had no `renderDivider`, which the menu calls, so MAP MENU stopped the original example; the table map's pictures were not in its distribution, and are now drawn (five small PNGs, with the diagonals named for the way they run); the table's room names were the page's text color on a light box, unreadable in the dark theme; its pictures' alt text, "image", filled the map on a display of text; a legend's entries ran together when one filled its column; and the maps name rooms by their `roomTitle` ("The Garden (North)"), since Hexad's `name` for a room is lower case and without punctuation. Left as the original has it: the table map's diagonals are short marks in its cells' corners, and the compact text map's names run into each other past ten characters.

MAP MENU on a display with panes waits for keys, which a script cannot give, so the walk takes it on a plain display, where it shows the map once; in a terminal and on the page it has not been tried by hand.

### Hypothetical actions (2026-11-28)

A new extension of Hexad's own, `extensions/hypothetical`, from the idea of Steve Breslin and Krister Fundin's hypoTester for adv3 (2005-2006), written anew for Hexad's actions: what would happen if an actor tried an action, found out without its trying it. A character can use it to try only what makes sense to it, and a game to suggest only commands that would work.

- **From the verify and check stages alone**, which may not change the game, so these tests leave no trace: `wouldBeLogical(actor, action, objs...)`, `isAlreadyDone(...)`, `wouldPassCheck(...)`, `wouldBeAllowed(...)` (both stages), and `hypotheticalVerify(...)`, the `VerifyResult` that decides. An object that remaps the action is verified as the parser scores it, without carrying out the other action. The check stage is tried without its preconditions, which would carry out implicit actions.
- **By carrying the action out and undoing it**: `wouldSucceed(actor, action, objs...)`, and `whatIf(func, actor, action, objs...)`, which gives what `func` returns once the action is done. Either takes several actions, each as a list, in turn (UNLOCK WITH, then OPEN). An action is carried out as an implicit action is, from verify to its after notifications, with nothing shown and no turn passing, and the VM's undo takes it all back. The answer is kept in a transient object, since a local that the function sets lives in an object that undo would restore too. The player's own UNDO is not disturbed.
- **`now.isHypothetical`** is true while any test runs, for code that cannot be undone (ending the game, asking the player, a pane, a sound, a file) to do something else, and for a verify routine to rule an action out of the tests alone, as hypoTester's `hypoIllogical` did.

**What it changed in Hexad:** its refusals of what is done already (already open, closed, locked, held, worn, lit, on or off, in, attached, fastened, clean, empty, there; not locked, worn, lit, or fastened, when undoing those) said `illogicalNow`, so nothing told "done already" from "not possible now". The 35 of them now say `illogicalAlready`, which Hexad defined and never used, and which Square Circle's port does. It ranks a little above `illogicalNow`, which could change which object a command is taken to mean; no program or game changed. The guide's table of verify results has it.

`game-tests/hypothetical` checks every function: a locked door, a key, a box, a ball Bob can take, a lever a test rules out, and a button that would end the game unless it is only being tried; and that UNDO, after a test, still takes back one turn at a time.

### The compass extension (2026-11-28)

Steve Breslin and Krister Fundin's compass extension for adv3 (version 3, 2006), ported to Hexad in the playground (`game-tests/compass`), where it stays with its credits: it is a display feature, which each game draws its own way, and its license asks for changes to be made available. A compass rose in a pane at the right of the status line lights the ways out of the player's room: nine pictures in a table, each lit way a link, on a display that shows pictures; three lines of characters in a grid pane on one that has panes of text only; nothing elsewhere. COMPASS ON and COMPASS OFF show and hide it. A test game of six rooms, *Compass Court*, has a passage that appears when a statue is pushed and a cellar that is dark until a lantern is lit; its script is checked plain and on the rich display.

It needed nothing new in Hexad. Which ways are lit is `Room.isExitListed()`, added for the Golden Skull, so the compass agrees with the exit list, in the dark too. Hexad's `CustomPane` puts it back after UNDO, RESTART, and RESTORE, where the original handled its banner itself. The compass is drawn by whichever writer suits the display at that moment, not one chosen at the start, so a game restored on another display draws the right one. The text compass has been seen in the terminal player (2026-11-28), lit as the exit list was, and hidden and shown again by COMPASS OFF and ON.

### Wasteland-T3 (2026-11-27)

Kenneth Eugene Gay's test of 2006 of a top-down role-playing map, in the manner of Wasteland and Ultima, in HTML TADS's banners: about 1,000 lines of adv3 and Steve Breslin's combat module, ported to Hexad in the playground (`game-tests/wasteland`), where it stays: the module's license asks for changes to go to its author, and some of its sounds come from other games. A map of ten rows of fourteen squares in a pane, drawn as a table of icons over a picture; a compass with rollover pictures and buttons as image maps; a pane of text; a health line; strips of tiled stone between them; a mutant that chases the player across the map; a fight; and a question in the middle of a move.

Hexicon can no longer play the original, or build it: it plays only its own images, and its system library has renamed TADS's headers. The reference TADS compiler built it, and the reference interpreter played a script (`reference/`), which shows little: most of what the game says goes to banners, which a console of text leaves out.

**On Hexad** it needed nothing new. `CustomPane` for the banners, `Sound` for the sounds, a Room's direction properties as methods for steps on the map, Daemons for the chase and the fight, `yesOrNo()` for the question, and Hexad's own greeting and default topics for the mutant. The port puts right the original's faults: its tests of being next to the mutant changed the squares they compared (`x++ == ...`); the mutant was never taken off the map when it died (the code removed the string `'mutantTile'`); after the player fled it never moved again, and a wall in its way stopped it for good (it now finds its way round, breadth first, and loses the player for three turns after they flee); a weapon's message named the command's object for the one hit; the fight's music started again every turn; and the typos.

**On the page** it found five things missing, now put right (the VM plan has them): panes inside a pane at the top, pictures in a table's cells, centered tabs, `<body>` resetting what it leaves out, and `image-rendering` for crisp pixels.

The fight's music was MIDI, which no web view plays; made into an MP3 (`sound/e3m1.mp3`, a folder the manifest bundles whole), it plays when the fight starts, with nothing else changed.

### Ruins (2026-11-25)

The first port from adv3: the sample game of the Inform Designer's Manual, from its adv3 version, rewritten on Hexad in 1,189 lines (the adv3 game is 1,578, with two files of utilities Hexad does not need). An archaeologist, five treasures to photograph where they lie and pack, a sodium lamp that burns down and is pushed from room to room, a stone ball rolled into a chasm, a priest seen only through a mask, a dictionary of glyphs, scuttling claws in the dark, and a cage that turns the player into a warthog and back. Its script, 90 commands, plays to the full score of 30.

**Hexad has most of adv3's part of it.** Lamps that run out (`extensions/fueled`), objects pushed between rooms (`canPushTravel`), stairways and connectors with barriers, `Booth`, `Platform`, `Distant`, `MultiLoc`, `Noise` and `Odor`, `Consultable` with topics matched by object, list, and pattern, the whole of the conversation the priest needs (`AskTopic`, `AltTopic`, `GiveShowTopic`, `CommandTopic`, the defaults), `EventList` and `Daemon`, score ranks, and `setPlayer`.

**What it found wrong in Hexad, and fixed:**

- **A game could not include an extension** (fixed in the change before: `include` in a manifest).
- **`explainTravelBarrier` crashed as declared.** The library declared it with two parameters and called it with one unless a flag said two, so a barrier written as declared stopped the game with "wrong number of arguments". It is now declared with one and called with as many as the game's method takes.
- **Pushing a lit lamp into a dark room described the room as dark**, because the lamp followed the player after the look. adv3's version of the game worked round the same thing with a hidden light. The pushed object now goes ahead, hidden, and comes back for the move, so its light is there when the player looks.
- **The exit list counted a refusal as an exit**: "From here you could go down or up to the forest", in the forest, after UP was refused. It now lists an exit given by a message or a method only if trying it led somewhere else. Airport and Exercise 13 had the same slip in their transcripts ("south to the terminal" in the Terminal), which are now right.
- **Three tests of the form `typeOf(x == TypeObject)`**, always true, since they take the type of a comparison. One was a real bug: after `withPresent` or `withPast`, the old tense went to `Narrator` rather than back to `story`. All three are fixed. The compiler could warn of this form.

**What adv3 has and Hexad does not**, and what the port did instead:

| adv3 | Hexad, in this port |
|---|---|
| Levels of brightness: a lamp that dims, a warthog that sees in the dark, a lamp that can be found in the dark when off | `isLit` and `visibleInDark`, which were enough; Hexad's `brightness` extension has the levels |
| `canPushTravelVia`: whether an object can be pushed through a given connector | refused in `beforeMovePushable`, which nothing called, so the refusals never happened; now Hexad's own `canPushTravelVia` (2026-11-26) |
| `ObjectPreCondition`: the camera taken first, as an implicit action | `check()` refused until the camera was held; Hexad has `ObjectPreCondition`, which the port now uses |
| `dobjFor(Default)`: one handler for any action | `Decoration` with `decorationActions`; Hexad's `dobj Default` is a decoration's, and only refuses |
| Weak words (`'(glyph)'`): "glyph" alone matches no glyph | LOOK UP GLYPH found the first glyph; Hexad has weak words, which the port now uses |
| Postures: the body left lying in the cage | Hexad's `postures` extension was not used; left out |
| Changing the messages of NPCs and the player (`npcMessages`, `playerMessages`): the priest's "You talk in riddles" for unknown words | left out; now a `CustomMessages` with `now.addressee` (2026-11-26) |

**What an author meets:**

- **`steps` is a Hexad property**, so the stairway is `stoneSteps`; the message now says so plainly.
- **A runtime error stopped the game and said only what went wrong**, not where: "wrong number of arguments", "nil object reference". Both took reading the library to place. Fixed the same day:
  - **Every image records the line each statement is on** (the compiler's line records, which only `-d` wrote before), and names its source files. It costs about 14% of a game's size: 1.71 MB to 1.95 MB for a new game on Hexad. Only `-d` adds what a debugger needs as well (the symbols, the macros, and each line's address).
  - **A runtime error shows where it happened**, as the compiler's messages do: `--> start.hxn:35`, then the lines of the game's own that led there. The built-in libraries' lines are shown down to the first of the game's, five at most, and the rest counted.
  - **A function given the wrong number of arguments is named by where it is**, and what it takes: "wrong number of arguments: the function at start.hxn:51 takes 3, and was given 2".
  - **Hexad's command loop shows the error and goes on** to the next command, rather than ending the game; UNDO takes back what the command had done.
  - It found Exercise 23's old failure at once: the exercise's preinitialization fails while it is built, so it runs again when the game starts, where `globalSymbols()` is nil (`<hexicon>/hexad/misc.hxn:2780`).
  - **A failed preinitialization now fails the build** (2026-11-25). The system library caught the error, showed it, and finished as if all were well, so the build said "Built", exited with success, and wrote an image that ran the failed preinitialization again at start-up, failing there instead, as Exercise 23 did. Now the error is shown with where it happened, the build says `error: preinitialization failed: ...`, exits with failure, and writes no image.
  - **That showed Exercise 23's cause:** its menu lists `topInstructionsMenu`, which Hexad defines only when a game defines `INSTRUCTIONS_MENU`, as its original project did (`-D INSTRUCTIONS_MENU`) and its manifest had lost. With the define it plays, for the first time since it was converted; its script is still only VERSION, CREDITS, and LOOK. Its build also warns of `missinqQ`, the exercise's own slip for `missingQ`.
  - Warnings from the built-in libraries' sources are shown in a game's build, as any source's are, with the library's file and line: checked by planting a misspelling in Hexad. (One that seemed hidden had been cut off by a pipe.)
- **`goInstead` does not end the command it replaces**, so JUMP in the burial shaft went up and then "jumps on the spot, fruitlessly" as well; `exit` after it does.
- **A connector's destination has to be a room.** One leading into the cage, a `Booth`, did nothing at all, silently.
- **The actor of the command cannot be taken out of play during it.** Moving the warthog to nil while it acts stopped the game; it is hidden instead.
- SMELL in the square chamber does not find the tortilla odour of the mist, which is a `MultiLoc` there.

**Done, 2026-11-26: what adv3 does differently.** Square Circle's proposals were all settled already (1 to 7 taken, 8 to 11 kept). Of the rest:

- **A comma before the last "or"** among three or more suggestions, as Hexad's lists have before "and": "(You could sign, refuse, or ask why.)". Two have none: "refuse or ask why". Square Circle's four transcripts changed in these lines only.
- **The Ruins table was out of date.** Hexad has `ObjectPreCondition`, weak words, the `brightness` extension, and a decoration's `dobj Default`. The port now takes the camera first with `ObjectPreCondition`, and its glyphs' "glyph" is weak, so LOOK UP GLYPH gets the book's hint and not Q1.
- **The priest talks in riddles** to a command he cannot follow (PRIEST, XYZZY). While Hexad answers a command it could not understand, `now.addressee` is the character it began with, if those words name one in scope, and a `CustomMessages` can be active only for that character. Hexad's parser loop is copied in `remapcmd.hxn`, which is the copy that runs, so both note it.
- **`canPushTravelVia(connector, dest)`**, with `cannotPushTravelViaMsg`: a thing pushed can refuse a way. It is asked wherever push travel is checked. It replaces `beforeMovePushable` and `sayPushTravel`, which nothing in Hexad called: Ruins's lamp, which must not go down into the underworld, its ball, which only rolls along the canyon, and Square Circle's four push barriers (its desk too wide for the doorway, its trough on the road) had never refused anything. All are on the new hook now, and refuse as their originals did. The ball also says it is hard to stop, or that the player strains to push it uphill, which it never had.
- **The guide has them**, each in its page's example: `ObjectPreCondition` and what `dobj Default` is, in Actions (the Belfry's hammer); weak words and pushing, in Things and Rooms (the Attic's window seat and tea chest); and `CustomMessages` with `now.addressee`, in Telling (the cat).

**Done, 2026-11-26: the small defects.** The four above, and four found since, each with a check in `hexad-fixes` or a test:

- **`goInstead` and `doInstead` end the command they replace**, as `replaceAction` does. Ruins's `exit` after its `goInstead` is gone, and without the fix Ruins's warthog jumps on the spot again.
- **A thing to get into or onto can be where an exit leads.** `in = cage`, or `east = cage`, on a room is GET IN THE CAGE (GET ON for a `Platform`), and a connector whose destination is a `Booth` takes the traveler to its room and into it. A thing that cannot be got into says so, where before nothing at all was said.
- **Taking the actor out of play during its own command** turned out not to stop the game any more. Ruins now moves the warthog to nil, rather than hiding it, and plays as before.
- **An odour's description is what SMELL on its own smells**, and a noise's what LISTEN hears, unless it has a `smellDesc` or `listenDesc` of its own. The mist's odour had only a description, so SMELL had nothing to say of it. That it was a `MultiLoc` did not matter. Exercise 21's LISTEN now describes its radio's music, too.
- **A door's lock can be a rule**, `isLocked = (!card.isIn(now.actor))`. The other side follows the rule as it stands, where before preinitialization copied its first value across, and the other side's own default (locked) was copied back over the rule.
- **What is attached to a thing is said of it as "it"**: "A brass hook. Attached to it is a small picture." (and "Plugged into it", for plugs), not "You see a small picture attached to the brass hook."
- **An object's description after its name is reported on its own line** when something in it is wrong, not on the line of the property after it. Every value of an object's template had taken the line where the template ended.
- **The compiler warns of `typeOf(x == TypeObject)`**: the type of a comparison is always the same, so the comparison belongs outside the call.

### Calder Ridge, the tutorial's game (2026-11-29)

What writing the long-form tutorial's game finds in Hexad (see [the tutorial's plan](tutorial-plan.md)).

- **An implied action's failure went unsaid.** A door that can't be opened (`isOpenable = nil`, with a `cannotOpenMsg`) said why when the player typed OPEN. After that, going through it said "(first trying to open the great door)", and nothing more, every time. An action leaves out a failure message from `verify()` that is the same as the last one it showed, which is meant for a command with several objects (TAKE ALL). An implicit action is a new instance of the action, made by `createInstance()`, and it inherited `lastVerifyMsg` from the action as the last explicit command had left it. That command's `reset()` had cleared it at its start, not at its end. `tryImplicitAction()` and `nestedActorAction()` now clear it on the new instance. A locked door was not affected, since its failure comes from `check()`.
- **A conversation ended with a character the player carries.** Sam, a voice on the phone in the player's pocket, was talked to in one room, and asked something in the next: the question was met with his greeting, as if the player had only then picked up. An actor's `beforeTravel()` ends the player's conversation with it when the player travels and the actor is not following. It now leaves it be when the actor is in the traveler, and so goes along. All the games play as they did.
- **Typed curly quotes weren't understood.** A player on a phone, or with smart quotes on, types IT’S and DIRECTOR’S with a curly apostrophe, and the dictionary has them with a straight one: SAY IT’S A COVER-UP got the default answer. `cmdTokenizer.tokenize()` in the English module now reads ‘ ’ “ ” in the player's input as ' and ", before the words are split. All the games play as they did.
- **Every ending showed two blank lines after its banner.** `endStory()` wrote it as `'\b*** {1} ***\b\b'`, against the convention that `\b` is a blank line meant as one. It writes one now (the user, 2026-11-29). Every transcript that reaches an ending changed by that line and no other: 17 of game-check's, and Golden Skull's rich document by a `<br>`, the guide's Lighthouse and Well House, and the tutorial's chapters 8 and 12 to 14.
- **The suggestions' options interrupted the story.** The first list of suggested topics was followed by a note, "(Enumeration of topic suggestions can be toggled on and off using the command ENUM SUGGS.)", in the tutorial just after Sam asks what it is. The user chose (2026-11-29): the note is gone, and the instructions (HELP's INSTRUCTIONS, on conversation) say it instead; on a display that shows links, suggested topics are links by default (`linkSuggestions`); and the commands have plain names, NUMBER TOPICS and LINK TOPICS, for ENUM SUGGS and HYPER SUGGS, with no aliases. The actions are `NumberTopics` and `LinkTopics`, and the lister's properties `numberSuggestions` and `linkSuggestions`, in the conversation, the cmdhelp extension, and the consultsuggs and thoughtsuggs extensions; LINK TOPICS's message has an id of its own, where it shared NUMBER TOPICS's. Five of game-check's transcripts lost the note (Hexad Fixes, and Square Circle's four), and the tutorial's chapters 12 to 14; chapter 14's rich document shows the answers to Sam's question as links.
  - **Found with it, not looked into:** in a scenario, the list of suggestions that `<.topics>` makes after a step's last command is not in what the step's `mentions` sees, though a transcript has it.
- **Nothing told a game when a fact was revealed.** The tutorial's score, a point a fact, looked every minute with a daemon. A `Fact` now has `whenRevealed()`, called by `libGlobal.setRevealed()` the first time it is revealed, by a tag or from code, and never again; it does nothing unless a game gives it something to do. Anything else revealed that has the method has it called too. The user asked for it (2026-11-29). The tutorial's chapter 13 scores with it, and all the games play as they did.

## Open questions

1. Hexad's words: decided and made, above, except the later ones.
2. Story testing: done (2026-11-28), as the scenarios extension and `hexicon test` (above, and [story-testing.md](story-testing.md)). Hexad's `Test` and its assertion commands are kept; a game's scenarios are its manifest's `tests`, built only for debugging; and a walkthrough prints for players too (`--for-players`), in words the author gives them, each part closed until it is opened.
3. Choices, as Twine and ChoiceScript games offer them, alongside the parser: a draft for discussion (2026-11-29), in [choices-plan.md](choices-plan.md). Its first part is choice moments in a parser game, as an extension.

Settled since the draft: compatibility with adv3Lite games (none is owed, above); whether the English messages are a module of their own (they are, as `lib/hexad/english` with its own manifest); and which of adv3's features to bring back (2026-11-26). The likely ones were the senses, nested rooms and postures, and report grouping. Square Circle, which uses 148 of adv3's classes, answered it (Square Circle, "What Hexad should take from adv3", above): none needs bringing back. The senses across rooms are Hexad's `SenseRegion`, nested rooms and postures its rooms and the `postures` extension, and what adv3 did better was in the behavior of things Hexad has, which is now Hexad's too (listing in the source's order, announcing commanded travel, the closed status, implicit actions announced, and the rest). Report grouping came up only as wording: Hexad reports what one command did to several objects in one line, where adv3 gave each its own, and that is Hexad's choice.

## Milestones

1. **The fork.** Hexad is adv3Lite 2.2.3.2 under its new name, built from a `hexicon.toml`. Exit: Airport and the manual's exercises replay identically on it. Done (2026-11-23):
   - **What is in `lib/hexad`:** adv3Lite's sources, `advlite.h`, its English, and its extensions, byte for byte. Its `adv3Lite.tl` and English `.tl` are now `hexicon.toml` manifests named Hexad and Hexad English, with the sources in the same order.
   - **What is left out:** the manual, the templates, and the cut-down variants (`adv3Liter`, `adv3Litest`). The web variant's `browser.t` and `menuweb.t` are kept, but are not in the manifest yet.
   - **The check (`tools/compile-tests/hexad-compare.sh`):** Airport and the ten exercises of the manual, each built on adv3Lite and on Hexad and preinitialized, give identical images, which is stronger than replaying them. Exercise 23 warns of an undefined `topInstructionsMenu` and stops with a run-time error while it is preinitialized; it does the same on adv3Lite.
   - **What still said adv3Lite:** the code, so the fork is a pure copy in the history. The library's `ModuleID` named it "adv3Lite Library" until milestone 3's first step.
2. **In Hexicon's language.** Hexad's sources become `.hxn` through the converter (language milestone 2, done 2026-11-23). Exit: images identical to milestone 1's without preinitialization, and the same play with it. Done (2026-11-23):
   - **The conversion:** `hexicon convert` made Hexad's 80 sources and headers `.hxn` files, with 28 names renamed. It now also updates a manifest that is already there: a `.t` source the conversion makes a `.hxn` file is named without its extension.
   - **The images differ when preinitialized.** Ten of Hexad's files now include `hexicon.h`, so a game on Hexad has 13 more function names and 11 more macros than one on adv3Lite. adv3Lite looks through those tables during preinitialization, so the objects it makes then are numbered differently.
   - **So the check was byte for byte both ways.** Without preinitialization, each game on Hexad was compared with the same game on adv3Lite as it is. With preinitialization, it was compared with adv3Lite plus `#include <hexicon.h>` on the same lines of the same files as Hexad: the same names and macros, module for module, differing only in how the calls are spelled. Airport and all ten exercises gave identical images both ways, 22 of 22.
   - **Corrected later:** this milestone's report said Exercise 15 played differently on Hexad because of that numbering. It does not. The exercise's `detonator` calls `randomize()` when the game starts, which made it play differently on every run, even of one image, until `--norand` covered it (milestone 3). Played repeatably, Exercise 15 is the same on Hexad, on adv3Lite with `hexicon.h`, and on adv3Lite as it is.
3. **The language's features adopted.** Checked names, action declarations, and modules come in as the language gains them. Each step is checked by the same games still playing the same. Done, as far as the language has gone. The tools this milestone names, `hexad-compare.sh`, `tools/explore.py`, and `hexicon convert`, were removed in the break; Hexad is checked by `tools/game-check.py` since. The steps:
   - **Hexad names itself** (2026-11-23). Its `ModuleID` is now `moduleHexad`, named "Hexad", version 0.1.0 (Hexicon's). The VM's line in VERSION drops "T3": "VM (hexicon) version 0.1.0". This is Hexad's first break with adv3Lite: a game that refers to `moduleAdv3Lite` must now say `moduleHexad`.
   - **The check is now play, with the differences recorded** (`tools/compile-tests/hexad-compare.sh`). Hexad no longer matches adv3Lite byte for byte, and will match it less as it changes. So each game is built on both, preinitialized, and played from a command script in `tools/compile-tests/hexad/`: VERSION and CREDITS, then 230 to 420 commands chosen by `tools/explore.py` on adv3Lite. The transcripts must differ exactly as `NAME.diff` there records; `--accept` records the differences when a change to Hexad is meant to make them. Today each game differs only in VERSION's two lines. Exercise 23 stops with a run-time error before its first prompt, on both, so only its build is compared.
   - **Hexicon's own names** (2026-11-24). Hexad's header is `hexad.h`, it is built on Hexicon's system library (`hexicon.h`, `ProgramObject`, `FileTypeSave`), and its own `adv3LibInit`, `adv3LibPreinit`, and the settings keys `adv3.exits` and `adv3.notify` are `hexadInit`, `hexadPreinit`, `hexad.exits`, and `hexad.notify`. Its files' titles say Hexad. `hexad-compare.sh` converts adv3Lite's games with `hexicon convert` to build them on it, and they play as recorded.
   - **Its comments in its own words** (2026-11-24). Hexad's and the system library's comments no longer speak of TADS, adv3, adv3Lite, or Mercury, nor credit anyone, and name the files as they now are (`events.hxn`, not `events.t`). One message changed with them, the system library's about a circular module dependency, which named `_main.t`. Games play the same.
   - **Built into Hexicon** (2026-11-24), as the system library is, so a game names `hexad` among its libraries and needs no path to it. A Hexad a build is told where to find comes first. `hexicon new` starts a game on it. The WebAssembly player, which builds no games, leaves it out.
   - **Credits removed** (2026-11-24), with permission. Hexad's sources, README, and manifest no longer carry copyright or attribution lines, its module IDs no bylines, and adv3Lite's license file is gone: Hexad is to be changed freely from here. Only comments and the unshown bylines changed, so games play the same.
   - **Two of adv3Lite's slips fixed** (2026-11-24), found by checked names (language milestone 3) run over Hexad's sources. A `ListGroup`'s `groupSuffix`, which game code is to define, was never shown, because the library displayed `groupSufffix`. And an action's `optionsExcplained = nil` set nothing: it now sets `optionsExplained`, to the same nil it had. Neither changes what Airport or the exercises show.
   - **Actions and handlers are declarations** (2026-11-24, language milestone 4). `hexicon convert` rewrote Hexad's 548 uses of adv3Lite's macros as `action Take(dobj): TAction`, `dobj Take { ... }`, and `dobj Search as LookIn`. Games built on it give identical images, debug builds included. `advlite.h` still defines the macros, for games not yet converted and for the forms with no declaration of their own (`asDobjWithoutVerifyFor`, `MMTIAction`).
   - **Verb rules are declarations** (2026-11-24, language milestone 6). `hexicon convert` rewrote Hexad's 288 `VerbRule`s as `verb Take ('take' | 'get') multiDobj: ...`, with `for` where a rule's name is not its action's (`verb SetDownWhat for Drop 'set' 'down':`). Games built on it give identical images. `hexad.h` still defines `VerbRule`, for games not yet converted and for its shortcut macros (`DefineTVerb` and the rest).
   - **Hexad is imported** (2026-11-24, language milestone 5). Its manifest names `advlite.h` as the header a Hexicon source gets by `import hexad;`, and its own sources import it rather than including it. The images are the same.
   - **`hexicon run --norand` makes play repeatable** even for a game that reseeds at random. It used to leave only the start-up seed out, as the reference's `-norand` does, so a `randomize()` in the program still drew on the system's entropy. Now every seed is the same.
4. **Hexad's own words** (above). Each decided rename is made through Hexad, its English, its extensions, the guide, and the game tests together, and checked by the games playing the same. Done so far: the built-in renames (vocabulary.md, 2026-11-24), so Hexad uses `Map`, `Decimal`, `typeOf`, `regexMatch`, and the rest; and `CommandRule`, `showMsg`, and `msgText` (2026-11-25), with the games playing the same. And `now` (2026-11-25), above. And the banner classes as panes (2026-11-25). Hexad's own `get` methods were weighed and kept (above). Hexad's words are done.
5. **adv3's depth as modules.** The senses, nested rooms and postures, and whatever else was chosen, each optional and with a test game of its own. Not needed (2026-11-26): the Square Circle port found Hexad has each already, and brought adv3's better behavior into Hexad itself rather than into modules (open questions, above). The milestone is closed; what a game written for Hexad finds missing will be added as it is found, with a test game, as the extensions are.
