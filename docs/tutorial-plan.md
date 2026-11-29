# The Tutorial: Plan

A long-form tutorial: one original game, built up chapter by chapter, with a running description of how Hexicon and Hexad are used to write it. This is the plan for the game and its chapters, before any of it is written.

## Decided (the user, 2026-11-28)

- **A new game**, not a rewrite of Tidemill.
- **The premise.** A friend talks you, over a phone, into a secret facility. He believes it holds evidence of an extraterrestrial sighting, and possibly a downed craft. You sneak in, observe, gather facts, get into a computer or two, and connect the dots: is there a real conspiracy, or nothing to the story?
- **The truth is fixed, and the ending grades your conclusion** against the evidence you gathered.
- **The truth: a time machine** emerged in the present. It terrified the government, and the best cover it could think of was to play on the idea of an alien craft. The conspiracy is real; the aliens are its cover story.
- **The travelers died.** So the government has no working time machine, only one it cannot figure out how to use (the user, 2026-11-28). Nothing in the game suggests the travelers came for anyone in it.
- **The names** below stand: the Calder Ridge Annex, the Bureau of Atmospheric Survey, Sam.
- **The title: *Calder Ridge*** (the user, 2026-11-29).
- **An entirely fictional facility**, and agency, and people. Real UFO history may be named as the Bureau's own precedent: its files show Roswell was the same thing, a nod to UFO culture (the user, 2026-11-28). No real person is named.
- **About 12 to 15 rooms**, and about 14 chapters.
- **The map**, below, and what opens what (the user, 2026-11-29).
- **Testing from chapter 3 on**: every chapter from then ends with a scenario for what it added.
- **Its own track**, `docs/tutorial/`, beside the guide. The tutorial builds one game; the guide stays the place to look things up, and each chapter links to the guide pages that go deeper.
- **Its conventions**, settled earlier:
  - `<.p>` for paragraphs, and `\b` only for a blank line meant as one;
  - the real characters typed (’ and —);
  - one space after a sentence;
  - Hexad's core only, with no extensions, but for the scenarios extension that the tests need, from chapter 3 (the user, 2026-11-29).

## How it is built

- **Each chapter is a page, with a folder** holding the whole game as it stands at the end of that chapter: `docs/tutorial/03-what-you-see.md` and `docs/tutorial/steps/03/`. doc-check verifies every code block and transcript against that chapter's game, and plays its scenarios, so a library change that breaks a chapter fails the check that day. It does, since 2026-11-29: a chapter's page (a name that starts with its number) is checked against its own folder alone, and the tutorial's index against any chapter's.
- **Written in installments**: this plan, then chapters 1 to 3, to judge the format, then the rest a few at a time.
- **The tutorial finds gaps.** Where writing a chapter needs something Hexad does awkwardly or not at all, that is noted in the Hexad plan, as Tidemill's gaps were.

## The story

The names (the user, 2026-11-28):
- **The facility:** the Calder Ridge Annex, of the Bureau of Atmospheric Survey.
- **The friend:** Sam, who runs a small website about sightings, and who has never been inside anything.
- **The night:** early on a Thursday in October, a week after "the lights over Calder Ridge".

### What happened

A week ago a small craft appeared in the air over the ridge. It did not fly in: it was not there, and then it was. It came down in the field behind the annex, and was taken into the hangar. Inside were two travelers, dead: whether from the crossing or the landing, nobody at the annex knows. The craft, its log and the travelers' effects say it came from about forty years on.

The annex has the machine and cannot use it. Its engineers cannot power it, cannot read most of its controls, and do not know whether it would go again if they could. That is what frightens the Bureau most: not what came, but that it can be done, and that they cannot do it.

The Bureau's response was **Operation Lantern**: let the town believe in a UFO. A story about aliens is laughed at, and nobody laughed-at goes looking for the truth. So the annex has been dressed with alien evidence, made by a film effects company, and a rumor helped along. Sam's tip came from it.

### The evidence, and how the suspicion turns

Each piece is a Fact (see [Conversation keys and nodes are objects](hexad-plan.md)): something the player learns by seeing, reading, or being told. Telling Sam about one is `<.inform>`, and his reaction is a topic that only opens once you know it.

