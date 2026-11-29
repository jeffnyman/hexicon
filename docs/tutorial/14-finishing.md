# 14. Finishing

*Calder Ridge* is complete: it can be played from the road to the truth, lost in five ways, scored, and hinted. This last chapter finishes it for its players. It gets a look of its own on a display that shows one, words for ABOUT and CREDITS, and a walkthrough, printed for players from the scenarios that check it. And the whole game is checked, from beginning to end, with one command. The game at the end of it is in [steps/14](steps/14).

## A look of its own

On a rich display, Hexicon's player or a web browser, a game can have a look: colors, type, how each part of its text is set. The look is a **style sheet**, in CSS, named in the manifest:

```toml
# Its look, on a display that shows it.
stylesheets = ["calder-ridge.css"]
```

The game takes place at night, so its look is a night:

```css
/* The whole game: a dark page, and type that reads well on it. */
body {
  background: #11161c;
  color: #d8dee5;
  font-family: Georgia, "Times New Roman", serif;
}
```

`body` is the game's page. Hexad marks its own text with classes, so the room's name and the asides, such as the score's, can be set apart:

```css
/* Hexad's own text, by its classes: the room's name, and its asides. */
.roomname {
  font-variant: small-caps;
  letter-spacing: 0.06em;
  color: #a9c8e2;
}

.notification,
.parser {
  color: #98a3b0;
  font-size: 0.9em;
}
```

A player can ask their display for light colors, and a game's look can answer with `@media`:

```css
/* A player who asks for light gets the same night, at dawn. */
@media (prefers-color-scheme: light) {
  body {
    background: #f4f1ea;
    color: #22262b;
  }
```

The player's own settings come first, if they say so: colors, type, size. A look is the start of how a game is read, and should never be the only way to read it. Light type on a dark page, as here, needs enough contrast between them.

## Paper

What the player reads in the game is of two kinds: what the game tells them, and what they find written down. The memo, the invoice, and the radar's printout are typed or printed, and on a rich display they look it. That is a **class of the game's own**, in a `<span>`, in a paragraph of its own:

```hexicon
    readDesc = "It reads:
        <p><span class=\"paper\">OPERATION LANTERN. The town has its lights;
        let it have its aliens. The materials are to be found, photographed,
        and passed about. Let these leak, and let them laugh. Nobody laughed
        at goes looking for the truth.</span><.reveal lanternMemo> "
```

```css
/* The game's own class: what is typed or printed, on paper. */
.paper {
  display: block;
  margin: 0.6em 1.5em;
  padding: 0.6em 0.9em;
  border-left: 3px solid #b23a2e;
  background: #ece6d6;
  color: #1f1d18;
  font-family: "Courier New", Courier, monospace;
  font-size: 0.9em;
}
```

In a double-quoted string, a `"` is written `\"`. The `<p>` before the span makes the paper a paragraph of its own on both kinds of display: on a display of text, it is the memo's words, set apart by a blank line:

```transcript
>read memo
It reads:

OPERATION LANTERN. The town has its lights; let it have its aliens. The
materials are to be found, photographed, and passed about. Let these leak, and
let them laugh. Nobody laughed at goes looking for the truth.
```

On a rich display, the markup, which the style sheet sets as a sheet of paper:

```document
</span></span>It reads: <p><span class="paper">OPERATION LANTERN. The town has its lights; let it have its aliens. The materials are to be found, photographed, and passed about. Let these leak, and let them laugh. Nobody laughed at goes looking for the truth.</span> <br>
```

`hexicon run --rich` plays a game as a rich display would, and writes what that display is given. This chapter's game has its rich play recorded too, as `walk.doc`, so that what a rich display is given is checked as the words are. [Pictures, Sounds, and Style](../guide/styling.md) has the rest: pictures, sounds, links, and what a game may write.

## About, and credits

A player who wants to know how to play the game types ABOUT, and CREDITS says who made it. The story says both:

```hexicon
    // What ABOUT says: how the game is played.
    showAbout()
    {
        "<i>Calder Ridge</i> is a game of finding things out. Look at
        everything, read what can be read, and tell Sam what you find: TALK
        TO SAM, ASK SAM ABOUT, TELL SAM ABOUT. Computers are logged in to, and
        their files looked up: LOOK UP EMAIL ON COMPUTER.<.p>
        You can be caught, and the night ends at six, but UNDO is always
        offered. HINT helps when you are stuck. ";
    }
```

ABOUT is where a game says what is not usual about it: here, the ways to talk to Sam, LOG IN and LOOK UP, and how cruel it is, which a player wants to know before they start. *Calder Ridge* can be lost, but never without UNDO.

## The walkthrough

The scenarios have played the way through the game since chapter 3, a part at a time, each going on from the one before. A **walkthrough** puts them in order, from the start:

