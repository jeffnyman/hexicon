# 8. The Guard

The guard has been out on his rounds since the first chapter, and the rota on the guard post's wall says when: *rounds on the hour*. This chapter brings him in. He keeps to a clock, walks a round through the annex every hour, and catches the player if he finds them, unless they are hidden. It is the game's first character, the first thing that happens on its own, and its first way to lose. The game at the end of it is in [steps/08](steps/08).

## A second source file

The guard and his clock go in a file of their own, `guard.hxn`, next to `start.hxn`. The manifest's `sources` line changes to name it after `start`:

```toml
sources = ["start", "guard"]
```

Every source file starts with `import hexad;`, so the new file begins:

```hexicon
// Calder Ridge: the night guard, and the time of night he keeps to.

import hexad;
```

The clock, the guard, his round, the ending and the daemon go in `guard.hxn` after that, in the order shown. The phone, the guard post and the locker are changes to `start.hxn`, and the scenarios go at the end of `tests.hxn`.

Each file can name what the others define: the guard's file names the rooms, the locker, and the player, and `start.hxn` names the guard. A game is split however its author likes. Here it is one file for the places and things, and one for the guard's comings and goings.

## The time of night

The game has had no time until now. The guard needs one, so a turn is a minute, and the story starts at ten past one:

```hexicon
// The time of night. A turn is a minute, and the story starts at ten past
// one.
clock: object
    // The minutes since midnight.
    minutes() { return 70 + now.turn; }

    // The time as the phone shows it: 1:10, 2:05.
    shown()
    {
        local hour = minutes() / 60;
        local minute = minutes() % 60;
        return toString(hour) + ':' + (minute < 10 ? '0' : '') + toString(minute);
    }
;
```

- **`clock: object`** is an object of no class but the plainest, `object`: the game's own, for holding what it needs. Hexad has nothing to say about it.
- **`now.turn`** is the number of turns played so far.
- **`/`** divides whole numbers, leaving off the remainder, and **`%`** is the remainder: 135 minutes is hour 2, minute 15.
- **`local`** makes a variable, which lasts while the method runs.
- **`a ? b : c`** is `b` if `a` is true, and `c` if not: a nought before a minute under ten.
- **`toString()`** makes a number into text, and `+` joins texts.

The phone shows the time, so the player can keep to the rota too. Its description in `start.hxn` changes:

```hexicon
++ phone: Thing 'phone; smart your; cellphone mobile'
    "Your phone, the call to Sam still on its screen, and the time:
    <<clock.shown()>>. It has a flashlight on the back. "
    // Its screen is lit, so it can be seen in the dark.
    visibleInDark = true
;
```

```transcript
>x phone
Your phone, the call to Sam still on its screen, and the time: 1:14. It has a
flashlight on the back.
```

## The guard

```hexicon
// The guard. Between rounds he is out at the gate, so he starts nowhere: an
// object with no location is in no room at all.
guard: Actor 'guard; night security; man; him'
    "A heavyset man in a navy jacket, with a flashlight in his hand. "
;
```

An `Actor` is a character. The guard has no `+` and no `location`, so he starts in no room: out of the game, at the gate, until his round brings him in.

## His round

The round is a list of where he goes, and for how many minutes:

```hexicon
// His round, on the hour: where he goes, and how many minutes he stays in
// each place.
guardRound: object
    route = [
        [guardPost, 1], [motorPool, 2], [hangar, 2], [motorPool, 1],
        [guardPost, 1], [lobby, 2], [corridor, 2], [commsRoom, 2],
        [corridor, 1], [lobby, 1], [guardPost, 1]
    ]

    // Where on the route he is: 0 when he is off it, out at the gate.
    leg = 0

    // The minutes before he moves on.
    left = 0
```

`route` is a list of lists. `route[3]` is its third element, `[hangar, 2]`, and `route[3][1]` is the first element of that, `hangar`. `leg` is where he is on it, and `left` how long until he moves on.

Every minute, `tick()` decides what he does:

```hexicon
    // Every minute: the day shift at six, the round on the hour, the next
    // place when it is time, and the player, if he finds them.
    tick()
    {
        if (clock.minutes() >= 360)
        {
            "<.p>Car doors slam in the yard, and voices: the day shift, early
            and cheerful. There is nowhere left to go. ";
            endStory(storyCaught, [endOptionUndo]);
            return;
        }
        if (leg == 0)
        {
            if (clock.minutes() % 60 != 0)
                return;
            if (!me.isIn(serviceRoad) && !me.isIn(fenceLine))
                "<.p>Somewhere a door bangs, and footsteps start: the guard, on
                his round. ";
            moveOn();
        }
        else if (--left <= 0)
            moveOn();
        findPlayer();
    }
```

