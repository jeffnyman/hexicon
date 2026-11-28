# The Tutorial: Plan

A long-form tutorial: one original game, built up chapter by chapter, with a running description of how Hexicon and Hexad are used to write it. This is the plan for the game and its chapters, before any of it is written.

## Decided (the user, 2026-11-28)

- **A new game**, not a rewrite of Tidemill.
- **The premise.** A friend talks you, over a phone, into a secret facility. He believes it holds evidence of an extraterrestrial sighting, and possibly a downed craft. You sneak in, observe, gather facts, get into a computer or two, and connect the dots: is there a real conspiracy, or nothing to the story?
- **The truth is fixed, and the ending grades your conclusion** against the evidence you gathered.
- **The truth: a time machine** emerged in the present. It terrified the government, and the best cover it could think of was to play on the idea of an alien craft. The conspiracy is real; the aliens are its cover story.
- **The travelers died.** So the government has no working time machine, only one it cannot figure out how to use (the user, 2026-11-28). Nothing in the game suggests the travelers came for anyone in it.
- **The names** below stand: the Calder Ridge Annex, the Bureau of Atmospheric Survey, Sam.
- **An entirely fictional facility**, and agency, and people. Real UFO history may be named as the Bureau's own precedent: its files show Roswell was the same thing, a nod to UFO culture (the user, 2026-11-28). No real person is named.
- **About 12 to 15 rooms**, and about 14 chapters.
- **Testing from chapter 3 on**: every chapter from then ends with a scenario for what it added.
- **Its own track**, `docs/tutorial/`, beside the guide. The tutorial builds one game; the guide stays the place to look things up, and each chapter links to the guide pages that go deeper.
- **Its conventions**, settled earlier:
  - `<.p>` for paragraphs, and `\b` only for a blank line meant as one;
  - the real characters typed (’ and —);
  - one space after a sentence;
  - Hexad's core only, with no extensions.

## How it is built

- **Each chapter is a page, with a folder** holding the whole game as it stands at the end of that chapter: `docs/tutorial/03-what-you-see.md` and `docs/tutorial/steps/03/`. doc-check verifies every code block and transcript against that chapter's game, and plays its scenarios, so a library change that breaks a chapter fails the check that day. doc-check will need to look in `docs/tutorial/`.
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

About 13 rooms. Recommended, to be settled in the next installment:

- **Outside:** the service road (the start, where Sam calls), and the fence line with a drainage culvert under it.
- **The yard:** the motor pool (the flatbed, to search), and the guard post (the guard's rota on the wall, a keycard).
- **Admin:**
  - the lobby;
  - the records office (filing cabinets, the effects invoice);
  - the director's office (locked; the evidence case, the memo, a computer, a safe);
  - the staff locker room.
- **Below:** a stairwell and corridor, dark, where the phone has no signal; the lab (its terminal, the glyph sheet); and the cold room (the travelers, and their effects).
- **The hangar:** the craft under its tarp, a hangar door with a motor and a manual crank.
- **The comms room:** the radar log, and the one place below ground with a signal.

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
| 4 | Searching | lockers, desks, filing cabinets | containers, surfaces, hidden things | finding the keycard |
| 5 | Getting in | the admin doors, the director's office | doors, locks, keys | into the director's office |
| 6 | Lights out | the stairwell, the corridor | darkness, light sources | finding the way below |
| 7 | The guard | his rounds, the rota, hiding | a character who moves; events in time; the caught ending | getting past him |
| 8 | The phone | Sam's calls, the signal, the battery | talking to someone who isn't there; a thing with states | a call dropped and resumed |
| 9 | What you learn | the evidence of all three layers | facts: revealed, known, told | the planted pieces seen through |
| 10 | The terminal | the lab's and the director's computers | a new action (LOG IN), consulting | reading the craft's log |
| 11 | Machinery | the hangar door, the craft | mechanisms, states, parts of things | into the hangar |
| 12 | Connecting the dots | Sam's question, the endings | a conversation node, SAY, endings by what is known | each conclusion's ending |
| 13 | Points and help | the score, hints | achievements, the hint system | the score of a full play |
| 14 | Finishing | its look, its walkthrough | styling, `hexicon test`, a walkthrough for players | the whole game |

## Open, for the user

- **The game's title.**
- **The closing beat** of the full ending.
- **The map**, once drafted in the next installment.
