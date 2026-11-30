# Choices Plan

Status: draft for discussion, 2026-11-29; its questions decided, and its first part made, 2026-11-30

## Goal

Let a Hexicon game offer choices, as Twine and ChoiceScript games do, as well as a parser: a list of what the player can do, chosen by number or by a click, where the story wants one. This plan starts with choice moments in a parser game, and leaves choice games for later.

Few systems do both well, for reasons worth keeping in mind:

- **They are written differently.** A choice game is prose, state, and branches; a parser game is a world model, with rooms, things, and actions.
- **They are played differently.** A prompt and a list of choices ask different things of a player, and a game that switches between them carelessly feels like two games.
- **Their players want different things.** A parser's players want to try anything; a choice game's want not to guess at verbs.

Hexicon is better placed than most to do both, because Hexad has much of it already:

- **Suggestions numbered and linked.** `suggestedTopicLister` lists a conversation's topics, numbered (NUMBER TOPICS) or as links (LINK TOPICS, on by default on a display that shows links), and `enumSuggestionsPreparser` turns a number the player types into the command it stands for, echoed as if typed.
- **Links in the web player and the rich display**, which send a command when clicked (`aHref`).
- **A prompt kept to a set of answers.** The end of the game (`processOptions`, `promptLoop`) asks for RESTART, RESTORE, UNDO, or QUIT, and takes nothing else.
- **Save, restore, and undo** from the VM, for everything a choice changes, as for any command.
- **Story testing.** A scenario plays commands; a choice is chosen by a command, so scenarios and walkthroughs test choices as they test the rest.
- **`hexicon doc`**, which can list a game's choices with the rest of its reference.

## Three ways to use choices

1. **Choice moments in a parser game.** The game, at a moment of its choosing (a negotiation, a dream, a fall, a decision the story turns on), shows a few choices. The player picks one by its number or a click; what was chosen happens; and the moment goes on to more choices or ends, and the prompt is as it was. **This plan's first part.**
2. **A choice game with a world under it.** Choices move the player through real rooms and change real things, so the world stays consistent, and a game can open the parser where it likes. Later.
3. **Choices only.** No prompt at all, as in Twine; the game keeps Hexicon's saves, undo, testing, and web player. Later.

All three are one model, a moment and its choices; they differ in how often the game is in a moment, and in what the prompt takes outside one. So the first part is made to grow into the others, not to be thrown away.

## The first part: choice moments

### What an author writes

A moment is an object; its choices are in it, as a conversation's topics are in an actor.

```
ledge: ChoiceMoment
    "The ledge crumbles under your left foot. "
;

+ Choice 'Grab the root' ->ledgeHanging
    "You catch the root, and hang there. "
;

+ Choice 'Jump for the far side' ->nil
    "You land hard on the far side, and roll. "
    effect() { me.moveInto(farSide); }
;

+ Choice 'Shout for Mara'
    "Mara does not answer. "
    isAvailable = (mara.isIn(cliffTop))
;
```

and begins it where the story wants it, from any code: a room's `travelerEntering`, a scene, a topic's response, an event:

```
    ledge.begin();
```

- **A choice** has a label (what the list shows), a response (what is shown when it is chosen), an `effect()` (anything else, as a game does in an action: move things, reveal a fact, set a value, start a scene), and where it leads: another moment, or `nil`, which ends this one. With no `->`, it leads back to the same moment, its choices shown again (what was chosen once-only, below, gone).
- **A template**, `Choice template 'label' ->leadsTo? "response"?;`, as Door's is written with `->otherSide`, so nothing in the language changes.
- **A condition**, `isAvailable`, leaves a choice out of the list while it is nil; `isOnce` (true by default) leaves out one already chosen.
- **A moment** has its text, shown when it begins and again when a choice leads back to it, and its choices, in the order the source has them.

### What the player sees

```
The ledge crumbles under your left foot.

1. Grab the root
2. Jump for the far side

>
```

- **Each choice is numbered,** and on a display that shows links, each is a link too, as suggestions are.
- **The prompt is the game's,** so the moment looks like the rest of the game, unless the moment gives one of its own (`choicePrompt`).
- **A number is echoed** as the choice's words, as a numbered suggestion is (`<.inputline>`), so a transcript reads as what was done; words and a click are the choice's words already.

### What the prompt takes during a moment