The evidence is laid out so that the player's suspicion turns twice (the user, 2026-11-28). First the whole thing looks like a hoax. Then it looks like nothing much, a classified project at most. Only then does the truth start to dawn. The map keeps them roughly in that order: the cover story is in the admin building, reached first; the craft is in the hangar, reached in the middle; the travelers and the craft's log are below, in the dark, behind a keycard, reached last.

**Before: the rumor**, which Sam gives you on the phone:
- lights over the ridge, a week ago;
- a flatbed truck under a tarp, seen going in at night.

**First: it's a hoax.** The alien evidence is fake, and meant to be found fake. It is deliberately silly: made to be leaked and laughed at, because a story people laugh at is one nobody looks into.

| Fact | Where | What it shows |
|---|---|---|
| Photographs of "alien beings" | the records office | rubbery, big-eyed, and plainly costumes: they look stupid on purpose |
| An invoice from Greyline Practical Effects | the records office | "creature fabrication", and "photography, to be leaked" |
| Photographs of "alien technology" | the director's office | a glowing "antigravity drive" that is a painted prop |
| A fragment of "alien alloy" with glyphs | an evidence case in the director's office | labeled for a press kit |
| The Lantern memo | the director's office, locked | "let these leak, and let them laugh": the cover, in the Bureau's own words |

**Then: there's nothing here, or a classified project.** What the hoax hides looks ordinary.

| Fact | Where | What it shows |
|---|---|---|
| The craft | the hangar, under its tarp | small, two seats, panels and fasteners: to all appearances nothing humans could not build |
| The engineers' notes | the hangar | it will not power up, and nobody knows how it would be flown |
| A hull plate | the hangar, on the craft | a maker's mark, of a company in the next town, "est. 2049": the first crack, and easy to miss |

**Then it dawns.** What fits neither a hoax nor a secret aircraft:

| Fact | Where | What it shows |
|---|---|---|
| The travelers | the cold room | two bodies, plainly human: after the photographs, the surprise |
| The autopsy notes | the cold room | fillings of a kind no dentist uses, an implant of no known make |
| Their effects | the cold room | a coin dated 2063; an ordinary-looking phone, years ahead of any |
| The radar log | the comms room | no track before the object: it appeared |
| The craft's log | the lab terminal, from a recovered drive | its entries count down to the night it appeared, from 2066 |
| A staff email | the director's computer | "It isn't from out there. It's from out then." |

**Deepest: it has happened before.** In the director's safe, the Bureau's file on its precedent: Roswell, 1947, was a craft that appeared, and the stories that followed were its cover. Finding it is not needed for the full ending, but it adds to it, and to the score.

### Connecting the dots, and the endings

At the end, out past the fence, Sam asks the question: **so what is it?** The player answers in a conversation node, by SAY: it's aliens; it's nothing; it's a cover-up of something here on Earth; it's a time machine. Then Sam asks how you know, and the ending is graded by the answer together with what the player has learned:

| Conclusion | Graded |
|---|---|
| Nothing | wrong: you missed the cover-up |
| Aliens | fooled: you took the planted evidence at its word |
| A cover-up, of something earthly | half right: the cover is seen through, the truth not reached. This is where the middle of the game leads, so it is the trap a careful but incomplete player falls into |
| A time machine, without the facts for it | a lucky guess: Sam doesn't believe you |
| A time machine, with them | the full ending |

**Caught** is a losing ending of its own: the guard finds you, or the day shift arrives at six.

The score counts the facts found, of each layer, and the right conclusion.

Open: a closing beat for the full ending. It must not suggest the travelers came for anyone in the story. For example, the last entry in the craft's log: the date and time of its arrival, a word for a successful crossing, and nothing after.

## The map

Thirteen rooms (the user, 2026-11-29); the first four are written.