At six the night is over. Off his round, he waits for the hour: `clock.minutes() % 60` is 0 on the hour. On it, he counts down his minutes, `--left` taking one off before it is compared, and moves on when they run out. The door that bangs as he starts is a warning, for a player inside the fence. A character the player can't see should still be heard, or the player can't play against him.

Moving on is the next leg of the route:

```hexicon
    // Go on to the next place on the route, or out to the gate at its end.
    moveOn()
    {
        local from = guard.location;
        local to = nil;
        leg++;
        // The hangar only when its door is up.
        if (leg <= route.length() && route[leg][1] == hangar && !hangarDoor.isOpen)
            leg++;
        if (leg <= route.length())
        {
            to = route[leg][1];
            left = route[leg][2];
        }
        else
            leg = 0;
        if (from != nil && hidden() && me.isIn(from))
            "<.p>Through the slots in the locker door, you watch the guard go
            out. ";
        guard.moveInto(to);
        // A moment the scenarios can ask about.
        if (to == corridor)
            storyEvent('the guard goes below');
        if (to != nil && hidden() && me.isIn(to))
            "<.p>Through the slots in the locker door, you watch the guard come
            in. He looks round the hut, and his flashlight passes over the
            locker, and on. ";
    }
```

`guard.moveInto(to)` puts him in the next room, or in none at the end of the round. He goes into the hangar only if its door is up, since he can't get in otherwise. A player who leaves it up will find him checking it. `route.length()` is how many legs there are. What he does is told only to a player who can see it, which, since he catches anyone else, means a player in the locker.

## Being caught

```hexicon
    // The player is out of sight: in the locker, with its door shut.
    hidden() { return me.isIn(locker) && !locker.isOpen; }

    // In the same room, and not hidden, the player is caught.
    findPlayer()
    {
        if (guard.location != nil && me.isIn(guard.location) && !hidden())
        {
            "<.p>A flashlight finds your face. <q>Hey! Stay right there!</q>
            The guard has you by the arm before you can move, and his radio is
            already crackling. ";
            endStory(storyCaught, [endOptionUndo]);
        }
    }
;
```

`findPlayer()` runs after he moves, every minute. So walking into his room and his walking into the player's come to the same thing. `endStory()` ends the game, with an ending and what the player is offered after it. The ending is the game's own:

```hexicon
// The ending of being caught, by the guard or by the day shift.
storyCaught: StoryEnding
    endMsg = 'YOU HAVE BEEN CAUGHT'
;
```

`[endOptionUndo]` offers UNDO, which takes back the move that got the player caught. That is the kind thing to do for an ending like this one, which a single careless move can bring about:

```transcript
>get out
(first opening the locker)
Okay, you get out of the locker.

A flashlight finds your face. “Hey! Stay right there!” The guard has you by the
arm before you can move, and his radio is already crackling.

*** YOU HAVE BEEN CAUGHT ***

Would you like to RESTART the story, UNDO the last move, RESTORE a saved
position, or QUIT?

>undo
One turn undone: get out
```

## Every minute

Nothing calls `tick()` yet. A **daemon** does: `new Daemon(obj, &method, 1)` calls the object's method every turn, for the rest of the game. It is made when the game starts, by an `InitObject`, whose `execute()` runs before the first turn:

```hexicon
// The guard's round runs from the start: a daemon calls tick() every turn.
guardStart: InitObject
    execute() { new Daemon(guardRound, &tick, 1); }
;
```