- **A number,** or a click, or the label's words (`grab the root`, or enough of them to tell the choices apart): the choice.
- **What is outside the story** (UNDO, SAVE, RESTORE, RESTART, QUIT, SCRIPT, the help): taken as always. UNDO takes back the last choice, as it takes back a command.
- **Anything else:** by default, a message that this is a moment for choosing, with the list again, as the end of the game says what it can take. A moment can allow commands instead (`allowCommands = true`), for a moment that is an offer, not a demand: a merchant's wares, a stranger's question you can ignore. A command then ends the moment, and is done.

### How it is made

- **A new extension, `extensions/choices`**, so a game has it only when its manifest includes it (`include = ["extensions/choices"]`), and Hexad stays Hexicon's one library.
- **`ChoiceMoment` and `Choice`**, and `choiceManager`, which keeps the current moment (so saving, restoring, and undo keep it, as they keep any object's state), lists the choices (numbered, and links where `suggestedTopicLister` makes suggestions links), and does what is chosen.
- **A preparser,** like `enumSuggestionsPreparser`: while a moment is current, a number or a choice's words become the choice, noted, and the command `CHOOSE`, an action like any other, so that undo, the transcript, scenarios, and the turn count treat it as one; UNDO and AGAIN say it as the choice's words. Whether choosing takes a turn (time passing, events, daemons) is the moment's to say (`takesTurn`, true by default, as a conversation's answer does).
- **Commands refused** where Hexad does a command (`Command.exec`), so what a choice's own effect does is not refused; what is outside the story is a `SystemAction`, and is never refused.
- **An ending:** a choice that leads to `nil`, or the game calling `end()`, ends the moment; a moment can also end itself after its text, with no choices left.

### Testing

- **Scenarios choose** by number or by label (`>2`, `>jump for the far side`), and assert what follows, as for any command.
- **A walkthrough** shows the choice as it is echoed, so `hexicon test --print` prints choice moments as it prints commands.
- **At build time, nothing new:** a choice's `->` is an object the compiler checks as any other. What the third part will want (every moment reachable, no moment with no way out) waits for it.

### In the reference

`hexicon doc` lists the moments in a page of their own, `choices.html`, each with its choices, their conditions, and where each leads, linked, so a game's choices can be read as a map without playing them (2026-11-30, below).

## Decided (the user, 2026-11-30)

1. **Commands during a moment** are refused by default, with the list shown again; a moment that allows them (`allowCommands`) is ended by a command, which is then done.
2. **Once-only by default:** a choice can be chosen once (`isOnce = true`), and is left out of the list after; a game makes one repeatable by saying so.
3. **Choosing takes a turn** by default, so events and daemons go on; a moment can say no (`takesTurn = nil`).
4. **The transcript has the choice's words:** a number is echoed as them.
5. **An example in the guide first:** the page Choices, and its example, *The Gorge*, checked by doc-check, with a scenario that chooses by words and by number; a chapter of the tutorial only if Calder Ridge has a moment that wants it.

## Made (2026-11-30)