| Room | Its ways out |
|---|---|
| **Service Road**, the start | east to the Fence Line; north, the chained gate, which goes nowhere |
| **Fence Line** | west to the road; north through the culvert, to the Motor Pool |
| **Motor Pool**, the yard (the flatbed) | south through the culvert; east to the Guard Post; north through the hangar door, to the Hangar |
| **Guard Post** (the rota, the desk) | west to the yard; north through the admin doors, to the Lobby |
| **Lobby** | south to the Guard Post; west to the Records Office; east to the Locker Room; north through the director's door, to the Director's Office; down through the stair door, to the Corridor |
| **Records Office** (filing cabinets, the effects invoice) | east to the Lobby |
| **Locker Room** | west to the Lobby |
| **Director's Office** (the evidence case, the memo, a computer, a safe) | south to the Lobby |
| **Hangar** (the craft under its tarp, the engineers' notes; the door's motor and crank) | south to the yard |
| **Corridor**, below, dark, no signal | up to the Lobby; west to the Lab; east to the Cold Room; north to the Comms Room |
| **Lab** (its terminal, the glyph sheet) | east to the Corridor |
| **Cold Room** (the travelers, and their effects) | west to the Corridor |
| **Comms Room** (the radar log; the one place below with a signal) | south to the Corridor |

```
                Director's Office
                        |
 Hangar     Records -- Lobby -- Locker Room
   |                    |
 Motor Pool ------- Guard Post
   |
 (culvert)
   |
Service Road -- Fence Line

Below, down from the Lobby:

        Comms Room
            |
 Lab -- Corridor -- Cold Room
```

The stairwell of the first draft is folded into the corridor. **What opens what**, so the layers come in their order:
- the guard's keycard, in the guard post's desk (chapter 4), opens the admin doors;
- the director's key, in the locker room, opens the director's door (chapter 5);
- the hangar door's crank handle is in the director's office, so the hangar comes after the admin building's hoax;
- an engineer's badge, in the hangar, opens the stair door, so what is below comes last.

That is one spine of locks, with the rooms off each free to be explored in any order. A looser order (two ways below, or the hangar open from the start) would make the turns less certain; the user chose the spine.

## Characters

- **Sam, on the phone.** Talking to someone who isn't there is one method (`canTalkTo`): Sam can be talked to while the call is up. The phone is a thing with state: on a call or not, with a signal or not, its battery, its light. Sam opens each chapter's goal in the story itself ("get past the fence", "find a way into the lab"), which is how the tutorial paces itself.
- **No one from the craft.** The travelers are dead, so the cast is two, and they are what was left behind: their bodies, their effects, the craft's log.
- **The night guard.** He makes his rounds on a schedule, which his rota on the guard post gives away. Meeting him is the caught ending, unless you are hidden. He is the tutorial's character who moves, and its lesson in time.

## The chapters

| # | Chapter | The game grows by | Teaches | Its scenario |
|---|---|---|---|---|
| 1 | The call | the service road; Sam rings | a project, `story`, a room, building and playing | none yet |
| 2 | The perimeter | the fence line, the culvert, the yard | rooms, exits, the map, writing text | none yet |
| 3 | What you see | the flatbed, the guard post | things, scenery, words, descriptions | **the first**: reaching the yard |
| 4 | Searching | the guard post's desk and locker, the logbook | containers, a thing with parts, hidden things | finding the keycard |
| 5 | Getting in | the admin doors, the lobby, the records office's filing cabinets, the locker room, the director's office | doors, locks, keys | into the director's office |
| 6 | Machinery | the crank handle, the hangar door, the hangar, the craft, the engineer's badge | mechanisms, states, parts of things | into the hangar |
| 7 | Lights out | the stair door, the corridor below | darkness, light sources | finding the way below |
| 8 | The guard | his rounds, the rota, hiding | a character who moves; events in time; the caught ending | getting past him |
| 9 | The phone | Sam's calls, the signal, the battery | talking to someone who isn't there; a thing with states | a call dropped and resumed |
| 10 | What you learn | the evidence of all three layers | facts: revealed, known, told | the planted pieces seen through |
| 11 | The terminal | the lab's and the director's computers | a new action (LOG IN), consulting | reading the craft's log |
| 12 | Connecting the dots | Sam's question, the endings | a conversation node, SAY, endings by what is known | each conclusion's ending |
| 13 | Points and help | the score, hints | achievements, the hint system | the score of a full play |
| 14 | Finishing | its look, its walkthrough | styling, `hexicon test`, a walkthrough for players | the whole game |

## Written (2026-11-29)

The first installment: chapters 1 to 3, with their games, [docs/tutorial](tutorial/README.md).