`&tick` is the method itself, not a call of it, as `&remapOn` was the property in chapter 4. A daemon runs whether or not the player is there to see. That is why `tick()` asks where the player is before it says anything. A **fuse** is the same, but once, some turns from now: [Things that happen later](../guide/actions.md#things-that-happen-later).

## Hiding

The guard's locker becomes a place to hide. It was an `OpenableContainer` in chapter 4, and is now a `Booth`, which the player can get into. The whole object in `start.hxn` is replaced with this one:

```hexicon
// The guard’s locker, which opens and closes, and holds his spare jacket.
// There is room in it for the player too: it is a place to hide.
+ locker: Booth, Fixture 'locker; tall steel'
    "A tall steel locker, with slots in its door. "
    isOpenable = true
    isOpen = nil
    isHidingPlace = true
    // Through the slots in its door, the hut can be seen from inside.
    isTransparent = true

    // Getting in pulls the door to.
    dobj Enter
    {
        action()
        {
            inherited();
            makeOpen(nil);
        }
        report()
        {
            "You squeeze in beside the jacket and pull the door to. Through
            the slots you can see a little of the hut. ";
        }
    }
;
```

- **`isHidingPlace = true`** makes HIDE, on its own, get into the locker.
- **`isOpen = nil`**: a `Booth` starts open, unless it says otherwise.
- **`isTransparent = true`**: the slots let the player see out, so LOOK in the locker shows the hut.
- **The `dobj Enter` handler** adds to what getting in does, rather than replacing it: `inherited()` does what the class's `action()` does, and then the door is pulled to. Being hidden means being in the locker with its door shut. Without this, a player who got in and didn't think to close the door would be caught in it.

```transcript
>hide
(first opening the locker)
You squeeze in beside the jacket and pull the door to. Through the slots you
can see a little of the hut.
```

```transcript
Somewhere a door bangs, and footsteps start: the guard, on his round.

Through the slots in the locker door, you watch the guard come in. He looks
round the hut, and his flashlight passes over the locker, and on.
```

The locker isn't the only way past him. His round goes along the corridor and into the comms room, but not into the lab or the cold room, so a player can wait in either while he passes.

## A description that knows he's there

The guard post said he was out on his rounds. Now, at times, he isn't, so its description in `start.hxn` changes:

```hexicon
guardPost: Room 'Guard Post'
    "A hut of painted block by the gate, with a window onto the yard and a
    desk under it. A rota is pinned to the wall beside a tall steel locker.
    The chair is pushed back<<if !guard.isIn(guardPost)>>, and the coat
    hook by the door is empty: the guard is out on his rounds<<end>>. The
    hut is built against the admin building,
    and a glass door in its north wall leads in. The yard is back to the
    west. "

    west = motorPool
    north = adminDoor
;
```

## The scenarios

A character who moves on a clock is what scenarios are best at. Played by hand, each of these is forty minutes of waiting. An **`Await`** waits a turn at a time until its `until` is true, and fails if `within` turns pass first:

```hexicon
// The guard’s round, on the hour: below, he walks the corridor and the comms
// room, but not the lab.
pastGuard: Scenario 'getting past the guard'
    'The lab is off his round, so waiting there lets him go by.'
    after = goBelow
;
+ Await 'He comes down, walks the corridor and the comms room, and goes.'
    until = (guardRound.leg == 0 && clock.minutes() > 120)
    within = 40
;
++ Check 'he went below while the player waited'
    test = (happened('the guard goes below'))
;
++ Check 'and he did not find the player'
    test = (scenarioMemory.ending == nil)
;
```

- **A `Check`** inside a step is a test with a name of its own, so a failure says which one failed.
- **`storyEvent('the guard goes below')`**, in `moveOn()`, marks a moment in the story, and **`happened(...)`** asks whether it came. Without it, the scenario would pass just as well if the guard never came below at all.
- **`scenarioMemory.ending`** is how the game ended, if it did: nil, still going.

Hiding, and being caught, are each a scenario of their own, from where they happen:

```hexicon
// Hiding in his locker, as he comes through the hut.
hideInLocker: Scenario 'hiding from the guard'
    'Shut in the locker, the player is not seen.'
    startAt = guardPost
;
+ Step 'hide' 'The locker is a place to hide, and its door pulls to.'
    expect = (me.isIn(locker) && !locker.isOpen)
;
+ Await 'He comes in on the hour, and goes out again.'
    until = (guardRound.leg > 1)
    within = 60
;
++ Check 'not found'
    test = (scenarioMemory.ending == nil)
;

// In his way, and not hidden, the player is caught.
caughtBelow: Scenario 'caught by the guard'
    'The corridor is on his round, and there is nowhere in it to hide.'
    startAt = corridor
;
+ Await 'He comes down the stairs, on the hour.'
    until = (scenarioMemory.ending == storyCaught)
    within = 60
;
```

And the night has an end:

```hexicon
// Out of his way all night, the player is caught by the day shift at six.
dayShift: Scenario 'caught by the day shift'
    'The night ends at six, and the day shift comes in.'
    startAt = serviceRoad
;
+ Await 'Six o’clock comes.'
    until = (scenarioMemory.ending == storyCaught)
    within = 300
;
++ Check 'at six'
    test = (clock.minutes() >= 360)
;
```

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

11 passed, 0 failed, 0 not run
```

The earlier scenarios still pass, and that is worth noticing. They were written before there was a guard, and the way through them takes about half an hour of the night, so it is done before his first round at two. Had a change to the guard put him in the yard at half past one, *into the hangar* would have failed, and said where.

Sam has been on the phone all this time, and hasn't said a word since the first chapter. The next chapter gives him his say, and the phone its signal and its battery.
