# Choices

A parser game lets the player try anything. Sometimes a story wants something else: a moment where there are only a few things to do, and the player picks one, as in a Twine or ChoiceScript game. A plank snaps on a rope bridge; there is no time to examine the ropes. Hexad's choices extension gives a parser game such moments: a list of choices, chosen by number, by a click, or by their words, and then the game goes on as before.

This page's example, *The Gorge*, is in [examples/gorge](examples/gorge); each piece of code here is part of it.

## A moment and its choices

The choices are an extension of Hexad's, which a game names in its manifest:

```toml
libraries = ["system", { name = "hexad", include = ["extensions/choices", "extensions/scenarios"] }]
```

A moment is a `ChoiceMoment`, with its text; its choices are `Choice`s in it, each with its label (what the list shows) and its response (what is shown when it is chosen):

```hexicon
plankSnaps: ChoiceMoment
    "A plank snaps under your foot. You drop to your knees, clinging to the
    ropes, and your satchel slides toward the gap. "
;

+ Choice 'Grab the satchel' ->swaying
    "You lunge, and catch the satchel by its strap. "
;

+ Choice 'Hold on to the ropes' ->nil
    "You hold on, and the satchel tumbles into the river far below. The bridge
    stops swaying. "
    effect() { satchel.moveInto(nil); }
;

+ Choice 'Shout for help'
    "Your voice is lost in the roar of the river. "
;
```

What comes after `->` is where a choice leads:

- **Another moment** (`->swaying`): that one begins, with its own text and choices.
- **`nil`**: the moment ends, and the prompt is as it was.
- **Nothing**, with no `->` at all: back to this moment, its text and choices shown again.

A choice's `effect()` does anything else, as a game does in an action: here, the satchel is lost. Its `isAvailable` leaves it out of the list while it is `nil`. A `Choice` can be chosen once, unless its `isOnce` is `nil`, so one that leads back is gone from the list after it is chosen; a command offered as a choice (an `ActionChoice`, below) has `isOnce` `nil`, and is offered again while it can be done. A choice's `timesChosen` is how many times it has been chosen.

A moment with no choices left to list ends by itself: its text is shown, and then it ends, as a choice that leads to `nil` ends it, so a moment whose last choice leads back to it ends once that is chosen.

## Beginning a moment

A moment begins when the game says so, with `begin()`, from wherever the story wants it: a room, a scene, a topic's response, an event. *The Gorge*'s begins the first time the player steps onto the bridge, when `timesBegun`, the times it has begun, is still 0:

```hexicon
    afterTravel(traveler, connector)
    {
        if (traveler == me && plankSnaps.timesBegun == 0)
            plankSnaps.begin();
    }
```

The player sees the moment's text and its choices, numbered, and, on a display that shows links, each a link:

```transcript
>n
Rope Bridge
Planks and old rope, swaying over the river. The far side is north, and the top
of the gorge south.

A plank snaps under your foot. You drop to your knees, clinging to the ropes,
and your satchel slides toward the gap.

1. Grab the satchel
2. Hold on to the ropes
3. Shout for help
```

## Choosing

A choice is chosen by its number, or by a click, or by its words, or as many of them as tell it from the others. A number is echoed as the choice's words, so the transcript reads as what was done. Shouting leads back to the moment, and, chosen once, is gone from the list:

```transcript
>3
Shout for help
Your voice is lost in the roar of the river.

A plank snaps under your foot. You drop to your knees, clinging to the ropes,
and your satchel slides toward the gap.

1. Grab the satchel
2. Hold on to the ropes
```

Grabbing the satchel leads on to the next moment:

```transcript
>grab satchel
You lunge, and catch the satchel by its strap.

The satchel is safe, but the bridge sways harder.

1. Crawl on
2. Crawl back
```

Choosing is a command, so UNDO takes it back, and says it as the choice's words:

```transcript
>undo
One turn undone: crawl on
```

## A prompt of its own

A moment's prompt is the game's, unless its `choicePrompt` gives one of its own, shown while it is current:

```hexicon
// While it is current, the prompt asks which way.
swaying: ChoiceMoment
    "The satchel is safe, but the bridge sways harder. "
    choicePrompt = 'Which way? >'
;
```

## Commands during a moment

