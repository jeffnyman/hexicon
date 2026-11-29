# 13. Points and Help

The game can be played from the road to the truth. This chapter adds two things a player expects of it: a **score**, which says how much of the story they found, and **hints**, for a player who is stuck and would rather be helped than give up. The game at the end of it is in [steps/13](steps/13).

Both go in a seventh source file, `hints.hxn`:

```toml
sources = ["start", "guard", "phone", "evidence", "terminal", "ending", "hints"]
```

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

`awardPointsOnce()` awards it the first time only. Every ending now offers FULL SCORE too, so the player can see what they found, and what they missed.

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

The fence's goal is open from the start (`openWhenTrue = true`), and closes when the player has seen the flatbed, which is inside the fence. The others open when the player meets their problem:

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

A goal that is never open spoils nothing. One about the safe is no use to a player who hasn't seen it, and gives away that there is a safe. Goals that open on what the player has met only ever answer questions the player has.

The last goal is the game's question itself, and it closes with the truth's achievement, written `->truthPoints` before its title:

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

That is a `Check` added to *the truth*, the scenario that ends the way through. `now.score` is the player's score, and `story.maxScore()` the best there is. Both are checked, so that a fact added without a point, or a point without a fact, fails it.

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