1. **The Call**: `hexicon new`, the manifest, the story, `showIntro()` and the text in it, the first room, the player, building and playing. The room's description mentions a car that isn't in the game. X CAR is taken for X EAR, a misspelling of the one word Hexad knows that is like it: the player's ear. The chapter ends on why a description is not enough.
2. **The Perimeter**: exits as rooms and as strings, one-way exits, the culvert as a `Passage` (a thing and an exit, with a `travelDesc`), the map, and the habits of writing the text.
3. **What You See**: a `Thing` and its senses, vocabulary in its four parts, weak words, what can't be taken (`Fixture`, `Heavy`, `Decoration`, `Distant`), `scenery` and what a line reads, a `MultiLoc`, the guard post, and the first scenario, *reaching the yard*.

- **The title is *Calder Ridge***, the working title kept (the user, 2026-11-29).
- **The scenarios extension is the one extension** (the user, 2026-11-29). "Hexad's core only" stands for the game. Its tests need `extensions/scenarios`, from chapter 3, since that is where scenarios are; the chapter says so.
- **Gaps the writing found:**
  - **`car` couldn't name an object.** It was a method of lists, `car()`, and no object could share a name with a property. The tutorial's car was `hatchback`, and chapter 3 explained why. Since done: `car()` and `cdr()` are gone, and an object can be called what a property is (the language plan's change 8). The car is `car`, and the explanation is gone.
  - **The build seemed to report that error twice.** It didn't: the two reports came from two commands run one after the other, `hexicon build` and then `hexicon test`, which builds the game again. Each said it once (checked 2026-11-29 with the compiler of the time, in a plain game and in chapter 3's, with and without its tests).
  - **A weak word names the thing on its own when nothing else fits.** X COAT, with no coat in the room, is the coat hook. That is right for the tutorial, but [the guide](guide/things-and-rooms.md) said a weak word "does not name the thing on its own". The guide now says it gives way.
  - **The guide's Getting Started still named a key as a string**, `openWhenRevealed = 'island'`, from before keys were objects; it is `island` now.

## Written (2026-11-29, continued)

4. **Searching**: the guard's desk as one thing with a top and a drawer (`remapOn`, `remapIn`, `subLocation`), the logbook that says where to look, the keycard in `hiddenUnder` and why it is defined last, the locker (`OpenableContainer`) and a `Wearable` jacket, and the second scenario, *finding the keycard*, which starts `after` the first and checks with `mentions`.

