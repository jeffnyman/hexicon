# 13. Points and Help

The game can be played from the road to the truth. This chapter adds two things a player expects of it: a **score**, which says how much of the story they found, and **hints**, for a player who is stuck and would rather be helped than give up. The game at the end of it is in [steps/13](steps/13).

Both go in a seventh source file, `hints.hxn`. Create it in the game's folder, and start it as every source starts:

```hexicon
// Calder Ridge: the score, and hints for a player who is stuck.

import hexad;
```

Then add it to the end of `sources` in the manifest:

```toml
sources = ["start", "guard", "phone", "evidence", "terminal", "ending", "hints"]
```

The score and the hints go in `hints.hxn`, in the order they are shown here.

## What scores

The game is about finding things out, so that is what scores: a point for each of the fifteen things there are to learn, and five for the truth, twenty in all. Points are **achievements**, each worth some points, and awarded when its time comes:

```hexicon
// One achievement that scores many times: once for each fact learned.
learnedPoints: Achievement
    points = 1
    maxPoints = (theCase.allFacts.length())
    desc = "learning <<spellNumber(scoreCount)>> of the things there were to
        learn at the annex"
;

truthPoints: Achievement +5 "finding the truth";
```

- **`points`** is what the achievement scores each time it is awarded, and **`maxPoints`** the most it can score in all: here, a point for each fact in chapter 12's list of them, so the two can't disagree. An achievement scored once needs only its points, `+5`.
- **`scoreCount`** is how many times it has been awarded. The description says it, in words, through `spellNumber()`.
- **The best score** is worked out by Hexad from the achievements' `maxPoints`, when the story doesn't give one, as `maxScore`. Twenty, here, without counting by hand: a fact added later adds its point to the best score by itself.

The truth's points are awarded where the truth is told, in the time machine's answer in `ending.hxn`, just before the game ends:

```hexicon
        truthPoints.awardPointsOnce();
        endStory(endTruth, [endOptionUndo, endOptionFullScore]);
```

`awardPointsOnce()` awards it the first time only. Every ending now offers FULL SCORE too, so the player can see what they found, and what they missed. In each of the five, `[endOptionUndo]` becomes `[endOptionUndo, endOptionFullScore]`. The other four are in the other answers to Sam's question, in `ending.hxn` too:

```hexicon
        the whole way about what he’ll put on the website. ";
        endStory(endFooled, [endOptionUndo, endOptionFullScore]);
```

```hexicon
        Behind you, the annex goes on being dark, and keeps what it keeps. ";
        endStory(endMissed, [endOptionUndo, endOptionFullScore]);
```

```hexicon
        sounds sure, and the plate on the hull says what it says. ";
        endStory(endHalf, [endOptionUndo, endOptionFullScore]);
```

```hexicon
            laughs, not kindly. <q>Come home. You’re tired.</q> ";
            endStory(endLucky, [endOptionUndo, endOptionFullScore]);
```

## Scoring what is learned

A point is scored the moment a fact is learned. Hexad calls a fact's `whenRevealed()` method the first time it is revealed, and never again. A `Fact`'s own does nothing, so that a game can give it something to do. Here, `modify Fact` gives every fact the same thing to do:

```hexicon
// A point for each thing learned, the first time it is learned: a fact's
// whenRevealed() is called then, and not again.
modify Fact
    whenRevealed()
    {
        if (theCase.allFacts.indexOf(self) != nil)
            learnedPoints.awardPoints();
    }
;
```

`modify` changes a class as it changes an object, so this is the `whenRevealed()` of every fact in the game. The password and the safe's combination are facts, but not things to score. So a fact scores only if it is in `theCase.allFacts`, the list from chapter 12, which the grading counts too. `indexOf()` is nil for what isn't in a list. A single fact could have its own instead, in its definition, to do something only it does.

```transcript
>x photographs
Glossy photographs of an “alien being” on a gurney: gray, rubbery, with
enormous black eyes. In the third one you can see the zipper at the back of its
neck. They are almost funny.

(Your score has just increased by one point.)
```