- **`extensions/choices`:** `ChoiceMoment` (its text, `allowCommands`, `takesTurn`, `timesBegun`, `begin()`, `end()`, `onEnd()`), `Choice` (its label, response, `effect()`, `isAvailable`, `isOnce`, `timesChosen`, and `->leadsTo`), `choiceManager` (the current moment, `current`), the preparser, and the action `Choose`; the templates in `hexad.hxh`.
- **The guide's page, Choices,** with *The Gorge*: a plank that snaps on a rope bridge, a choice that leads back and is gone from the list after, one that leads on to another moment, one that ends the moment and loses the satchel, a refused command, UNDO, and an offer that any command ends; and its scenario.
- **What the parser cannot make a command of** (a word it does not know, a verb with nothing to act on), during a moment that does not allow commands, is refused as a command is, and asks no question for the next input to answer (2026-11-30). Hexad shows such an error through `Parser.showParseError(err)`, which the extension overrides; in a moment that allows commands, the parser's own message is shown, and the moment stays.
- **The map, in the reference** (2026-11-30): `choices.html`, for a game with moments, and in its bar: each moment, linked, with its place, its comment's first sentence, what is so of it (a command ends it; choosing takes no turn), and what leads to it (each choice, by its moment and label) or that the game's code begins it; and a table of its choices, in the order the source has them: the label, where it leads (a moment, linked on the page; "ends the moment"; "back to this moment"), its `isAvailable` as written, whether it can be chosen as often as one likes, and its place. A choice is usually an object with no name, which the reference had left out: `document()` now gives those too (`Documented::anonymous`), and every object the properties it gives a value written out whole (`DocObject::values`: a string, an object's name, `nil`, `true`, a number), its template's and its `location` among them, which is how a choice is known to be in its moment.
- **A moment's own prompt** (2026-11-30): `choicePrompt`, shown while the moment is current, in place of the game's. Hexad shows its prompt through one function, `showCommandPrompt()` (the message `command prompt`, which a game can give text of its own for), wherever it reads a command: its main loop, its test sequences, and the sysrules extension's rule; the choices extension modifies it.

With that, the first part is whole.

- **Checks** (2026-11-30). Read from the sources, by `hexicon test` (when a game has the extension) and at the top of the map: a choice that leads to what is no moment; a moment that nothing leads to and the game's code does not name (it is looked for in the sources' text, outside comments, its definition, and choices' `->`), which never begins; and a moment with no way out, which allows no commands and that no choices end: none leads to `nil` or to a moment with a way out, and they are not all chosen once and lead back, which would run out. Conditions are not read, so a way out a condition shuts is not seen. And played, by `hexicon test` after the scenarios: the moments never begun, and the choices never listed and listed but never chosen, in any scenario. The game keeps what was begun, listed, and chosen in a transient object, `choiceCoverage`, so restoring and undoing between scenarios keep it, and the scenarios extension writes it with its results (`choice-moment` and `choice` lines) when the game has the choices extension. Both are notes: a test passes or fails as before.

## The second part: a choice game with a world under it

Draft for discussion, 2026-11-30.

In the first part, a parser game has moments of choosing. In the second, the balance turns over: a game is played mostly by choosing, and the world under it (rooms, things, characters, Hexad's rules for them) is as real as a parser game's. What a player chooses is done in that world, and so is checked by it: a choice to take the lamp is a TAKE LAMP, which the lamp can refuse; a choice to go north is travel, through a door that may be locked. That is what no choice system has: in Twine or ChoiceScript the world is what the author's variables say, and every rule of it is the author's to keep by hand.

### What is new

- **A choice game.** `story.choiceGame = true` says the parser is closed: every prompt is a moment's. When no moment is current, the moment of the place the player is in begins (below), so there is always one. A moment can still open the parser (`allowCommands`), for a game that wants a command now and then.
- **A place's moment.** A room has a moment of its own, `RoomMoment`, begun when the player arrives, or when no other moment is current there. Its text is the room's description, unless it gives its own.
- **Exits as choices.** A room's moment lists its exits as choices, made from them: "Go north, to the Rope Bridge". Choosing one is travel, as GO NORTH is: a locked door refuses it with its own message, and the moment of the room arrived in begins. (`listsExits`, true by default in a choice game.)
- **Actions as choices.** An `ActionChoice` is a command the player could type, offered as a choice: its action and its objects (`'Take the lamp' action = Take, dobj = lamp`). It is in the list only while Hexad would allow it (found by trying it hypothetically, as the hypothetical extension does: `hypotheticalVerify`), so a lamp already held is not offered to take, and a locked box is not offered to open. Choosing it carries out the command, with everything a command does, and is echoed as one (`>take the lamp`).
- **A thing's choices.** A thing can offer choices of its own, in whatever moment it is part of (`thingChoices`): the lamp, wherever it is, offers to light it. They join the list of the moment of the place, after its own.
- **A character's choices.** A conversation is choices already, in Hexad's suggested topics; in a choice game, talking to someone lists them as choices (ASK, TELL, SAY), in a moment of the conversation, which ends with it.
- **State.** What a choice game keeps (trust, wounds, money, what is known) is properties of objects, as in any Hexad game, and Hexad's facts and knowledge; a condition is an expression of them. Nothing new is needed, and nothing like ChoiceScript's `*stat_chart`, unless a game wants to show them (a status line, or a page, later).

### A sketch

```
story: Story
    choiceGame = true
;

hall: Room 'Hall'
    "A cold hall. A staircase goes up, and the front door is north. "
    north = frontDoor
    up = landing
;

+ lamp: Thing 'brass lamp'
    "A brass lamp. "
;

// The hall's moment: its description, its exits, and what else it offers.
hallMoment: RoomMoment @hall
;

+ ActionChoice 'Take the lamp' action = Take dobj = lamp;
+ Choice 'Listen at the stairs'
    "Something creaks above. "
;
```

which a player sees as:

```
Hall
A cold hall. A staircase goes up, and the front door is north.

1. Take the lamp
2. Listen at the stairs
3. Go up, to the Landing
4. Go north, through the front door
```

Once the lamp is taken, it is not offered again: TAKE LAMP is no longer allowed.

### How it is made

- **On the first part.** A `RoomMoment` is a `ChoiceMoment`; an `ActionChoice` and the exits' choices are `Choice`s whose `effect()` carries out a command, as `nestedAction` does, and whose `isAvailable` asks whether it would be allowed. The preparser, the action CHOOSE, undo, the map, the checks, and the coverage all work as they do now.
- **The parser closed.** With `story.choiceGame`, a command is refused as a moment refuses one, and when a choice ends a moment with nothing after it, the place's moment begins, so the game is never at a bare prompt.
- **Travel.** After travel, the moment of the room arrived in begins (as `afterTravel` begins one now, but by itself).
- **The map, and the checks,** take in the rooms: a room's moment is reached by travel, and a choice game's map shows each room with its moment, its exits, and its choices. A place with no exit and no choice that leaves it is a moment with no way out.

### Decided (the user, 2026-11-30)

1. **Both, as one machinery:** a room can have a moment in a parser game (a hub, which takes commands), and `story.choiceGame` makes every room's moment what is played.
2. **An action choice that would not be allowed is left out of the list.**
3. **Exits are choices by default,** with a room's moment able to leave them out (`listsExits`).
4. **No "Do something else…" by default;** a game can add a moment that allows commands.
5. **A second guide example,** played wholly by choosing, with its scenario, and a section of the guide's Choices page.

### Made: the first installment (2026-11-30)

- **`story.choiceGame`**, `RoomMoment` (`@room`, its template; `listsExits`; `allowCommands`, true in a parser game and nil in a choice game), `CommandChoice` (repeatable, and the place's moment lists what can be done after it, not the moment it was chosen in), `ActionChoice` (`action`, `dobj`, `iobj`; listed while its objects are in scope and `wouldBeLogical` says the action would be allowed, so a game with action choices includes the hypothetical extension; done as a nested action), and `ExitChoice`, which a room's moment makes for each exit the exit lister lists ("Go north", "Go north, to the Landing" once the landing has been visited, "Go north, through the front door"), done as `Go` in its direction.
- **Before each prompt** (a prompt daemon, as the room sounds are), and before what is typed is read as a choice (a scenario's steps have no prompts between them), the moment of the player's room is made current: in a choice game whenever no other is, in a parser game when the player arrives; a room's moment ends when the player leaves. In a choice game, a room with no moment has one made, of its exits. And before a prompt, the current moment's choices are listed if nothing has listed them since the last one: after UNDO, and after a number that is no choice, the player sees the choices again (*The Gorge*'s transcript has them now).
- **The map and the checks:** a room's moment says whose it is, and that its exits come after its choices; an action choice shows its command and that it is listed while the command would be allowed; and neither check of moments is for a room's moment, which being there begins and its exits leave.
- **Coverage:** a choice counts as listed when it could be chosen as what was typed was read, so that a scenario, which sees no lists, counts it.
- **Found on the way:** `DestInfo`'s constructor compared its name (`destName_ == ...`) where it meant to give it one (now given, and nil for an exit with no destination it can name, as Exercise 23 has); and the hypothetical extension named the reversion extension's `visit()` without it, a warning for any game with the one and not the other.
- **The guide:** *The Locked House*, in the Choices page's section "A game told in choices".

### Made: the second installment (2026-11-30)

- **A thing's choices:** a choice written in a thing (`++ ActionChoice 'Light the lamp' action = Light;`, in the lamp) is the thing's (`thingChoices`, set at preinit). A room's moment lists them after its own, for each thing in scope (in the room, or carried), as each is available; an action choice in a thing is done to it unless it says otherwise (its `dobj` is its thing by default). Talking to a character is one: `ActionChoice 'Talk to the keeper' action = TalkTo`, in the keeper.
- **A conversation's moment:** in a choice game, while the player is talking to someone, the current moment is `conversationMoment` (after any moment the game began, before the room's): the topics Hexad would suggest, as TOPICS lists them, gathered unseen with the suggestions numbered (each number's command, in `suggestionEnumerator`), each a `TopicChoice`, and "Say goodbye". A topic choice is the command that raises it ("ask him about the house"), which the preparser gives the parser as if typed, so everything a conversation does is done, and UNDO says it so. When the conversation ends, the room's moment is current again.
- **Topics suggested in a choice game:** a topic entry is suggested by what it matches (`autoName`, true by default in a choice game), since choosing is the only way to raise it; and Hexad's own list of suggestions (after a greeting, or for TOPICS) is not shown as well as the choices.
- **The map, and coverage:** `choices.html` has a section of the things' choices, each with its thing and its command; `hexicon test` says which of them the scenarios did not play, by the thing's name. The conversation's moment is the library's, not the game's, and in neither.
- **The guide:** *The Locked House* has the keeper, his topics, and the lamp's choice, and the Choices page a section, "Things' choices, and conversations".

## The third part: choices only

Made, 2026-11-30, as the user asked to go on to it; the choices below are the ones made in making it, for the user to change.

- **`story.choicesOnly`:** the game is played by choosing alone, and is a choice game (`choiceGame` is `choicesOnly` by default). It changes only a display that shows HTML, with links on: there the choices are a block of their own, a `<.choicesonly>` style tag, `<div class="choices only">` (in any other choice moment, `<div class="choices">`), each a link with its number (`<span class="choice-n">`) and its words; after them, in a choices-only game, links for UNDO, SAVE, and RESTORE (`<div class="choices-system">`), which can no longer be typed; and the prompt is nothing. On a display of text, it is played as any choice game, numbered, at a prompt.
- **The web player** (and so Hexicon's player, which shows the same page): its style sheet makes the choices buttons, in its base layer, so a game's own styles come first; while the newest `.choices.only` waits, it shows no command line, puts the focus on the first choice, and takes a number key as that choice; once anything is entered, every list before is marked done with (`data-used`), dimmed, and its links do nothing. With links turned off in its settings, the command line is back.
- **Checked:** `tools/web-check.js` plays a game of choices only in a browser with no window: while choices wait, a command that is a digit presses that key, and any other clicks the choice (or the link after them) of those words; and it waits for the page to load before it asks it anything. The guide's example, *The Locked House* by choices alone (`examples/house-only`, its sources and one more), has a walkthrough on a rich display (`walk.doc`), which doc-check checks, and the Choices page a section, "Choices only".
- **Not made:** a choice as a picture, or a choice on its own line between the paragraphs of a passage; and a way to choose with no mouse but the Tab key, besides the number keys, beyond what a browser does for links.

## Closed (2026-11-30)

With the three parts made, the choices work was closed out with:

- **Choices said in full:** a choice's command is never terse (`Command.terseOK`, nil while a choice is done), so taking the lamp by choosing it says "You take the brass lamp", not "Taken".
- **No blank line after a choice echoed:** after a number echoed as its choice's words, `<.p0>`, as a command's results begin, so travel's room name follows straight on.
- **More words for a choice:** `Choice.words`, besides its label's; saying goodbye takes "bye".
- **A room with nothing to choose:** in a choice game, a room of the game's with no exit given as an object, no moment of its own with choices, and nothing in it with choices of its own is found, by `hexicon test` and on the map (an exit that is code is not seen, and a game may end there).
- **Conditions are found by playing:** a condition is code, which reading cannot run; a condition never met is a choice the scenarios never had listed, which `hexicon test` says.
- **`hexicon new --choices`:** a game to start from, told in choices: the manifest with the hypothetical and choices extensions, a room, a note, and a moment with a choice to read it.

What is left is below, and waits for games that want it.

### Still later

- **A lighter form for prose**, if writing passages as objects proves heavy (the language plan's to decide).
- **Showing state**, ChoiceScript's stat charts: a page or a status line of what a game keeps.
- **A choice as a picture, or between a passage's paragraphs**, and choosing by keys besides the numbers and Tab.
- **Reading conditions,** if playing them proves not enough.
- **A part of the tutorial**, if Calder Ridge has a moment that wants one.

## Later

- **Choice games with a world under them (the second way):** drafted above, "The second part".
- **Choices only (the third way):** the prompt replaced by the list, on the web player buttons, not a typed number.
- **Checks for those:** made for choice moments (above, 2026-11-30); a choice game will want more of them, and reading conditions, so that a way out a condition shuts is seen.
- **Prose-heavy writing.** A choice game is mostly prose; if writing it as objects proves heavy, a lighter form for passages (a language change, and so decided in the language plan, not here).