- **The filing cabinets and lockers moved to chapter 5.** The plan had them in chapter 4, but they are in the admin building, which the keycard opens in chapter 5. Chapter 4 searches the guard post instead.
- **The guard's locker is chapter 8's hiding place** (chapter 7's when this was written; the user agreed, 2026-11-29). Chapter 4 says so.

5. **Getting In**: the glass door as two objects; its lock a rule (`isLocked = (!keycard.isIn(me))`, `indirectLockable`) with the inside's own rule, a push bar; the card reader, a decoration with `<<if>>` in its text and a `notImportantMsg`; the lobby's three doors and Hexad's question between them; the director's door, its key on the cleaner's keyring on a `Surface, Heavy` cart; the padlocked lockers and the steel door as fixtures with a `cannotOpenMsg`; the records office's dull folders; and two scenarios, *into the director's office*, and *the glass door without the card*, which uses `startAt`.

- **The director is Dr. H. Calloway**, on his door's name plate: a fictional name, for the user to change.
- **The glass door stays open once opened.** So a player who drops the card inside can still walk back in. That is harmless, since the card opened it first. A door that closes behind the player is possible later.
- **The chapters' order and the locks' order disagree.** Chapter 6 (Lights out) takes the player below, but the stair door opens with the engineer's badge, which is in the hangar, and the hangar comes in chapter 11 (Machinery). Recommended: move Machinery to chapter 6, opening the hangar with the crank handle from the director's office, so that each chapter's game can be played through in order; Lights out, the guard, the phone, the evidence, and the terminal follow one place later. The user agreed (2026-11-29), and the table above is in the new order. The director's name stands, and so does the glass door that stays open.

6. **Machinery**: the crank handle in the director's office, with a `dobj Turn` handler (`verify()` with `illogicalNow`, `action()`, an empty `report()`); the great door, `isOpenable = nil` with a `cannotOpenMsg`, and its `height`, raised by its own `crank()` method and opened with `makeOpen(true)` at the second turn; the crank socket, whose `iobj PutIn` `check()` takes only the handle; the hangar, whose description changes when the cover comes off; the cover, a `dobj Pull` handler with TAKE, LOOK UNDER, and TAKE OFF as Pull, and `discover()`; the craft, a `Booth` that opens, with a window (`isTransparent`) and two `Component`s; and the engineer's badge, LEVEL B, on the workbench, for chapter 7's steel door. Its scenario is *into the hangar*.

- **The craft's evidence waits for chapter 10.** The hull plate and the engineers' notes are not in the hangar yet. The craft's description says only that it looks built by people.
- **A gap the writing found, and mended in Hexad.** OPEN GREAT DOOR, which can't be opened, said why. After it, going north into the door said "(first trying to open the great door)", and nothing more, every time. An action leaves out a failure message that is the same as the one it showed last, for a command with several objects. An implicit action is a new instance of the action, and it inherited the message the last explicit command showed. So once the player had tried OPEN, the implied OPEN never said why. A locked door was not affected, since its failure is a `check()`, not a `verify()`. `tryImplicitAction()` and `nestedActorAction()` now start the new instance with no message shown (see [the Hexad plan](hexad-plan.md)).

7. **Lights Out**: the steel door made a `Door`, opened by the badge's rule; the corridor, the lab, and the cold room dark (`isLit = nil`), the corridor with a `darkDesc` of its own; what can be done in the dark (an exit to a lit room, `visibleInDark` on the stair door and the phone, LISTEN); the comms room lit by its screens; and the phone in the player's pocket, with a `Flashlight, Component` on it. Two scenarios: *finding the way below*, and *the steel door without the badge*, with `holding`.

- **The phone comes into the game here, as a light.** The plan had it in chapter 9, "a thing with states". Its flashlight is the light the dark needs, and chapter 9 gives it the call, the signal, and the battery.
- **The lab and the cold room have only their furniture.** Their evidence is chapter 10's and the terminal chapter 11's. The cold room's two steel tables are empty for now.

8. **The Guard**: `guard.hxn`, the game's second source; the clock (a turn is a minute, from 1:10, and the phone shows the time); the guard, an `Actor` with no location until his round; the round, a list of rooms and minutes walked by `tick()` on a `Daemon` an `InitObject` starts, with a door that bangs as a warning, and the hangar only when its door is up; being caught, and the day shift at six, a `StoryEnding` of the game's own with UNDO offered; the guard's locker made a `Booth` and a hiding place, whose `dobj Enter` pulls the door to after `inherited()`; and four scenarios, with `Await`, `Check`, `storyEvent()`, and `happened()`: *getting past the guard* (in the lab, off his round), *hiding from the guard*, *caught by the guard*, and *caught by the day shift*.

- **The guard's round, recommended:** on the hour from two, through the guard post, the yard, the hangar if its door is up, the lobby, the corridor, and the comms room, and out to the gate. The lab and the cold room are off it. The earlier scenarios take about half an hour of the night, so they are done before his first round.
- **A gap the writing found, not mended:** every ending shows two blank lines after its banner (`'\b*** {1} ***\b\b'` in Hexad's `endStory()`), against the convention that `\b` is a blank line meant as one. Mending it changes the end of every game's transcript, so it is for the user.

9. **The Phone**: `phone.hxn`, the third source; the phone moved there with `location = me`, its states (`onCall` and `battery` kept, the signal worked out by `hasSignal()`), brought up to date by its own `tick()` on a daemon: the battery a percent every four minutes and every minute the flashlight is on, the call dropping below ground and Sam calling back where there is a signal; the flashlight's `check()` for a dead battery; Sam, an `Actor` in the phone, with `canTalkTo()` on his end and, by `modify me`, the player's; his topic entries (`HelloTopic`, `AskTopic` on things and `Topic`s, `DefaultAnyTopic`), the guard made `familiar`; and his remarks on first reaching five places, kept in a table. Three scenarios: *a call dropped and resumed*, *talking on the move*, and *the battery dying*, which uses `given()`.

- **Sam is in the phone.** A character the player talks to has to be in scope, so his voice is put where the phone is, and `canTalkTo()` says whether the call is up.
- **Sam calls back,** rather than the player calling him: a dropped call is remade with no new command. CALL could come with chapter 11's new action, if wanted.
- **The battery, recommended:** 80 percent at 1:10, a percent every four minutes and every minute of flashlight. Kept dark, it lasts the night; the flashlight left on, about an hour.
- **A gap the writing found, mended in Hexad.** Walking on from a room ended the conversation with Sam, so the next question was met with his greeting. Hexad ends a conversation when the player travels away from a character who is not following. Sam was in the phone, in the player's pocket, and went along. A character the player carries now keeps the conversation. *Talking on the move* checks it.

10. **What You Learn**: `evidence.hxn`, the fourth source; twelve `Fact`s in three layers, each revealed (`<.reveal>`) by the description or the words of what shows it, and asked about with `now.revealed()`; the evidence placed with `location` (and `subLocation`) in the rooms and containers of the other files: the alien photographs and the Greyline invoice in the records office's cabinets; the drive photographs on the director's desk, made a real desk with a drawer, the memo in it, and the alloy in a glass case; the craft's description revealing that it looks human-made, its maker's plate, and the engineers' notes; the travelers under the cold room's sheets, discovered as the craft was, with the autopsy clipboard, and a tray of their effects (the coin, and a device whose PHONE is weak); and the radar printout in the comms room. Sam's reactions are `AskTellTopic`s, active once their facts are revealed, each `<.inform>`ing him. Three scenarios, one for each layer: *the planted pieces seen through* (between getting in and the hangar, so *into the hangar* follows it), *the craft looked at* (before going below), and *what came in the craft* (after the call comes back).

- **The safe is in the director's office,** locked some other way, with the Roswell file to go in it: its combination comes with the terminal, in chapter 11.
- **Two pieces wait for chapter 11:** the craft's log, on the lab's terminal, and the staff email, on the director's computer.
- **Names, for the user to change:** Greyline Practical Effects, of Burbank (a real city, as Roswell is a real place, and no real company); Kestrel Aerospace, of Hollis Falls; the memo's words.
- **The way through takes longer, and still beats the guard.** With the evidence, the walkthrough reaches the lab just before two, and the guard's round reaches the corridor some minutes after. Chapter 14's walkthrough should keep that margin.

11. **The Terminal**: `terminal.hxn`, the fifth source; the action LOG IN (`action LogIn(dobj): TAction`), its grammar, with the forms without TO added once LOG IN alone was not understood, and `modify Thing` for what is no computer; the game's own `Computer` class (`Consultable, Fixture`, with `loggedIn`, the stages of LOG IN, and a `logInMsg()` each computer gives); the lab's terminal, logged in to with the badge, with the craft's log; the director's computer, whose password is a fact, from a note under his keyboard, with the staff email and the safe's combination; `ConsultTopic`s active while logged in, a `ComputerDefault` class of `DefaultConsultTopic`, and `Topic`s to look up; the safe's `dobj Unlock`, and TURN DIAL as it; the Roswell file in the safe, the deepest layer, and Sam's answers to the log, the email, and the file. Three scenarios: *reading the craft's log*, *the director's files* (after the guard's round, so the way back up is clear), and *the computer without the password*.

- **The craft's log, recommended:** dated entries from March to September 2066, CALIBRATION TO FORTY-ONE YEARS, and a last entry dated last Thursday at 02:14, the radar log's minute: ARRIVED. The closing beat, still the user's, may add to it.
- **The safe's combination is 7 8 47,** the date of Roswell's press release, in a file of the director's that says it is the date the Bureau began, and why.
- **Names, for the user to change:** R. Mendel, of Engineering, who writes the email; Harold, the director's first name (Dr. H. Calloway); LANTERN, his password.
- **No typing:** the password is known, as a fact, and LOG IN uses it. A game that wanted the player to type it would take the player's words, as a `LiteralAction` does (TYPE).

12. **Connecting the Dots**: `ending.hxn`, the sixth source; `theCase`, an object of the game's own, with the facts that point to time and `learned()`, by `subset()`; Sam's question as a `ConvAgendaItem` (`isReady()` a method that re-arms when the player leaves the road, `initiateConversation()`); two `ConvNode`s, the first with `YesTopic`, `NoTopic`, and a `DefaultAnyTopic` that keeps the node with `<.convstay>`, the second with `<.topics>` and four `SayTopic`s; five `StoryEnding`s of the game's own, each with UNDO; and the time machine graded by how many of the four time facts are known (two or more), the player's case told from their descriptions with `mapAll()` and `andList()`, and Roswell a paragraph more. Seven scenarios: *the truth*, at the end of the way through, and *not done yet*, *fooled*, *missed it*, *half of it*, and *a lucky guess*, each from the road with what it needs given.

- **The closing beat is drafted, and is the user's to settle:** Sam silent; the craft in the hangar waiting for a morning when someone will know how to fly it; on its drive, after ARRIVED, nothing at all; and Sam: <q>Come home. We have a lot to write.</q> It says nothing of why the travelers came.
- **The grade, recommended:** two of the four time facts (the plate, the coin, the log, the email) make the time machine the truth; one or none, a lucky guess. The other answers are graded by the answer alone.
- **Sam asks each time the player comes out with something found,** and NO sends them back; every ending offers UNDO.
- **Gaps the writing found:**
  - **Typed curly quotes weren't understood**, and are now (mended in Hexad): SAY IT’S A COVER-UP, as a phone or a smart-quotes keyboard types it, got the node's default answer. See [the Hexad plan](hexad-plan.md).
  - **A notice after the first list of suggestions,** "(Enumeration of topic suggestions can be toggled on and off using the command ENUM SUGGS.)", is Hexad's, shown once. Not mended: for the user, whether a game should show it.

13. **Points and Help**: `hints.hxn`, the seventh source; the score, twenty: `learnedPoints`, an `Achievement` that scores once for each fact (its `maxPoints` the length of `theCase.allFacts`, its description by `scoreCount` and `spellNumber()`), awarded by each fact's `whenRevealed()` (a daemon that counted what had been learned, as first written), and `truthPoints`, five, awarded with the truth; the best score worked out by Hexad; FULL SCORE offered at every ending; and the hints, a `TopHintMenu` of ten `Goal`s, each opening when its problem is met (`openWhenSeen`, `openWhenTrue`, `openWhenRevealed`) and closing when it is solved (`closeWhenSeen`, `closeWhenTrue`, `->truthPoints`), each from a nudge to the answer. The truth scenario gains a check that a full play scores every point; *points for what is learned* checks a point a fact, once. The chapter's transcript plays the hint menu with `<key>` lines.

- **The score, recommended:** a point a fact, fifteen, and five for the truth. Roswell scores as the other facts do; the plan's "adds to the score" is that point.
- **A gap the writing found, and mended in Hexad** (the user, 2026-11-29): nothing told a game when a fact was revealed, so the score looked every minute, with a daemon. A fact's `whenRevealed()` is now called the first time it is revealed, and the chapter scores with it, by `modify Fact`.

14. **Finishing**: the game's look, `calder-ridge.css`, named by the manifest's `stylesheets` (a night palette, Hexad's `roomname`, `notification`, and `parser`, and `@media (prefers-color-scheme: light)`); a class of the game's own, `paper`, for the memo, the invoice, and the radar's printout; the story's `showAbout()` and `showCredit()`; the rich display recorded as `walk.doc`; words for players on the way through (`playerTitle`, `tellPlayer`); the `Walkthrough` of the thirteen scenarios, fifty steps from the road to the truth, printed for the author and for players; and the whole game checked by `hexicon test --walkthroughs`, 28 passed.

The tutorial is written: fourteen chapters, and the game in seven sources, with its tests and its look.

- **doc-check takes longer:** about two and a half minutes now, most of it the day shift's scenario, which plays the night to six, in each of chapters 8 to 14. Since the same day, doc-check builds and plays its examples side by side, and takes between ten and twenty seconds.

## Settled since (2026-11-29)

- **The closing beat** stands as drafted in chapter 12, and so do **the names the writing made up** (Dr. H. Calloway and R. Mendel; Greyline Practical Effects, Kestrel Aerospace, Hollis Falls; LANTERN) and the memo's, the log's, and Sam's words (the user, 2026-11-29).
- **The ending's two blank lines** after its banner were mended in Hexad (the user, 2026-11-29): one now, in every game.
- **The ENUM SUGGS notice** is gone (the user, 2026-11-29): HELP explains numbering and links, the commands are NUMBER TOPICS and LINK TOPICS, and on a display that shows links, the answers to Sam's question are links.

## Open, for the user

Nothing, for now.
