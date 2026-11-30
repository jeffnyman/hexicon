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

A choice's `effect()` does anything else, as a game does in an action: here, the satchel is lost. Its `isAvailable` leaves it out of the list while it is `nil`, and a choice can be chosen once, unless its `isOnce` is `nil`, so one that leads back is gone from the list after it is chosen.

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

And it reads the choices for what is wrong with them, as the map does: a choice that leads to what is no moment; a moment that nothing leads to and the game's code never names, which never begins; and a moment with no way out, which allows no commands and no choices end, however they are chosen. *The Gorge* has none of these.

[Testing a Story](testing.md) says more of scenarios.

## A map of the choices

`hexicon doc` writes, for a game with choice moments, a page of them, `choices.html`, in the bar of every page of its reference: each moment, with its choices in order, where each leads (another moment, linked, or the end of this one, or back to it), what a choice needs to be in the list (its `isAvailable`) and whether it can be chosen again, and what leads to each moment, or that the game's code begins it. A game's choices can be read there as a map, without playing them, and what `hexicon test` finds wrong with them is at its top.

## What may come

Choices in a parser game are the first part of a plan for more: whole games told in choices, with a world under them, and games of choices only. Hexicon's [choices plan](../choices-plan.md) says what may come of it.