```transcript
>score
In 24 turns you have scored 5 of a total 20 points. To see your complete list
of achievements, use the FULL SCORE command.
```

At the end of a full play:

```transcript
>full score
In 106 turns you have scored 20 of a total 20 points. Your score consists of:
15 points for learning fifteen of the things there were to learn at the annex
5 points for finding the truth
```

## Hints

HINT shows a menu of **goals**, the problems the player has met and not yet solved, and each goal's hints, one at a time. The menu is a `TopHintMenu`, and each goal in it a `Goal`:

```hexicon
TopHintMenu 'Hints';

+ Goal 'How do I get past the fence?'
    [
        'The gate is chained. Does the fence go all the way down everywhere?',
        'Follow the fence east, along the track.',
        'Crawl through the culvert: ENTER CULVERT.'
    ]
    openWhenTrue = true
    closeWhenSeen = flatbed
;
```

A goal's hints go from a nudge to the answer. The first says where to look, and the last says what to type. A player reads only as far as they need, and most stop before the last.

A goal is in the menu from when its `openWhen...` holds until its `closeWhen...` does:

| Opens, or closes, | when |
|---|---|
| `openWhenSeen`, `closeWhenSeen` | a thing has been seen |
| `openWhenExamined`, `closeWhenExamined` | a thing has been examined |
| `openWhenRevealed`, `closeWhenRevealed` | a fact has been revealed |
| `openWhenAchieved`, `closeWhenAchieved` | an achievement has been scored |
| `openWhenTrue`, `closeWhenTrue` | anything at all holds |

The fence's goal is open from the start (`openWhenTrue = true`), and closes when the player has seen the flatbed, which is inside the fence. The others open when the player meets their problem, and close when it is solved. Each is a `+ Goal` after the one before, so the menu lists them in the order the game meets them. The admin building and the director's office come first:

```hexicon
+ Goal 'How do I get into the admin building?'
    [
        'The guard has a keycard. Guards lose things, and keep spares.',
        'Read the logbook in the guard’s desk.',
        'LOOK UNDER DESK.'
    ]
    openWhenSeen = adminDoor
    closeWhenTrue = (keycard.isIn(me))
;

+ Goal 'How do I get into the director’s office?'
    [
        'Somebody cleans these offices.',
        'The cleaner’s cart is in the locker room.',
        'Take the keyring from the cart, and UNLOCK DIRECTOR’S DOOR.'
    ]
    openWhenSeen = directorsDoor
    closeWhenTrue = (!directorsDoor.isLocked)
;
```

Each closes on what solving it changes: the card in hand, the door unlocked. The hangar is next:

```hexicon
+ Goal 'How do I open the hangar?'
    [
        'The motor is switched off at night. Is there another way?',
        'The door has a socket for a crank. The director keeps the crank.',
        'Put the crank handle in the socket, and turn it twice.'
    ]
    openWhenSeen = hangarDoor
    closeWhenTrue = (hangarDoor.isOpen)
;
```

Then the way below, and what is down there:

```hexicon
+ Goal 'How do I get through the steel door?'
    [
        'The guard’s card isn’t enough. Whose card would be?',
        'An engineer’s badge would say LEVEL B. The engineers work in the
        hangar.',
        'Take the badge from the hangar’s workbench.'
    ]
    openWhenSeen = stairDoor
    closeWhenTrue = (badge.isIn(me))
;

+ Goal 'It’s dark down here.'
    [
        'What do you have with you?',
        'Your phone has a flashlight. TURN ON FLASHLIGHT.'
    ]
    openWhenTrue = (stairDoor.isOpen)
    closeWhenTrue = (phoneLight.isOn)
;

+ Goal 'How do I keep away from the guard?'
    [
        'The rota on the guard post’s wall says when he goes round.',
        'He comes in on the hour, and walks the yard, the admin building, the
        hangar, and the corridor below. He doesn’t go into the lab or the
        cold room.',
        'In the guard post, HIDE in his locker. Below, wait in the lab.'
    ]
    openWhenTrue = (guard.location != nil)
;

+ Goal 'How do I use the computers?'
    [
        'LOG IN TO TERMINAL, and LOOK UP what you want ON it.',
        'The lab’s terminal takes an engineer’s badge.',
        'The director’s password is under his keyboard.'
    ]
    openWhenSeen = labTerminal
    closeWhenTrue = (labTerminal.loggedIn && directorsComputer.loggedIn)
;

+ Goal 'How do I open the safe?'
    [
        'It needs its combination. Who would know it?',
        'The director keeps his own files on his computer.',
        'LOOK UP SAFE ON COMPUTER, and then UNLOCK SAFE.'
    ]
    openWhenSeen = safe
    closeWhenTrue = (!safe.isLocked)
;
```

