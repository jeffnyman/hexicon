# Choices Plan

Status: draft for discussion, 2026-11-29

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
- **A condition**, `isAvailable`, leaves a choice out of the list while it is nil; `isOnce` (true by default? see the questions) leaves out one already chosen.
- **A moment** has its text, shown when it begins and again when a choice leads back to it, and its choices, in the order the source has them.

### What the player sees

```
The ledge crumbles under your left foot.

1. Grab the root
2. Jump for the far side

>
```

- **Each choice is numbered,** and on a display that shows links, each is a link too, as suggestions are.
- **The prompt is the game's,** so the moment looks like the rest of the game; a game can give a moment a prompt of its own (`choicePrompt`).
- **The choice is echoed** as if it had been typed, as a numbered suggestion is (`<.inputline>`), so a transcript reads as what was done: `>grab the root`.

### What the prompt takes during a moment

- **A number,** or a click, or the label's words (`grab the root`, or enough of them to tell the choices apart): the choice.
- **What is outside the story** (UNDO, SAVE, RESTORE, RESTART, QUIT, SCRIPT, the help): taken as always. UNDO takes back the last choice, as it takes back a command.
- **Anything else:** recommended, by default, a message that this is a moment for choosing, with the list again, as the end of the game says what it can take. A moment can allow commands instead (`allowCommands = true`), for a moment that is an offer, not a demand: a merchant's wares, a stranger's question you can ignore. A command then ends the moment, or leaves it open (see the questions).

### How it is made

- **A new extension, `extensions/choices`**, so a game has it only when its manifest includes it (`include = ["extensions/choices"]`), and Hexad stays Hexicon's one library.
- **`ChoiceMoment`, `Choice`**, and a lister for the list, built on what lists suggestions (`suggestedTopicLister`'s numbering and links), not a second copy of it.
- **A preparser,** like `enumSuggestionsPreparser`: while a moment is current, a number or a label becomes the choice, and is made a command of its own, `CHOOSE n`, an action like any other, so that undo, the transcript, scenarios, and the turn count treat it as one. Whether choosing takes a turn (time passing, events, daemons) is the moment's to say (`takesTurn`, recommended true, as a conversation's answer does).
- **One current moment,** held by the player character's actor (as `currentInterlocutor` is), so saving and restoring keep it.
- **An ending:** a choice that leads to `nil`, or the game calling `end()`, ends the moment; a moment can also end itself after its text, with no choices left.

### Testing

- **Scenarios choose** by number or by label (`>2`, `>jump for the far side`), and assert what follows, as for any command.
- **A walkthrough** shows the choice as it is echoed, so `hexicon test --print` prints choice moments as it prints commands.
- **At build time, nothing new:** a choice's `->` is an object the compiler checks as any other. What the third part will want (every moment reachable, no moment with no way out) waits for it.

### In the reference

`hexicon doc` lists the moments in a page of their own, each with its choices, their conditions, and where each leads, linked, so a game's choices can be read as a map without playing them.

## Questions for the user

1. **Commands during a moment.** Recommended: refused by default with the list shown again, and allowed by a moment that says so. When a moment allows them, does a command end the moment (recommended), or leave it open to come back to?
2. **Once-only by default?** Recommended: a choice that leads back to its moment can be chosen once (`isOnce = true`), as a menu of questions usually wants; a game makes one repeatable by saying so.
3. **Does choosing take a turn?** Recommended: yes by default, as answering in a conversation does, so events and daemons go on; a moment can say no.
4. **Words or numbers in the transcript?** Recommended: the label, echoed as if typed (`>grab the root`), so a transcript reads as a story.
5. **A part of the tutorial, or an example in the guide?** Recommended: an example in the guide first (a short scene, with its walkthrough and scenarios checked by doc-check), and a chapter of the tutorial only if Calder Ridge has a moment that wants it.

## Later

- **Choice games with a world under them (the second way):** moments that lead to moments for most of a game, choices that move the player between rooms, and the parser opened or closed by the story.
- **Choices only (the third way):** the prompt replaced by the list, on the web player buttons, not a typed number.
- **Checks for those:** moments no choice leads to, moments with no way out, choices whose conditions are never met in any scenario.
- **Prose-heavy writing.** A choice game is mostly prose; if writing it as objects proves heavy, a lighter form for passages (a language change, and so decided in the language plan, not here).