```hexicon
// The way through: the scenarios in order, from the road to the truth,
// each going on from the last. Printed for players, it is the game's
// walkthrough.
wayThrough: Walkthrough 'the way through'
    'From the road to the truth, with every fact found.'
    [reachYard, findCard, getIn, seeThrough, intoHangar, lookAtCraft, goBelow,
        pastGuard, callBack, whatCame, readLog, directorsFiles, theTruth]
    playerTitle = 'A walkthrough'
    tellPlayer = 'Open a part only when you are stuck in it.'
;
```

`hexicon test --walkthroughs` plays it, after the scenarios: fifty steps from the road to the truth. It is played straight through, each scenario where the last left off, so it checks what the separate scenarios can't: that the parts fit together, and that the whole way through beats the guard's clock.

### For the author

`hexicon test --print "the way through"` plays it, and if it passes, writes it out, each scenario a section and each command with why it is there:

```walkthrough
## Reaching the yard

The gate is chained, and the culvert runs under the fence.

- **NORTH**: The gate is in the way.
- **EAST**: The culvert is along the fence.
- **ENTER CULVERT**: It comes out inside the fence.
```

That is a walkthrough for the author, and for anyone who tests the game.

### For players

Players get a walkthrough of their own, in words written for them. A scenario's `playerTitle` and `tellPlayer` are what a player reads of it, and a step's `tellPlayer` a hint for its command:

```hexicon
reachYard: Scenario 'reaching the yard'
    'The gate is chained, and the culvert runs under the fence.'
    playerTitle = 'Into the yard'
    tellPlayer = 'The gate is chained, but the fence doesn’t go all the way down everywhere.'
;
```

```hexicon
+ Step 'enter culvert' 'It comes out inside the fence.'
    expect = (me.isIn(motorPool))
    tellPlayer = 'Crawl under the fence.'
;
```

`--for-players` prints it with each part closed until it is opened, so that a player reads only as far as they are stuck:

```walkthrough
<details>
<summary>Into the yard</summary>

The gate is chained, but the fence doesn’t go all the way down everywhere.

- **NORTH**
- **EAST**
- **ENTER CULVERT**: Crawl under the fence.

</details>
```

The guard's round is a wait, and prints as one:

```walkthrough
<details>
<summary>The guard’s round</summary>

He comes down on the hour. Be somewhere he doesn’t go.

- **WAIT**, 20 times: Wait in the lab while he goes by.

</details>
```

It is printed only if it passes, so the walkthrough a player is given is one that works, today, with the game as it is. Change the guard's round, and the walkthrough either still works or isn't printed.

## The whole game, checked

`hexicon test --walkthroughs`, in the game's folder, plays everything: every scenario, and the walkthrough.

```report
passed   reaching the yard (3 steps)
passed   finding the keycard (3 steps)
passed   into the director’s office (4 steps)
passed   the glass door without the card (1 step)
passed   into the hangar (8 steps)
passed   finding the way below (5 steps)
passed   the steel door without the badge (1 step)
passed   getting past the guard (1 step)
passed   hiding from the guard (2 steps)
passed   caught by the guard (1 step)
passed   caught by the day shift (1 step)
passed   a call dropped and resumed (3 steps)
passed   talking on the move (3 steps)
passed   the battery dying (3 steps)
passed   the planted pieces seen through (6 steps)
passed   the craft looked at (2 steps)
passed   what came in the craft (3 steps)
passed   reading the craft’s log (4 steps)
passed   the director’s files (5 steps)
passed   the computer without the password (2 steps)
passed   the truth (3 steps)
passed   not done yet (3 steps)
passed   fooled (2 steps)
passed   missed it (2 steps)
passed   half of it (2 steps)
passed   a lucky guess (2 steps)
passed   points for what is learned (2 steps)
passed   walkthrough: the way through (50 steps)

28 passed, 0 failed, 0 not run
```

Twenty-eight things, each a reason the game works: the way through, each lock without its key, each ending, the guard, the phone. Run it before every change is kept. A change that breaks one says which, and why the step was there.

`hexicon build`, without `test`, builds the game for players: the tests are left out, and the game's file is the one to give away.

## What the tutorial built

Fourteen chapters, and one game, in seven files:

| File | What is in it |
|---|---|
| `start.hxn` | the story, the rooms, the doors, and the things in them |
| `guard.hxn` | the clock, the guard, and his round |
| `phone.hxn` | the phone, the call, and Sam |
| `evidence.hxn` | the evidence, the facts it shows, and what Sam makes of them |
| `terminal.hxn` | LOG IN, and the computers |
| `ending.hxn` | Sam's question, and the endings |
| `hints.hxn` | the score, and the hints |

with its tests in `tests.hxn`, and its look in `calder-ridge.css`.

Along the way, writing it found things in Hexad that weren't right, and they were mended in Hexad, not worked around in the game:
- an implied action's failure that went unsaid;
- a conversation that ended when the character went along;
- curly apostrophes that weren't understood;
- no way for a game to know when a fact is revealed.

That is what writing a real game in a library is for, as much as the game.

From here, [the guide](../guide/README.md) is the place to look things up: everything the tutorial used, and much it didn't.