The dark has nothing to see before it, so its goal opens when the steel door has been opened. The guard's opens the first time he is in the annex, when his `location` is no longer nil, and never closes: he goes round all night. The computers' goal closes only when both are logged in to.

A goal that is never open spoils nothing. One about the safe is no use to a player who hasn't seen it, and gives away that there is a safe. Goals that open on what the player has met only ever answer questions the player has.

The last goal, after the safe's, is the game's question itself, and it closes with the truth's achievement, written `->truthPoints` before its title:

```hexicon
+ Goal ->truthPoints 'So what is it?'
    [
        'The aliens are fake, and the craft looks like ours. But look at the
        dates.',
        'The plate on the hull says when its maker was founded. The coin in
        the cold room has a date on it too.',
        'Read the craft’s log, on the lab’s terminal, and the email on the
        director’s computer.',
        'It isn’t from out there. It’s from out then.'
    ]
    openWhenRevealed = humanBodies
;
```

It opens when the player finds the travelers. Before that, it would give away that there is more to find than a hoax.

## The hints, played

Hexad warns the first time, and shows the menu the second:

```transcript
>hint
(Warning: Some people don’t like built-in hints, since the temptation to ask
for help prematurely can become overwhelming when hints are so close at hand.
If you’re worried that your willpower won’t hold up, you can disable hints for
the rest of this session by typing HINTS OFF. If you still want to see the
hints now, type HINT.)

>hint
Hints

1. How do I get past the fence?
```

```transcript
The gate is chained. Does the fence go all the way down everywhere? [1/3]

Follow the fence east, along the track. [2/3]

Crawl through the culvert: ENTER CULVERT. [3/3]
```

The menu is driven by single keys, not commands: a number for a goal, the space bar for the next hint, Q to leave. A command script can give it keys as well as lines, `<key>1` as well as `<line>look`, which is how this chapter's transcript plays it.

## The scenarios

The score of a full play is a check on the way through: everything learned, and the truth, should be every point there is.

```hexicon
++ Check 'every point: fifteen things learned, and the truth'
    test = (now.score == 20 && now.score == story.maxScore())
;
```

That is a `Check` added to *the truth*, the scenario that ends the way through, after its last step. `now.score` is the player's score, and `story.maxScore()` the best there is. Both are checked, so that a fact added without a point, or a point without a fact, fails it.

A new scenario checks the points themselves. It goes at the end of `tests.hxn`:

```hexicon
// A point for each thing learned, and only once each.
pointsForLearning: Scenario 'points for what is learned'
    'Each fact the player learns is a point, the moment it is learned.'
    startAt = recordsOffice
;
+ Step 'open cabinets. x photographs' 'The first fact is a point.'
    expect = (now.score == 1)
;
+ Step 'x photographs. read invoice' 'Looking again scores nothing more; the
    invoice is another point.'
    expect = (now.score == 2)
;
```

```report
passed   the truth (3 steps)
passed   not done yet (3 steps)
passed   fooled (2 steps)
passed   missed it (2 steps)
passed   half of it (2 steps)
passed   a lucky guess (2 steps)
passed   points for what is learned (2 steps)

27 passed, 0 failed, 0 not run
```

The game is complete. The last chapter finishes it: how it looks, its walkthrough for players, and the checks that it plays as it should, from beginning to end.
