# 4. Searching

The admin building is the next way in, and its doors want a keycard. The guard has one with him, but guards lose things, and keep spares. This chapter fills the guard post with places to look: a desk with a top and a drawer, a locker, and what is under the desk. The game at the end of it is in [steps/04](steps/04). The map is as it was.

The guard post's description now mentions the locker, beside the rota:

```hexicon
guardPost: Room 'Guard Post'
    "A hut of painted block by the gate, with a window onto the yard and a
    desk under it. A rota is pinned to the wall beside a tall steel locker.
    The chair is pushed back, and the coat hook by the door is empty: the
    guard is out on his rounds. The yard is back to the west. "

    west = motorPool
;
```

## A desk with a top and a drawer

In chapter 3, the desk was a fixture, and the thermos stood "on" it only in its description. Now things can really go on the desk, and in its drawer. This desk replaces the old one, straight after the guard post:

```hexicon
// One desk, with a top and a drawer: things go on it and in it. The
// player may call it the drawer, so that is one of its nouns. And
// something is taped under it.
+ desk: Fixture 'desk; gray grey metal; drawer'
    "A gray metal desk, with a drawer. "

    remapOn: SubComponent { }
    remapIn: SubComponent { isOpenable = true }
    hiddenUnder = [keycard]
;
```

The desk is one object, with two **parts**:

- `remapOn` is what things are put on, and where PUT ON goes;
- `remapIn` is what things are put in, and where PUT IN, OPEN, CLOSE and LOOK IN go.

Each part is a `SubComponent`, an object written in place between braces. It works out from the property it is in whether it holds things on it or in it. `isOpenable = true` makes the drawer open and close, and it starts closed.

The parts have no words of their own. The player calls them "the desk", so OPEN DESK opens the drawer. Since a player will also say OPEN DRAWER, `drawer` is among the desk's nouns.

## What starts where

The thermos is on the desk, and the logbook in the drawer. A `++` puts each in the desk, and `subLocation` says which part. The thermos keeps its place after the desk, but its `+` becomes `++`, and the logbook comes after it:

```hexicon
++ thermos: Thing 'thermos; steel; flask'
    "A steel thermos, still warm. "
    smellDesc = "Coffee, and not good coffee. "
    subLocation = &remapOn
;
```

```hexicon
++ logbook: Thing 'logbook; log; book'
    "The night shift’s logbook, its spine cracked. "
    readDesc = "The last page, in block capitals: <q>2300 YARD CLEAR. 0000 YARD
        CLEAR. HANGAR LOCKED AS ORDERED. 0100 YARD CLEAR.</q> Below it, in
        another hand: <q>Spare card is under the desk, same as always. Don’t
        lose this one.</q> "
    subLocation = &remapIn
;
```

`&remapOn` is the property `remapOn` itself, not its value: the name of the part. Hexad now says where the thermos is, so it needs no `initSpecialDesc` of its own any more, and that line comes out:

```transcript
On the desk you see a thermos.

>x desk
A gray metal desk, with a drawer. On the desk you see a thermos.
```

The drawer is closed, so the logbook can't be seen until it is opened:

```transcript
>open drawer
Opening the desk reveals a logbook.

>read logbook
The last page, in block capitals: “2300 YARD CLEAR. 0000 YARD CLEAR. HANGAR
LOCKED AS ORDERED. 0100 YARD CLEAR.” Below it, in another hand: “Spare card is
under the desk, same as always. Don’t lose this one.”
```

The logbook does two things for the game. It tells the player where to look next, which is how a game hints without a hint. And it says the guard makes his round of the yard on the hour, which chapter 8 makes true.

## Hidden under

The spare card is taped under the desk. It is in the desk's `hiddenUnder` list, and LOOK UNDER DESK finds it:

```transcript
>look under desk
Under the desk you find a keycard, which you take.
```

Until then, it is nowhere: it can't be seen, taken, or referred to. So it has no `+` and no `location`:

```hexicon
// The spare keycard is taped under the desk. It has no location until it
// is found, so it is defined here, after the objects with a +.
keycard: Thing 'keycard; spare plastic security key; card'
    "A white plastic keycard, with the Bureau’s seal on it and nothing else. "
;
```

It is defined at the end of the file, after the guard post's scenery, for a reason. A `+` puts an object in the last object defined *without* a `+`. Had the keycard come in the middle of the guard post's things, the ones after it would have been put in the keycard. `hiddenBehind` and `hiddenIn` work the same way, for LOOK BEHIND and LOOK IN.

## A locker

The guard's locker opens and closes, and holds his spare jacket. It goes after the logbook, before the rota, and the jacket in it has a `++`:

```hexicon
// A locker, which opens and closes, and holds the guard’s spare jacket.
+ locker: OpenableContainer, Fixture 'locker; tall steel'
    "A tall steel locker, with slots in its door. "
;

++ jacket: Wearable 'jacket; navy security uniform'
    "A navy jacket with SECURITY across the back. "
;
```

An `OpenableContainer` holds things, and opens and closes, starting closed. On its own it could be picked up and carried off, so it is a `Fixture` as well. Hexad says when it is closed, after its description:

```transcript
>x locker
A tall steel locker, with slots in its door. It’s closed.

>open locker
Opening the locker reveals a jacket.
```

A `Wearable` can be worn, though the jacket does nothing else. The other ways for one thing to hold another are in [Containers, Surfaces, Doors, and Keys](../guide/containers-and-doors.md): a `Container` always open, a `Surface` to put things on, one that locks, and one the player can get into. Chapter 8 makes the locker one of those, a place to hide.

## The second scenario

Finding the card is the next step through the game, so it gets a scenario. It goes in `tests.hxn`, after the first, and goes on from where that one ends, in the yard:

```hexicon
// The spare keycard: the logbook says where it is.
findCard: Scenario 'finding the keycard'
    'The guard keeps a spare card under his desk, as his logbook says.'
    after = reachYard
;
+ Step 'east' 'The guard post is east of the yard.'
    expect = (me.isIn(guardPost))
;
+ Step 'open drawer. read logbook' 'The logbook says where the spare card is.'
    mentions = 'under the desk'
;
+ Step 'look under desk' 'It is taped there.'
    expect = (keycard.isIn(me))
;
```

- **`after = reachYard`** starts it where *reaching the yard* ends: `hexicon test` plays that scenario's steps first, so this one needn't repeat them.
- **A step can be several commands**, separated by periods, as a player can type them.
- **`mentions`** is text the output must contain. The logbook is checked for saying where the card is, since the player would be stuck if it stopped saying so. Most checks are better made on what the game does, with `expect`. A check on what it says is for text that matters to the player.

```report
passed   reaching the yard (3 steps)
passed   finding the keycard (3 steps)

2 passed, 0 failed, 0 not run
```

## Playing it

```transcript
>take jacket
Taken.

>wear it
Okay, you’re now wearing the jacket.

>put logbook in locker
(first taking the logbook)
You put the logbook in the locker.
```

The player has a keycard now. The next chapter gives it something to open: the admin building's doors, and the offices beyond them.