While a moment is current, what is outside the story (UNDO, SAVE, RESTORE, QUIT, HELP, and the rest) is done as always, and any other command is refused, with the choices shown again; so is what the story cannot make a command of, a word it does not know or a verb with nothing to act on:

```transcript
Which way? >i
This is a moment for choosing. Choose one by its number, or by its words.

1. Crawl on
2. Crawl back

Which way? >xyzzy
This is a moment for choosing. Choose one by its number, or by its words.

1. Crawl on
2. Crawl back
```

A moment that is an offer, not a demand, allows commands: then a command ends the moment, and is done, and what is not a command gets the story's usual answer, with the moment still open. Its `onEnd()` says what happens when it ends:

```hexicon
// An offer, not a demand: any command ends it.
cheese: ChoiceMoment
    "A boy with a goat is sitting by the path. <q>Cheese?</q> he asks. "
    allowCommands = true
    onEnd() { "<.p>The boy shrugs, and leads the goat away.<.p>"; }
;
```

```transcript
>i
The boy shrugs, and leads the goat away.

You are carrying a leather satchel.
```

Choosing takes a turn, as a command does, so that time passes and events go on; a moment whose `takesTurn` is `nil` lets the player choose with the clock stopped.

## Testing choices

A scenario chooses as a player does, by a choice's words or its number, and `choiceManager.current` is the current moment, or `nil`:

```hexicon
+ Step 'grab the satchel' 'Saving it leads to the bridge swaying.'
    expect = (satchel.isIn(me) && choiceManager.current == swaying)
;
+ Step '1' 'Crawling on ends the moment.'
    expect = (choiceManager.current == nil && me.isIn(ropeBridge))
;
```

`hexicon test` says, after the scenarios, which choices they did not play: a moment never begun, a choice never in the list (its condition never met), and a choice in the list but never chosen. It is a note, not a failure, of what is left to test:

```report
passed   keeping the satchel (5 steps)

1 passed, 0 failed, 0 not run

What the scenarios did not play of the choices:
    plankSnaps: "Hold on to the ropes", listed, never chosen
    plankSnaps: "Shout for help", listed, never chosen
    swaying: "Crawl back", listed, never chosen
    cheese: "Buy some cheese", listed, never chosen
```

And it reads the choices for what is wrong with them, as the map does: a choice that leads to what is no moment; a moment that nothing leads to and the game's code never names, which never begins; a moment with no way out, which allows no commands and no choices end, however they are chosen; and, in a game told in choices (below), a room with no exits and nothing to choose. *The Gorge* has none of these.

A choice's condition, its `isAvailable`, is code, which reading cannot run: a condition never met is found by playing, as a choice the scenarios never had listed (above).

[Testing a Story](testing.md) says more of scenarios.

## A map of the choices

`hexicon doc` writes, for a game with choice moments, a page of them, `choices.html`, in the bar of every page of its reference: each moment, with its choices in order, where each leads (another moment, linked, or the end of this one, or back to it), what a choice needs to be in the list (its `isAvailable`) and whether it can be chosen again, and what leads to each moment, or that the game's code begins it. A game's choices can be read there as a map, without playing them, and what `hexicon test` finds wrong with them is at its top.

## A game told in choices

A game can be played wholly by choosing, with the world under it as real as a parser game's. This part's example, *The Locked House*, is in [examples/house](examples/house): a hall, a landing, a locked front door, and its key upstairs. Its story says it is a choice game, which closes the parser: every prompt is a moment's. Its manifest includes the hypothetical extension too, which action choices need:

```toml
libraries = ["system", { name = "hexad", include = ["extensions/hypothetical", "extensions/choices", "extensions/scenarios"] }]
```

```hexicon
    choiceGame = true
```

A room's moment, a `RoomMoment`, is what can be done there. It is current whenever the player is in the room and no other moment is, and it lists its own choices, then the room's exits, each a choice to go that way. An `ActionChoice` is a command offered as a choice, its action and its objects:

```hexicon
// What can be done in the hall, besides going its ways.
hallMoment: RoomMoment @hall;

+ ActionChoice 'Take the lamp' action = Take dobj = lamp;
+ ActionChoice 'Unlock the front door with the key'
    action = UnlockWith dobj = frontDoor iobj = brassKey
;
+ Choice 'Listen at the stairs'
    "Something creaks above. "
;
```

```transcript
Hall
A cold hall. A staircase goes up, and the front door is north.

You can see a brass lamp here.

The keeper is here.

1. Take the lamp
2. Listen at the stairs
3. Talk to the keeper
4. Light the lamp
5. Go north, through the front door
6. Go up
```

The world decides what is offered and what happens. An action choice is in the list only while its objects are at hand and Hexad would allow the command, so unlocking the door is not offered until the key is held, and taking the lamp is not offered once it is taken. Choosing one carries out the command, and says what was done in full ("You take the brass lamp", not "Taken"), since the player chose the words but did not type them; and an exit's choice is travel, through a door that may be locked:

```transcript
>go north
(first trying to open the front door)
The front door is locked.

1. Talk to the keeper
2. Go north, through the front door
3. Go up
```

```transcript
>unlock
You unlock the front door with the brass key.

1. Talk to the keeper
2. Go north, through the front door
3. Go up, to the landing
```

A room with no moment of its own has one made in a choice game, of its exits, so the game never stands at a bare prompt:

```transcript
Outside
The night air, at last. The house is south.

1. Go south, through the front door
```

In a parser game, a room's moment is a hub: its choices are listed when the player arrives, and commands are taken too.

## Things' choices, and conversations

A thing can have choices of its own, written in it, which a room's moment lists, after its own, wherever the thing can be acted on: a lamp carried offers to be lit in every room. An action choice in a thing is done to that thing, unless it says otherwise:

```hexicon
// A thing's own choice, offered wherever the lamp can be acted on.
++ ActionChoice 'Light the lamp' action = Light;
```

A character is a thing, so talking to one is a choice in it:

```hexicon
++ ActionChoice 'Talk to the keeper' action = TalkTo;
```

In a choice game, a conversation is a moment of its own while it lasts: the topics Hexad would suggest, each a choice, and saying goodbye. A topic is suggested, in a choice game, by what it matches, since choosing is the only way to raise it; one that should not be suggested says so (`autoName = nil`). Choosing a topic raises it, as if it were typed, so everything a conversation does is done, and a topic raised drops out of the list as Hexad stops suggesting it:

```transcript
>talk to the keeper
“Evening,” says the keeper.

1. Ask him about the brass lamp
2. Ask him about the house
3. Say goodbye
```

```transcript
>2
Ask him about the house
“Old, and cold. The key’s upstairs,” he says.

1. Ask him about the brass lamp
2. Say goodbye
```

Until it ends, the room's choices wait: a choice game's conversation is the moment. Saying goodbye can be chosen by "bye" as well as by its words: a choice's `words` are more words that choose it.

A new game told in choices can be started with `hexicon new --choices`, which writes one room, a note, and a moment with a choice to read it.

## Choices only

A game can be played by choosing alone, with nothing typed, as a Twine game is. Its story says so, and that makes it a choice game too; *The Locked House* is played that way in [examples/house-only](examples/house-only), which is its sources and one more:

```hexicon
modify story
    choicesOnly = true
;
```

On a display that shows HTML, as the web player's and Hexicon's player's are, the choices are a block of their own, each a link with its number and its words, which the player shows as buttons; after them come UNDO, SAVE, and RESTORE, which a player can no longer type, and there is no prompt:

```document
<div class="choices only"><a href="Take the lamp"><span class="choice-n">1</span> Take the lamp</a><a href="Listen at the stairs"><span class="choice-n">2</span> Listen at the stairs</a><a href="Talk to the keeper"><span class="choice-n">3</span> Talk to the keeper</a><a href="Light the lamp"><span class="choice-n">4</span> Light the lamp</a><a href="Go north, through the front door"><span class="choice-n">5</span> Go north, through the front door</a><a href="Go up"><span class="choice-n">6</span> Go up</a><div class="choices-system"><a href="undo">Undo</a> <a href="save">Save</a> <a href="restore">Restore</a></div>
</div>
```

While the newest choices wait, the player shows no command line: a choice is a click, or the key of its number, and once one is made, the choices before it are dimmed and done with. On a display of text alone, where nothing can be clicked, the game is played as any choice game is, by number or by words, at a prompt. And a player who has turned links off in the web player's settings has the command line back.
